# La Porte

Jeu de soirée pour **2 à 10 personnes**. Nouvelle base TypeScript commune au navigateur mobile et à l’application Windows.

## Application Windows

Ouvrir **`release/La-Porte-0.4.1-Windows-x64.exe`** après compilation. C’est un exécutable portable Windows x64, sans installation de Node.js pour jouer.

- **Sur cet appareil** : jeu local sans connexion ni serveur.
- **Avec mes amis en ligne** : invité, code ami, demandes d’amis, invitations et salons publics/privés. Nécessite le serveur commun décrit ci-dessous.
- Français et anglais disponibles dans le sélecteur de langue.

L’exécutable n’est **pas signé** : Windows peut afficher un avertissement SmartScreen. Il n’est pas publié ni installé automatiquement.

## Développement

Prérequis : **Node.js 24 ou supérieur**, npm, Windows x64 pour générer le `.exe`.

Depuis la racine, dans PowerShell :

```powershell
npm.cmd ci
npm.cmd run dev
```

- Interface : <http://127.0.0.1:5173>
- Serveur : <http://127.0.0.1:3001>
- Vérification serveur : <http://127.0.0.1:3001/health>

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run dist:win
npm.cmd run test:desktop
```

Le dernier test utilise l’application Windows compilée, pas un navigateur simulant Electron.

## Créer un salon en ligne depuis l’application Windows

1. Double-cliquer sur `La-Porte-0.4.1-Windows-x64.exe`.
2. Choisir **Avec mes amis en ligne**, puis **Créer un salon**. Le serveur de cette application démarre automatiquement ; aucun terminal et aucun port à choisir.
3. Le salon indique que ce PC l’héberge, montre l’hôte et le code à partager. Copier le lien d’invitation ; les amis sur le même Wi-Fi peuvent l’ouvrir dans le navigateur, ou utiliser le code dans leur application.
4. Pour rejoindre depuis un autre `.exe`, coller le lien entier dans **Rejoindre avec un code** : l’application se règle sur le serveur du lien. Si seul le code a été partagé, les deux appareils doivent déjà être sur le même serveur.
5. Attendre que les amis apparaissent dans le lobby et se déclarent prêts ; l’hôte lance la partie.

Gardez l’application de l’hôte ouverte. Windows peut demander l’autorisation pare-feu : autoriser le réseau **privé**. Le serveur choisit automatiquement un autre port s’il détecte que le port habituel est déjà pris, et son URL est partagée avec le code.

Pour les mobiles qui ouvrent un lien sur le même Wi-Fi, l’application web servie par le PC affiche automatiquement le code du salon. Pour jouer depuis des réseaux différents, il faut toujours un serveur HTTPS accessible à tous ; cette fonction n’est pas hébergée par le projet.

Pour tester à deux sur le même PC, ouvre le `.exe` une deuxième fois ou clique sur **Ouvrir une fenêtre pour un deuxième joueur** dans le lobby. La fenêtre supplémentaire utilise le même serveur et un profil invité temporaire distinct. Les **demandes d’amis reçues** apparaissent en haut de l’écran en ligne, avec les boutons **Accepter** et **Ignorer**.

## Tester les amis et les parties en mode développement

1. Démarrer l’interface et le serveur : `npm.cmd run dev`.
2. Ouvrir le `.exe` et un navigateur à <http://127.0.0.1:3001> après `npm.cmd run build`. Le serveur sert aussi l’interface compilée.
3. Créer un invité différent sur chaque appareil/application.
4. Échanger les codes amis `LP-…`, envoyer puis accepter une demande.
5. Créer un salon public ou privé. Le créateur est l’hôte du salon. Il peut copier le code à 8 caractères et le transmettre ; ses amis le saisissent dans **Rejoindre avec un code**. Le code ami est facultatif.
6. Chaque joueur se déclare prêt. L’hôte lance la partie.

Les invités sont propres au serveur et au stockage de l’application/navigateur. Deux onglets d’un même navigateur partagent normalement le même invité : utiliser un autre profil de navigateur ou une fenêtre privée pour simuler un autre joueur.

### Depuis un téléphone sur le même Wi-Fi en mode développement

Sur le PC qui héberge le serveur, depuis la racine du projet :

```powershell
npm.cmd run host:lan
```

La commande compile le client et affiche les adresses réseau du PC (par exemple `http://192.168.1.20:3001`). Utiliser celle du Wi-Fi partagé. Si le pare-feu Windows le demande, autoriser l’accès sur le réseau privé.

- **Sur PC** : ouvrir l’adresse dans le navigateur ou la renseigner dans le `.exe` sous **Avec mes amis en ligne → Changer de serveur ou jouer sur le même Wi-Fi**.
- **Sur téléphone** : ouvrir la même adresse dans le navigateur. Le lien d’invitation du salon ouvre ce même écran avec le code prérempli.

Le PC qui fait tourner le serveur doit rester allumé. Le joueur qui crée le salon est l’hôte de la partie, même si le serveur tourne sur un autre PC.

`127.0.0.1` désigne toujours **l’appareil courant**, pas le PC d’un ami.

### Jouer à distance

Il faut déployer le serveur sur un hébergement commun avec un domaine **HTTPS**, un reverse proxy compatible WebSocket et un stockage persistant pour SQLite. Renseigner l’origine web exacte et `null` (client Windows chargé depuis un fichier) dans `ALLOWED_ORIGINS`. Chaque application Windows doit utiliser cette adresse HTTPS dans ses paramètres.

**Aucun serveur Internet n’est déployé par ce projet.** Une seule instance serveur est prise en charge ; ne pas lancer plusieurs réplicas indépendants.

## Architecture et périmètre

Voir [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Le prototype historique dans `DerriereLaPorte/` est conservé **sans modification**. Cette nouvelle version constitue une première base fonctionnelle, pas la migration complète de toutes ses animations, cartes, gages, cartes personnalisées et scores cumulés.

L’interface est responsive et utilisable sur navigateur mobile. **Aucun APK, application iOS ou paquet Capacitor n’est généré à ce stade.**
