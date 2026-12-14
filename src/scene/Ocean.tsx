/**
 * Légèrement au-dessus du niveau de la mer (en fraction du rayon).
 * Le fond des océans est exactement au rayon de base : si l'eau y était aussi, le GPU ne saurait pas
 * lequel des deux dessiner devant, et les côtes clignoteraient (« z-fighting »).
 */
const WATER_LEVEL_OFFSET = 0.002;

/** Assez de segments pour que le reflet du soleil reste rond et lisse. */
const WIDTH_SEGMENTS = 128;
const HEIGHT_SEGMENTS = 64;

type OceanProps = {
  /** Rayon de la planète au niveau de la mer. */
  radius: number;
  color?: string;
  opacity?: number;
};

/** La surface de l'eau : une sphère lisse, transparente et brillante, au niveau de la mer. */
function Ocean({ radius, color = "#1aa6c9", opacity = 0.55 }: OceanProps) {
  return (
    <mesh>
      <sphereGeometry args={[radius * (1 + WATER_LEVEL_OFFSET), WIDTH_SEGMENTS, HEIGHT_SEGMENTS]} />
      <meshPhysicalMaterial
        color={color}
        // Transparente : on voit le fond marin coloré à travers (turquoise près des côtes, bleu au large).
        transparent
        opacity={opacity}
        // Faible rugosité = surface lisse = reflet du soleil net et brillant.
        roughness={0.12}
        metalness={0}
        // Une fine couche vernie en plus, pour un reflet plus « peint ».
        clearcoat={0.6}
        clearcoatRoughness={0.1}
      />
    </mesh>
  );
}

export default Ocean;
