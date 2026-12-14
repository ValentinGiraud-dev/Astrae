// FRAGMENT SHADER : exécuté une fois PAR PIXEL couvert par la planète, tous en parallèle.
// Son travail : donner la couleur finale de ce pixel (gl_FragColor).

#include "./terrain.glsl"
#include "./palette.glsl"

// Objet -> monde. three.js la fournit au vertex shader ; on la déclare aussi ici pour s'en servir.
uniform mat4 modelMatrix;
// three.js fournit aussi `cameraPosition` (position de la caméra dans le monde) à tous les shaders.

uniform vec3 uSunDirection; // direction VERS le soleil, de longueur 1, dans l'espace du monde

// L'eau, dessinée directement ici (plus de sphère d'eau séparée en mode GPU).
uniform vec3 uWaterColor;
uniform float uWaterOpacity;

// Les réglages de l'éclairage stylisé (voir ui/useLightingControls.ts).
struct Lighting {
  vec3 sunColor;
  float sunIntensity;
  float wrap;
  vec3 shadowColor;
  vec3 rimColor;
  float rimStrength;
  float rimPower;
  float waterSpecular;
  float waterShininess;
};
uniform Lighting uLighting;

varying vec3 vDirection;
varying vec3 vWorldPosition;

// Profondeur à partir de laquelle l'eau atteint son opacité maximale (fraction du rayon).
const float WATER_FULL_DEPTH = 0.03;

void main() {
  vec3 direction = normalize(vDirection);

  // ── 1. Ce qu'il y a à cet endroit : altitude, couleur du sol, normale du relief ──
  float elevation = getElevation(direction);
  vec3 albedo = getTerrainColor(elevation, direction);
  vec3 normal = normalize(mat3(modelMatrix) * getTerrainNormal(direction, elevation));

  // Directions utiles, toutes dans l'espace du monde.
  vec3 sphereNormal = normalize(mat3(modelMatrix) * direction); // la sphère lisse, sans relief
  vec3 toCamera = normalize(cameraPosition - vWorldPosition);
  vec3 toSun = uSunDirection;

  // ── 2. L'eau : on recouvre le fond marin, plus opaque quand c'est profond ──
  bool underwater = elevation < 0.0;
  if (underwater) {
    float depth = smoothstep(0.0, WATER_FULL_DEPTH, -elevation);
    albedo = mix(albedo, uWaterColor, uWaterOpacity * mix(0.6, 1.0, depth));
  }

  // ── 3. La lumière diffuse : Lambert, puis « wrap » ──
  // Lambert : dot(normale, soleil) = 1 face au soleil, 0 de profil, < 0 dans le dos.
  // Wrap : on décale et on recompresse, pour que la lumière « déborde » un peu sur la nuit.
  // Avec wrap = 0, on retrouve exactement Lambert ; plus wrap monte, plus le terminateur est doux.
  float wrapped = (dot(normal, toSun) + uLighting.wrap) / (1.0 + uLighting.wrap);
  float diffuse = clamp(wrapped, 0.0, 1.0);

  // ── 4. Ombres colorées ──
  // Au lieu de multiplier par la lumière (0 = noir), on passe de la couleur d'ombre (bleu-violet)
  // à la couleur du soleil. C'est le grand secret des rendus « peints » : l'ombre a une couleur.
  vec3 light = mix(uLighting.shadowColor, uLighting.sunColor * uLighting.sunIntensity, diffuse);
  vec3 color = albedo * light;

  // ── 5. Le reflet du soleil sur l'eau (Blinn-Phong) ──
  // « halfway » : la direction pile entre le soleil et la caméra. Plus la surface lui fait face,
  // plus on voit le soleil se refléter. L'eau est lisse : on utilise la normale de la sphère.
  if (underwater) {
    vec3 halfway = normalize(toSun + toCamera);
    float specular = pow(max(dot(sphereNormal, halfway), 0.0), uLighting.waterShininess);
    color +=
      uLighting.sunColor * specular * uLighting.waterSpecular * step(0.0, dot(sphereNormal, toSun));
  }

  // ── 6. Le liseré (rim light) ──
  // Sur les bords de la planète, on voit la surface « de profil » : dot(normale, caméra) proche de 0.
  // 1 - ce dot est donc grand sur les bords ; la puissance le resserre en un fin liseré.
  // Plus fort côté jour : c'est la lumière du soleil qui traverse l'atmosphère (en attendant l'étape 6).
  float rim = pow(1.0 - max(dot(sphereNormal, toCamera), 0.0), uLighting.rimPower);
  float dayside = smoothstep(-0.3, 0.4, dot(sphereNormal, toSun));
  color += uLighting.rimColor * rim * uLighting.rimStrength * mix(0.15, 1.0, dayside);

  gl_FragColor = vec4(color, 1.0);

  // Tous les calculs sont en linéaire : conversion vers sRGB pour l'écran.
  #include <colorspace_fragment>
}
