import { Vector3 } from "three";

/** Les 6 directions qui définissent les 6 faces du cube (une normale par face). */
const FACE_DIRECTIONS = [
  new Vector3(1, 0, 0), // droite
  new Vector3(-1, 0, 0), // gauche
  new Vector3(0, 1, 0), // haut
  new Vector3(0, -1, 0), // bas
  new Vector3(0, 0, 1), // avant
  new Vector3(0, 0, -1), // arrière
] as const;

/**
 * Altitude du terrain pour une direction (x, y, z) de longueur 1.
 * En fraction du rayon : 0 = niveau de la mer, 0.1 = 10 % plus haut, négatif = sous la mer.
 */
export type HeightFunction = (x: number, y: number, z: number) => number;

const FLAT: HeightFunction = () => 0;

/**
 * Petit pas (sur la sphère unité) utilisé pour mesurer la pente autour de chaque sommet.
 * Assez petit pour être précis, assez grand pour ne pas souffrir des arrondis des nombres à virgule.
 */
const NORMAL_EPSILON = 1e-4;

const WORLD_UP = new Vector3(0, 1, 0);
const WORLD_RIGHT = new Vector3(1, 0, 0);

/**
 * Deux directions tangentes à la sphère au point `direction` (perpendiculaires entre elles et au point).
 * Elles ne dépendent QUE du point : deux sommets au même endroit obtiennent les mêmes tangentes.
 */
function tangentBasis(direction: Vector3, tangentA: Vector3, tangentB: Vector3) {
  // On croise avec l'axe vertical, sauf près des pôles où les deux seraient presque parallèles.
  const reference = Math.abs(direction.y) < 0.9 ? WORLD_UP : WORLD_RIGHT;
  tangentA.crossVectors(reference, direction).normalize();
  tangentB.crossVectors(direction, tangentA); // déjà de longueur 1
}

export type CubeSphereData = {
  /** [x0, y0, z0, x1, y1, z1, …] : 3 nombres par sommet. */
  positions: Float32Array;
  /** [nx0, ny0, nz0, …] : la normale (direction « vers l'extérieur », longueur 1) de chaque sommet. */
  normals: Float32Array;
  /** [e0, e1, …] : l'altitude brute de chaque sommet (négative sous la mer = profondeur). */
  elevations: Float32Array;
  /** 3 indices de sommets par triangle, dans le sens antihoraire vu de l'extérieur. */
  indices: Uint32Array;
};

/**
 * Génère une cube-sphere : un cube subdivisé (6 grilles de `resolution × resolution` points)
 * dont chaque point est projeté sur une sphère de rayon `radius`, puis déplacé selon `getHeight`.
 *
 * Ordre des sommets : face par face, puis ligne par ligne (y), puis colonne par colonne (x).
 * Le sommet (x, y) de la face f est donc à l'indice : f * resolution² + y * resolution + x.
 */
