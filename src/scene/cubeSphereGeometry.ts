import { BufferAttribute, BufferGeometry } from "three";
import { createCubeSphere, type HeightFunction } from "../generation/sphere";

/** Transforme les données de la cube-sphere en géométrie three.js, prête à être affichée. */
export function createCubeSphereGeometry(
  resolution: number,
  radius: number,
  getHeight?: HeightFunction,
): BufferGeometry {
  const { positions, normals, indices } = createCubeSphere(resolution, radius, getHeight);

  const geometry = new BufferGeometry();
  // 3 = nombre de composantes par sommet (x, y, z).
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  // Normales calculées à partir de la fonction de hauteur (voir sphere.ts) : pas de computeVertexNormals(),
  // qui ne voit que les triangles de chaque face et créerait des coutures sur les arêtes du cube.
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setIndex(new BufferAttribute(indices, 1));

  return geometry;
}
