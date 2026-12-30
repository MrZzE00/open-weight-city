# open-weight-city

Comprendre l'IA open weight en inférence locale, à travers une ville en 3D. Support interactif d'un talk modulable de 45 min à 2 h : « Une mégalopole dans mon laptop ».

La ville est le modèle, son réseau électrique est la machine.

| Dans la ville | En vrai |
|---|---|
| Les habitants | Les paramètres |
| Ce qui sort par la porte | Un token |
| La jauge de la centrale | La mémoire |
| La ligne électrique | La bande passante |
| L'immeuble des archives, ses étages remplis | Le contexte, le KV cache |
| La même ville en plus gros blocs | La quantization |
| Quelques quartiers allumés | Les experts d'un modèle MoE |
| Générateur en ville, centrale régionale, barrage | VRAM, RAM, SSD |

## Présenter

`npm run build` fabrique `orateur.html`, la version de scène avec les notes. L'ouvrir dans un navigateur récent. Aucune connexion n'est nécessaire : three.js, les polices et les modèles 3D sont dans le fichier.

| Touche | Effet |
|---|---|
| ← → | Séquence précédente, suivante |
| ↑ ↓ | Moment précédent, suivant |
| ↓ à la mémoire, deuxième moment | Contexte doublé jusqu’à la panne, puis modèle quantizé |
| ↓ au KV cache, deuxième moment | Un mot de plus et le calcul des lectures, jusqu’à 9 |
| ↓ au KV cache, troisième moment | Tokens lus doublés jusqu’à la limite, avec la taille du KV cache |
| ↓ dans LLMfit | Mémoire, modèle puis applications une à une ; au dernier moment, 16, 24 puis 32 Go |
| ↓ à l’entraînement | Trois corrections, réponse avant et après, conversation ouverte puis fermée |
| ↓ dans Token, au calcul | CPU seul, puis avec le GPU |
| ↓ au geste 4 | Message clair puis ambigu, puis seuils de décision à 50, 80 et 95 % |
| ↓ dans la vitesse | Course à l'arrêt puis départ, formule, ligne × 2, retour, Qwen4 35B |
| ↓ ↑ à la fin de l'ouverture | Index : éclaire un élément à la fois, de 01 à 05, puis tout |
| ↓ dans la quantization | 16, 8, 4 puis 2 bits, avant de passer au moment suivant |
| ↓ dans le MoE | Mot suivant : 3 fois à « Neuf numéros » et à « Trois sources d'électricité » |
| Espace, page suivante, page précédente | Télécommande : toutes les sous-étapes, comme ↓ ↑, puis la séquence suivante ou précédente |
| N | Afficher ou masquer les notes |
| P | Faire pleuvoir ou arrêter la pluie (coupée au départ) |
| + - 0 | Zoomer, dézoomer, recadrer |

À la souris : la molette zoome, glisser tourne la vue, Maj + glisser la déplace.

`index.html` est la version en ligne, pour le public : sans les notes, avec des boutons Précédent et Suivant. `orateur.html` n'est pas envoyé dans le dépôt. Les notes restent lisibles dans `src/sequences.json` : si le dépôt est public, elles le sont aussi.

## Modifier

`index.html` et `orateur.html` sont fabriqués à partir de `src/`. Ne pas les modifier à la main.

| Fichier | Contenu |
|---|---|
| `src/sequences.json` | Titres, phrases à l'écran et notes de l'orateur |
| `src/vues.js` | Pour chaque moment : cadrage, étiquettes et démo |
| `src/scene.js` | La scène 3D : ville, eau, foule, fourmis, lumières et rendu |
| `src/etat.js`, `src/app.js` | État des démos, boutons, clavier |
| `src/style.css`, `src/page.html` | Présentation et squelette de la page |
| `src/modeles/` | Modèles 3D animés et scripts qui les génèrent |
| `src/tiers/` | three.js r160, polices Inter et JetBrains Mono, avec leurs licences. Ne pas modifier |

```sh
npm run build    # fabrique index.html et orateur.html
npm run check    # vérifie qu'index.html correspond à src/
```

Pas besoin d'installer quoi que ce soit pour ces deux commandes, Node.js suffit.

## Tester

```sh
npm install
npx playwright install chromium
npm test
```

Plus de 5 minutes sans carte graphique. Les tests tournent réseau coupé et échouent si la page demande quoi que ce soit à internet. Ils vérifient que three.js et les polices se chargent, ouvrent chaque moment, cliquent sur tous les boutons, vérifient le zoom et le clavier, et cherchent les pixels invalides qui feraient clignoter l'image. Ils ne mesurent pas la fluidité : elle se juge sur la machine de présentation.

## Régénérer les modèles 3D

Utile seulement pour changer l'apparence des habitants ou des fourmis.

```sh
git clone https://github.com/makehumancommunity/mpfb2 ../mpfb2
cd src/modeles
python3 -m venv venv && venv/bin/pip install -r requirements.txt
venv/bin/python human.py ../../../mpfb2/src/mpfb/data
venv/bin/python ant.py
```

Version de mpfb2 utilisée : `30c159e4632ce72a6c0c6ec9650987cf432608cc`.

## Crédits

- [three.js](https://threejs.org) r160, licence MIT
- Polices [Inter](https://github.com/rsms/inter) et [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), licence SIL OFL 1.1, version latine servie par Google Fonts
- Corps humains : données de [MakeHuman / MPFB](https://github.com/makehumancommunity/mpfb2), licence CC0
- Fourmis, ville et textures : générées par les scripts de ce dépôt
