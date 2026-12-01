# La Porte — prototype local

Jeu de soirée pour **2 à 10 joueurs**, autour d’un seul téléphone. Consultez [CONCEPT.md](CONCEPT.md) pour les règles et le périmètre.

## Lancer l’aperçu

Dans ce dossier, exécuter `node dev-server.js`, puis ouvrir <http://localhost:8080/> sur l’ordinateur. L’interface s’adapte aux écrans mobiles. `localhost` désigne l’appareil qui héberge le serveur ; le serveur inclus écoute uniquement sur cet ordinateur.

Après une première visite en ligne, le cache permet de rejouer hors ligne dans un navigateur compatible. La partie reste en mémoire pendant la session et est perdue au rechargement.

## Parcours

Accueil → joueurs et couleurs → question et trois portes → choix privés de tous → découverte de la personne au centre → débat et indice facultatif → votes privés → révélation de la personne au centre → révélation des choix du groupe → scores.

Les manches continuent sans limite jusqu’à la fin choisie par le groupe depuis le tableau des scores. Un tour fait passer chaque personne au centre. Les autres gagnent un point par bonne prédiction ; la personne à deviner gagne un point par prédiction incorrecte. On peut piocher une nouvelle carte ou créer une question personnalisée avec trois réponses. Six avatars sont fournis, et leur couleur peut être partagée si nécessaire pour accueillir jusqu’à dix joueurs.

La logique du jeu est dans `game.js` ; `app.js` conserve l’ancienne version comme archive et n’est plus chargé. Le fichier `premium.css` contient la direction artistique et l’accueil. L’aperçu du modèle 3D, indépendant du jeu, est accessible via `test-personnage-3d.html`.

Le prototype n’est pas un service multijoueur à distance. Les contenus et l’équilibrage restent à éprouver en conditions réelles.
