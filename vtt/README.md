# Gravity DH

Depuis l’accueil de Mjeux, choisir **Gravity DH — VTT 3D**, puis toucher un tracé ou son nom sur le plan d’été du massif des Aiguilles. Les flèches et les touches 1 à 6 sélectionnent également les pistes. La touche Entrée lance la descente. Le bouton Hiver ouvre le même massif à ski. La pente lance le vélo. Pédaler avant les doubles et les road gaps, freiner à l’entrée des virages et sauter au bord du tremplin pour prolonger le vol.

- Flèches ou ZQSD / WASD pour piloter, pédaler et freiner
- Espace pour sauter, Échap pour la pause, R pour recommencer
- Commandes tactiles en bas de l’écran sur mobile

## Spéciales et remontée

Les six tracés partent d’une plateforme au sommet. Le chrono se déclenche au passage du portique et s’arrête sur la ligne d’arrivée. Continue ensuite sur 39 m jusqu’à la gare et choisis **Prendre le télésiège**. Une fois en haut, choisis ta prochaine piste sur le plan, puis **Lancer la descente**. Tu peux aussi passer l’animation de la montée.

Sur **La Traverse** (rouge, 1 320 m) et **Le Couloir** (noire, 1 600 m), relâche la direction pour te stabiliser sur le tronc, monte sur le mur extérieur en virage et garde de l’élan sur les canadiennes. Ces passerelles surélevées débouchent sur un saut avec réception en contrebas. Les sections cassantes sont signalées avant les dalles.

Le meilleur temps de chaque piste est enregistré dans le navigateur. Chaque portique de contrôle mémorise le passage sur la piste. Une chute ou un retour volontaire (C ou ↺) ajoute trois secondes et ramène au dernier contrôle. Choisis **1re personne** (guidon) ou **3e personne** (poursuite) sous le plan. La touche **V** ou le bouton **Vue** en descente change la caméra sans interrompre le chrono. Ce choix fonctionne aussi sans WebGL et reste enregistré sur cet appareil si le navigateur le permet.

## Exécution

Aucune compilation. Depuis la racine du dépôt, lancer `python3 -m http.server 8000 --bind 127.0.0.1` et ouvrir [vtt.html](http://127.0.0.1:8000/vtt.html). Le jeu utilise WebGL 2. Le rendu Canvas allégé prend le relais sans WebGL ou si les fichiers séparés sont ouverts directement depuis le disque.

## Ressources

- Three.js r160 sous [licence MIT](THREE-LICENSE.txt).
- Barlow Condensed ExtraBold Italic sous [licence SIL OFL](OFL.txt).
- Textures CC0 de Poly Haven [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) et [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock), converties en WebP.
- Visuel du menu, conifères et panorama générés pour ce jeu. Sons synthétisés par Web Audio.
