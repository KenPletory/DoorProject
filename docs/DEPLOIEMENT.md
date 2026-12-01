# Jouer sur Internet sans VPN

Render peut héberger un serveur La Porte commun, avec HTTPS et WebSocket. Le même service sert aussi le jeu dans le navigateur.

## 1. Mettre le code sur GitHub

Pousse la branche qui contient cette configuration et `package-lock.json`. Le dépôt peut rester privé si le compte GitHub connecté à Render y a accès. Le dossier `release/` et le `.exe` ne sont pas nécessaires sur GitHub.

Si GitHub refuse le push avec « Permission denied to StormLayne », utilise un compte qui a accès à `KenPletory/DoorProject`, demande l’accès, ou pousse vers un dépôt dont tu es propriétaire.

## 2. Créer le service Render

Le dépôt contient un Blueprint [`render.yaml`](../render.yaml) pour un premier essai gratuit. Dans [Render](https://dashboard.render.com/), choisis **New → Blueprint**, connecte le dépôt GitHub et sélectionne la branche contenant ce fichier. Vérifie que le service `la-porte` est sur le plan gratuit, puis lance le déploiement. Tu peux aussi configurer le service à la main :

Sur [Render](https://dashboard.render.com/), choisis **New → Web Service** et connecte le dépôt GitHub. Sélectionne la branche contenant les changements.

| Champ | Valeur |
|---|---|
| Language | Node |
| Root Directory | Laisser vide (racine du dépôt) |
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm run start -w @laporte/server` |
| Health Check Path | `/health` |
| Nombre d’instances | `1` |

Dans **Environment Variables**, ajoute :

| Nom | Valeur |
|---|---|
| `NODE_VERSION` | `24.18.0` |
| `HOST` | `0.0.0.0` |
| `ALLOWED_ORIGINS` | `null` (le client Windows charge son interface depuis un fichier) |

Render fournit `PORT` et `RENDER_EXTERNAL_URL`. Le serveur ajoute cette URL à ses origines autorisées. Sur un autre hébergeur, renseigne `PUBLIC_SERVER_URL` avec l’origine HTTPS du service, sans chemin.

Le plan gratuit suffit pour un premier essai entre amis. Il peut se mettre en veille et sa base SQLite n’est pas garantie après un redémarrage ou un redéploiement. Pour garder les profils et codes amis, choisis un plan compatible avec un disque persistant et, si tu le montes sous `/var/data`, configure `DATABASE_PATH=/var/data/la-porte.sqlite`. Les salons et parties sont en mémoire et se ferment quand le serveur redémarre, même avec un disque.

Déploie le service. Quand il est prêt, ouvre `https://ADRESSE-DE-TON-SERVICE.onrender.com/health` : tu dois voir `{"status":"ok"}`. Garde l’adresse HTTPS de base, sans `/health`.

## 3. Faire un premier essai

Pas besoin de recompiler tout de suite : les deux joueurs peuvent ouvrir la même adresse HTTPS dans leur navigateur. Pour utiliser le `.exe` actuel, ils peuvent aussi coller cette adresse dans **Avec mes amis en ligne → Paramètres avancés du serveur → Adresse du serveur**.

Chacun choisit son pseudo. L’un crée un salon privé et partage son code ; l’autre saisit le code dans **Rejoindre avec un code**. Quand les deux joueurs sont prêts, l’hôte lance la partie.

## 4. Générer le `.exe` préconfiguré

Sur ton PC de développement, ouvre PowerShell dans le dossier du projet puis utilise **l’adresse réelle** de Render :

```powershell
$env:VITE_PUBLIC_SERVER_URL = 'https://ADRESSE-DE-TON-SERVICE.onrender.com'
npm.cmd run dist:win
```

Le fichier `release/La-Porte-0.4.1-Windows-x64.exe` contient alors l’adresse par défaut. Les joueurs ouvrent directement **Avec mes amis en ligne** et n’ont pas besoin de configurer l’adresse. Si quelqu’un avait déjà enregistré une autre adresse, il peut cliquer sur **Utiliser le serveur en ligne commun** dans les paramètres avancés. Le jeu sur un seul appareil reste disponible sans Internet.
