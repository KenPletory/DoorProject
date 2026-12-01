# Architecture — La Porte v0.4

## Décisions

- **Monorepo npm workspaces**, TypeScript strict.
- **React / Vite** : une seule interface responsive pour navigateur mobile et Windows.
- **Electron** : application Windows portable, sans dépendance système Rust. Le moteur, les traductions et l’interface restent indépendants de ce conteneur. L’application démarre un serveur Fastify intégré sur ce PC, choisit automatiquement un port libre et sert aussi l’interface web pour les liens de salon. Un emballage Capacitor pourra réutiliser le client pour Android/iOS.
- **Fastify + Socket.IO** : création d’invités en HTTP et actions de jeu en temps réel avec accusé de réception.
- **SQLite via Node.js 24** : démarrage sans service de base de données externe. Les profils, condensats des jetons, amitiés et blocages persistent. PostgreSQL n’est pas requis pour cette première version ; une évolution passera par l’adaptateur `Store`.
- **Salons et parties en mémoire**, une instance serveur. Un redémarrage détruit les salons et leurs scores, pas les profils/amis.

## Structure

```text
apps/
  client/
    src/app/                 # Initialisation, paramètres, styles
    src/features/game/       # Jeu local, affichage de partie
    src/features/online/     # Connexion, amis, salons, invitations
    src/locales/             # Interface fr/en
    scripts/                 # Copie ciblée des illustrations existantes
  desktop/                   # Conteneur Electron, serveur intégré et packaging Windows
  server/
    src/server.ts            # Transport, validation et orchestration
    src/store.ts             # Persistance des invités et relations
    src/index.ts             # Démarrage/configuration
packages/
  contracts/                 # Types réseau et schémas Zod
  game-core/                 # Moteur pur, indépendant des plateformes
  content/                   # Cartes à identifiants stables, fr/en
tests/desktop/               # Test sur le binaire Windows compilé
```

Le transport est encore centralisé dans `server.ts` pour cette tranche fonctionnelle. Le séparer ensuite en modules `friends`, `rooms`, `games` lorsque leurs fonctionnalités grandissent ; ne pas déplacer les règles de jeu dans les gestionnaires réseau.

## Règles d’architecture

1. `game-core` ne dépend ni du DOM, ni de React, ni de Socket.IO, ni de la base.
2. Le client envoie des **intentions**, jamais un score ni une réponse faisant autorité.
3. Le serveur valide chaque action : identité, appartenance au salon, phase, rôle d’hôte, valeurs autorisées.
4. Le serveur transmet une **vue filtrée par joueur**, jamais l’état interne. Les choix des autres ne sont pas transmis avant la révélation de groupe. La réponse cible et les votes apparaissent au premier écran de révélation.
5. Les contrats réseau sont partagés ; les champs issus du réseau sont validés à la frontière serveur avec Zod.
6. Les données d’invité dépendent du serveur sélectionné : changer d’adresse ne réutilise pas le jeton d’un autre serveur.
7. Ajouter les textes d’interface aux dictionnaires, jamais directement aux composants.

## Internationalisation

`react-i18next` gère les textes d’interface, variables et pluriels. Français/anglais, détection initiale du navigateur, choix conservé localement, français de secours.

Les cartes utilisent un identifiant commun (`weekend`, etc.) ; le serveur n’envoie pas la formulation française. Deux joueurs peuvent donc lire la même carte chacun dans sa langue.

Les codes d’erreur sont traduits côté client. Les pseudos, noms de salons et futurs contenus saisis par les joueurs ne sont pas traduits automatiquement. Les tests comparent les clés et variables des deux dictionnaires.

## Invités et amis

- Identifiant interne : UUID.
- Code ami public : `LP-` suivi de 10 caractères hexadécimaux aléatoires.
- Jeton secret : 32 octets aléatoires, présenté dans l’authentification Socket.IO.
- Le serveur ne stocke que le SHA-256 du jeton.
- Le code ami n’est jamais une preuve d’identité.
- Une demande doit être acceptée par son destinataire. Jusqu’à 100 relations/demandes par profil.
- Retrait et blocage disponibles. L’exclusion d’un salon par l’hôte bloque aussi la personne pour empêcher son retour immédiat.
- Les invitations sont livrées uniquement aux appareils connectés et ne sont pas conservées.

Le jeton invité est dans le stockage local du client. Ce n’est **pas** un compte récupérable ou une identité multi-appareils. Ne pas l’inclure dans des journaux, URL ou captures. La réinitialisation proposée dans l’interface supprime l’accès local, mais n’efface pas le profil serveur ni ses relations chez les autres.

## Salons et reconnexion

