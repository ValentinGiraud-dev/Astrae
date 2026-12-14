import { Color, MathUtils } from "three";
import { type NoiseFunction3D } from "simplex-noise";

/** Un palier de couleur : s'applique à toutes les altitudes jusqu'à `maxElevation` (incluse). */
export type ColorBand = {
  /** Altitude maximale du palier, en fraction du rayon (négative = sous la mer). */
  maxElevation: number;
  color: Color;
};

/** Réglages de la neige et des calottes polaires. */
export type SnowSettings = {
  color: Color;
  /** Altitude de la ligne de neige à l'équateur. Elle descend jusqu'au niveau de la mer aux pôles. */
  elevation: number;
  /** Latitude (en degrés) à partir de laquelle commence la calotte polaire, mer comprise (banquise). */
  polarLatitude: number;
  /** Largeur (en degrés) de la transition au bord de la calotte. */
  polarBlend: number;
  /** Irrégularité du bord de la calotte (en degrés) : 0 = cercle parfait. */
  polarNoise: number;
};

export type Palette = {
  /** Paliers d'altitude, triés du plus bas au plus haut ; le dernier couvre tout ce qui dépasse. */
  bands: readonly ColorBand[];
  /** Largeur d'une transition entre deux paliers, en fraction du rayon. */
  transitionWidth: number;
  snow: SnowSettings;
};

/**
 * Palette par défaut, style « peint » : couleurs saturées, turquoise près des côtes.
 *
 * `new Color("#…")` convertit la couleur hexadécimale (sRGB, celle des logiciels de dessin)
 * vers l'espace linéaire dans lequel three.js fait ses calculs de lumière.
 */
export const DEFAULT_PALETTE: Palette = {
  bands: [
    { maxElevation: -0.03, color: new Color("#1d4e89") }, // fond marin profond
    { maxElevation: 0, color: new Color("#2bb3c0") }, // fond marin côtier (turquoise)
    { maxElevation: 0.005, color: new Color("#f2d48f") }, // sable
    { maxElevation: 0.035, color: new Color("#5fb83a") }, // herbe
    { maxElevation: Infinity, color: new Color("#8a6f5a") }, // roche
  ],
  transitionWidth: 0.008,
  snow: {
    color: new Color("#eef6ff"),
    elevation: 0.065,
    polarLatitude: 70,
    polarBlend: 4,
    polarNoise: 6,
  },
};

/**
 * Couleur du terrain selon l'altitude seule.
 * Loin des limites : la couleur du palier. Près d'une limite : un mélange progressif des deux paliers voisins,
 * sur une zone de largeur `transitionWidth` centrée sur la limite.
 * Écrit le résultat dans `target` (pas de nouvel objet créé) et le renvoie.
 */
export function getColor(
  elevation: number,
  bands: readonly ColorBand[],
  target: Color,
  transitionWidth: number,
): Color {
  const last = bands.length - 1;

  // On parcourt les limites entre le palier k et le palier k + 1.
  for (let k = 0; k < last; k++) {
    const limit = bands[k].maxElevation;

    // Demi-largeur de la transition, limitée au tiers de chaque palier voisin : chaque palier garde
    // ainsi au moins un tiers de couleur pure, même un palier fin comme le sable.
    const lowerBandSize = k === 0 ? Infinity : limit - bands[k - 1].maxElevation;
    const upperBandSize = bands[k + 1].maxElevation - limit;
    const half = Math.min(transitionWidth / 2, lowerBandSize / 3, upperBandSize / 3);

    // Encore au-dessus de la zone de transition : la réponse est plus haut, on passe à la limite suivante.
    if (elevation > limit + half) continue;

    // En dessous de la zone : couleur pure du palier k.
    if (elevation < limit - half) return target.copy(bands[k].color);

    // Dans la zone : t va de 0 (bas de la zone) à 1 (haut), en douceur grâce au smoothstep.
    const t = MathUtils.smoothstep(elevation, limit - half, limit + half);
    return target.lerpColors(bands[k].color, bands[k + 1].color, t);
  }

  // Au-dessus de toutes les limites : couleur du dernier palier.
  return target.copy(bands[last].color);
}