export function createCubeSphere(
  resolution: number,
  radius = 1,
  getHeight: HeightFunction = FLAT,
): CubeSphereData {
  if (!Number.isInteger(resolution) || resolution < 2) {
    throw new Error(`resolution doit être un entier ≥ 2 (reçu : ${resolution})`);
  }

  const pointsPerFace = resolution * resolution;
  const quadsPerSide = resolution - 1;
  const faceCount = FACE_DIRECTIONS.length;

  const positions = new Float32Array(faceCount * pointsPerFace * 3);
  const normals = new Float32Array(positions.length);
  // Une seule valeur par sommet : son altitude.
  const elevations = new Float32Array(faceCount * pointsPerFace);
  // 2 triangles par carré, 3 indices par triangle.
  const indices = new Uint32Array(faceCount * quadsPerSide * quadsPerSide * 6);

  // Vecteurs réutilisés à chaque tour de boucle, pour éviter de créer des milliers d'objets.
  const axisA = new Vector3();
  const axisB = new Vector3();
  const point = new Vector3();
  const surface = new Vector3(); // le sommet sur le terrain
  const neighborA = new Vector3(); // un point du terrain juste à côté, dans la direction axisA
  const neighborB = new Vector3(); // idem, dans la direction axisB
  const normal = new Vector3();
  const tangentA = new Vector3();
  const tangentB = new Vector3();

  /**
   * Place dans `target` le point du terrain dans la direction `direction` (modifiée sur place),
   * et renvoie l'altitude brute à cet endroit.
   */
  function toSurface(direction: Vector3, target: Vector3): number {
    direction.normalize();
    const elevation = getHeight(direction.x, direction.y, direction.z);
    // Sous la mer (altitude < 0), la surface reste au rayon de base : les océans sont plats.
    // L'altitude brute, elle, garde la profondeur pour plus tard (couleurs).
    const height = Math.max(0, elevation);
    target.copy(direction).multiplyScalar(radius * (1 + height));
    return elevation;
  }

  let p = 0; // position d'écriture dans `positions` et `normals`
  let v = 0; // numéro du sommet en cours, position d'écriture dans `elevations`
  let t = 0; // position d'écriture dans `indices`

  FACE_DIRECTIONS.forEach((localUp, face) => {
    // axisA : un axe perpendiculaire à localUp, obtenu en permutant ses composantes (x, y, z) -> (y, z, x).
    axisA.set(localUp.y, localUp.z, localUp.x);
    // axisB : perpendiculaire à la fois à localUp et à axisA, grâce au produit vectoriel.
    axisB.crossVectors(localUp, axisA);

    // Indice du premier sommet de cette face.
    const faceOffset = face * pointsPerFace;

    for (let y = 0; y < resolution; y++) {
      for (let x = 0; x < resolution; x++) {
        // Position dans la grille, de 0 à 1 sur chaque axe.
        const percentX = x / quadsPerSide;
        const percentY = y / quadsPerSide;

        // On part du centre de la face (localUp), puis on se décale de -1 à 1 le long de chaque axe.
        point
          .copy(localUp)
          .addScaledVector(axisA, (percentX - 0.5) * 2)
          .addScaledVector(axisB, (percentY - 0.5) * 2)
          // On « gonfle » le cube : le point est ramené à distance 1 du centre.
          .normalize();

        // Le sommet : on le pousse le long de sa direction, de rayon × (1 + hauteur).
        elevations[v++] = toSurface(point, surface);
        positions[p] = surface.x;
        positions[p + 1] = surface.y;
        positions[p + 2] = surface.z;

        // La normale, par différences finies : on mesure le terrain un tout petit peu à côté,
        // dans deux directions, et la normale est perpendiculaire aux deux pentes obtenues.
        // Les deux directions (tangentA, tangentB) ne dépendent que du point, pas de la face :
        // les sommets en double sur les arêtes du cube obtiennent donc la même normale -> pas de couture.
        tangentBasis(point, tangentA, tangentB);
        toSurface(neighborA.copy(point).addScaledVector(tangentA, NORMAL_EPSILON), neighborA);
        toSurface(neighborB.copy(point).addScaledVector(tangentB, NORMAL_EPSILON), neighborB);
        neighborA.sub(surface); // pente dans la direction A
        neighborB.sub(surface); // pente dans la direction B
        // tangentA × tangentB = point (vers l'extérieur), donc pente A × pente B pointe aussi vers l'extérieur.
        normal.crossVectors(neighborA, neighborB).normalize();
        normals[p] = normal.x;
        normals[p + 1] = normal.y;
        normals[p + 2] = normal.z;
        p += 3;

        // Un carré part de chaque sommet, sauf sur la dernière ligne et la dernière colonne.
        if (x < quadsPerSide && y < quadsPerSide) {
          const i = faceOffset + y * resolution + x;
          const right = i + 1;
          const below = i + resolution;
          const belowRight = below + 1;

          // Ordre choisi pour que la normale de chaque triangle (axisA × axisB = localUp) pointe vers l'extérieur.
          indices[t++] = i;
          indices[t++] = right;
          indices[t++] = below;

          indices[t++] = right;
          indices[t++] = belowRight;
          indices[t++] = below;
        }
      }
    }
  });

  return { positions, normals, elevations, indices };
}
