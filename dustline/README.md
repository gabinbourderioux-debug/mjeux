# Dustline 4×4

[Jouer dans le navigateur](https://gabworkbrd.github.io/mjeux/dustline.html)

Traverse la Sierra Roja au volant du 4×4 jaune. La piste devant toi passe sous la Grande Arche. Ensuite, bifurque vers le village à gauche ou coupe à travers les dunes pour rejoindre le lagon.

- En **exploration libre**, découvre les huit sites dans l’ordre que tu veux. Ouvre la carte et clique sur un site ou sur le terrain pour choisir un cap. La flèche indique la direction à vol d’oiseau.
- En **raid chrono**, valide les huit sites dans l’ordre. Le temps commence au premier coup d’accélérateur ou en marche arrière. Le retour sur piste ajoute cinq secondes.

Les découvertes et le meilleur chrono restent dans le stockage local du navigateur si celui-ci est disponible. La position du véhicule est réinitialisée au départ de chaque sortie.

| Commande | Effet |
|---|---|
| Flèches, ZQSD ou WASD | Conduire, freiner et reculer |
| Espace | Frein à main |
| M | Carte |
| V | Vue de poursuite, éloignée ou capot |
| Glisser sur le décor | Regarder autour du véhicule en vue extérieure |
| R | Retour à la piste la plus proche |
| Échap | Pause |

Les commandes tactiles apparaissent sur mobile. Maintiens la flèche vers le bas pour reculer. Le bouton P sert de frein à main.

## Exécution locale

Depuis la racine du dépôt, lance `python3 -m http.server 8000 --bind 127.0.0.1` et ouvre [dustline.html](http://127.0.0.1:8000/dustline.html). Aucune compilation nécessaire. La vue de dessus en Canvas prend le relais quand WebGL est indisponible.

Teste la conduite, les collisions, le dépannage et un parcours complet avec `node tests/dustline.cjs`.

Le jeu réutilise [Three.js r160](../vtt/THREE-LICENSE.txt) et la [police Barlow Condensed](../vtt/OFL.txt) du dépôt. Illustration du menu créée pour Dustline avec ImageGen. Le relief et les modèles sont produits par le code du jeu.