- Public : présent dans la liste des salons en attente.
- Privé : absent de la liste, accessible par code ou invitation. Le code est un secret de partage, pas une authentification forte.
- Le salon d’attente affiche le code, la liste des joueurs et leurs statuts en temps réel. Un lien `/?salon=…` préremplit le code sur le client web servi par le même serveur ; le joueur confirme pour rejoindre.
- L’application Windows garde un seul processus hôte et un seul serveur par profil Windows. Un deuxième lancement ouvre une fenêtre avec un stockage d’invité temporaire isolé sur ce même serveur. Chaque lancement du conteneur portable extrait ses fichiers dans un dossier temporaire distinct. Le champ de connexion accepte aussi le lien entier d’un autre serveur ; l’invité de ce serveur est stocké séparément.
- `npm.cmd run host:lan` lance explicitement le serveur sur le réseau local et affiche les adresses IPv4 du PC. L’hôte du salon reste le créateur du salon, indépendamment du PC serveur.
- Un seul salon par invité, 2–10 joueurs, vérification de capacité.
- Tous les joueurs doivent être connectés et prêts avant le lancement.
- Seul l’hôte déclenche les transitions collectives.
- Une déconnexion conserve la place pendant 60 secondes pour permettre la reconnexion ; les boutons réseau du joueur déconnecté sont désactivés. Si l’hôte part hors ligne, l’hôte passe immédiatement à un joueur connecté afin de faire avancer la partie.
- Chaque écran de partie propose une sortie confirmée vers l’accueil. Si le client a perdu la connexion, la sortie authentifiée HTTP enlève quand même immédiatement le joueur du salon ; si le serveur lui-même est inaccessible, le client reste libre de quitter et l’expiration de 60 secondes libère le salon.
- Revenir avec le même jeton dans le délai restaure la vue courante.
- Départ explicite, exclusion ou expiration : retrait du joueur et transfert de l’hôte si nécessaire.
- Si quelqu’un quitte pendant une partie, retour au salon pour tous et remise à zéro de cette partie, avec notification. Ce choix évite une partie bloquée en attente de son vote.
- Les manches tournent entre les joueurs, les points sont calculés une seule fois après tous les votes.

Les cartes sont parcourues cycliquement, six situations bilingues pour cette première tranche. La fin est décidée par l’hôte après la révélation du groupe.

## Sécurité et limites de diffusion

- Renderer Electron isolé, sandbox, sans Node.js ni IPC privilégié ; fenêtres externes, navigation et permissions refusées.
- Politique CSP sur la fenêtre Windows. Aucun téléchargement de police, script distant ou télémétrie.
- Validation des pseudos, taille maximale des messages, limites de tentatives HTTP/Socket.
- SQL paramétré. Ne jamais exposer la base SQLite ni le dossier du prototype comme racine HTTP.
- Réponses des parties filtrées individuellement ; pas de diffusion globale des réponses secrètes.
- Origines exactes configurables ; `null` autorise le renderer Windows depuis `file:` mais ne remplace jamais l’authentification.
- HTTPS/WSS et reverse proxy nécessaires sur Internet. Pas de chat, de messagerie libre ou de notifications mobiles.
- Binaire non signé, icône Electron par défaut ; prévoir signature et identité visuelle finale avant distribution publique.
- Pas encore de signalement/modération centrale, d’effacement complet de compte, de récupération, de liste de déblocage, de sauvegarde de partie ou de synchronisation multi-serveurs.

Avant une ouverture publique : revue de sécurité, politique de confidentialité, cycle de vie des invités, modération et supervision. Sauvegarder régulièrement SQLite avec une procédure compatible WAL, pas seulement le fichier principal pendant les écritures.

## Vérifications

- `npm.cmd run typecheck` : typage client, serveur et moteur.
- `npm.cmd test` : moteur, confidentialité, règles de score, traductions, authentification, salons, amis, invitations, reconnexion, transfert d’hôte et sortie hors connexion.
- `npm.cmd run dist:win` : build web, bundle serveur et portable Windows x64.
- `npm.cmd run test:desktop` : véritable application Windows compilée, partie locale bilingue, largeur mobile, illustrations, invité/amis/invitation, partie distante et restauration de l’invité après redémarrage de l’application.
- `npm.cmd audit --omit=dev` : dépendances d’exécution du client/serveur.

À la création de cette base, l’audit d’exécution est vierge ; l’audit complet remonte six alertes modérées sur les dépendances transitives de l’outillage de packaging. Ne pas exposer l’outillage de build comme service réseau et réévaluer les versions avant distribution publique.

## Migration restante du prototype

Le prototype reste disponible et n’est pas remplacé dans son dossier.

- [x] Moteur isolé et première boucle locale.
- [x] Interface français/anglais.
- [x] Invités et codes amis persistants.
- [x] Demandes, invitations et salons publics/privés.
- [x] Partie distante autoritaire et reconnexion courte.
- [x] Packaging Windows.
- [ ] Reprendre tout le catalogue de cartes et ses traductions.
- [ ] Reprendre les animations, avatars personnalisables et la direction artistique complète.
- [ ] Réintroduire les cartes personnalisées et gages facultatifs.
- [ ] Décider du stockage et du périmètre des scores cumulés.
- [ ] Packaging Android/iOS, tests tactiles et cycle de vie mobile.
- [ ] Déploiement d’un serveur partagé HTTPS.
