# Panique chez le voisin !

[Jeu autonome](Panique.html) · [Guide ordinateur et tablette](LISEZ-MOI.txt) · [Aperçu de la partie](docs/recette-1.7.0/partie.png)

Le fichier HTML regroupe l’illustration, le style, le jeu et Three.js. Après une mise à jour du lanceur, arrêter le précédent avec Ctrl + C puis relancer `Jouer sur tablette.command`. Le lanceur macOS partage uniquement ce fichier à la racine du serveur HTTP sur le port 8173 des interfaces privées du Mac. Le QR code est facultatif et utilise qrcode-terminal quand npm le fournit.

## Version 1.7.0 – Drôles de voisins

[Album et équilibrage](docs/VOISINS.md) · [Recette illustrée](docs/recette-1.7.0/README.md)

Avant chaque maison, découvre les occupants et leur point faible. Le temps démarre avec **Commencer**, quand les deux joueurs sont prêts en duo. Une reprise en cours de jeu revient directement sur le plateau. L’album gratuit **Voisins** compte les rencontres et les victoires contre chacun des six propriétaires et le chien. Les huit nouveaux succès portent le total à vingt.

Le schéma 4 enregistre le cycle des voisins, les traces, la friandise et les rencontres. Les sauvegardes des schémas 1 à 3 reprennent avec leurs voisins classiques et leur plan d’origine. Les données de collection, pseudonymes et records gardent leurs clés. La configuration existante reste utilisable sans modification de D1.

Les deux joueurs d’un salon doivent utiliser la version 1.7.0 avec le serveur correspondant. L’archive solo fonctionne sans connexion. La version publique peut être antérieure à cette préparation locale.

### Contenu conservé de la 1.6.1 – Les petites canailles

[Registre des 61 décisions](docs/adr/README.md) · [Guide de jeu](LISEZ-MOI.txt)

Les joueurs qui ouvrent une nouvelle version voient les nouveautés une fois, dans la langue du jeu. L’aide permet de les relire. À chaque publication, actualiser les quatre points dans `frontend/adapters/browser/updates.ts` et leurs traductions dans `i18n.ts`. Le numéro provient de `package.json`.

La boutique plein écran propose les onglets Animaux, Costumes, Succès et Voisins. Le raton est gratuit. La souris, le singe, le renard, le lapin et le panda coûtent respectivement 10, 20, 30, 40 et 50 pièces de jeu. Tous les costumes se combinent avec chaque animal. Les nouvelles parties solo et duo reprennent le choix du joueur. Une partie sauvegardée conserve son apparence.

Les ADR 0001 à 0014 couvrent la 1.6. L’interrupteur de l’ADR 0005 a été retiré depuis, sans déplacer les autres objets des anciennes maisons. La télévision, le réveil, la peluche, le savon, la porte et le carton se commandent avec Espace ou le bouton d’action. Le portrait réagit au soupçon et à la poursuite. La pause et le bilan présentent les exploits de la maison et la mission du jour. Chaque costume a son geste de victoire.

Les maisons 5, 10, 15 et suivantes du Défi deviennent des maisons secrètes. La rotation des thèmes, le cumul et les paliers restent inchangés. Chaque étage propose un trésor facultatif. En duo, les exploits sont communs. Pour tester ces nouveautés en duo, utiliser le client et le serveur de la même version.

Les sauvegardes de schéma 3 conservent le matériel, les effets temporaires, les compteurs et la mission. Les schémas 1 et 2 restent lisibles. Les nouveaux objets utilisent un tirage séparé sur des cases libres. Le plan, les pièces et la séquence de génération antérieurs sont préservés. Le test de reprise utilise une partie fictive de la 1.5 dans `tests/fixtures/`.

Vérifier la version locale avec `rtk npm test`, `rtk npm run build` puis `rtk npx playwright test tests/browser/canailles.spec.mjs tests/browser/voisins.spec.mjs tests/browser/neighbor-art.spec.mjs` avec Chromium installé. La compilation locale et la publication sont deux opérations distinctes.

## Jeu en ligne et pilotage

