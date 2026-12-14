import { useControls } from "leva";
import { useMemo } from "react";
import { Color } from "three";

/** Réglages de l'éclairage stylisé (mode GPU), prêts à envoyer au shader. */
export type LightingSettings = {
  sunColor: Color;
  sunIntensity: number;
  /** 0 = Lambert classique (terminateur net) ; vers 1 = la lumière « déborde » sur la face nuit. */
  wrap: number;
  /** Couleur des zones à l'ombre, au lieu du noir. */
  shadowColor: Color;
  rimColor: Color;
  rimStrength: number;
  /** Plus c'est haut, plus le liseré est fin. */
  rimPower: number;
  waterSpecular: number;
  /** Plus c'est haut, plus le reflet du soleil sur l'eau est petit et net. */
  waterShininess: number;
};

/** Réglages leva de l'éclairage stylisé, recréés seulement quand un réglage change. */
export function useLightingControls(): LightingSettings {
  const values = useControls("Éclairage (GPU)", {
    sunColor: "#fff1d6",
    sunIntensity: { value: 1.3, min: 0, max: 3, step: 0.05 },
    wrap: { value: 0.35, min: 0, max: 1, step: 0.01 },
    shadowColor: "#2a2a66",
    rimColor: "#8fd3ff",
    rimStrength: { value: 0.7, min: 0, max: 2, step: 0.05 },
    rimPower: { value: 3, min: 0.5, max: 8, step: 0.1 },
    waterSpecular: { value: 0.8, min: 0, max: 2, step: 0.05 },
    waterShininess: { value: 80, min: 4, max: 400, step: 1 },
  });

  return useMemo(
    () => ({
      ...values,
      // new Color("#…") : conversion sRGB -> linéaire, l'espace des calculs de lumière.
      sunColor: new Color(values.sunColor),
      shadowColor: new Color(values.shadowColor),
      rimColor: new Color(values.rimColor),
    }),
    [values],
  );
}
