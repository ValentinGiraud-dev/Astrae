import { useControls } from "leva";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, MathUtils } from "three";
import { generatePlanet } from "../generation/seed";
import { createNoise } from "../generation/noise";
import { getElevation } from "../generation/elevation";
import { createCubeSphere } from "../generation/sphere";
import { createVertexColors } from "../generation/colors";
import { usePaletteControls } from "../ui/usePaletteControls";
import { useLightingControls } from "../ui/useLightingControls";
import { createCubeSphereGeometry, setVertexColors } from "./cubeSphereGeometry";
import Ocean from "./Ocean";
import Atmosphere from "./Atmosphere";
import PlanetShaderMaterial from "./PlanetShaderMaterial";

const MIN_SEGMENTS = 8;
const MAX_SEGMENTS = 128;
const MIN_RESOLUTION = 2;
const MAX_RESOLUTION = 256;
/** Inclinaison de l'axe de rotation de la Terre. */
const AXIAL_TILT = MathUtils.degToRad(23.4);

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Les réglages communs à une couche de bruit fractal, pour leva. */
function noiseLayerControls(defaults: {
  strength: number;
  frequency: number;
  octaves: number;
  persistence: number;
  lacunarity: number;
}) {
  return {
    strength: { value: defaults.strength, min: 0, max: 0.3, step: 0.005 },
    frequency: { value: defaults.frequency, min: 0.1, max: 10, step: 0.1 },
    octaves: { value: defaults.octaves, min: 1, max: 10, step: 1 },
    persistence: { value: defaults.persistence, min: 0, max: 1, step: 0.05 },
    lacunarity: { value: defaults.lacunarity, min: 1, max: 4, step: 0.1 },
  };
}

type SphereType = "cube" | "uv";
type Renderer = "cpu" | "gpu";

type PlanetProps = {
  segments?: number;
  resolution?: number;
  seed?: number;
};

