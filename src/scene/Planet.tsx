import { useControls } from "leva";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Mesh } from "three";
import { generatePlanet } from "../generation/seed";

const MIN_SEGMENTS = 8;
const MAX_SEGMENTS = 128;
/** Inclinaison de l'axe de rotation de la Terre. */
const AXIAL_TILT = MathUtils.degToRad(23.4);

function clampSegments(segments: number) {
  return Math.min(MAX_SEGMENTS, Math.max(MIN_SEGMENTS, Math.round(segments)));
}

type PlanetProps = {
  segments?: number;
  seed?: number;
};

function Planet({ segments = MAX_SEGMENTS, seed = 0 }: PlanetProps) {
  const mesh = useRef<Mesh>(null);

  const {
    wireframe,
    segmentCount,
    seed: currentSeed,
    rotationSpeed,
  } = useControls({
    wireframe: false,
    segmentCount: {
      value: clampSegments(segments),
      min: MIN_SEGMENTS,
      max: MAX_SEGMENTS,
      step: 1,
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

  // delta = secondes écoulées depuis l'image précédente : même vitesse à 60 Hz ou 120 Hz.
  useFrame((_, delta) => {
    if (!mesh.current) return;
    mesh.current.rotation.y += rotationSpeed * delta;
  });

  return (
    <mesh ref={mesh} rotation-x={AXIAL_TILT}>
      <sphereGeometry args={[planet.radius, segmentCount, segmentCount]} />
      <meshStandardMaterial color={planet.color} wireframe={wireframe} />
    </mesh>
  );
}

export default Planet;
