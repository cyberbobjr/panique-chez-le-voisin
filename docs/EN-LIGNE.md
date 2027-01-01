# Panique · Operations

## 1.9.1 · Catalogs and localization

The site and room server use the same generated game catalog. Deploy the room server first, then Pages with its Functions. The release keeps protocol v2 and the existing save schema. No D1 migration or settings change is required. If a rollback is necessary, restore the previous compatible Pages and Worker deployments recorded in the local production log.

## 1.9.0 · Published on 2026-12-31

[Decision](adr/archives/ADR-0050-v1.9.0-duel-de-ratons.md) · [Room tests](../tests/room-duel.mjs) · [House settings](HOUSES.md)

### Private room lifecycle

A creator fixes the play style, difficulty, theme policy, lighting and validated rule snapshot. To change them, leave and create a room with a new code. This also invalidates both confirmations. The second player gets the same rules in their language. A third seat is refused. Two confirmations start the shared simulation. Cooperation retains rescue, shared loot and Challenge. Duel rejects Challenge and uses a single owner even if the corresponding solo mode uses more.

Duel resolves movement before contact. A contested pickup goes to the closer eligible player. Equal distances alternate priority within each pickup category, initialized from the house seed. The two reserved start cells are assigned from that seed too. The first regular coin and first power draws are independent. Clocks are filtered after generation. Chests and temporary event rewards increase only the collector's shop balance. Only regular coins decide the result. The authenticated server frame provides each seat's cumulative earnings. A local receipt keyed by match ID and seat is written in the same profile as the balance. A failed write is retried on subsequent frames. Recent receipts are retained for at least 24 hours and the latest 32 are kept. No Duel result is submitted to the cooperative records or usage modes.

The round ends on the last regular coin, when the shared clock expires or on a forfeit. Leaving during play or pause forfeits immediately. After a lost connection each seat has its own wall-clock deadline. At the deadline the missing player forfeits. If both go missing the first loss expires first. A returning player can read the settled result for five minutes. Two rematch votes prepare another seed, then the new briefing needs two confirmations. Returning to the room selection closes that seat.

### Protocol v2

The existing same-origin WebSocket route requires `v=2&live=1&intro=1&houses=1`. Creation also requires `style=coop` or `style=duel`. The invitation contains only the room code. Keep the private seat proof out of URLs and logs. A Duel tab caches its seat in session storage to reconnect after reload. The ticket is renewed during heartbeats, and expires after six minutes without renewal. The server independently checks the shorter reconnect deadline. Storage restrictions may prevent reload recovery. If the service restarts the in-memory room is lost.

Welcome, preview and board messages identify the round with `match` and the play style with `style`. Each command carries the match ID and an increasing connection-local `seq`. Commands are `begin`, `input`, `pause`, `resume`, `leave` and `rematch`. Only input carries movement and a context action. A plain ping and pong exchange detects silent connections. The server derives the actual action, positions, collision outcomes, scores and shop credits. The preview includes mechanisms on all floors. Board frames send the current floor and both players' state, including Duel countdowns, remaining time and any result. When a seat returns, a frame precedes the pause notice. Capture, immunity, effects, events and the timer freeze during a pause or connection loss.

### Settings and rollback

The optional `duel` object accepts all four fields together as whole seconds. Settings changes use the existing administrator role, revision check and audit log. Defaults apply to older configurations.

| Field | Default | Range |
| --- | ---: | ---: |
| seconds | 180 | 15–1800 |
| respawn | 5 | 1–30 |
| immunity | 3 | 1–30 |
| reconnect | 60 | 1–60 |

Respawn plus immunity must be shorter than the match. The local demo uses ports 8791 and 8792. No D1 migration or new binding is needed. A future release must pair the Worker and site. To roll back, drain rooms first, remove the optional `duel` field using the current settings revision and restore matching 1.8 Worker and Pages builds. Preserve player data and the audit log. Solo checkpoints still use schema 5 without Duel settings. Older clients ignore the new profile receipts and may drop them on write, so finish live rounds before rollback. Keep the 1.9 standalone file available.

