import { createNoise3D, type NoiseFunction3D } from "simplex-noise";
import { createRng } from "./seed";

export function createNoise(seed: number): NoiseFunction3D {
  const rng = createRng(seed); // fonction () => nombre entre 0 et 1
  return createNoise3D(rng); // table mélangée une seule fois
}
