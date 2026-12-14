import { createNoise3D, type NoiseFunction3D } from "simplex-noise";
import { createRng } from "./seed";

export function createNoise(seed: number): NoiseFunction3D {
  const rng = createRng(seed); // fonction () => nombre entre 0 et 1
  return createNoise3D(rng); // table mélangée une seule fois
}

/** Taille de la zone où l'on choisit le décalage : assez grande pour varier, assez petite pour rester précis en GPU. */
const SEED_OFFSET_RANGE = 100;

/**
 * La seed, version GPU : un décalage (x, y, z) dans l'espace du bruit.
 * Le bruit GLSL est le même pour tout le monde ; c'est l'endroit où on le lit qui change avec la seed.
 */
export function createSeedOffset(seed: number): [number, number, number] {
  const rng = createRng(seed);
  return [rng() * SEED_OFFSET_RANGE, rng() * SEED_OFFSET_RANGE, rng() * SEED_OFFSET_RANGE];
}
