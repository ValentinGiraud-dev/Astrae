// Intersection d'un rayon et d'une sphère.
//
// Un point du rayon : P(t) = origin + t * direction (t = distance parcourue, direction normalisée).
// Un point de la sphère : |P - center|² = radius².
// En remplaçant P par P(t), avec oc = origin - center :
//   t² + 2·b·t + c = 0,   avec b = dot(oc, direction) et c = dot(oc, oc) - radius².
// C'est une équation du second degré. Son discriminant (réduit) : Δ = b² - c.
//   Δ < 0 : aucune solution, le rayon passe à côté de la sphère.
//   Δ = 0 : une solution, le rayon frôle la sphère (tangent).
//   Δ > 0 : deux solutions, t = -b ± √Δ : le point d'ENTRÉE (-) et le point de SORTIE (+).
//
// Renvoie vec2(entrée, sortie). Une distance négative = derrière l'origine du rayon.
// Sans intersection, renvoie NO_HIT (sortie < entrée : un intervalle vide).
const vec2 NO_HIT = vec2(1e9, -1e9);

vec2 raySphere(vec3 origin, vec3 direction, vec3 center, float radius) {
  vec3 oc = origin - center;
  float b = dot(oc, direction);
  float c = dot(oc, oc) - radius * radius;
  float discriminant = b * b - c;
  if (discriminant < 0.0) return NO_HIT;
  float root = sqrt(discriminant);
  return vec2(-b - root, -b + root);
}
