// VERTEX SHADER de l'atmosphère : une simple sphère, rien à déplacer.
// Sa taille vient du `scale` du mesh (inclus dans modelMatrix), pas de la géométrie.

// La position du pixel dans le monde : avec la caméra, elle donne la direction du rayon de vue.
varying vec3 vWorldPosition;
// Le centre de la planète dans le monde : l'origine de l'objet (0, 0, 0) passée par modelMatrix.
// Inclinaison et rotation ne le déplacent pas, mais si la planète bouge un jour (orbite), il suit.
varying vec3 vCenter;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPosition.xyz;
  vCenter = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
