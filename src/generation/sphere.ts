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

export type CubeSphereData = {
  /** [x0, y0, z0, x1, y1, z1, …] : 3 nombres par sommet. */
  positions: Float32Array;
  /** [nx0, ny0, nz0, …] : la normale (direction « vers l'extérieur », longueur 1) de chaque sommet. */
  normals: Float32Array;
  /** 3 indices de sommets par triangle, dans le sens antihoraire vu de l'extérieur. */
  indices: Uint32Array;
};

/**
 * Génère une cube-sphere : un cube subdivisé (6 grilles de `resolution × resolution` points)
 * dont chaque point est projeté sur une sphère de rayon `radius`.
 *
 * Ordre des sommets : face par face, puis ligne par ligne (y), puis colonne par colonne (x).
 * Le sommet (x, y) de la face f est donc à l'indice : f * resolution² + y * resolution + x.
 */
export function createCubeSphere(resolution: number, radius = 1): CubeSphereData {
  if (!Number.isInteger(resolution) || resolution < 2) {
    throw new Error(`resolution doit être un entier ≥ 2 (reçu : ${resolution})`);
  }

  const pointsPerFace = resolution * resolution;
  const quadsPerSide = resolution - 1;
  const faceCount = FACE_DIRECTIONS.length;

  const positions = new Float32Array(faceCount * pointsPerFace * 3);
  const normals = new Float32Array(positions.length);
  // 2 triangles par carré, 3 indices par triangle.
  const indices = new Uint32Array(faceCount * quadsPerSide * quadsPerSide * 6);

  // Vecteurs réutilisés à chaque tour de boucle, pour éviter de créer des milliers d'objets.
  const axisA = new Vector3();
  const axisB = new Vector3();
  const point = new Vector3();

  let p = 0; // position d'écriture dans `positions`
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
          .addScaledVector(axisB, (percentY - 0.5) * 2);

        // On « gonfle » le cube : le point est ramené à distance 1 du centre…
        point.normalize();

        // … et sur une sphère, la normale d'un point est exactement cette direction.
        // On l'écrit nous-mêmes : les sommets en double sur les arêtes du cube auront ainsi la même normale.
        normals[p] = point.x;
        normals[p + 1] = point.y;
        normals[p + 2] = point.z;

        // … puis on l'éloigne jusqu'au rayon voulu.
        positions[p++] = point.x * radius;
        positions[p++] = point.y * radius;
        positions[p++] = point.z * radius;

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

  return { positions, normals, indices };
}
