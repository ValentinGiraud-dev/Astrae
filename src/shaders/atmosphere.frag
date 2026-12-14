// FRAGMENT SHADER de l'atmosphère (étape 6) : ray marching + Rayleigh + Mie + perspective aérienne.
// Le rayon de vue traverse l'air. On avance dessus pas à pas et, à chaque pas, on se demande :
// combien d'air y a-t-il ici, combien de soleil arrive jusqu'ici, et combien de cette lumière
// repart vers la caméra ? On additionne tout le long du rayon.
//
// Deux sortes de particules diffusent la lumière :
//   Rayleigh : les molécules d'air, bien plus petites que la longueur d'onde. Elles diffusent
//              beaucoup plus le bleu que le rouge (en 1/λ⁴) : le ciel est bleu, le couchant orange.
//   Mie :      les poussières et gouttelettes, plus grosses. Toutes les couleurs pareil (gris/blanc),
//              et surtout vers l'avant : le halo blanc autour du soleil, la brume.

#include "./raySphere.glsl"

// Fourni automatiquement par three.js : la position de la caméra dans le monde.
// uniform vec3 cameraPosition;

uniform vec3 uSunDirection; // vers le soleil, dans le monde
uniform float uSunIntensity;
uniform float uSaturation; // style « peint » : 1 = couleurs physiques
uniform float uExposure; // style : force de la courbe d'exposition douce
uniform float uAerialPerspective; // 0 = l'air ne voile pas le sol, 1 = voile physique
// Rayons dans l'espace MONDE (là où vivent la caméra et vWorldPosition).
uniform float uPlanetRadius; // le sol (niveau de la mer)
uniform float uAtmosphereRadius; // le haut de l'atmosphère
uniform vec3 uRayleighScattering; // un coefficient par canal RGB, au niveau du sol
uniform float uRayleighScaleHeight;
uniform float uMieScattering; // le même pour les trois canaux
uniform float uMieScaleHeight;
uniform float uMieAnisotropy; // g : 0 = partout pareil, vers 1 = vers l'avant
uniform int uViewSteps; // nombre de pas le long du rayon de vue
uniform int uLightSteps; // nombre de pas vers le soleil, pour chaque pas du rayon de vue

varying vec3 vWorldPosition;
varying vec3 vCenter;

const float PI = 3.141592653589793;
// Comme pour les octaves du bruit : une borne fixe pour le compilateur, et on sort avec break.
const int MAX_VIEW_STEPS = 32;
const int MAX_LIGHT_STEPS = 16;

// L'air se raréfie en montant, de façon exponentielle : à chaque « hauteur d'échelle » de plus,
// il y en a e fois moins. Les deux sortes de particules ont chacune la leur :
// x = densité Rayleigh, y = densité Mie (les poussières restent plus près du sol).
vec2 densityAt(vec3 point) {
  float altitude = max(length(point - vCenter) - uPlanetRadius, 0.0);
  return exp(-altitude / vec2(uRayleighScaleHeight, uMieScaleHeight));
}

// Combien de lumière une profondeur optique (x = Rayleigh, y = Mie) laisse passer, canal par canal.
// Loi de Beer-Lambert : exp(-coefficient × quantité d'air). Le bleu, plus diffusé, s'épuise en premier.
vec3 transmittance(vec2 opticalDepth) {
  return exp(-(uRayleighScattering * opticalDepth.x + uMieScattering * opticalDepth.y));
}

// FONCTIONS DE PHASE : quelle part de la lumière repart dans la direction qui fait l'angle θ
// avec celle du soleil (cosTheta = 1 : on regarde vers le soleil ; -1 : dos au soleil).

// Rayleigh : symétrique, autant vers l'avant que vers l'arrière, un peu moins sur les côtés.
float rayleighPhase(float cosTheta) {
  return 3.0 / (16.0 * PI) * (1.0 + cosTheta * cosTheta);
}

// Mie (Cornette-Shanks, une version améliorée de Henyey-Greenstein) : très forte vers l'avant
// quand g est proche de 1. C'est le halo lumineux quand on regarde vers le soleil.
float miePhase(float cosTheta, float g) {
  float g2 = g * g;
  float denominator = (2.0 + g2) * pow(1.0 + g2 - 2.0 * g * cosTheta, 1.5);
  return 3.0 / (8.0 * PI) * (1.0 - g2) * (1.0 + cosTheta * cosTheta) / denominator;
}

