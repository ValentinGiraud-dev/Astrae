// Les couleurs de la planète, en GLSL : même recette que generation/colors.ts.
// À inclure APRÈS terrain.glsl (on réutilise son bruit snoise et sa seed uSeedOffset).

// La palette par défaut a 5 paliers : fond marin profond, fond marin côtier, sable, herbe, roche.
const int BAND_COUNT = 5;

uniform vec3 uBandColors[BAND_COUNT]; // la couleur de chaque palier (espace linéaire)
uniform float uBandLimits[BAND_COUNT - 1]; // altitude max de chaque palier (le dernier n'a pas de limite)
uniform float uTransitionWidth; // largeur des transitions entre paliers

struct SnowSettings {
  vec3 color;
  float elevation; // ligne de neige à l'équateur
  float polarLatitude; // début de la calotte, en degrés
  float polarBlend; // largeur du bord de la calotte, en degrés
  float polarNoise; // irrégularité du bord, en degrés
};
uniform SnowSettings uSnow;

const float NO_LIMIT = 1e9; // « infini » pour le premier et le dernier palier
const vec3 POLAR_NOISE_OFFSET = vec3(71.3, 19.1, 53.7);
const float POLAR_NOISE_FREQUENCY = 5.0;

// Couleur selon l'altitude seule, avec des transitions douces entre paliers voisins.
vec3 getBandColor(float elevation) {
  for (int k = 0; k < BAND_COUNT - 1; k++) {
    float limit = uBandLimits[k];

    // Demi-largeur de la transition, limitée au tiers des paliers voisins (comme en TypeScript).
    float lowerBandSize = k == 0 ? NO_LIMIT : limit - uBandLimits[k - 1];
    float upperBandSize = k == BAND_COUNT - 2 ? NO_LIMIT : uBandLimits[k + 1] - limit;
    float halfWidth = min(uTransitionWidth * 0.5, min(lowerBandSize, upperBandSize) / 3.0);
    // smoothstep(a, a, x) n'est pas défini en GLSL : on garde une largeur minuscule mais non nulle.
    halfWidth = max(halfWidth, 1e-6);

    if (elevation > limit + halfWidth) continue;
    if (elevation < limit - halfWidth) return uBandColors[k];

    float t = smoothstep(limit - halfWidth, limit + halfWidth, elevation);
    return mix(uBandColors[k], uBandColors[k + 1], t);
  }
  return uBandColors[BAND_COUNT - 1];
}

// Quantité de neige (0 à 1) selon l'altitude ET la latitude : il fait froid en haut et vers les pôles.
float getSnowAmount(float elevation, vec3 direction) {
  // y de la direction (sphère unité) = sinus de la latitude.
  float latitude = degrees(asin(clamp(direction.y, -1.0, 1.0)));
  float noiseValue = snoise(direction * POLAR_NOISE_FREQUENCY + uSeedOffset + POLAR_NOISE_OFFSET);
  float coldness = abs(latitude) + noiseValue * uSnow.polarNoise;

  // 1. Calotte polaire (océan compris : la banquise).
  float polarCap = smoothstep(
    uSnow.polarLatitude - uSnow.polarBlend,
    uSnow.polarLatitude + uSnow.polarBlend + 1e-6,
    coldness
  );

  // 2. Neige en altitude : la ligne de neige descend vers les pôles.
  float towardPole = clamp(coldness / uSnow.polarLatitude, 0.0, 1.0);
  float snowLine = uSnow.elevation * (1.0 - towardPole * towardPole);
  float halfWidth = max(uTransitionWidth * 0.5, 1e-6);
  float mountainSnow =
    elevation > 0.0
      ? smoothstep(snowLine - halfWidth, snowLine + halfWidth, elevation)
      : 0.0;

  return max(polarCap, mountainSnow);
}

// Couleur finale du terrain à cet endroit.
vec3 getTerrainColor(float elevation, vec3 direction) {
  vec3 color = getBandColor(elevation);
  return mix(color, uSnow.color, getSnowAmount(elevation, direction));
}
