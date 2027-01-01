# Neighbor settings

Edit a [neighbor definition](../content/neighbors/) to change its tuning, bounds, portrait style or translation keys. Edit the [language file](../content/i18n/) to change the wording. The [authoring guide](CATALOGS.md) explains how to add a variant. [Selection](../frontend/domain/neighbors.ts) uses its own random stream. [Behavior](../frontend/domain/behavior.ts) handles perception, movement and phase changes. The treat uses a free ground-floor tile.

[Private Duel](EN-LIGNE.md) uses a single shared owner regardless of the owner count set for solo and cooperation. Its capture wait and immunity are separate settings. Dogs still alert without catching a player.

Surprises uses the Normal cast and two floors. The villa puts a permanent tracker to sleep until a nearby sound wakes it. A temporary tracker cannot join a permanent one or a house with a detective, an athlete or more than two owners. The handyman can repair an escape door and must wait at timed barriers. Flour uses the detective's existing footprint history and does not change dog scent. See [houses and events](HOUSES.md) for all thresholds.

## Original 1.7.0 settings

Dans **Administration et jeu.command**, ouvrir **Drôles de voisins**. Les modifications portent sur les nouvelles parties. Utiliser uniquement le pilotage local de démonstration pour les essais. L’album reste sur l’appareil.

## Qui peut habiter la maison ?

| Personnage | Facile | Normal | Difficile | Défi | Première maison possible en Défi |
| --- | ---: | ---: | ---: | ---: | ---: |
| Voisin classique | 60 | 20 | 15 | 20 | 1 |
| Dormeur | 40 | 25 | 15 | 20 | 2 |
| Détective | 0 | 20 | 20 | 15 | 4 |
| Sportif | 0 | 0 | 15 | 15 | 7 |
| Mamie | 0 | 20 | 15 | 15 | 3 |
| Bricoleur | 0 | 15 | 20 | 15 | 5 |
| Chien | 0 % | 12 % | 25 % | 22 % | 8 |

Chaque propriétaire reçoit un poids de 0 à 100. Zéro l’exclut. Les poids sont rapportés au total des candidats disponibles. Au moins un humain doit être disponible dès la première maison de chaque mode. Le seuil de chaque personnage ne concerne que le Défi. La présence du chien est un tirage séparé.

- **Facile** donne le temps d’apprendre le cône de vision et la marche discrète. En **Normal**, on apprend à effacer ses traces, quitter une cachette et détourner l’attention. En **Difficile**, il faut aussi anticiper le sprint. La vitesse de base et le délai de détection suivent toujours la difficulté et la progression.
- **Défi** commence avec le voisin classique. Les nouvelles possibilités arrivent une par une. Les maisons 5, 10, 15 et suivantes restent secrètes. La maison 6 laisse le temps d’essayer les pièges avant le sportif. Par défaut, deux propriétaires patrouillent dès la maison 11. Toutes les pièces restent nécessaires.
- Un humain présent dans la maison précédente conserve 18 % de son poids. Le second propriétaire diffère du premier quand le choix le permet. Le tirage préfère éviter le cumul sportif et détective. Le chien se repose après une apparition et accompagne au plus deux propriétaires. Les réglages initiaux évitent de le combiner avec le détective ou le sportif. Une sélection manuelle très restrictive peut forcer ces associations.
- En solo, la dernière rencontre du profil sert aussi pour une nouvelle partie. Un nouveau salon duo commence sans lire les albums des enfants. Le serveur tient compte de la maison précédente dans sa propre série.


## Combien de temps pour réagir ?

Les durées sont exprimées en secondes de simulation, modifiables par dixième de seconde.

| Réglage | Départ | Plage | Raison |
| --- | ---: | ---: | --- |
| Sieste | 5 | 2 à 15 | Après 6 s calmes, laisser le temps de traverser une pièce. Le réveil dure 0,8 s. |
| Sprint | 1,2 | 0,5 à 2 | L’annonce de 0,8 s laisse un choix de direction. La pointe de vitesse atteint 155 % de l’allure. |
| Récupération | 3 | 2 à 10 | À 55 % de l’allure, le joueur peut reprendre de l’avance. |
| Empreintes | 4 | 1 à 10 | À pas discrets, la durée tombe à 35 %, soit 1,4 s au départ. |
| Odeurs | 7 | 2 à 15 | Le chien conserve un indice plus longtemps. Il ne capture jamais et mange pendant 8 s. |
| Inspection | 2,5 | 2 à 8 | Le joueur peut lire la jauge et sortir. Mamie se déplace à 72 % de l’allure habituelle. |
| Désamorçage | 1,5 | 0,5 à 3 | Le joueur peut récupérer une pièce pendant les travaux. Une porte se rouvre seule au bout de 2,5 s si personne ne la répare avant. |

Les deux listes d’indices contiennent au plus 18 éléments chacune. En duo, les joueurs partagent ces listes, le chien, les propriétaires et les exploits de la maison. Les deux inventaires restent individuels. Le serveur reçoit les commandes des joueurs, arbitre les interactions et transmet les états aux deux appareils. Le premier départ et chaque maison suivante exigent deux confirmations distinctes. En cas de coupure, la place reste réservée jusqu’à une minute.

## Données et retour arrière

Le schéma 4 préserve les positions, les états, les durées, les traces et les marqueurs de rencontre. La lecture des schémas 1 à 3 conserve les propriétaires classiques dans la maison en cours. Les progrès de l’album commencent à la première rencontre sous 1.7.0. Les résultats passés ne sont pas estimés. Une fiche est comptée une fois par maison, même en présence de deux propriétaires identiques. Une victoire correspond à toutes les pièces de la maison.

Les règles antérieures sans champ `neighbors` restent acceptées. Aucune migration D1. La validation, les droits du pilotage et le contrôle de révision protègent aussi les nouveaux champs. Pour annuler un réglage, réappliquer les valeurs précédentes depuis le pilotage concerné. Pour écarter une personnalité, mettre son poids à zéro en conservant un choix valide. Préférer un correctif lisant le schéma 4 à un retour vers le client 1.6.1. Conserver les données du navigateur. Les deux clients et le serveur doivent prendre en charge la présentation avant de jouer ensemble.

[Browser tests](../tests/browser/voisins.spec.mjs) · [Décisions archivées](adr/README.md)