## 1.8.0 · Published on 2026-12-31

[Production](https://raton.promptima.app/) serves 1.8.0. Five modes are available in solo and duo. The [house guide](HOUSES.md) describes the eight settings rows, event flags, defaults and compatibility. Missing `houses` and `surprises` fields are supported. No D1 schema migration is required. Existing usage modes 0–7 keep their meaning. Surprises uses 8 for solo and 9 for duo. Only the host contributes to aggregate duo totals. A guest needs a valid proof for personal statistics.

The HTTP handler receives access, settings, profiles and usage ports from `server/cloudflare.ts`. SQL and transactional batches live in `server/adapters/d1.ts`. Existing origin, role, revision and audit checks still apply. Use the local preview with fictitious accounts for all tests. The standalone file requires no service.

Both clients must support `live`, `intro=1` and `houses=1`. A stale client receives HTTP 409 before taking a seat. Refresh both clients. The room waits for separate confirmations, then sends each client its visible mechanisms and the shared calendar. A reconnect keeps the original rules and suspends the simulation while either seat is missing.

For an authorized release, keep matching Worker and Pages Functions versions together. Before rollback, drain active rooms and republish the previous compatible settings without the two optional fields using the current revision. Restore the matching Pages and Worker builds. Keep D1, its audit history and all browser storage intact. A 1.7 client cannot read schema 5. Retain the 1.8 standalone copy and use a compatible corrective build for affected saves. Keep usage rows 8 and 9 even if an older dashboard does not display them.

The following operational notes include earlier deployment history.

## Production publiée le 31 décembre 2026

Les identifiants de déploiement sont conservés dans `docs/PRODUCTION.local.md`, ignoré par Git.

[Jeu public](https://raton.promptima.app/) · [Administration sur le Mac](http://127.0.0.1:8794/pilotage/)

Le lanceur **Administration Production.command** ou `npm run admin:prod` ouvre le service local sur 127.0.0.1 port 8794 avec une session Wrangler autorisée. Le bandeau PRODUCTION identifie la base D1 européenne raton-rafgab-prod. Seuls les réglages confirmés sont publiés. Le jeu récupère les valeurs au retour au premier plan ou pendant son prochain rafraîchissement du menu. Une modification ne change pas les séries déjà commencées. L’administration ne doit jamais être exposée via un tunnel.

Direct Cloudflare dashboard links contain account and database identifiers. They appear only in builds made with `RATON_LOCAL_LINKS=1`, which `preview`, `preprod` and `admin:prod` set. Publishing always builds without them. Never publish a `dist/` folder produced by one of these local commands.

| Composant | Production |
|---|---|
| Pages | raton-news-cap, branche main, déploiement (identifiant local) |
| D1 | DB, raton-rafgab-prod, migrations 0001_game.sql et 0002_profiles.sql |
| Salons | ROOMS, classe Room SQLite du Worker raton-rafgab-duo, version (identifiant local) |
| Limitation des requêtes | GUARD, service privé du même Worker, 60 requêtes par minute par adresse réseau et catégorie, par site Cloudflare |
| Variables Pages | ONLINE_ENABLED=yes, aucune variable de dérogation locale ni origine d’administration distante |

Les profils, salons et statistiques ont trois compteurs de limitation séparés. Le service traite l’adresse réseau à cette fin sans l’inscrire dans D1. Les routes de pilotage sont refusées sur les deux hôtes publics. La vérification HTTPS via `node scripts/verify-production.mjs` utilise deux contextes Chrome temporaires, sans publier de pseudo ou de réglage. Elle intercepte les événements de mesure et simule l’enregistrement du profil. La réservation réelle est testée en préproduction. Le scanner a été vérifié en simulation locale. Voir [le duo en production après reconnexion](production-1.5.0/duo.png) et les essais locaux du [premier lancement](production-1.4.0/intro.png), de la [composition manuelle](production-1.4.0/animaux.png) et du [pilotage sur données fictives](production-1.4.0/pseudos.png).

Le [bloc Cloudflare](production-1.4.0/pilotage.png) des deux interfaces locales ouvre le trafic de la zone avec le filtre raton.promptima.app, le projet Pages et les métriques D1. Vérifier le filtre avant d’interpréter les volumes du domaine partagé. Le projet Pages donne également accès aux mesures des fonctions. Une session Cloudflare autorisée est nécessaire. Le port 8793 ajoute un raccourci vers la base de préproduction.

## Préproduction avec D1 distante

Lancer **Administration D1.command** ou `npm run preprod`. Accéder au [pilotage D1](http://127.0.0.1:8793/pilotage/) et au [jeu de préproduction](http://127.0.0.1:8793/). La mention « D1 · raton-rafgab-preprod » distingue cet écran du simulateur local sur le port 8791. La base privée en juridiction UE est initialisée avec les migrations 0001 et 0002. Les réglages, profils réservés et événements reçus sur 8793 utilisent cette base. Les sauvegardes et profils du port 8791 restent séparés. Utiliser uniquement des données fictives en préproduction.

Le code tourne sur le Mac. Wrangler utilise sa session pour relier le serveur local à D1. Le navigateur ne reçoit aucune clé Cloudflare. Ne pas publier `wrangler.preprod-db.json`, ne pas partager le port et ne pas activer de tunnel. Arrêter la commande termine la préproduction sans effacer D1. Les quotas gratuits Workers et D1 sont communs au compte. Aucun abonnement payant n’est nécessaire pour cette configuration.

Le mode de démonstration sans connexion se limite aux ports 8791 et 8793 de 127.0.0.1. Le lanceur de production utilise une autorisation locale séparée sur 8794. À distance, le tableau et son API restent fermés par défaut. Toute activation distante nécessite une origine HTTPS exacte et Cloudflare Access. Zero Trust n’est pas activé. Le jeu public n’a pas accès au pilotage.

## Essai sur le Mac

Utiliser Node 22.18 ou ultérieur. Depuis le projet, lancer `npm ci` sur une installation neuve puis `npm run preview`. Le lanceur macOS « Administration et jeu.command » démarre la même préproduction. Ctrl+C arrête les deux serveurs. Le diagnostic historique reste accessible via `npm run admin`.

- [Administration](http://127.0.0.1:8791/pilotage/) et [jeu](http://127.0.0.1:8791/) partagent la base D1 locale dans `.wrangler/state`. Les données de démonstration sont fictives. Publier dans ce tableau ne change rien en production.
- Le serveur des salons utilise également le port local 8792. Le mode administrateur de test est limité à HTTP sur la boucle locale avec `LOCAL_DEMO=yes`. Ne pas partager les ports, exposer un tunnel ou définir cette variable sur Cloudflare.
- La commande `npm run dev` sert au développement des écrans et du solo. Utiliser la préproduction compilée pour la PWA et les fonctions en ligne.
- L’application web se lance depuis la racine. Après le premier chargement complet, l’installer depuis le navigateur ou l’ajouter à l’écran d’accueil sur iOS. Le service worker précharge environ 9,5 Mo de fichiers du solo, y compris les musiques, et ne met jamais en cache les API ou le pilotage. À partir de la version 1.5.0, l’application vérifie les mises à jour à l’ouverture, au retour au premier plan ou en ligne et toutes les cinq minutes dans le menu. Seule une version entièrement téléchargée transforme le numéro en bouton ↻. L’activation manuelle recharge le menu qui a reçu le geste. Une partie ouverte ailleurs reste en cours. Depuis la 1.4.0, laisser charger la mise à jour puis fermer l’application et tous ses onglets une fois avant de rouvrir. Une suppression du stockage par l’utilisateur ou le système annule la disponibilité hors ligne.
- `Panique.html` reste autonome. Le lanceur tablette historique partage ce fichier seul. Un QR de salon sur 127.0.0.1 fonctionne entre fenêtres de ce Mac. Deux appareils physiques ont besoin d’une même adresse HTTPS accessible et des services activés.

## Réglages et compteurs

Easy, Normal, Hard and Surprises support 1–8 owners, 15–1,800 seconds and an independent chase speed. Legacy rules default to one owner and 180 seconds. Challenge uses its own stages.

La vitesse de poursuite va de 25 à 200 % de la vitesse dynamique d’origine, dans tous les modes. Les patrouilles ne changent pas. Une valeur élevée peut rendre la fuite très difficile. Le Défi utilise jusqu’à 100 paliers ordonnés. Le premier démarre à la maison 1 et le dernier continue indéfiniment. Chaque palier définit 1 à 8 propriétaires et 15 à 1 800 secondes. Pour modifier une seule maison, rétablir les valeurs au palier suivant. Les boutons de restauration et d’ajout modifient le formulaire. Seule la publication confirmée écrit dans D1. Une révision dépassée impose une actualisation pour éviter d’écraser un changement concurrent.

Le jeu charge d’abord les dernières règles valides du navigateur ou les valeurs d’origine. Il consulte ensuite le serveur à l’ouverture, au retour en ligne ou au premier plan, puis chaque minute dans le menu. Le départ reste immédiat même sans réponse. Une série emporte ses règles jusqu’à sa fin. Les sauvegardes de schéma 1 reprennent avec les valeurs historiques. Le schéma 2 ajoute les règles sans modifier le plan des maisons. Utiliser la version 1.5 ou ultérieure pour les sauvegardes avec réglages par mode.

Les statistiques couvrent le jour UTC en cours ou les 7 ou 30 derniers jours, aujourd’hui compris. Chaque maison commencée compte comme un départ. Les reprises de sauvegarde et les reconnexions de l’hôte en duo comptent comme reprises. Une simple pause ne compte pas. Les victoires, doubles captures en duo, captures solo et fins de temps sont comptées par mode. Seul l’hôte alimente les totaux du duo. Pour les profils réservés, l’invité peut aussi déclarer sa participation et ses résultats sur sa fiche. Ces compteurs déclaratifs ne mesurent pas les personnes uniques et ne valident aucun score. Les événements hors ligne sont ignorés. Le nombre de pseudos actifs correspond à l’instant présent.

La console de production sur le port 8794 interroge les mesures agrégées Cloudflare pour le seul hôte du jeu. Le processus local utilise la session Wrangler. Le navigateur ne reçoit que des compteurs, mis en cache deux minutes par période. Les volumes estimés regroupent les requêtes HTTP par centre de données. Le centre indique où Cloudflare traite la requête. Les chemins caractéristiques de sondages donnent une estimation des robots. Les blocages peuvent recouvrir ces mêmes requêtes. Les départs de partie proviennent du jeu et se lisent séparément.

La règle de pare-feu définie dans `scripts/traffic-policy.mjs` bloque des chemins de sondage sur raton.promptima.app uniquement. Les routes publiques des Functions figurent dans `public/_routes.json`. Les autres chemins inconnus renvoient une 404 statique légère. Cloudflare peut lui ajouter un script de protection sur le domaine public. En cas de faux positif, désactiver uniquement cette règle sur cet hôte. Garder les autres règles de la zone.

## Profils et confidentialité

Le pseudo est composé de deux mots prédéfinis et de deux chiffres, avec sept portraits. Pas de nom réel, de contact, de texte libre, de chat ni d’annuaire. Le premier démarrage ouvre la [création du profil](production-1.4.0/profil.png). Le bouton du [menu](production-1.4.0/menu.png) affiche le pseudo et le portrait. Le jeu vérifie le pseudo proposé, choisi ou tiré, au moment du choix puis à la validation. Le serveur indique aussi si le navigateur détient la réservation et si elle est suspendue. La contrainte unique D1 arbitre les demandes simultanées. Le solo local reste disponible hors ligne. Le jeu revérifie le pseudo au démarrage et au retour en ligne dans le menu. Le bouton OK crée ou actualise la réservation unique pour 90 jours. Hors connexion ou en cas de panne, le profil est enregistré localement, avec une indication de synchronisation en attente. Le jeu réessaie au démarrage, à la reconnexion et dans le menu. Seul le dernier choix est envoyé. Un doublon déclenche une nouvelle demande de pseudo, sans toucher à la sauvegarde. Une ancienne identité locale reste privée tant que le joueur ne valide pas son profil. Le fichier autonome reste local. La base conserve un identifiant opaque, une empreinte du secret aléatoire du navigateur, le pseudo, l’avatar et l’échéance. Le secret n’est pas récupérable à partir du pseudo. Le supprimer avec les données du navigateur fait perdre le contrôle de cette réservation.

« Supprimer le profil » efface la réservation et le profil local après confirmation sans toucher aux achats, parties et records. Pour une réservation distante, la suppression exige une connexion. Après expiration le nom redevient disponible. La purge physique intervient au prochain enregistrement de profil ou événement d’usage. Les compteurs généraux sont agrégés par jour, mode et événement, sans identifiant de joueur. Depuis la version 1.3, une réservation en ligne permet en plus de compter les événements par identifiant de profil après vérification de son secret. Les anciens totaux demeurent anonymes. Le comptage individuel attend la synchronisation du profil. Les lignes de plus de 30 jours sont purgées au prochain événement. Les révisions administratives contiennent les règles, l’heure et le sujet opaque Access. Définir la rétention du journal, des sauvegardes et des traces d’infrastructure avant ouverture. Aucun flux caméra n’est envoyé au service du jeu.

## Cooperation through 1.8.0

Open two windows and select a mode. Have the host create a room. Join with the six-character code or scan the same-origin QR invitation. Share the invitation only with the other player.

One Durable Object arbitrates movement, loot, stairs, patrols, capture, events and time. The free player can rescue a partner at the SOS marker. Both get two seconds of protection. A double capture or timeout ends the run. Challenge carries the score to the next house. Event bonuses credit the local wallet and duo Surprises has separate day and night records.

Le salon attend cinq minutes. La pause est commune, limitée à cinq minutes. Le navigateur signale immédiatement une perte de réseau connue. Un échange toutes les deux secondes détecte une liaison silencieuse en environ sept à huit secondes. Côté serveur, une direction non renouvelée expire après une seconde. Dès détection, les deux ratons et le chrono s’arrêtent. Le salon réserve la place jusqu’à une minute. Le même onglet réessaie avec le secret de siège, dès le retour en ligne ou avec des délais de une à cinq secondes. La reprise conserve la maison et le butin. Une pause manuelle reste active. Quitter interrompt les tentatives. Le serveur garde la simulation en mémoire, sans reprise après fermeture de page, redémarrage du serveur ou remplacement du Worker. Une troisième place est refusée.

## Onglet Pseudos

Rechercher tout ou partie du pseudo, puis déplier la ligne pour voir l’échéance et les statistiques individuelles. La période couvre le jour UTC en cours, 7 jours ou 30 jours. Le changement de pseudo sur la même réservation conserve les compteurs. Une suspension bloque les modifications distantes et le comptage individuel. Elle conserve le pseudo jusqu’au rétablissement, à la suppression ou à l’expiration. Le joueur peut encore jouer localement et supprimer ses données. Une suppression libère le pseudo et supprime les compteurs liés sans effacer les parties sur les appareils.

Chaque action confirmée est journalisée dans D1 avec l’identifiant opaque de la réservation, l’acteur, l’action et l’heure, sans le pseudo. Les entrées au-delà de 90 jours sont purgées à la prochaine action. Aucun secret de profil ne figure dans les réponses du pilotage.

## Contrats

| Route | Effet |
|---|---|
| GET /api/rules | Règles publiques validées, sans journal |
| POST /api/availability | Disponibilité du pseudo, secret de propriétaire facultatif |
| PUT et DELETE /api/player | Réservation ou suppression avec secret Bearer. Corps JSON vide pour DELETE |
| POST /api/usage | Mode 0 à 3 en solo, 4 à 7 en duo et événement prédéfini |
| GET /api/room | Passage en WebSocket, code éphémère, secret de siège indépendant |
| GET /pilotage/ et /pilotage/data | Accès authentifié en lecture ou administration |
| GET /pilotage/traffic?days=7 | Port local 8794 uniquement, agrégats réseau sur 1, 7 ou 30 jours |
| GET /pilotage/data?view=players | Recherche et statistiques, 20 profils par page, accès contrôlé |
| POST /pilotage/data?view=players | Suspension, rétablissement ou suppression avec confirmation, administrateur seul |
| PUT /pilotage/data | Règles et révision, rôle administrateur, journal transactionnel |

## Mise en ligne et retour arrière

Les archives statiques historiques ne déploient ni les Functions ni les salons. Ne jamais déployer la configuration du lanceur local de production ni celle de préproduction.

Pour publier une version autorisée, double-cliquer sur **Publier sur Cloudflare.command** ou lancer `npm run deploy -- --production --version X.Y.Z` depuis la racine avec le numéro attendu. Une session Wrangler connectée au bon compte et Chrome sont nécessaires à la procédure complète. `npm run deploy -- --dry-run` s’arrête après les contrôles locaux. Seule la commande distincte de préparation de version change le numéro.

Le lanceur vérifie les accès avant tout transfert, puis publie raton-rafgab-duo avec `wrangler.duo.prod.json` et raton-news-cap depuis `dist/` sur main avec les Functions. Une mise à jour du Worker peut interrompre les salons. Les écritures ne sont pas atomiques. Le lanceur affiche les identifiants précédents et vérifie ceux émis par Wrangler. La recette compare aussi les ressources et le service worker servis sur le domaine au build local. Les migrations D1 restent séparées.

- Si le réseau du terminal est désactivé par Codex, utiliser directement le [parcours connecteur](../skills/raton-release/references/cloudflare.md). Le mode `--prepare-mcp` compile et prépare les fichiers. En mode `--production` dans ce même environnement, le code de sortie 2 accompagné de RATON_MCP_DIR indique que le dossier attend le transfert par Codex. L’accès au connecteur est indépendant de la session Wrangler.
- En cas d’échec avant transfert, corriger la cause et reprendre sans incrément. Si le réseau du terminal est indisponible, consulter le [parcours de secours](../skills/raton-release/references/cloudflare.md).
- Si le duo a réussi, mais que Pages a échoué, contrôler les cibles actives. Après un échec Pages confirmé, relancer la même commande. Le reçu `.wrangler/pending-duo.json` évite de déployer à nouveau un Worker identique toujours actif. Sans reçu, notamment après un transfert MCP, vérifier la version du Worker et sa correspondance avec le build prévu avant de reprendre uniquement le site via `npx wrangler pages deploy dist --project-name raton-news-cap --branch main`.
- Si les transferts ont abouti et que seule la recette a échoué, lancer `npm run verify:production`. En cas de doute sur le résultat d’un transfert, consulter Cloudflare avant de reprendre.

Si le pilotage distant est demandé, configurer au préalable Cloudflare Access sur les chemins /pilotage et /pilotage/*, ADMIN_ORIGIN avec l’origine HTTPS exacte, ACCESS_ISSUER, ACCESS_AUD et les listes de sujets ADMIN_SUB et READER_SUB. Contrôler les refus sur les hôtes alternatifs et les droits des lecteurs. Les variables LOCAL_DEMO et LOCAL_PROD_ADMIN sont strictement réservées aux lanceurs du Mac.

La 1.6.1 utilise Pages (identifiant local) et le Worker (identifiant local). La 1.6.0 utilisait Pages (identifiant local) et le Worker (identifiant local). Les sauvegardes 1.6.1 ne contiennent plus les champs de l’interrupteur attendus par la 1.6.0. Privilégier un correctif compatible.

La 1.5.0 utilisait Pages (identifiant local) et le Worker (identifiant local). Elle ne sait pas lire les sauvegardes de schéma 3. En cas de régression de la 1.6, privilégier un correctif qui conserve ce schéma. Ne jamais écraser une partie signalée comme illisible.

Pour revenir à la version 1.4.0, rétablir le déploiement Pages (identifiant local) et, si nécessaire, le Worker (identifiant local). Si de nouvelles règles par mode ont été publiées, rétablir au préalable la révision compatible sans tableau modes. Garder les tables et les profils. Pour revenir sur un réglage, republier les valeurs précédentes ou d’origine. Pour suspendre les fonctions de collecte et les nouvelles connexions, retirer ONLINE_ENABLED et redéployer. Pour une régression du site, rétablir le déploiement Pages précédent et son Worker compatible, conserver D1 intacte et proposer une version corrective compatible avec les sauvegardes de schéma 2. Un ancien site sans service worker demande également un script de retrait de sw.js qui libère uniquement les caches panique-static. Ne jamais vider localStorage.

## Recette 1.6.0

- Wrangler 4.177.0 a compilé le Worker et les Functions. La connexion Cloudflare du MCP a publié le Worker puis le site avec ses Functions et ses routes. Aucun changement de DNS ou de base de données.
- Sur le domaine HTTPS, deux contextes de navigation ont validé le menu v1.6.0, la [modale des nouveautés](production-1.6.0/nouveautes.png), Jouer, un [salon duo réel](production-1.6.0/duo.png), sa pause et sa reprise. Les profils et les mesures de jeu étaient simulés. Le pilotage a renvoyé 403 et les règles 200.
- Un autre contexte a installé le service worker puis lancé une partie et repris la sauvegarde après rechargement hors ligne. Les trois MP3 ont répondu depuis le cache. Les durées vérifiées en ligne sont de 127, 63 et 115 secondes. Les contrôles tactiles ont été émulés.

## Recette 1.5.0

- L’[écran de mise à jour en portrait](production-1.5.0/maj-768.png) et [en paysage](production-1.5.0/maj-1024.png) montre une version fictive servie sur une boucle locale. Le test rejette d’abord une page qui référence les fichiers de la mauvaise version. Il coupe ensuite Internet avant le toucher et vérifie le pseudo et la reprise.
- L’[écran de reconnexion](production-1.5.0/reconnexion.png) couvre l’attente dans un salon à deux. La recette vérifie les coupures réseau, le silence dans chaque sens, la conservation de la pause volontaire, la sortie et l’expiration après une minute. Les deux appareils doivent être à jour pour les salons simples à plusieurs propriétaires.
- La console de trafic (capture conservée localement) et les [réglages des modes simples](production-1.5.0/balance.png) illustrent une lecture ponctuelle de la production. Les valeurs sont susceptibles de changer. Les essais de modification des règles ont lieu sur la base de démonstration du Mac.
- Les contrôles tactiles et l’appareil photo sont simulés dans Chrome. La recette sur tablette physique reste à effectuer.

## Vérifications et prix

Exécuter `npm test`, `npm run build` puis, préproduction locale lancée, `env PW_CHANNEL=chrome npm run test:browser`. Les essais modifient puis rétablissent les réglages de la base locale de démonstration. Ne pas les lancer contre un environnement partagé. Les tests de navigateur utilisent des contextes temporaires et une caméra simulée.

Le forfait gratuit [Workers et Pages Functions](https://developers.cloudflare.com/workers/platform/pricing/) prévoit 100 000 requêtes dynamiques par jour. [D1](https://developers.cloudflare.com/d1/platform/pricing/) inclut 5 millions de lignes lues et 100 000 écrites par jour et 5 Go au total. [Durable Objects SQLite](https://developers.cloudflare.com/durable-objects/platform/pricing/) a ses propres plafonds de 100 000 requêtes facturables et 13 000 Go-s par jour. Vingt messages WebSocket entrants comptent pour une requête de calcul. La durée d’attente d’un salon actif compte aussi. Le forfait Workers payant commence à 5 USD par mois par compte, puis des dépassements sont possibles. Les quotas disponibles dépendent des autres applications du compte.
