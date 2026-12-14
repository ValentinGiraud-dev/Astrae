import { BufferAttribute, BufferGeometry } from "three";
import { createCubeSphere } from "../generation/sphere";

/** Transforme les données de la cube-sphere en géométrie three.js, prête à être affichée. */
export function createCubeSphereGeometry(resolution: number, radius: number): BufferGeometry {
  const { positions, normals, indices } = createCubeSphere(resolution, radius);

  const geometry = new BufferGeometry();
  // 3 = nombre de composantes par sommet (x, y, z).
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setIndex(new BufferAttribute(indices, 1));
  // Pas de computeVertexNormals() : il ne voit que les triangles de chaque face,
  // et donnait des normales différentes de part et d'autre des arêtes du cube (coutures visibles).

  return geometry;
}
