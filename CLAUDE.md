# open-weight-city

Support interactif d'un talk modulable de 45 min à 2 h : « Une mégalopole dans mon laptop : comprendre l'IA open weight ». Une page, une ville 3D (three.js r160), des séquences.

Le dépôt est public : aucun nom, e-mail, chemin personnel ou donnée client dans les fichiers.

## Deux pages

| Fichier | Pour qui | Contenu | Git |
|---|---|---|---|
| `index.html` | le public, en ligne (GitHub Pages depuis `main`) | sans buts, notes ni répliques ; boutons Précédent et Suivant | suivi |
| `orateur.html` | la scène | version complète avec les notes | ignoré |

Les deux sont fabriquées par `npm run build` à partir de `src/`. Ne jamais les modifier à la main.

Dans `src/sequences.json`, un moment peut avoir un troisième texte, écrit pour le public : il s'affiche sur `index.html` et jamais sur scène. Sans lui, seuls les titres de moment qui commencent par « restent visibles. Une réplique va dans le texte du moment, jamais dans son titre ni dans un libellé de `src/vues.js`. Les notes restent lisibles dans `src/sequences.json`.

## Commandes

```sh
npm run build    # fabrique les deux pages
npm run check    # vérifie qu'index.html correspond à src/
npm test         # plus de 5 minutes sans carte graphique
```

## Façon de travailler

- Partir d'une branche, après `git fetch` : d'autres sessions poussent sur `main`.
- Commit et push seulement quand on le demande.
- Regarder le résultat en capture d'écran avant de dire que c'est bon, notes ouvertes et fermées.
- `src/scene.js` est très dense : petites touches, sans reformater en bloc.
- Répondre en français. Pas de tiret cadratin, utiliser « - », y compris dans les fichiers.

## Choix à ne pas changer sans demande

- Ouverture sur les fourmis, « Deux villes », foule au carrefour (premier moment), quantization, geste 3 (moments 0, 1 et 4).
- Chaque démo montre visuellement la grandeur qu'elle explique.
- Étiquettes toujours lisibles : sur l'eau sombre, jamais sur la ville.
- Aucun horaire ni durée dans la page.
- MoE : 3 mots, pour les neuf numéros comme pour les trois sources.
- Quantization au clavier : flèche bas = 16, 8, 4 puis 2 bits.
- Le modèle cité est Qwen4 35B en 2 bits.
- Pluie coupée au départ, touche P.
- Pourcentages, vitesses, tirages et courbe d'erreur sont illustratifs : garder ces mentions.

## Pièges

- Une puissance de nombre négatif dans un shader donne des pixels invalides qui clignotent sur une vraie carte graphique. `tests/pixels.js` les cherche.
- `tests/pixels.js` s'accroche au texte `return{shout,` de `src/scene.js` : si on le renomme, adapter le test.
- `rnd()` de la scène est un tirage à graine partagé : un appel en plus déplace tout ce qui est construit après. Utiliser une graine à part.
- Les plages d'indices de `tests/lancer.js` suivent le nombre de séquences.
- L'erreur intermittente « Shader Error ... VALIDATE_STATUS false » apparaît dans les tests sans carte graphique lancés à trois en parallèle, y compris avant les effets visuels. Cause non établie : rejouer le test seul, et traiter comme un vrai défaut s'il échoue encore.
- Mesurer la fluidité sur la machine de présentation : la page baisse seule sa qualité si elle peine.
