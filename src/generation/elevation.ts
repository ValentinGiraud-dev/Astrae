import { MathUtils } from "three";
import { type NoiseFunction3D } from "simplex-noise";

/** Réglages d'une couche de bruit fractal (fBm). */
export type NoiseLayer = {
  /** Hauteur maximale de la couche, en fraction du rayon (0.1 = 10 % du rayon). */
  strength: number;
  /** Taille des formes : basse = grandes formes, haute = petits détails. */
  frequency: number;
  /** Nombre de couches de bruit empilées. */
  octaves: number;
  /** Multiplicateur d'amplitude d'une octave à la suivante (≈ 0.5 : chaque octave compte moitié moins). */
  persistence: number;
  /** Multiplicateur de fréquence d'une octave à la suivante (≈ 2 : des détails deux fois plus fins). */
  lacunarity: number;
};

export type TerrainSettings = {
  continents: NoiseLayer & {
    /** Seuil du bruit des continents : en dessous, c'est l'océan (plat). Plus haut = moins de terres. */
    seaLevel: number;
  };
  mountains: NoiseLayer & {
    /** Largeur de la transition côte -> montagnes : les montagnes apparaissent progressivement en s'éloignant de la côte. */
    maskBlend: number;
  };
};

// Décalage dans l'espace du bruit pour la couche montagnes : sans lui, elle serait calquée sur les continents.
const MOUNTAIN_OFFSET = 100;

/**
 * fBm (fractal Brownian motion) : somme de plusieurs octaves de bruit.
 * Résultat normalisé, à peu près dans [-1, 1].
 */
function fbm(noise: NoiseFunction3D, x: number, y: number, z: number, layer: NoiseLayer): number {
  let sum = 0;
  let amplitude = 1;
  let frequency = layer.frequency;
  let maxSum = 0; // somme des amplitudes, pour ramener le résultat dans [-1, 1]

  for (let octave = 0; octave < layer.octaves; octave++) {
    sum += noise(x * frequency, y * frequency, z * frequency) * amplitude;
    maxSum += amplitude;
    amplitude *= layer.persistence;
    frequency *= layer.lacunarity;
  }

  return sum / maxSum;
}

/**
 * Ridged fBm : même principe, mais chaque octave passe par 1 - |bruit|.
 * Là où le bruit passe par 0, on obtient une crête pointue. Résultat dans [0, 1].
 */
function ridgedFbm(
  noise: NoiseFunction3D,
  x: number,
  y: number,
  z: number,
  layer: NoiseLayer,
): number {
  let sum = 0;
  let amplitude = 1;
  let frequency = layer.frequency;
  let maxSum = 0;

  for (let octave = 0; octave < layer.octaves; octave++) {
    const ridge = 1 - Math.abs(noise(x * frequency, y * frequency, z * frequency));
    sum += ridge * ridge * amplitude; // au carré : crêtes plus fines, vallées plus larges
    maxSum += amplitude;
    amplitude *= layer.persistence;
    frequency *= layer.lacunarity;
  }

  return sum / maxSum;
}

/**
 * Altitude du terrain au point (x, y, z) de la sphère UNITÉ (direction normalisée).
 * En fraction du rayon : 0 = niveau de la mer, 0.05 = 5 % au-dessus, -0.03 = 3 % sous la mer.
 *
 * C'est l'altitude « brute » : elle est négative sous la mer, ce qui donne la profondeur de l'océan
 * (utile pour la couleur). Pour la FORME de la planète, createCubeSphere la coupe à 0 : océans plats.
 */
export function getElevation(
  x: number,
  y: number,
  z: number,
  noise: NoiseFunction3D,
  { continents, mountains }: TerrainSettings,
): number {
  // 1. Continents : fBm basse fréquence. Sous le niveau de la mer, la valeur est négative.
  const continent = fbm(noise, x, y, z, continents);
  const relativeToSea = continent - continents.seaLevel;
  const continentHeight = relativeToSea * continents.strength;

  // Sous la mer : pas de montagnes, on renvoie directement la profondeur.
  if (relativeToSea <= 0) return continentHeight;

  // 2. Masque : 0 sur la côte, monte jusqu'à 1 en s'éloignant de la côte.
  const mask = MathUtils.smoothstep(relativeToSea, 0, mountains.maskBlend);

  // 3. Montagnes : ridged fBm, uniquement là où le masque le permet.
  const ridges = ridgedFbm(
    noise,
    x + MOUNTAIN_OFFSET,
    y + MOUNTAIN_OFFSET,
    z + MOUNTAIN_OFFSET,
    mountains,
  );
  return continentHeight + ridges * mountains.strength * mask;
}