[Jeu en production](https://raton.promptima.app/) · [Administration de production sur ce Mac](http://127.0.0.1:8794/pilotage/)

Double-cliquer sur **Administration Production.command** ou lancer `rtk npm run admin:prod`. Vérifier le bandeau PRODUCTION avant de confirmer un changement. Cette interface agit sur les nouvelles parties publiques. L’adresse de pilotage sur Internet est fermée.

Au premier démarrage, choisir les deux mots et les chiffres du pseudo avec les tuiles ou utiliser le dé, puis choisir un portrait. Le pseudo et le portrait sont visibles dans le menu. Le jeu vérifie automatiquement la disponibilité. « OK » confirme le profil et l’enregistre sur le serveur. Hors connexion, la tablette le garde et réessaie automatiquement au retour du réseau. Les anciens profils locaux restent locaux jusqu’à validation. Le fichier autonome fonctionne sans serveur.

Pour le jeu installé, ouvrir le site une première fois avec Internet et attendre la fin du téléchargement avant de passer hors ligne. Conserver les données de l’application sur la tablette. Le solo et la reprise fonctionnent alors sans connexion. Le duo nécessite Internet.

Quand une mise à jour est prête, le numéro du menu devient **↻ v…**. Le toucher applique la nouvelle version, même si la tablette vient de perdre Internet. Pour quitter une ancienne version sans bouton, laisser le jeu télécharger la mise à jour en ligne, fermer complètement le jeu et ses onglets, puis rouvrir. Ne pas effacer les données du navigateur.

En duo, garder le jeu ouvert en cas de coupure. La partie se fige pour les deux enfants dès que la coupure est détectée. La place reste réservée jusqu’à une minute. La reconnexion est automatique. Si une pause était en cours, toucher **Reprendre à deux**.

Le pilotage sépare les réglages de Facile, Normal et Difficile pour les parties simples, solo et duo. Chaque ligne règle le nombre de propriétaires, la durée et la vitesse après détection. Le Défi garde ses paliers et son réglage de poursuite. La console de production distingue les requêtes HTTP, les sondages de robots probables, les blocages et les parties déclarées.

Les liens **Cloudflare** du pilotage ouvrent le trafic du site, le projet Pages et les mesures de la base D1. Les profils enregistrés sur le serveur figurent dans l’onglet **Pseudos**. On peut y rechercher une réservation, consulter ses compteurs par mode, la suspendre, la rétablir ou la supprimer.

### Préproduction Cloudflare

Pour la base Cloudflare privée, double-cliquer sur **Administration D1.command** ou lancer `rtk npm run preprod`. Ouvrir [le tableau de bord D1](http://127.0.0.1:8793/pilotage/) puis [le jeu associé](http://127.0.0.1:8793/). L’interface et les salons tournent uniquement sur le Mac. Les données en ligne sont celles de la préproduction européenne `raton-rafgab-preprod`. Cette commande ne publie rien. Elle requiert une session Wrangler autorisée sur ce compte.

### Démonstration entièrement locale

Double-cliquer sur **Administration et jeu.command**, ou lancer `npm run preview`. Ouvrir [le tableau de bord](http://127.0.0.1:8791/pilotage/) puis [le jeu](http://127.0.0.1:8791/). Les données restent sur ce Mac. Le lanceur émule Pages, D1 et les salons privés. Voir [le guide du service](docs/EN-LIGNE.md) pour les réglages, les tests, les coûts et le déploiement.

## Développement

Avec Node.js 22.18 ou plus récent, lancer `npm install` puis `npm run dev`. L’installation crée `cloudflare.local.json`, `wrangler.prod-admin.json` et `wrangler.preprod-db.json` à partir des modèles `.example.json`. Ces fichiers ignorés par Git reçoivent les identifiants Cloudflare, nécessaires uniquement pour l’administration de production et la préproduction. Utiliser `npm test` pour les contrôles du moteur. `npm run build` vérifie les types, produit le site statique dans `dist/` et régénère `Panique.html`.

### Architecture hexagonale

- `frontend/domain/` contient la simulation, la génération des maisons et le profil. Le domaine fonctionne dans les tests sans DOM, stockage ni Three.js.
- `frontend/application/` coordonne les parties, les records et les sauvegardes. Le port de stockage est injecté dans la session. Le format de sauvegarde possède son propre numéro de schéma, indépendant de la version commerciale. Si le générateur change, conserver le générateur de chaque schéma accepté ou migrer les anciennes cartes avant toute reprise.
- `frontend/adapters/browser/` branche le clavier et le tactile, la traduction, le son et le dessin Three.js avec secours Canvas. Le fichier `main.ts` assemble les composants. `frontend/adapters/storage/local.ts` implémente le stockage dans le navigateur.
- `admin/` fournit un second point d’entrée local. Lancer `npm run admin`, puis ouvrir le jeu depuis le tableau pour partager la même origine. Le tableau affiche la version, le profil local, la partie et les scores par mode et éclairage. Il permet d’exporter un bilan JSON. Il ne voit ni les joueurs distants, ni les parties ouvertes sur une autre adresse. La page distante de pilotage est servie par une Function distincte. Les fichiers statiques de `dist/` seuls ne suffisent plus pour les fonctions en ligne.
- Les évolutions prévues sont dans [le plan du jeu](PLAN.md#prochaines-évolutions).

### Versions et publication

Le double-clic sur **Publier sur Cloudflare.command** lance la production avec la version de `package.json`. Le lanceur exécute les tests, compile le jeu, prépare le serveur duo et les Functions, contrôle les accès Cloudflare, publie le Worker puis le site et vérifie le domaine public avec Chrome. Les deux transferts sont successifs. Les salons en cours peuvent être interrompus.

| Objectif | Commande depuis la racine |
| --- | --- |
| Simuler la publication en local | `rtk npm run deploy -- --dry-run` |
| Préparer un nouveau numéro une seule fois | `rtk npm run release -- minor` (ou `patch`, `major`) |
| Publier une version préparée | `rtk npm run deploy -- --production --version X.Y.Z` |
| Préparer les fichiers pour le connecteur Cloudflare dans Codex | `rtk npm run deploy -- --prepare-mcp --version X.Y.Z` |
| Vérifier le site sans redéployer | `rtk npm run verify:production` |

Remplacer X.Y.Z par la version attendue. La commande npm sans option simule la publication. Le lanceur Finder sans argument publie avec Wrangler. Dans un terminal Codex privé de réseau, le skill prépare les fichiers localement puis utilise le connecteur Cloudflare pour les envoyer. Le lanceur seul ne peut pas appeler ce connecteur. Les anciens arguments de montée de version sont refusés par le lanceur. Voir le [guide de reprise](docs/EN-LIGNE.md#mise-en-ligne-et-retour-arrière) et le [skill Codex du projet](skills/raton-release/SKILL.md).

## Recette tactile

Sur une tablette, tourner l’écran pendant une partie, poser le pouce gauche en bas à gauche, le faire glisser hors de sa zone initiale puis relâcher. Vérifier l’arrêt immédiat. En mode Normal, monter avec le pouce droit en maintenant le déplacement du gauche. Revenir au rez-de-chaussée et vérifier les pièces déjà prises. Mettre en pause, changer d’onglet et revenir. Le minuteur doit rester figé jusqu’à la reprise.

La version livrée est en vue verticale 2D. Le rendu isométrique et la transparence des murs sont une évolution ultérieure.

## Collection et variantes

Le profil local est géré par `profile.ts`. Il conserve les achats, les succès et les préférences de thème et d’éclairage. Les coffres et trésors alimentent uniquement le solde de la boutique. Les tests de `tests/extras.mjs` couvrent les objets, la progression, les costumes et le changement de visibilité.

## Musiques

Les originaux M4A fournis restent dans `assets/`. Les copies MP3 stéréo 128 kbit/s dans `assets/web/` sont intégrées par Vite à partir de `index.html`. Pour le site, la compilation sépare les trois pistes et les ajoute au cache hors ligne. Le jeu autonome et le lanceur tablette utilisent uniquement `Panique.html`. Après avoir remplacé une copie MP3, relancer `npm run build`.

`music.ts` gère les boucles et les fondus avec le même contexte audio que les bruitages. Le bouton de son agit sur les deux. La musique attend un geste de l’utilisateur. L’exploration et la poursuite reprennent chacune à leur position précédente.