// Quelle part du soleil atteint ce point, de 0 (dans l'ombre de la planète) à 1.
// Le rayon vers le soleil passe au plus près du centre à la distance `closest` (Pythagore).
// S'il passe sous le sol, la planète cache le soleil. Un test « oui/non » donnerait une ombre
// au bord tranchant ; on l'adoucit sur une hauteur d'échelle (le soleil n'est pas un point,
// et le relief déborde du niveau de la mer).
float sunVisibility(vec3 point) {
  vec3 toPoint = point - vCenter;
  float along = dot(toPoint, uSunDirection);
  if (along > 0.0) return 1.0; // côté jour : le rayon s'éloigne de la planète
  float closest = sqrt(max(dot(toPoint, toPoint) - along * along, 0.0));
  return smoothstep(
    uPlanetRadius - uRayleighScaleHeight,
    uPlanetRadius + uRayleighScaleHeight,
    closest
  );
}

// La quantité d'air (x = Rayleigh, y = Mie) entre ce point et le soleil.
vec2 opticalDepthToSun(vec3 point) {
  // On sort de l'atmosphère à cette distance (on est dedans : seule la sortie nous intéresse).
  float exitDistance = raySphere(point, uSunDirection, vCenter, uAtmosphereRadius).y;
  float stepSize = exitDistance / float(uLightSteps);
  vec2 depth = vec2(0.0);
  for (int i = 0; i < MAX_LIGHT_STEPS; i++) {
    if (i >= uLightSteps) break;
    // Au milieu de chaque pas : plus juste qu'au début, pour le même coût.
    vec3 samplePoint = point + uSunDirection * (float(i) + 0.5) * stepSize;
    depth += densityAt(samplePoint) * stepSize;
  }
  return depth;
}

void main() {
  // Le rayon de vue : part de la caméra et passe par ce pixel de la coquille.
  vec3 rayOrigin = cameraPosition;
  vec3 rayDirection = normalize(vWorldPosition - cameraPosition);

  // Le segment d'air traversé (point 2) : de l'entrée dans l'atmosphère au sol ou à la sortie.
  vec2 air = raySphere(rayOrigin, rayDirection, vCenter, uAtmosphereRadius);
  air.x = max(air.x, 0.0);
  vec2 ground = raySphere(rayOrigin, rayDirection, vCenter, uPlanetRadius);
  if (ground.x > 0.0) air.y = min(air.y, ground.x);
  if (air.y <= air.x) discard; // pas d'air sur ce rayon

  float stepSize = (air.y - air.x) / float(uViewSteps);
  vec2 viewDepth = vec2(0.0); // l'air déjà traversé entre la caméra et le pas courant
  vec3 rayleighLight = vec3(0.0); // la lumière renvoyée vers nous par chaque sorte de particules
  vec3 mieLight = vec3(0.0);

  for (int i = 0; i < MAX_VIEW_STEPS; i++) {
    if (i >= uViewSteps) break;
    vec3 samplePoint = rayOrigin + rayDirection * (air.x + (float(i) + 0.5) * stepSize);
    vec2 density = densityAt(samplePoint) * stepSize;
    viewDepth += density;

    float visibility = sunVisibility(samplePoint);
    if (visibility <= 0.0) continue; // en pleine ombre : inutile de marcher vers le soleil

    // Le trajet complet : soleil -> ce point, puis ce point -> caméra. Couleur par couleur.
    vec3 light = visibility * transmittance(opticalDepthToSun(samplePoint) + viewDepth);

    // Ce petit morceau d'air renvoie vers nous une part de la lumière qui l'atteint.
    rayleighLight += density.x * light;
    mieLight += density.y * light;
  }

  // Le même angle pour tout le rayon : le soleil est infiniment loin.
  float cosTheta = dot(rayDirection, uSunDirection);
  vec3 color =
    uSunIntensity *
    (rayleighLight * uRayleighScattering * rayleighPhase(cosTheta) +
      mieLight * uMieScattering * miePhase(cosTheta, uMieAnisotropy));

  // Exposition douce (artistique) : 1 - exp(-x) monte comme x pour les petites valeurs, puis
  // s'approche de 1 sans jamais le dépasser. Le halo garde sa couleur au lieu de virer au blanc.
  color = 1.0 - exp(-color * uExposure);

  // Saturation (artistique, pas physique) : on éloigne la couleur de son gris de même luminosité.
  float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = clamp(mix(vec3(luminance), color, uSaturation), 0.0, 1.0);

  // PERSPECTIVE AÉRIENNE : ce qui est derrière l'air (le sol, les étoiles) en perd une partie en route.
  // La part qui reste, c'est la transmittance de tout le rayon de vue. Le blending ne sait multiplier
  // le fond que par UN nombre (l'alpha) : on prend la moyenne des trois canaux.
  vec3 throughAir = transmittance(viewDepth);
  float veil = (1.0 - dot(throughAir, vec3(1.0 / 3.0))) * uAerialPerspective;

  // Blending « prémultiplié » : écran = notre couleur + fond × (1 - alpha).
  // La lumière de l'air s'ajoute, et le fond est atténué par le voile.
  gl_FragColor = vec4(color, veil);

  #include <colorspace_fragment>
}
