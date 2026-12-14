// Le relief de la planète, en GLSL : même recette que generation/elevation.ts.
// Inclus dans les shaders qui ont besoin de l'altitude (vertex et/ou fragment).

#include "./noise/simplex3d.glsl"

// Les réglages d'une couche de bruit fractal (fBm), regroupés dans une structure.
struct NoiseLayer {
  float strength; // hauteur max, en fraction du rayon
  float frequency; // taille des formes
  int octaves; // nombre de couches empilées
  float persistence; // amplitude × persistence à chaque octave
  float lacunarity; // fréquence × lacunarity à chaque octave
};

uniform NoiseLayer uContinents;
uniform float uSeaLevel;
uniform NoiseLayer uMountains;
uniform float uMaskBlend;

// La seed : un décalage dans l'espace du bruit. Une autre seed = on lit le bruit ailleurs = une autre planète.
uniform vec3 uSeedOffset;

// Décalage supplémentaire pour les montagnes, pour qu'elles ne soient pas calquées sur les continents.
const vec3 MOUNTAIN_OFFSET = vec3(31.7, 47.3, 13.9);

// En GLSL, une boucle doit avoir une limite connue à la compilation : on boucle jusqu'au maximum
// et on s'arrête (break) au nombre d'octaves demandé.
const int MAX_OCTAVES = 10;

// fBm : somme d'octaves de bruit, normalisée à peu près dans [-1, 1].
float fbm(vec3 direction, NoiseLayer layer, vec3 offset) {
  float sum = 0.0;
  float amplitude = 1.0;
  float frequency = layer.frequency;
  float maxSum = 0.0;

  for (int octave = 0; octave < MAX_OCTAVES; octave++) {
    if (octave >= layer.octaves) break;
    // On multiplie PUIS on décale : les coordonnées restent petites, donc précises en float.
    sum += snoise(direction * frequency + offset) * amplitude;
    maxSum += amplitude;
    amplitude *= layer.persistence;
    frequency *= layer.lacunarity;
  }

  return sum / maxSum;
}

// Ridged fBm : chaque octave passe par 1 - |bruit|, ce qui crée des crêtes. Résultat dans [0, 1].
float ridgedFbm(vec3 direction, NoiseLayer layer, vec3 offset) {
  float sum = 0.0;
  float amplitude = 1.0;
  float frequency = layer.frequency;
  float maxSum = 0.0;

  for (int octave = 0; octave < MAX_OCTAVES; octave++) {
    if (octave >= layer.octaves) break;
    float ridge = 1.0 - abs(snoise(direction * frequency + offset));
    sum += ridge * ridge * amplitude;
    maxSum += amplitude;
    amplitude *= layer.persistence;
    frequency *= layer.lacunarity;
  }

  return sum / maxSum;
}

// Altitude brute pour une direction de longueur 1 (fraction du rayon, négative sous la mer).
float getElevation(vec3 direction) {
  // 1. Continents
  float relativeToSea = fbm(direction, uContinents, uSeedOffset) - uSeaLevel;
  float continentHeight = relativeToSea * uContinents.strength;
  if (relativeToSea <= 0.0) return continentHeight;

  // 2. Masque : attention, en GLSL smoothstep(bord0, bord1, x) : la valeur vient en DERNIER.
  float mask = smoothstep(0.0, uMaskBlend, relativeToSea);

  // 3. Montagnes
  float ridges = ridgedFbm(direction, uMountains, uSeedOffset + MOUNTAIN_OFFSET);
  return continentHeight + ridges * uMountains.strength * mask;
}

// ── Normales par différences finies ──

// Petit pas (sur la sphère unité) pour mesurer la pente. Assez grand pour rester précis avec les float
// du GPU (≈ 7 chiffres), assez petit pour capter les détails des dernières octaves.
const float NORMAL_EPSILON = 3e-4;

// Le point du terrain dans une direction donnée, pour une planète de rayon 1 (océans plats).
vec3 surfacePoint(vec3 direction, float elevation) {
  return direction * (1.0 + max(elevation, 0.0));
}

// Normale du terrain (espace de l'objet) au point `direction`, dont l'altitude est déjà connue.
// On mesure le terrain un tout petit peu à côté dans deux directions tangentes : la normale est
// perpendiculaire aux deux pentes. Les tangentes ne dépendent que du point (pas de la face du cube) :
// aucune couture aux arêtes. Coût : 2 appels de plus à getElevation.
vec3 getTerrainNormal(vec3 direction, float elevation) {
  // Base tangente : on croise avec l'axe vertical, sauf près des pôles (presque parallèles).
  vec3 reference = abs(direction.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 tangentA = normalize(cross(reference, direction));
  vec3 tangentB = cross(direction, tangentA);

  vec3 directionA = normalize(direction + tangentA * NORMAL_EPSILON);
  vec3 directionB = normalize(direction + tangentB * NORMAL_EPSILON);

  vec3 center = surfacePoint(direction, elevation);
  vec3 slopeA = surfacePoint(directionA, getElevation(directionA)) - center;
  vec3 slopeB = surfacePoint(directionB, getElevation(directionB)) - center;

  // tangentA × tangentB = direction (vers l'extérieur), donc pente A × pente B aussi.
  return normalize(cross(slopeA, slopeB));
}
