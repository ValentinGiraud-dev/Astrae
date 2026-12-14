import { BufferAttribute, BufferGeometry } from "three";
import { type CubeSphereData } from "../generation/sphere";

/** Transforme les données de la cube-sphere en géométrie three.js, prête à être affichée. */
export function createCubeSphereGeometry({
  positions,
  normals,
  indices,
}: CubeSphereData): BufferGeometry {
  const geometry = new BufferGeometry();
  // 3 = nombre de composantes par sommet (x, y, z).
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  // Normales calculées à partir de la fonction de hauteur (voir sphere.ts) : pas de computeVertexNormals(),
  // qui ne voit que les triangles de chaque face et créerait des coutures sur les arêtes du cube.
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  // Les couleurs sont ajoutées à part (voir setVertexColors) : on peut les changer sans refaire le relief.
  geometry.setIndex(new BufferAttribute(indices, 1));

  return geometry;
}

/**
 * Place les couleurs des sommets dans l'attribut `color` de la géométrie.
 * Si l'attribut existe déjà avec la bonne taille, on réécrit ses valeurs au lieu d'en créer un nouveau :
 * le GPU met à jour le même tampon mémoire, sans en allouer un autre.
 */
export function setVertexColors(geometry: BufferGeometry, colors: Float32Array) {
  const existing = geometry.getAttribute("color");
  if (existing instanceof BufferAttribute && existing.array.length === colors.length) {
    existing.array.set(colors);
    existing.needsUpdate = true; // « renvoie ces valeurs au GPU au prochain rendu »
  } else {
    geometry.setAttribute("color", new BufferAttribute(colors, 3));
  }
}
