import { useEffect, useMemo, useRef } from "react";
import { Color, type ShaderMaterial, Vector3 } from "three";
import vertexShader from "../shaders/planet.vert";
import fragmentShader from "../shaders/planet.frag";
import { createSeedOffset } from "../generation/noise";
import { type TerrainSettings } from "../generation/elevation";
import { type Palette } from "../generation/colors";
import { type LightingSettings } from "../ui/useLightingControls";
import { SUN_POSITION } from "./lighting";

type PlanetShaderMaterialProps = {
  seed: number;
  /** Rayon de la planète au niveau de la mer. */
  radius: number;
  terrain: TerrainSettings;
  palette: Palette;
  lighting: LightingSettings;
  water: { color: string; opacity: number };
  wireframe?: boolean;
};

/** Valeurs de départ d'une structure NoiseLayer (remplacées dès le montage). */
const emptyLayer = () => ({
  strength: 0,
  frequency: 1,
  octaves: 1,
  persistence: 0.5,
  lacunarity: 2,
});

/** Nombre de paliers de couleur attendu par le shader (BAND_COUNT dans palette.glsl). */
const BAND_COUNT = 5;

/** Le matériau de la planète calculé par NOS shaders (GPU), au lieu de ceux de three.js. */
function PlanetShaderMaterial({
  seed,
  radius,
  terrain,
  palette,
  lighting,
  water,
  wireframe = false,
}: PlanetShaderMaterialProps) {
  const material = useRef<ShaderMaterial>(null);

  // Les uniforms de DÉPART, créés une seule fois. Attention : le matériau en garde une COPIE
  // (les nombres sont copiés). Pour les modifier ensuite, il faut passer par le matériau lui-même.
  const initialUniforms = useMemo(
    () => ({
      // Le soleil est très loin : sa direction est la même partout, c'est celle de sa position.
      uSunDirection: { value: new Vector3(...SUN_POSITION).normalize() },
      uSeedOffset: { value: new Vector3() },
      uRadius: { value: 1 },
      // Une structure GLSL se remplit avec un objet JS qui a les mêmes noms de champs.
      uContinents: { value: emptyLayer() },
      uSeaLevel: { value: 0 },
      uMountains: { value: emptyLayer() },
      uMaskBlend: { value: 0 },
      // Les tableaux GLSL (vec3 x[5], float y[4]) se remplissent avec des tableaux JS de même taille.
      uBandColors: { value: Array.from({ length: BAND_COUNT }, () => new Color()) },
      uBandLimits: { value: new Array<number>(BAND_COUNT - 1).fill(0) },
      uTransitionWidth: { value: 0 },
      uWaterColor: { value: new Color() },
      uWaterOpacity: { value: 0 },
      uLighting: {
        value: {
          sunColor: new Color(),
          sunIntensity: 1,
          wrap: 0,
          shadowColor: new Color(),
          rimColor: new Color(),
          rimStrength: 0,
          rimPower: 1,
          waterSpecular: 0,
          waterShininess: 1,
        },
      },
      uSnow: {
        value: {
          color: new Color(),
          elevation: 0,
          polarLatitude: 90,
          polarBlend: 0,
          polarNoise: 0,
        },
      },
    }),
    [],
  );

  // Quand la seed ou un réglage change (leva), on écrit les nouvelles valeurs dans les uniforms
  // du matériau. Le GPU les reçoit à l'image suivante : rien n'est recalculé côté CPU,
  // et le shader n'est pas recompilé.
  useEffect(() => {
    if (!material.current) return;
    const uniforms = material.current.uniforms;
    uniforms.uSeedOffset.value.set(...createSeedOffset(seed));
    uniforms.uRadius.value = radius;
    Object.assign(uniforms.uContinents.value, terrain.continents);
    uniforms.uSeaLevel.value = terrain.continents.seaLevel;
    Object.assign(uniforms.uMountains.value, terrain.mountains);
    uniforms.uMaskBlend.value = terrain.mountains.maskBlend;
  }, [seed, radius, terrain]);

  // Même principe pour les couleurs : un effet à part, déclenché seulement par la palette.
  useEffect(() => {
    if (!material.current) return;
    if (palette.bands.length !== BAND_COUNT) {
      throw new Error(
        `Le shader attend ${BAND_COUNT} paliers de couleur (reçu : ${palette.bands.length})`,
      );
    }
    const uniforms = material.current.uniforms;
    palette.bands.forEach((band, k) => {
      uniforms.uBandColors.value[k].copy(band.color); // Color déjà en linéaire : rien à convertir
      if (k < BAND_COUNT - 1) uniforms.uBandLimits.value[k] = band.maxElevation;
    });
    uniforms.uTransitionWidth.value = palette.transitionWidth;
    const { color, ...snow } = palette.snow;
    uniforms.uSnow.value.color.copy(color);
    Object.assign(uniforms.uSnow.value, snow);
  }, [palette]);

  // L'éclairage et l'eau : encore un effet à part, avec la même méthode.
  useEffect(() => {
    if (!material.current) return;
    const uniforms = material.current.uniforms;
    const { sunColor, shadowColor, rimColor, ...numbers } = lighting;
    const target = uniforms.uLighting.value;
    target.sunColor.copy(sunColor);
    target.shadowColor.copy(shadowColor);
    target.rimColor.copy(rimColor);
    Object.assign(target, numbers);
    uniforms.uWaterColor.value.set(water.color); // set("#…") convertit en linéaire
    uniforms.uWaterOpacity.value = water.opacity;
  }, [lighting, water]);

  return (
    <shaderMaterial
      ref={material}
      vertexShader={vertexShader}
      fragmentShader={fragmentShader}
      uniforms={initialUniforms}
      wireframe={wireframe}
    />
  );
}

export default PlanetShaderMaterial;
