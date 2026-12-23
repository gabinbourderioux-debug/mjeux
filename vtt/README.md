# Gravity DH

Depuis l’accueil de Mjeux, choisir **Gravity DH — VTT 3D**, puis une piste. La pente lance le vélo. Pédaler avant les doubles et les road gaps, freiner à l’entrée des virages et sauter au bord du tremplin pour prolonger le vol.

- Flèches ou ZQSD / WASD pour piloter, pédaler et freiner
- Espace pour sauter, Échap pour la pause, R pour recommencer
- Commandes tactiles en bas de l’écran sur mobile

Le meilleur temps de chaque piste est enregistré dans le navigateur. Les chutes entraînent une pénalité de trois secondes et un retour en amont.

## Exécution

Aucune compilation. Depuis la racine du dépôt, lancer `python3 -m http.server 8000 --bind 127.0.0.1` et ouvrir [vtt.html](http://127.0.0.1:8000/vtt.html). Le jeu utilise WebGL 2. Le rendu Canvas allégé prend le relais sans WebGL ou si les fichiers séparés sont ouverts directement depuis le disque.

## Ressources

- Three.js r160 sous [licence MIT](THREE-LICENSE.txt).
- Barlow Condensed ExtraBold Italic sous [licence SIL OFL](OFL.txt).
- Textures CC0 de Poly Haven [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) et [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock), converties en WebP.
- Visuel du menu, conifères et panorama générés pour ce jeu. Sons synthétisés par Web Audio.
