import { Color, MathUtils } from "three";

/** Générateur pseudo-aléatoire : chaque appel renvoie un nombre dans [0, 1[. */
export type Rng = () => number;

/**
 * mulberry32 : générateur 32 bits, très court et rapide.
 * L'état interne avance à chaque appel : même seed => même suite de nombres.
 */
function mulberry32(seed: number): Rng {
  let state = seed | 0;
  return function () {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(seed = 0): Rng {
  return mulberry32(seed);
}

/** Tire un nombre dans [min, max[. */
function randomInRange(rng: Rng, min: number, max: number) {
  return MathUtils.lerp(min, max, rng());
}

const MIN_RADIUS = 1;
const MAX_RADIUS = 4;

export type PlanetParams = {
  radius: number;
  color: Color;
};

/**
 * Tous les paramètres d'une planète, tirés d'un SEUL générateur, dans un ordre fixe.
 * Ajouter un paramètre plus tard = ajouter un tirage à la fin, pour ne pas changer les planètes existantes.
 */
export function generatePlanet(seed: number): PlanetParams {
  const rng = createRng(seed);
  const radius = randomInRange(rng, MIN_RADIUS, MAX_RADIUS);
  const color = new Color(rng(), rng(), rng());
  return { radius, color };
}
