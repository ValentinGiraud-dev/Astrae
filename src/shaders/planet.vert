// VERTEX SHADER : exécuté une fois PAR SOMMET, tous en parallèle sur le GPU.
// Son travail : dire où le sommet apparaît à l'écran (gl_Position),
// et préparer des valeurs pour le fragment shader (les varyings).

// Fournis automatiquement par three.js (ShaderMaterial) :
//   attribute vec3 position;   la position du sommet, dans l'espace de l'objet
//   uniform mat4 modelMatrix;       objet -> monde (rotation, inclinaison, position de la planète)
//   uniform mat4 viewMatrix;        monde -> caméra
//   uniform mat4 projectionMatrix;  caméra -> écran (la perspective)

// La même recette de relief que le fragment shader : getElevation(direction).
#include "./terrain.glsl"

uniform float uRadius; // rayon de la planète au niveau de la mer

// varying : une valeur écrite ici, par sommet, puis INTERPOLÉE pour chaque pixel du triangle.
// La direction du sommet depuis le centre de la planète (espace de l'objet) : le fragment shader
// en tire l'altitude, la couleur ET la normale de chaque pixel.
varying vec3 vDirection;
// La position dans le monde : pour savoir d'où la caméra regarde ce pixel (liseré, reflets).
varying vec3 vWorldPosition;

void main() {
  // Le CPU envoie une sphère LISSE de rayon 1 : la position d'un sommet EST sa direction.
  vec3 direction = normalize(position);

  // Chaque sommet calcule sa propre altitude… et tous les sommets le font en même temps.
  float elevation = getElevation(direction);

  // On pousse le sommet le long de sa direction. Sous la mer, on reste au rayon de base (océans plats).
  vec3 displaced = direction * uRadius * (1.0 + max(elevation, 0.0));

  vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
  vDirection = direction;
  vWorldPosition = worldPosition.xyz;

  // Monde -> caméra -> écran, avec la position DÉPLACÉE.
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