// Décalage dans l'espace du bruit, pour que le bord des calottes ne copie pas le relief.
const POLAR_NOISE_OFFSET = 200;
const POLAR_NOISE_FREQUENCY = 5;

/**
 * Quantité de neige (0 = aucune, 1 = totalement blanc), selon l'altitude ET la latitude.
 * Comme sur Terre : il fait plus froid en altitude et vers les pôles.
 *
 * @param latitude latitude en degrés, de -90 (pôle sud) à 90 (pôle nord)
 * @param noiseValue valeur du bruit à cet endroit (entre -1 et 1), pour un bord irrégulier
 */
export function getSnowAmount(
  elevation: number,
  latitude: number,
  noiseValue: number,
  { snow, transitionWidth }: Palette,
): number {
  // La latitude « ressentie », perturbée par le bruit : le bord de la calotte n'est plus un cercle.
  const coldness = Math.abs(latitude) + noiseValue * snow.polarNoise;

  // 1. Calotte polaire : tout devient blanc au-delà de polarLatitude, océan compris (banquise).
  const polarCap = MathUtils.smoothstep(
    coldness,
    snow.polarLatitude - snow.polarBlend,
    snow.polarLatitude + snow.polarBlend,
  );

  // 2. Neige en altitude : la ligne de neige descend de `snow.elevation` (équateur) à 0 (bord de la calotte).
  // Le carré fait qu'elle reste haute longtemps, puis descend vite près des pôles.
  const towardPole = MathUtils.clamp(coldness / snow.polarLatitude, 0, 1);
  const snowLine = snow.elevation * (1 - towardPole * towardPole);
  const mountainSnow =
    elevation > 0
      ? MathUtils.smoothstep(
          elevation,
          snowLine - transitionWidth / 2,
          snowLine + transitionWidth / 2,
        )
      : 0; // pas de neige sur le fond marin (hors banquise)

  return Math.max(polarCap, mountainSnow);
}

/**
 * Calcule la couleur de chaque sommet à partir de sa position (pour la latitude) et de son altitude.
 * Renvoie [r0, g0, b0, r1, g1, b1, …] : 3 nombres par sommet, dans le même ordre que `elevations`.
 */
export function createVertexColors(
  positions: Float32Array,
  elevations: Float32Array,
  noise: NoiseFunction3D,
  palette: Palette = DEFAULT_PALETTE,
): Float32Array {
  const colors = new Float32Array(elevations.length * 3);
  const color = new Color(); // réutilisée pour chaque sommet

  for (let v = 0; v < elevations.length; v++) {
    const x = positions[v * 3];
    const y = positions[v * 3 + 1];
    const z = positions[v * 3 + 2];
    const length = Math.hypot(x, y, z);

    // La direction (x, y, z) / longueur est sur la sphère unité : son y est le sinus de la latitude.
    // L'axe des pôles est l'axe y de la planète (il s'incline avec elle).
    const latitude = MathUtils.radToDeg(Math.asin(y / length));
    const noiseValue = noise(
      (x / length) * POLAR_NOISE_FREQUENCY + POLAR_NOISE_OFFSET,
      (y / length) * POLAR_NOISE_FREQUENCY + POLAR_NOISE_OFFSET,
      (z / length) * POLAR_NOISE_FREQUENCY + POLAR_NOISE_OFFSET,
    );

    getColor(elevations[v], palette.bands, color, palette.transitionWidth);
    const snowAmount = getSnowAmount(elevations[v], latitude, noiseValue, palette);
    if (snowAmount > 0) color.lerp(palette.snow.color, snowAmount);

    colors[v * 3] = color.r;
    colors[v * 3 + 1] = color.g;
    colors[v * 3 + 2] = color.b;
  }

  return colors;
}
