# Panique chez le voisin !

## Feuille de route du 31 décembre 2026

Le [registre des ADR](docs/adr/README.md) fait référence pour les prochaines évolutions. Les notes de conception et hypothèses antérieures ci-dessous restent historiques.

Les [prompts par version](prompts/README.md) regroupent les consignes d’implémentation, de recette et de livraison locale.

| Cible | Périmètre | Décisions |
| --- | --- | --- |
| 1.6 | Sept bêtises, expressions, victoires par costume, bilan, missions, maisons secrètes, défis et notifications | 0001 à 0014 |
| 1.7.0 réalisée en local | Drôles de voisins, chien, présentation synchronisée, album, huit succès et pilotage | 0015 à 0020 et 0058 à 0061 |
| 1.8.0 published | Six houses, 17 mechanics, Surprises, five events and 15 badges | 0021–0044 and 0062–0064 |
| 1.9.0 prepared locally | Private Duel, two-player interface and technical improvements. Includes the Aquarium water jet fix. | [0050](docs/adr/archives/ADR-0050-v1.9.0-duel-de-ratons.md) |
| 2.0 | One initially empty cabin with a shared layout across six environments, furniture, decoration, collections, extensions and optional companions. Prepare the save format for optional account backup. | 0051–0057, [0065](docs/adr/ADR-0065-v2.0.0-cabin-backup.md) |

Once players can sign in to a recoverable account, they will be able to back up and restore their private cabin on another device. Online backup has no release date yet. The local cabin remains playable offline.

Advanced cooperation and quick messages (ADRs 0045–0049) are deferred without a release target. Existing shared loot and partner rescue remain available in cooperation.

## 1.9.0 acceptance

[Browser tests](tests/browser/) cover the Duel rules, two-player screens, control panel, five stable event banners and the Aquarium jet. Production publication is separate. ADRs 0045–0049 remain deferred and 0051–0057 are still planned.

## 1.8.0 acceptance

See the [balance guide](docs/HOUSES.md) and [house tests](tests/browser/houses.spec.mjs). The HTTPS smoke test passed after publication. Touch controls, audio and performance still need checking on a physical tablet. ADRs 0045–0057 were open at that release.

## Recette 1.7.0

The [initial settings](docs/VOISINS.md) introduce owners in houses 1–7, a dog from house 8 and a second owner from house 11. See the [neighbor tests](tests/browser/voisins.spec.mjs).

## Conception initiale

Jeu solo sur navigateur pour les moins de 12 ans, sur ordinateur et tablette. Le raton laveur a trois minutes pour ramasser le plus de pièces possible. Le voisin le poursuit dès qu’il le repère. Se faire voir déclenche la course, se faire attraper termine la partie. Le score reste acquis.

[Maison en vue verticale à 90°](docs/captures/partie.png)

## Règles

| Difficulté | Niveaux de la maison | Pièces | Voisin | Détection | Bonus |
| --- | ---: | ---: | --- | --- | --- |
| Facile | 1 | 20 | Lent | Tolérante | Nombreux |
| Normal | 2 | 40 | Moyen | Normale | Réguliers |
| Difficile | 3 | 60 | Rapide | Rapide | Rares |

Le total affiché dépend de la difficulté. Le 55 de la maquette est illustratif. Le menu présente le dernier score et le record local du mode choisi, avec un grand bouton Jouer. À la capture ou à la fin du temps, afficher le score, célébrer un éventuel record et proposer Rejouer ou Menu.

Les bonus s’activent au contact. L’éclair accélère pendant 5 s, le fantôme rend invisible pendant 5 s, l’aimant attire les pièces proches pendant 10 s et l’horloge ajoute immédiatement 15 s.

## Ordre de réalisation

1. **Première partie jouable.** Installer TypeScript, Vite et Three.js. Afficher un étage test avec caméra orthographique. Séparer le rendu des positions, collisions et règles. Tester la collecte unique, le compteur et le passage du menu au bilan.
2. **Commandes.** Flèches ou ZQSD, Espace pour interagir et Échap pour la pause. Sur tablette, joystick à gauche, action à droite et pause en haut. Vérifier qu’on peut se déplacer et interagir simultanément. Afficher l’action uniquement à proximité d’une cible.
3. **Maison aléatoire.** Générer les pièces, passages, boucles de fuite, escaliers, meubles et cachettes. Vérifier après placement que chaque pièce d’or est accessible et que le départ est hors de vue. Conserver les objets collectés lors des changements d’étage. Garder la graine pour reproduire les défauts.
4. **Voisin.** Alterner patrouille, alerte, poursuite et recherche. Utiliser les mêmes obstacles pour le cône visible et la détection. Permettre au voisin de suivre le joueur dans les escaliers. Vérifier qu’il perd sa trace derrière un obstacle et que seul le contact déclenche la capture.
5. **Modes et bonus.** Configurer les trois difficultés et leurs records séparés. Tester les durées, l’ajout de temps et la pause qui fige le jeu et les bonus. Vérifier les records après rechargement du navigateur.
6. **Habillage et essais.** Animer les pièces, le +1, le portrait du raton, les boutons et les jauges. Signaler le danger par un symbole et le temps restant par un décompte lisible même sans son. Tester plusieurs tailles d’écran et des séries de maisons dans les trois modes.

## Évolution 3D

Conserver dans les données la position au sol, le niveau et la hauteur des obstacles. Une future caméra isométrique permettra de rendre translucides les murs situés entre la caméra et le raton. Cette transparence visuelle ne modifiera ni les collisions ni la vision du voisin.

## Hypothèse à tester

Proposer une victoire immédiate à la dernière pièce, avec le temps restant affiché au bilan. Cela évite d’attendre la fin du chronomètre dans une maison vide.

## Prochaines évolutions

Décisions du 30 décembre 2026 pour les prochaines sessions. Conserver le solo hors ligne et le domaine raton.promptima.app. Le site professionnel newscap.app reste séparé.

1. Pseudo facultatif. Proposer des combinaisons de mots validées, adaptées aux enfants. Éviter nom réel, adresse électronique et texte libre public. Autoriser le jeu sans compte.
2. Classement distant Cloudflare. Adapter le port LeaderboardPort dans frontend/application/ports.ts à un Worker et à D1. Séparer les classements selon le mode et l’éclairage. Un identifiant de partie unique protège contre les doublons lors des reprises. Valider les résultats côté serveur avant publication, limiter les soumissions et distinguer les records locaux des résultats vérifiés. Prévoir une interface de modération protégée avec Cloudflare Access et vérification des droits côté serveur. Les fonctions publiques ne doivent jamais embarquer de secret d’administration.
3. Multijoueur à deux. Prévoir deux ratons identifiables, une invitation par code privé, une simulation commune et la reconnexion. Étudier une salle par Durable Object avec WebSocket et arbitrage côté serveur. Tester la collecte simultanée, les changements d’étage et les déconnexions. Décider ensemble si les deux joueurs coopèrent ou se disputent le score. Aucun chat libre prévu.

Le profil, les parties et les records restent locaux en version 1.0.0. Les services distants ci-dessus ne sont pas activés.
