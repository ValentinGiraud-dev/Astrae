# ASTRAE

**ASTRAE est un jeu d'exploration, de création et d'évolution de systèmes solaires, qui tourne dans le navigateur.**

Chaque joueur commence avec une étoile et une planète générée procéduralement.
Il peut l'explorer en zoomant sans aucun chargement, de l'orbite jusqu'au sol, et la faire évoluer en influençant son environnement.

## La vision

- **Une planète procédurale** : continents, montagnes, océans, atmosphère et nuages, tous générés à partir d'un seul nombre, la _seed_.
- **Un zoom continu** : on passe de l'espace au sol sans écran de chargement.
- **Des règles scientifiques** : inclinaison de l'axe, diffusion de la lumière dans l'atmosphère, zone habitable, orbites de Kepler…
- **Une évolution par choix quotidiens** : on ne règle pas tout à 100 %, on oriente la planète jour après jour (eau, atmosphère, température), et la vie apparaît quand les conditions le permettent.
- **Puis plus grand** : un système solaire par joueur, et à terme une galaxie partagée.

## Un projet d'apprentissage, en public

ASTRAE est aussi mon projet pour apprendre **Three.js** et **React Three Fiber** en profondeur.
Le projet avance par étapes, et chaque étape fait l'objet d'une courte vidéo Instagram qui explique **un concept clé** avec des visuels, sans code.

- 🗺️ [ROADMAP.md](./ROADMAP.md) : toutes les étapes prévues, à cocher au fil de l'eau.
- 📓 [JOURNAL.md](./JOURNAL.md) : mes décisions et ce que j'ai appris à chaque étape.

## Les étapes

Chaque étape terminée correspond à un **tag git** : le code exact de cette étape reste accessible pour toujours.

| Étape                 | Concept                                             | Vidéo     | Code                                                                   | Démo      |
| --------------------- | --------------------------------------------------- | --------- | ---------------------------------------------------------------------- | --------- |
| 0. Init               | Mise en place du projet                             | _à venir_ | —                                                                      | —         |
| 1. La planète de base | Tout un monde dans un seul nombre : la seed         | _à venir_ | [`etape-1`](https://github.com/ValentinGiraud-dev/Astrae/tree/etape-1) | _à venir_ |
| 2. La cube-sphere     | Pourquoi les planètes en 3D sont des cubes déguisés | _à venir_ | _à venir_                                                              | _à venir_ |

La suite est dans la [feuille de route](./ROADMAP.md).

## Lancer le projet

Il faut **Node.js 22** ou plus récent.

```bash
git clone https://github.com/ValentinGiraud-dev/Astrae.git
cd Astrae
npm install
npm run dev
```

Ouvre ensuite l'adresse affichée dans le terminal (en général http://localhost:5173).

### Le panneau de réglages

Ajoute `?config` à la fin de l'URL pour afficher le panneau de réglages (leva) : http://localhost:5173/?config

Tu peux y changer la seed, le nombre de segments de la sphère, afficher le wireframe et régler la vitesse de rotation.
Sans `?config`, le panneau est caché et la planète utilise les valeurs par défaut.

## Accéder à une étape précise (ex. l'étape 1)

**Avec git**, depuis un clone du projet :

```bash
git switch --detach etape-1
npm install
npm run dev
```

Pour revenir à la version actuelle : `git switch main`.

**Sans git** : télécharge le zip de l'étape depuis la page [Releases](https://github.com/ValentinGiraud-dev/Astrae/releases)
(ou directement [etape-1.zip](https://github.com/ValentinGiraud-dev/Astrae/archive/refs/tags/etape-1.zip)), décompresse-le, puis lance `npm install` et `npm run dev` dans le dossier.

## Stack

- [Vite](https://vite.dev) + [React](https://react.dev) + [TypeScript](https://www.typescriptlang.org) (strict)
- [three.js](https://threejs.org) et [React Three Fiber](https://r3f.docs.pmnd.rs), avec [drei](https://drei.docs.pmnd.rs) pour les outils
- [leva](https://github.com/pmndrs/leva) pour le panneau de réglages
- [vite-plugin-glsl](https://github.com/UstymUkhman/vite-plugin-glsl) pour les shaders
- [oxlint](https://oxc.rs) et [Prettier](https://prettier.io) pour la qualité du code

### Structure

```
src/
  generation/  fonctions pures (sans React) : seed, bruit, relief…
  scene/       composants 3D : planète, soleil, caméra
  shaders/     fichiers GLSL
  ui/          interface et réglages
```

### Scripts

| Commande          | Rôle                                         |
| ----------------- | -------------------------------------------- |
| `npm run dev`     | Serveur de développement                     |
| `npm run build`   | Vérification des types + build de production |
| `npm run preview` | Prévisualiser le build                       |
| `npm run lint`    | Linter (oxlint)                              |
| `npm run format`  | Formater le code (Prettier)                  |
