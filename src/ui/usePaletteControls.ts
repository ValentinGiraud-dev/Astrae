import { useControls } from "leva";
import { useMemo } from "react";
import { Color } from "three";
import { DEFAULT_PALETTE, type Palette } from "../generation/colors";

/** Couleur par défaut d'un palier, au format "#rrggbb" attendu par leva. */
const hex = (index: number) => `#${DEFAULT_PALETTE.bands[index].color.getHexString()}`;

/**
 * Réglages leva des couleurs de la planète (paliers, neige, pôles) et de l'océan.
 * Renvoie la palette prête à l'emploi, recréée seulement quand un réglage change.
 */
export function usePaletteControls() {
  const bands = useControls("Couleurs", {
    deepSeaColor: hex(0),
    coastSeaColor: hex(1),
    sandColor: hex(2),
    grassColor: hex(3),
    rockColor: hex(4),
    // Les limites entre paliers. La limite fond marin / sable reste le niveau de la mer (0).
    deepSeaLimit: { value: DEFAULT_PALETTE.bands[0].maxElevation, min: -0.1, max: 0, step: 0.001 },
    sandLimit: { value: DEFAULT_PALETTE.bands[2].maxElevation, min: 0, max: 0.05, step: 0.001 },
    grassLimit: { value: DEFAULT_PALETTE.bands[3].maxElevation, min: 0, max: 0.15, step: 0.001 },
    transitionWidth: { value: DEFAULT_PALETTE.transitionWidth, min: 0, max: 0.05, step: 0.001 },
  });

  const snow = useControls("Neige et pôles", {
    snowColor: `#${DEFAULT_PALETTE.snow.color.getHexString()}`,
    snowElevation: { value: DEFAULT_PALETTE.snow.elevation, min: 0, max: 0.2, step: 0.001 },
    polarLatitude: { value: DEFAULT_PALETTE.snow.polarLatitude, min: 0, max: 90, step: 1 },
    polarBlend: { value: DEFAULT_PALETTE.snow.polarBlend, min: 0, max: 20, step: 0.5 },
    polarNoise: { value: DEFAULT_PALETTE.snow.polarNoise, min: 0, max: 20, step: 0.5 },
  });

  const ocean = useControls("Océan", {
    waterColor: "#1aa6c9",
    opacity: { value: 0.55, min: 0, max: 1, step: 0.01 },
  });

  const palette = useMemo<Palette>(
    () => ({
      bands: [
        { maxElevation: bands.deepSeaLimit, color: new Color(bands.deepSeaColor) },
        { maxElevation: 0, color: new Color(bands.coastSeaColor) },
        { maxElevation: bands.sandLimit, color: new Color(bands.sandColor) },
        // Math.max : la limite de l'herbe ne peut pas passer sous celle du sable.
        {
          maxElevation: Math.max(bands.grassLimit, bands.sandLimit),
          color: new Color(bands.grassColor),
        },
        { maxElevation: Infinity, color: new Color(bands.rockColor) },
      ],
      transitionWidth: bands.transitionWidth,
      snow: {
        color: new Color(snow.snowColor),
        elevation: snow.snowElevation,
        polarLatitude: snow.polarLatitude,
        polarBlend: snow.polarBlend,
        polarNoise: snow.polarNoise,
      },
    }),
    [bands, snow],
  );

  return { palette, ocean };
}
