import { useEffect, useMemo, useRef } from "react";
import {
  BackSide,
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  type ShaderMaterial,
  Vector3,
} from "three";
import vertexShader from "../shaders/atmosphere.vert";
import fragmentShader from "../shaders/atmosphere.frag";
import { useAtmosphereControls } from "../ui/useAtmosphereControls";
import { SUN_POSITION } from "./lighting";

/** Longueur d'onde de référence (nm) : son coefficient de Rayleigh vaut 1. */
const REFERENCE_WAVELENGTH = 440;

/** Rayleigh : la diffusion varie comme 1/λ⁴. Le bleu (440 nm) est diffusé ~5,7 fois plus que le rouge (680 nm). */
function rayleighFactor(wavelength: number) {
  return (REFERENCE_WAVELENGTH / wavelength) ** 4;
}

type AtmosphereProps = {
  /** Rayon de la planète au niveau de la mer : la coquille le suit. */
  radius: number;
};

/** Une coquille transparente autour de la planète, dessinée par nos shaders. */
function Atmosphere({ radius }: AtmosphereProps) {
  const material = useRef<ShaderMaterial>(null);
  const settings = useAtmosphereControls();

  // Les uniforms de départ, créés une seule fois (le matériau en garde une copie, voir PlanetShaderMaterial).
  const initialUniforms = useMemo(
    () => ({
      // Le même soleil que la planète : très loin, donc une direction unique.
      uSunDirection: { value: new Vector3(...SUN_POSITION).normalize() },
      uSunIntensity: { value: 0 },
      uSaturation: { value: 1 },
      uExposure: { value: 1 },
      uAerialPerspective: { value: 0 },
      uPlanetRadius: { value: 1 },
      uAtmosphereRadius: { value: 1 },
      uRayleighScattering: { value: new Vector3() },
      uRayleighScaleHeight: { value: 1 },
      uMieScattering: { value: 0 },
      uMieScaleHeight: { value: 1 },
      uMieAnisotropy: { value: 0 },
      uViewSteps: { value: 1 },
      uLightSteps: { value: 1 },
    }),
    [],
  );

  useEffect(() => {
    if (!material.current) return;
    const { uniforms } = material.current;
    const s = settings;
    // Le groupe de la planète n'est pas agrandi : ces distances sont aussi celles du monde.
    // Densités et hauteurs sont rapportées à l'épaisseur de l'air : le même réglage donne
    // le même ciel, quelle que soit la taille de la planète.
    const thickness = radius * (s.scale - 1);

    uniforms.uSunIntensity.value = s.sunIntensity;
    uniforms.uSaturation.value = s.saturation;
    uniforms.uExposure.value = s.exposure;
    uniforms.uAerialPerspective.value = s.aerialPerspective;
    uniforms.uPlanetRadius.value = radius;
    uniforms.uAtmosphereRadius.value = radius * s.scale;

    // Un coefficient PAR CANAL (rouge, vert, bleu) : c'est là que naît la couleur du ciel.
    uniforms.uRayleighScattering.value
      .set(
        rayleighFactor(s.wavelengthRed),
        rayleighFactor(s.wavelengthGreen),
        rayleighFactor(s.wavelengthBlue),
      )
      .multiplyScalar(s.rayleighDensity / thickness);
    uniforms.uRayleighScaleHeight.value = s.rayleighScaleHeight * thickness;

    // Mie : un seul coefficient, le même pour les trois canaux (gris).
    uniforms.uMieScattering.value = s.mieDensity / thickness;
    uniforms.uMieScaleHeight.value = s.mieScaleHeight * thickness;
    uniforms.uMieAnisotropy.value = s.mieAnisotropy;

    uniforms.uViewSteps.value = s.viewSteps;
    uniforms.uLightSteps.value = s.lightSteps;
  }, [radius, settings]);

  return (
    // Une sphère de rayon 1, agrandie par `scale` : changer le rayon ne recrée pas la géométrie.
    <mesh scale={radius * settings.scale}>
      <sphereGeometry args={[1, 64, 32]} />
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={initialUniforms}
        // BackSide : on ne dessine que l'INTÉRIEUR de la coquille (les faces qui nous tournent le dos).
        side={BackSide}
        transparent
        // Blending « prémultiplié » : écran = couleur de l'air × 1 + fond × (1 - alpha).
        // La lumière de l'air s'AJOUTE (comme l'additif d'avant) et l'alpha VOILE le fond :
        // c'est la perspective aérienne. three.js n'a pas de nom pour ce réglage, on le décrit.
        blending={CustomBlending}
        blendSrc={OneFactor}
        blendDst={OneMinusSrcAlphaFactor}
        // La coquille n'écrit pas sa profondeur : elle ne bloque rien de ce qui est dessiné après.
        depthWrite={false}
        // Et elle ne la lit pas non plus : la moitié du fond de la coquille est DERRIÈRE la planète,
        // le test de profondeur la cacherait. Or c'est elle qui donne l'air AU-DESSUS du sol.
        // C'est le shader qui arrête le rayon au sol (intersection avec la planète).
        depthTest={false}
      />
    </mesh>
  );
}

export default Atmosphere;
