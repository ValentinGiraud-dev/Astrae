import { useControls } from "leva";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Mesh } from "three";
import { generatePlanet } from "../generation/seed";
import { createCubeSphereGeometry } from "./cubeSphereGeometry";

const MIN_SEGMENTS = 8;
const MAX_SEGMENTS = 128;
const MIN_RESOLUTION = 2;
const MAX_RESOLUTION = 256;
/** Inclinaison de l'axe de rotation de la Terre. */
const AXIAL_TILT = MathUtils.degToRad(23.4);

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}

type SphereType = "cube" | "uv";

type PlanetProps = {
  segments?: number;
  resolution?: number;
  seed?: number;
};

function Planet({ segments = 32, resolution = 32, seed = 0 }: PlanetProps) {
  const mesh = useRef<Mesh>(null);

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

  // Recalculé seulement quand la seed change, pas à chaque rendu.
  const planet = useMemo(() => generatePlanet(currentSeed), [currentSeed]);

  // La géométrie n'est reconstruite que si la résolution ou le rayon change.
  const cubeSphereGeometry = useMemo(
    () => createCubeSphereGeometry(currentResolution, planet.radius),
    [currentResolution, planet.radius],
  );

  // Libère la mémoire GPU de l'ancienne géométrie quand elle est remplacée (R3F ne le fait pas pour nous).
  useEffect(() => () => cubeSphereGeometry.dispose(), [cubeSphereGeometry]);

  // delta = secondes écoulées depuis l'image précédente : même vitesse à 60 Hz ou 120 Hz.
  useFrame((_, delta) => {
    if (!mesh.current) return;
    mesh.current.rotation.y += rotationSpeed * delta;
  });

  return (
    <mesh ref={mesh} rotation-x={AXIAL_TILT}>
      {sphereType === "cube" ? (
        // <primitive> branche un objet three.js existant ; R3F ne le détruit pas au démontage.
        <primitive object={cubeSphereGeometry} attach="geometry" />
      ) : (
        <sphereGeometry args={[planet.radius, segmentCount, segmentCount]} />
      )}
      <meshStandardMaterial color={planet.color} wireframe={wireframe} />
    </mesh>
  );
}

export default Planet;
