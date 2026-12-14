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
import { createCubeSphereGeometry, setVertexColors } from "./cubeSphereGeometry";
import Ocean from "./Ocean";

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

  // Le relief (positions, normales, altitudes) n'est recalculé que si un de ses paramètres change.
  const terrain = useMemo(
    () =>
      createCubeSphere(currentResolution, planet.radius, (x, y, z) =>
        getElevation(x, y, z, noise, { continents, mountains }),
      ),
    [currentResolution, planet.radius, noise, continents, mountains],
  );

  const cubeSphereGeometry = useMemo(() => createCubeSphereGeometry(terrain), [terrain]);

  // Les couleurs dépendent du relief ET de la palette. Changer une couleur dans leva ne refait
  // que ce calcul (rapide), pas tout le relief (lent).
  const colors = useMemo(
    () => createVertexColors(terrain.positions, terrain.elevations, noise, palette),
    [terrain, noise, palette],
  );

  // useLayoutEffect : appliqué avant que l'image suivante soit dessinée, donc jamais de planète sans couleurs.
  useLayoutEffect(() => setVertexColors(cubeSphereGeometry, colors), [cubeSphereGeometry, colors]);

  // Libère la mémoire GPU de l'ancienne géométrie quand elle est remplacée (R3F ne le fait pas pour nous).
  useEffect(() => () => cubeSphereGeometry.dispose(), [cubeSphereGeometry]);

  // delta = secondes écoulées depuis l'image précédente : même vitesse à 60 Hz ou 120 Hz.
  useFrame((_, delta) => {
    if (!planetGroup.current) return;
    planetGroup.current.rotation.y += rotationSpeed * delta;
  });

  return (
    <group ref={planetGroup} rotation-x={AXIAL_TILT}>
      <mesh>
        {sphereType === "cube" ? (
          // <primitive> branche un objet three.js existant ; R3F ne le détruit pas au démontage.
          <primitive object={cubeSphereGeometry} attach="geometry" />
        ) : (
          <sphereGeometry args={[planet.radius, segmentCount, segmentCount]} />
        )}
        {/* vertexColors (cube-sphere) : la couleur vient de l'attribut `color` des sommets, et le blanc
          évite de la teinter (elle est multipliée par la couleur du matériau). La sphère UV n'a pas
          de couleurs par sommet : elle garde la couleur unie tirée de la seed.
          `key` recrée le matériau quand on change de type : three.js ne recompile pas son shader
          tout seul si on active ou désactive vertexColors après coup. */}
        <meshStandardMaterial
          key={sphereType}
          vertexColors={sphereType === "cube"}
          color={sphereType === "cube" ? "white" : planet.color}
          wireframe={wireframe}
        />
      </mesh>
      {/* L'eau n'a de sens que sur la cube-sphere, qui a des océans. */}
      {sphereType === "cube" && (
        <Ocean radius={planet.radius} color={ocean.waterColor} opacity={ocean.opacity} />
      )}
    </group>
  );
}

export default Planet;
