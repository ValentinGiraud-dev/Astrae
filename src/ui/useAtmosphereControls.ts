import { folder, useControls } from "leva";

/** Réglages leva de l'atmosphère (étape 6). Les distances sont en fraction de l'épaisseur de l'air. */
export function useAtmosphereControls() {
  return useControls("Atmosphère", {
    // Rayon de la coquille, en multiple du rayon de la planète (1.1 = 10 % plus grande).
    scale: { value: 1.1, min: 1.01, max: 1.5, step: 0.01 },
    // Puissance du soleil vue par l'air.
    sunIntensity: { value: 7, min: 0, max: 60, step: 0.5 },
    Style: folder({
      // Exposition douce : plus haut = halo plus lumineux, sans jamais brûler au blanc.
      exposure: { value: 1.5, min: 0.1, max: 5, step: 0.05 },
      // 1 = couleurs physiques, plus haut = plus vives (style « peint »).
      saturation: { value: 1.6, min: 0, max: 3, step: 0.05 },
      // Voile de l'air sur le sol : 0 = aucun, 1 = physique.
      aerialPerspective: { value: 1, min: 0, max: 1, step: 0.05 },
    }),
    Rayleigh: folder({
      // Les molécules d'air (azote, oxygène) : minuscules, elles diffusent surtout le bleu.
      rayleighDensity: { value: 2, min: 0, max: 10, step: 0.05 },
      rayleighScaleHeight: { value: 0.25, min: 0.02, max: 1, step: 0.01 },
      // Longueurs d'onde (nm) représentant le rouge, le vert et le bleu de l'écran.
      wavelengthRed: { value: 680, min: 380, max: 780, step: 1 },
      wavelengthGreen: { value: 550, min: 380, max: 780, step: 1 },
      wavelengthBlue: { value: 440, min: 380, max: 780, step: 1 },
    }),
    Mie: folder({
      // Les poussières, gouttelettes, pollens : plus gros, ils diffusent toutes les couleurs pareil.
      mieDensity: { value: 0.15, min: 0, max: 5, step: 0.05 },
      // Plus petite que pour Rayleigh : ces particules restent près du sol.
      mieScaleHeight: { value: 0.08, min: 0.01, max: 1, step: 0.01 },
      // Anisotropie : 0 = dans toutes les directions, vers 1 = surtout vers l'avant (halo autour du soleil).
      mieAnisotropy: { value: 0.76, min: 0, max: 0.99, step: 0.01 },
    }),
    Qualité: folder({
      viewSteps: { value: 10, min: 1, max: 32, step: 1 },
      lightSteps: { value: 4, min: 1, max: 16, step: 1 },
    }),
  });
}
