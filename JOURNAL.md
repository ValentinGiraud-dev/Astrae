# Journal ASTRAE

Une entrée par étape : ce qui a été fait, pourquoi, et ce que j'ai appris.

---

## Étape 0 : Init (13/12/2026)

### Stack choisie et pourquoi

- **Vite** : serveur de dev instantané avec rechargement à chaud. Build rapide.
- **React + TypeScript** : je décris la scène en composants, et les types attrapent les erreurs avant le navigateur.
- **three** : le moteur 3D (WebGL), avec **@types/three** pour avoir les types.
- **@react-three/fiber (R3F)** : utiliser three.js avec la syntaxe React (`<mesh>`, `<Canvas>`…).
- **@react-three/drei** : des outils prêts à l'emploi pour R3F (ex. `OrbitControls`).
- **leva** : un petit panneau de réglages pour modifier des valeurs en direct (utile pour la génération).
- **vite-plugin-glsl** : importer des shaders `.glsl` comme des modules, avec `#include` entre fichiers.
- **oxlint** : linter très rapide, il signale les erreurs et les mauvaises pratiques.
- **Prettier** (+ `prettier-plugin-glsl`) : formate tout le code de la même façon, shaders compris.

### Structure

```
src/
  generation/  fonctions pures (pas de React) : relief, bruit, seed…
  scene/       composants R3F : planète, lumières, caméra
  shaders/     fichiers .glsl
  ui/          interface (panneaux, réglages)
```

Pourquoi `generation/` sans React : ces fonctions prennent des entrées et rendent un résultat, sans effet de bord.
Je peux donc les tester et les réutiliser facilement (par exemple dans un Web Worker plus tard).

Les dossiers vides ne sont pas suivis par git : c'est voulu, ils apparaîtront quand ils contiendront des fichiers.

### Scène de départ

Un `Canvas` en plein écran, une sphère, une lumière et des `OrbitControls`.

### Ce que j'ai appris

- **Les tsconfig de Vite** : `tsconfig.json` ne compile rien (`files: []`), il ne fait que référencer
  `tsconfig.app.json` (code dans `src/`) et `tsconfig.node.json` (`vite.config.ts`).
  Une référence n'est pas un `extends` : les options mises dans le fichier racine ne sont pas héritées.
  Une option doit donc aller dans le fichier qui couvre le code concerné.
- Une option placée hors de `compilerOptions` est ignorée, sans aucun message d'erreur.
- Le champ `types` d'un tsconfig **remplace** la liste des types globaux, il ne s'y ajoute pas.
- npm installe tout seul les dépendances « peer ». Il vaut quand même mieux déclarer `prettier` explicitement.
- Git ne suit que des fichiers, pas des dossiers vides.

### À faire / questions ouvertes

-
