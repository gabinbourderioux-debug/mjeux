# Dustline 4×4

[Désert de la Sierra Roja](https://gabworkbrd.github.io/mjeux/dustline.html) · [Montagne du Val des Cimes](https://gabworkbrd.github.io/mjeux/dustline.html?monde=cimes)

Choisis un monde en haut de l’écran, puis lance **Exploration libre** ou **Raid chrono**. Les deux cartes ont chacune huit sites. Le navigateur conserve séparément les découvertes et le meilleur temps de chaque monde si le stockage local est disponible.

## Premier franchissement

Au départ du Val des Cimes, active la gamme courte **4L**. Descends la piste entre les sapins et passe le premier tronc lentement. Dans le gué, surveille la profondeur sous le compteur. Le courant pousse le 4×4 sur le côté. Sur l’autre rive, aligne chaque côté de la voiture sur un des deux troncs qui traversent la saignée. Le compteur indique combien de roues prennent appui sur le bois.

La gamme courte augmente le couple à basse vitesse et le frein moteur. La gamme longue convient aux pistes dégagées. Chaque roue suit le relief, les troncs et les pierres franchissables. La neige réduit l’adhérence. L’eau ralentit le véhicule et nettoie la boue.

Une collision déforme la carrosserie du côté de l’impact et réduit la puissance. Les chocs importants peuvent aussi fissurer la vitre arrière et faire fumer le moteur. La clé indique l’état restant du 4×4. Pour réparer, arrête-toi et touche la clé ou appuie sur **T**. Le retour sur piste conserve les dégâts. Une nouvelle sortie commence avec un véhicule intact.

## Rochers et poudreuse

En **Exploration libre** dans le Val des Cimes, ouvre **Hors-piste** ou appuie sur **M**. Choisis le nom pour suivre la flèche depuis ta position. Au volant, le bouton **Départ** te conduit directement en bas du passage avec la gamme courte déjà enclenchée. Le 4×4 conserve son état et ses dégâts.

- **Les Dalles** montent de 59 m sur 128 m. Suis les balises orange et laisse les pneus monter sur les petites pierres.
- **Pierrier noir** monte de 93 m sur 218 m. Anticipe les changements de côté pour éviter les gros blocs.
- **Combe des Pins**, **Vallon Blanc** et **Glacier Bleu** sont les trois zones bleues. Le compteur affiche la profondeur de poudreuse. Le 4×4 s’enfonce et perd de l’adhérence. À pied, la neige profonde ralentit davantage qu’à skis.

## Du bivouac au ski de rando

En exploration libre, gare-toi sur la terre ferme, sors avec **F** puis installe ta tente sur un replat avec **C**. Son emplacement reste enregistré dans ce navigateur pour chaque monde. Tu peux aussi camper dans le désert. Le ski se pratique dans le Val des Cimes.

Pour essayer tout de suite, démarre au Val des Cimes et enchaîne **F → C → K**. Avance avec **↑** pendant une dizaine de secondes pour monter vers la poudreuse de la Combe des Pins. Les peaux de phoque sont déjà en place. Le compteur **D+** indique le dénivelé positif cumulé à skis. Tourne vers le bas de la pente, retire les peaux avec **E** et laisse-toi glisser. Freine avec **↓** ou **Espace**.

Le véhicule reste garé. La carte permet de choisir le 4×4 ou la tente comme destination. À pied ou à skis, **B** te ramène au camp et **R** près de la voiture. Utilise **F** pour reprendre le volant. Sur téléphone, utilise les boutons qui apparaissent selon ton équipement.

## Commandes

| Commande | Effet |
|---|---|
| Flèches, ZQSD ou WASD | Conduire, freiner et reculer |
| Espace | Frein à main |
| E | Activer ou désactiver la gamme courte 4L |
| T | Réparer à l’arrêt, avec 12 s de pénalité en raid |
| R | Retour à la piste la plus proche, avec 5 s de pénalité en raid |
| F | Sortir du véhicule à l’arrêt ou remonter à proximité |
| C | À pied, installer le camp ou le ranger à proximité |
| K | Chausser les skis au camp, les porter sur le sac ou les remettre |
| E à skis | Passer de la montée en peaux à la descente et inversement |
| B / R à pied ou à skis | Revenir au bivouac / au 4×4 |
| M | Carte et destinations |
| V | Vue de poursuite, éloignée ou capot |
| Glisser sur le décor | Regarder autour du véhicule en vue extérieure |
| Échap | Pause |

En exploration libre, touche la carte pour choisir un site ou poser un repère. La flèche indique la direction à vol d’oiseau. En raid, valide les huit sites dans l’ordre. Le chrono démarre à la première accélération ou en marche arrière.

Sur mobile, maintiens la flèche vers le bas pour reculer. Le bouton P sert de frein à main.

## Développement

Depuis la racine du dépôt, lance `python3 -m http.server 8000 --bind 127.0.0.1` et ouvre [le jeu](http://127.0.0.1:8000/dustline.html). Aucune compilation nécessaire. La vue de dessus en Canvas prend le relais quand WebGL est indisponible.

Lance `node tests/dustline.cjs` pour tester les collisions, les réparations, le franchissement des troncs, les deux torrents, les deux pierriers, les trois combes, le bivouac, la montée et la descente à skis ainsi qu’un parcours complet sur chaque carte.

Les fichiers WebP des matériaux contiennent les composantes X et Y de la normale dans les canaux rouge et vert et l’intensité du sol dans le canal bleu. Les shaders appliquent les couleurs de chaque environnement. Les reflets des cours d’eau proches sont calculés dans une caméra miroir de résolution réduite.

## Ressources

- [Three.js r160](../vtt/THREE-LICENSE.txt), [Barlow Condensed](../vtt/OFL.txt) et l’atlas de sapins du jeu Gravity DH.
- Textures [CC0 de Poly Haven](https://polyhaven.com/license) adaptées pour ce jeu. Le désert utilise [Aerial Beach 01](https://polyhaven.com/a/aerial_beach_01), [Rocky Trail 02](https://polyhaven.com/a/rocky_trail_02) et [Cliff Side](https://polyhaven.com/a/cliff_side). La montagne utilise [Snow 02](https://polyhaven.com/a/snow_02), [Muddy Tracks](https://polyhaven.com/a/muddy_tracks) et [Rock 3](https://polyhaven.com/a/rock_3).
- Illustrations des deux menus créées pour Dustline avec ImageGen. Terrain, 4×4 et accessoires produits par le code du jeu.