function Planet({ segments = 32, resolution = 128, seed = 0 }: PlanetProps) {
  // Le groupe contient le terrain et l'océan : ils tournent ensemble.
  const planetGroup = useRef<Group>(null);

  const {
    wireframe,
    sphereType,
    renderer,
    resolution: currentResolution,
    segmentCount,
    seed: currentSeed,
    rotationSpeed,
  } = useControls({
    wireframe: false,
    sphereType: {
      value: "cube" as SphereType,
      options: { "Cube-sphere": "cube", "Sphère UV": "uv" },
    },
    // CPU : couleurs calculées en TypeScript (matériau three.js). GPU : nos propres shaders.
    renderer: {
      value: "cpu" as Renderer,
      options: { "CPU (TypeScript)": "cpu", "GPU (shader)": "gpu" },
      render: (get) => get("sphereType") === "cube",
    },
    // Visible seulement pour la cube-sphere.
    resolution: {
      value: clamp(resolution, MIN_RESOLUTION, MAX_RESOLUTION),
      min: MIN_RESOLUTION,
      max: MAX_RESOLUTION,
      step: 1,
      render: (get) => get("sphereType") === "cube",
    },
    // Visible seulement pour la sphère UV.
    segmentCount: {
      value: clamp(segments, MIN_SEGMENTS, MAX_SEGMENTS),
      min: MIN_SEGMENTS,
      max: MAX_SEGMENTS,
      step: 1,
      render: (get) => get("sphereType") === "uv",
    },
    seed: {
      value: seed,
      min: 0,
      max: 1_000_000,
      step: 1,
    },
    // En radians par seconde (0.1 rad/s ≈ un tour par minute).
    rotationSpeed: {
      value: 0.1,
      min: 0,
      max: 1,
      step: 0.01,
    },
  });

  // Deux dossiers leva : un par couche de bruit.
  const continents = useControls("Continents", {
    ...noiseLayerControls({
      strength: 0.1,
      frequency: 1.2,
      octaves: 5,
      persistence: 0.5,
      lacunarity: 2,
    }),
    seaLevel: { value: 0, min: -1, max: 1, step: 0.01 },
  });

  const mountains = useControls("Montagnes", {
    ...noiseLayerControls({
      strength: 0.04,
      frequency: 2,
      octaves: 4,
      persistence: 0.45,
      lacunarity: 2.2,
    }),
    maskBlend: { value: 0.3, min: 0.01, max: 1, step: 0.01 },
  });

  // Recalculés seulement quand la seed change, pas à chaque rendu.
  const planet = useMemo(() => generatePlanet(currentSeed), [currentSeed]);
  const noise = useMemo(() => createNoise(currentSeed), [currentSeed]);

  const { palette, ocean } = usePaletteControls();
  const lighting = useLightingControls();
  // Même objet tant que la couleur et l'opacité de l'eau ne changent pas.
  const water = useMemo(
    () => ({ color: ocean.waterColor, opacity: ocean.opacity }),
    [ocean.waterColor, ocean.opacity],
  );

  // Les réglages du relief, regroupés une fois (même objet tant que rien ne change).
  const terrainSettings = useMemo(() => ({ continents, mountains }), [continents, mountains]);

  // CPU ou GPU ? (le mode GPU n'existe que pour la cube-sphere)
  const useGpu = sphereType === "cube" && renderer === "gpu";

  // ── Mode CPU : le relief et les couleurs sont calculés ici, en TypeScript. ──
  // En mode GPU, on ne calcule rien (null) : c'est tout l'intérêt.
  const terrain = useMemo(
    () =>
      useGpu
        ? null
        : createCubeSphere(currentResolution, planet.radius, (x, y, z) =>
            getElevation(x, y, z, noise, terrainSettings),
          ),
    [useGpu, currentResolution, planet.radius, noise, terrainSettings],
  );

  const cpuGeometry = useMemo(() => terrain && createCubeSphereGeometry(terrain), [terrain]);

  // Les couleurs dépendent du relief ET de la palette. Changer une couleur dans leva ne refait
  // que ce calcul (rapide), pas tout le relief (lent).
  const colors = useMemo(
    () => terrain && createVertexColors(terrain.positions, terrain.elevations, noise, palette),
    [terrain, noise, palette],
  );

  // useLayoutEffect : appliqué avant que l'image suivante soit dessinée, donc jamais de planète sans couleurs.
  useLayoutEffect(() => {
    if (cpuGeometry && colors) setVertexColors(cpuGeometry, colors);
  }, [cpuGeometry, colors]);

  // ── Mode GPU : une cube-sphere LISSE de rayon 1. Le vertex shader fera le relief. ──
  // Elle ne dépend que de la résolution : changer la seed ou le relief ne la recrée pas.
  const smoothGeometry = useMemo(
    () => (useGpu ? createCubeSphereGeometry(createCubeSphere(currentResolution)) : null),
    [useGpu, currentResolution],
  );

  const cubeSphereGeometry = useGpu ? smoothGeometry : cpuGeometry;

  // Libère la mémoire GPU des anciennes géométries quand elles sont remplacées (R3F ne le fait pas pour nous).
  useEffect(() => () => cpuGeometry?.dispose(), [cpuGeometry]);
  useEffect(() => () => smoothGeometry?.dispose(), [smoothGeometry]);

  // delta = secondes écoulées depuis l'image précédente : même vitesse à 60 Hz ou 120 Hz.
  useFrame((_, delta) => {
    if (!planetGroup.current) return;
    planetGroup.current.rotation.y += rotationSpeed * delta;
  });

  return (
    <group ref={planetGroup} rotation-x={AXIAL_TILT}>
      {/* frustumCulled : three.js cache les objets hors de l'écran d'après la taille de leur géométrie.
          En mode GPU, la géométrie fait 1 de rayon mais le shader l'agrandit : three.js pourrait
          la croire hors champ à tort. On désactive donc ce test (un seul objet, aucun coût). */}
      <mesh frustumCulled={!useGpu}>
        {sphereType === "cube" && cubeSphereGeometry ? (
          // <primitive> branche un objet three.js existant ; R3F ne le détruit pas au démontage.
          <primitive object={cubeSphereGeometry} attach="geometry" />
        ) : (
          <sphereGeometry args={[planet.radius, segmentCount, segmentCount]} />
        )}
        {useGpu ? (
          <PlanetShaderMaterial
            seed={currentSeed}
            radius={planet.radius}
            palette={palette}
            lighting={lighting}
            water={water}
            terrain={terrainSettings}
            wireframe={wireframe}
          />
        ) : (
          // vertexColors (cube-sphere) : la couleur vient de l'attribut `color` des sommets, et le blanc
          // évite de la teinter (elle est multipliée par la couleur du matériau). La sphère UV n'a pas
          // de couleurs par sommet : elle garde la couleur unie tirée de la seed.
          // `key` recrée le matériau quand on change de type : three.js ne recompile pas son shader
          // tout seul si on active ou désactive vertexColors après coup.
          <meshStandardMaterial
            key={sphereType}
            vertexColors={sphereType === "cube"}
            color={sphereType === "cube" ? "white" : planet.color}
            wireframe={wireframe}
          />
        )}
      </mesh>
      {/* L'eau n'a de sens que sur la cube-sphere, qui a des océans. En mode GPU, l'eau est
          dessinée directement par le shader de la planète (avec l'éclairage stylisé). */}
      {sphereType === "cube" && !useGpu && (
        <Ocean radius={planet.radius} color={ocean.waterColor} opacity={ocean.opacity} />
      )}
      <Atmosphere radius={planet.radius} />
    </group>
  );
}

export default Planet;
