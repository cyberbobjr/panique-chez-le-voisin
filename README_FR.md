# Panique chez le voisin !

[English](README.md) · **Français**

Un jeu d’infiltration en pixel art pour les moins de 12 ans. Dirige un raton laveur dans la maison du voisin, ramasse les pièces et file avant de te faire attraper.

**[Jouer en ligne](https://raton.promptima.app/)** · [Guide du joueur](LISEZ-MOI.txt) · [Journal des versions (en anglais)](CHANGELOG.md)

![Menu principal avec le raton laveur et le choix de la difficulté](docs/captures/menu.png)

Le jeu fonctionne sur ordinateur, tablette et téléphone, en solo hors ligne ou à deux en ligne. Il est disponible en français, anglais, portugais, espagnol, allemand et italien. Il ne contient ni publicité, ni achat en argent réel, ni chat libre.

## Le jeu

Chaque maison est générée avec ses pièces, ses meubles, ses cachettes et ses occupants. Les voisins patrouillent avec un cône de vision et entendent les pas. Il faut passer dans leur dos, marcher doucement, se cacher ou les distraire.

![Partie en cours dans une maison avec deux voisins et un chien](docs/captures/partie.png)

### Modes

| Mode | Objectif |
| --- | --- |
| Facile | 20 pièces, 1 niveau, 3 minutes |
| Normal | 40 pièces, 2 niveaux, 3 minutes |
| Difficile | 60 pièces, 3 niveaux, 3 minutes |
| Défi | Série de maisons sans fin. Toutes les pièces sont requises pour passer à la suivante, et le score se cumule. |
| Surprises | 40 pièces sur deux étages, avec une annonce avant chaque événement. En solo ou à deux. |

En Défi, deux propriétaires patrouillent dès la maison 11. Les maisons 5, 10, 15 et suivantes sont secrètes et cachent un trésor facultatif par étage.

Choisis la villa, la maison des robots, le château, l’aquarium, la pâtisserie ou le magasin de jouets, ou laisse le jeu choisir. Marche doucement sur le parquet, découvre un passage secret ou saute par-dessus une allée. Les records sont séparés entre le jour et la nuit.

En Surprises et au fil du Défi, guette la panne, la pluie de pièces, le chien, le grand ménage et les ballons d’anniversaire. Les pièces bonus et les ballons rapportent des pièces de boutique. Tu peux gagner sans les ramasser.

### Voisins

Une présentation annonce les occupants et leur point faible avant chaque maison. Le chronomètre démarre avec **Commencer**.

![Présentation du bricoleur, du dormeur et du chien pisteur](docs/captures/voisins.png)

| Personnage | Comportement | Parade |
| --- | --- | --- |
| Voisin | Poursuit dès qu’il voit le joueur | Tourner derrière un mur |
| Dormeur | Se réveille au moindre bruit | Marcher doucement pendant sa sieste |
| Détective | Suit les empreintes | Avancer doucement pour les effacer plus vite |
| Sportif | Sprinte puis reprend son souffle | Profiter de sa pause |
| Mamie | Vérifie les cachettes | Sortir avant la fin de la jauge |
| Bricoleur | Désamorce les pièges | Ramasser des pièces pendant ses travaux |
| Chien pisteur | Suit l’odeur et aboie, sans jamais attraper | Lui donner la friandise |

### Objets et cachettes

- **Bêtises :** télévision, réveil, peluche, savon, portes à fermer, carton et peau de banane.
- **Bonus :** éclair, lunettes de camouflage, aimant, horloge et plume pour courir sans bruit.
- **Passages :** escaliers et conduits d’aération.
- **Trésors :** clés et coffres, qui rapportent des pièces de boutique.

Une mission du jour et un bilan des exploits complètent chaque maison.

### Boutique et collection

Les pièces ramassées servent à débloquer 6 animaux et 11 costumes, tous combinables. La boutique contient aussi 35 succès et l’album gratuit des 7 personnages rencontrés.

| Animaux | Costumes |
| --- | --- |
| ![Onglet Animaux de la boutique](docs/captures/animaux.png) | ![Onglet Costumes de la boutique](docs/captures/costumes.png) |

### Jouer à deux

Crée un salon privé et invite un ami avec le code ou le QR code. Utilisez la même version et confirmez chacun les règles avant le départ.

- **Coopération** · Vous partagez le butin. Pour libérer ton ami, approche-toi et appuie sur le bouton d’action. Les cinq modes sont disponibles.
- **Duel de ratons** · En Facile, Normal, Difficile ou Surprises, chacun ramasse ses pièces. Le plus grand score gagne après trois minutes ou à la dernière pièce. Une égalité reste une égalité. Si le voisin t’attrape, tu gardes tes pièces et tu reviens au départ après cinq secondes avec trois secondes de protection. Le premier à toucher un bonus le garde. Il n’y a pas de bonus de temps.
- Une coupure fige le jeu pendant une minute au maximum. En Duel, si tu abandonnes ou si tu ne reviens pas à temps, ton ami gagne. Chacun garde ses pièces. Pour une revanche, vous devez être d’accord tous les deux.

![Salon privé avec choix du style de jeu et de la difficulté](docs/captures/duel.png)

### Commandes

| Action | Clavier | Tactile |
| --- | --- | --- |
| Se déplacer | Flèches ou ZQSD | Joystick à gauche |
| Marcher sans bruit | Maj pendant le déplacement | Petit glissement du pouce |
| Agir | Espace | Bouton à droite |
| Mettre en pause | Échap | Bouton Ⅱ |

Sur petit écran, la caméra suit l’animal. Le bouton **Plan** affiche tout l’étage.

<img src="docs/captures/telephone.png" alt="Partie sur téléphone en portrait avec le joystick" width="260">

## Jouer sans installation

- **En ligne :** ouvrir [raton.promptima.app](https://raton.promptima.app/). Après un premier chargement complet, le site s’ajoute à l’écran d’accueil et le solo fonctionne sans connexion.
- **Avec un seul fichier :** télécharger [Panique.html](Panique.html) et l’ouvrir dans un navigateur. Ce fichier contient tout le jeu solo.
- **Sur une tablette du même Wi-Fi :** sur un Mac équipé de Node.js, double-cliquer sur `Jouer sur tablette.command`, puis ouvrir l’adresse affichée.

La partie, les records et la collection sont conservés dans le navigateur. Effacer les données du site les supprime.

## Installation

Prérequis : [Node.js](https://nodejs.org/) 22.18 ou plus récent.

```sh
git clone https://github.com/cyberbobjr/panique-chez-le-voisin.git
cd panique-chez-le-voisin
npm install
```

L’installation crée trois fichiers de configuration à partir des modèles `.example.json`. Ils n’ont pas besoin d’être modifiés pour jouer, développer ou lancer la démonstration locale. Voir [Configuration Cloudflare](#configuration-cloudflare) pour les autres usages.

## Lancement

| Commande | Usage |
| --- | --- |
| `npm run dev` | Lancer le jeu solo en développement |
| `npm run preview` | Compiler puis lancer la démonstration complète, avec duo et pilotage |
| `npm run admin` | Ouvrir le diagnostic local |
| `npm test` | Exécuter les tests automatisés |
| `npm run build` | Vérifier les types et générer `dist/` et `Panique.html` |

Avec `npm run preview`, le jeu s’ouvre sur `http://127.0.0.1:8791/` et le pilotage sur `http://127.0.0.1:8791/pilotage/`. Les données restent sur l’ordinateur.

Les tests dans le navigateur demandent une compilation et Chromium :

```sh
npx playwright install chromium
npm run build
npx playwright test tests/browser/canailles.spec.mjs tests/browser/voisins.spec.mjs tests/browser/neighbor-art.spec.mjs
```

## Architecture

Le projet est écrit en TypeScript, avec Three.js pour le rendu et un secours Canvas 2D. Les services en ligne utilisent Cloudflare Pages, Workers, Durable Objects et D1.

| Dossier | Rôle |
| --- | --- |
| [`content/`](docs/CATALOGS.md) | Un fichier typé par élément du jeu avec ses règles, ses références visuelles et ses clés de traduction |
| [`content/i18n/`](content/i18n/) | Un fichier JSON par langue pour le jeu, les catalogues, le pilotage et le diagnostic local |
| `shared/domain/` | Règles, génération des maisons et profil, utilisés par le jeu, les salons, l’API et le pilotage |
| `shared/application/` | Messages des salons, codec de leurs textes et codes d’usage |
| `frontend/application/` | Sessions, records, sauvegardes, place dans un salon et contrats externes |
| `frontend/adapters/` | Interface, entrées, rendu, son, traductions et stockage local |
| `duo/` | Serveur des salons à deux |
| `functions/`, `server/api.ts` | Points d’entrée et traitement des requêtes HTTP |
| `server/application/`, `server/adapters/` | Ports de persistance et adaptateur D1 injecté depuis `server/cloudflare.ts` |
| `migrations/` | Schéma de la base |
| `dashboard/`, `admin/` | Pilotage des réglages et diagnostic local |
| `tests/` | Tests du moteur, des services et du navigateur |

## Configuration Cloudflare

Ces fichiers sont ignorés par Git. Les compléter uniquement pour la préproduction, l’administration ou les mesures de production.

| Fichier | Contenu |
| --- | --- |
| `cloudflare.local.json` | Identifiants du compte et de la zone |
| `wrangler.preprod-db.json` | Base D1 de préproduction |
| `wrangler.prod-admin.json` | Base D1 de production |

Les noms des services et du domaine correspondent au déploiement d’origine. Il faut les adapter pour héberger une autre instance. Le [guide d’exploitation](docs/EN-LIGNE.md) décrit la préproduction, le pilotage, la confidentialité et la publication.

## Documentation

- [Guide du joueur](LISEZ-MOI.txt)
- [Voisins et équilibrage](docs/VOISINS.md)
- [Maisons, événements et critères des succès](docs/HOUSES.md)
- [Services en ligne](docs/EN-LIGNE.md)
- [Décisions de conception](docs/adr/README.md)
- [Évolutions prévues](PLAN.md)
- [Consignes pour les agents de développement](AGENTS.md)

## Licence

Projet distribué sous [licence MIT](LICENSE). Les bibliothèques tierces conservent leurs propres licences.
