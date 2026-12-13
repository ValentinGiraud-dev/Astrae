# Feuille de route ASTRAE

Chaque partie se termine par une vidéo sur **un seul concept**.
Entre deux vidéos : des micro-posts (un avant/après de 10 s) pour garder le rythme.

---

## Partie 0 : Init ✅

- [x] Vite + React + TypeScript (strict)
- [x] three, R3F, drei, leva, vite-plugin-glsl
- [x] oxlint + Prettier (avec le plugin GLSL)
- [x] Structure `generation/`, `scene/`, `shaders/`, `ui/`
- [x] Canvas plein écran, git, JOURNAL.md
- [ ] 🎬 **Vidéo 0** : « Je crée un jeu de planètes, voici le projet » (la vision et les teasers)

## Partie 1 : La planète de base

- [x] Composant `Planet` avec subdivision réglable et wireframe dans leva
- [x] Lumière d'étoile (directionnelle) + ambiante très faible
- [x] Fond spatial (`<Stars />`)
- [x] `createRng(seed)` déterministe : taille et couleur tirées de la seed
- [x] Rotation lente sur un axe incliné de 23,4°
- [x] leva visible seulement avec `?config` dans l'URL
- [ ] Défi des pôles noté dans le JOURNAL
- [ ] 🎬 **Vidéo 1** : « Tout un monde dans un seul nombre » (les triangles, puis la seed qui donne des planètes déterministes)

## Partie 2 : La cube-sphere

- [ ] Générer un cube subdivisé (6 faces)
- [ ] « Gonfler » le cube en sphère (normaliser les sommets)
- [ ] Comparer avec la sphère UV : triangles réguliers, pôles propres
- [ ] 🎬 **Vidéo 2** : « Pourquoi les planètes en 3D sont des cubes déguisés »

## Partie 3 : Le relief avec le bruit

- [ ] Bruit simplex
- [ ] fBm (plusieurs couches de bruit)
- [ ] Continents
- [ ] Montagnes en « ridged noise »
- [ ] Déplacement des vertices
- [ ] Recalcul des normales
- [ ] 🎬 **Vidéo 3** : « Comment fabriquer des continents avec du bruit »

## Partie 4 : Océans et couleurs

- [ ] Niveau de la mer
- [ ] Couleurs selon l'altitude
- [ ] Shader d'eau simple
- [ ] Calottes polaires selon la latitude
- [ ] 🎬 **Vidéo 4** : « Remplir une planète d'eau »

## Partie 5 : Le passage au GPU

- [ ] Déplacer la génération du relief dans un shader (premier vrai GLSL)
- [ ] Mesurer : CPU vs GPU
- [ ] 🎬 **Vidéo 5** : « CPU vs GPU : générer une planète 100× plus vite »

## Partie 6 : L'atmosphère

- [ ] Diffusion de Rayleigh (ciel bleu)
- [ ] Diffusion de Mie (halo, couchers de soleil orange)
- [ ] Halo vu de l'espace
- [ ] 🎬 **Vidéo 6** : « Pourquoi le ciel est bleu, recodé »

## Partie 7 : Les nuages

- [ ] Couche de nuages au bruit animé
- [ ] Ombres des nuages sur le sol
- [ ] Tentative en volumétrique
- [ ] 🎬 **Vidéo 7** : « Des nuages qui vivent »

## Partie 8 : Le zoom infini (LOD) ⏳ 2 à 3 semaines

- [ ] Quadtree sur chaque face du cube
- [ ] Niveau de détail qui suit la caméra
- [ ] Jointures sans trous entre les niveaux
- [ ] Précision flottante (origine relative à la caméra)
- [ ] Logarithmic depth buffer
- [ ] 🎬 **Vidéo 8** : « Zoomer de l'espace jusqu'au sol sans chargement » (la vidéo phare)
- [ ] 🎬 **Vidéo 8b** : « Le bug des planètes géantes : la précision des nombres »

## Partie 9 : Le climat et les biomes

- [ ] Température (latitude, altitude, distance à l'étoile)
- [ ] Humidité
- [ ] Biomes (désert, forêt, toundra…)
- [ ] 🎬 **Vidéo 9** : « Placer les déserts et les forêts comme la vraie Terre »

## Partie 10 : L'eau qui coule ⏳ 2 à 3 semaines

- [ ] Érosion simplifiée
- [ ] Rivières qui suivent la pente
- [ ] Lacs dans les cuvettes
- [ ] 🎬 **Vidéo 10** : « Faire couler des rivières sur une planète générée »

## Partie 11 : L'étoile et l'orbite

- [ ] Type d'étoile (masse, couleur, luminosité)
- [ ] Zone habitable
- [ ] Orbite de Kepler
- [ ] Saisons
- [ ] 🎬 **Vidéo 11** : « Ma planète est-elle habitable ? Les vraies règles »

## Partie 12 : Le premier gameplay

- [ ] Planète vide au départ
- [ ] Choix quotidiens qui modifient les paramètres (eau, atmosphère, température)
- [ ] Sauvegarde locale
- [ ] 🎬 **Vidéo 12** : « Une planète qui évolue avec tes choix »

---

## Plus tard, si ça prend

- [ ] La vie et les écosystèmes
- [ ] Plusieurs planètes par système
- [ ] Multijoueur et galaxie partagée
