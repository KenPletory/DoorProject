# PASSATION — LA PORTE

## À quoi sert ce paquet

Ce dossier contient le prototype mobile local, son concept de référence, la note entrepreneur et les images envoyées en référence. Il est préparé pour reprendre le projet dans une nouvelle session sans dépendre de l’historique de la conversation.

## Résumé du projet

**La Porte** est un jeu de soirée social pour 3 à 10 personnes, autour d’un seul téléphone qui circule. Promesse retenue : **« Une situation. Trois portes. Est-ce que tes amis savent vraiment ce que tu choisirais ? »**

Chaque joueur devient une fois la cible par tour de table. Il écrit une situation personnelle avec trois réactions plausibles (ou pioche une carte), choisit secrètement sa solution et sa posture de débat. Un juré ouvre le débat avec une hypothèse motivée ; le groupe discute puis vote en privé sur le téléphone partagé. La révélation ouvre les portes et attribue les points.

L’originalité recherchée : les proches déduisent la réponse à partir de leurs souvenirs, habitudes et références communes. Le jeu doit encourager les débats et les anecdotes, sans devenir un quiz ni imposer de raconter quelque chose d’intime.

## Règles actuellement implémentées

1. La cible écrit une situation et trois solutions, ou pioche une carte. Les cartes anecdotiques associées à cette cible peuvent être tirées à sa place.
2. La cible choisit une porte et une posture secrètes : **Sincère**, **Poker face** ou **Bluff**.
3. Le juré suivant dans l’ordre du tour ouvre le débat en choisissant une hypothèse qu’il annonce et justifie à voix haute. L’hypothèse reste cachée à l’écran.
4. Le groupe débat pendant 60 secondes.
5. Les jurés passent le téléphone et votent individuellement pour une porte, puis une posture.
6. Les portes s’ouvrent, le score est calculé, puis la personne suivante prend le téléphone.

Score actuel : 1 point par bonne porte, 1 point par bonne posture. La cible reçoit 1 point par juré qui se trompe de porte ; si elle a choisi Bluff et que la majorité se trompe de porte, elle reçoit 1 bonus. Un tour de table ou une revanche sont proposés. Gages finaux optionnels.

## État des fichiers

- `index.html`, `app.js`, `style.css`, `premium.css` : application web progressive locale et interface.
- `CONCEPT.md` : concept et décisions de conception de référence.
- `README.md` : démarrage et état du prototype.
- `service-worker.js`, `manifest.webmanifest`, `icon.svg` : installation et cache hors ligne.
- `pitch-entrepreneurs/La-Porte-note-de-concept.pdf` : présentation entrepreneur.
- `pitch-entrepreneurs/main.tex`, `build_pdf.py` : sources du PDF.
- `references/reference-porte-rose-nuage.png` : référence visuelle de la porte.
- `references/reference-avatar-astronaute.png` : référence initiale des personnages.
- `assets/DOOR_red.png`, `DOOR_bleu.png`, `DOOR_green.png` : visuels de porte désormais intégrés.
- `assets/*_model_FACE.png` : six personnages colorés désormais intégrés pour les avatars.

## Direction artistique retenue

Univers doux, propre et premium, avec des portes colorées et une ouverture animée. Les avatars sont simples et expressifs, avec diversité de peau et de coiffure ; vêtements épurés, couleur distincte choisie par joueur (corail/rouge, bleu, vert, rose, etc.). Les premiers visuels de porte et astronaute sont conservés dans `references/` ; les neuf nouveaux visuels de jeu sont dans `assets/` et déjà utilisés par le prototype.

## Suite recommandée

1. Jouer une partie à 3–6 personnes et noter les points de friction, sans ajouter d’autres systèmes avant d’avoir vérifié le rythme.
2. Affiner les écrans de saisie des situations et solutions : rendre l’écriture rapide, proposer de bonnes amorces et améliorer le choix d’une carte de secours.
3. Clarifier les postures — surtout la différence entre « sincère » et « poker face » — et ajuster le débat/vote selon les retours.
4. Enrichir les cartes pour que chacune fournisse trois solutions cohérentes et adaptées à son paquet.
5. Améliorer l’animation d’ouverture des portes et les révélations ; compléter les quatre couleurs de personnage sans image dédiée ou limiter la palette aux six variantes fournies selon les retours.
6. Valider ensuite le concept et le prototype avec des groupes avant d’envisager le multijoueur en ligne.

Les assets fournis par Allan sont maintenant intégrés : trois images de porte dans les cartes de choix et de vote, six personnages colorés reliés à la sélection de couleur. Quatre couleurs supplémentaires gardent l’avatar illustré de secours, afin de conserver la capacité prévue jusqu’à 10 joueurs. Le cache hors ligne inclut les neuf images et rend le premier chargement plus lourd. Le prototype doit encore être ouvert et joué sur ordinateur/téléphone après cette évolution.

## Prompt de reprise à copier dans la nouvelle session

> Reprends le projet La Porte à partir de ce paquet. Lis d’abord `PASSATION.md`, `CONCEPT.md` et `README.md`, puis inspecte les fichiers avant toute modification. Continue à partir du prototype existant : une manche = une situation ; la cible écrit la situation et trois solutions ou pioche une carte ; choix secret d’une porte et d’une posture sincère/poker face/bluff ; indice motivé donné par le premier juré ; débat ; votes secrets sur un seul téléphone ; révélation animée et score. Préserve la DA douce premium, les trois portes illustrées rouge/bleu/vert et les six avatars fournis dans `assets/`. Commence par stabiliser et améliorer le rythme et la qualité des situations, puis poursuis vers un jeu de soirée complet. Ne remplace pas l’idée centrale par un jeu en ligne ou un quiz générique.
