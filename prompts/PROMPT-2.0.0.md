# Panique chez le voisin ! — 2.0.0 · La cabane des ratons

Implémente intégralement la **2.0.0 « La cabane des ratons »** dans ce dépôt. Pars de la 1.9.x et livre une version locale prête pour ma recette. Travaille en français jusqu’à la fin des tests, de la revue, des corrections et de la compilation. **Ne publie rien en production.**

## Prise en main et coordination

Use the dedicated branch `feature/2.0.0-cabane-des-ratons`. Include [ADR 0065](../docs/adr/ADR-0065-v2.0.0-cabin-backup.md) in the initial review and the final acceptance report. Keep it active while authenticated backup remains pending.

1. Lis `AGENTS.md`, `README.md`, `PLAN.md`, `docs/adr/README.md`, `docs/EN-LIGNE.md`, les ADR 0051 à 0057 et leurs dépendances archivées. Consulte aussi `docs/VOISINS.md`, les derniers comptes rendus de recette, `package.json`, `frontend/application/ports.ts`, les tests concernés et les fixtures. Les ADR et les décisions récentes priment sur les hypothèses historiques.
2. Vérifie la version et les travaux déjà présents, y compris les corrections locales. Préserve-les. Dresse une courte liste des écarts entre les ADR et le jeu, puis passe à l’implémentation. En cas de reprise, complète ce qui manque. Ne réimplémente pas une version antérieure ni les lots suivants.
3. Définis ensemble les états, identifiants, formats de sauvegarde, messages et invariants avant de répartir les tâches indépendantes entre sous-agents spécialisés. Utilise `fork_turns="none"`, un contexte minimal et une responsabilité explicite par fichier ou module. Confie les lots suivants en parallèle lorsque leurs contrats sont stabilisés — modèle du profil et migrations, économie et inventaire, aménagement et collisions, génération des souvenirs, illustrations et animations, interface tactile et traductions, tests des achats et de la reprise. Garde la coordination, la relecture et l’intégration finale.
4. Communique régulièrement en français les résultats, preuves et éventuels blocages. Prends les décisions techniques courantes. Si un arbitrage produit est indispensable, pose une seule question avec trois propositions, ta recommandation argumentée et une réponse libre. Pour un choix visuel, montre d’abord une maquette. Signale tout risque pour la jouabilité ou la lisibilité et propose une solution adaptée aux enfants.

## Objectif et limites

Offre à chaque enfant un refuge personnel où retrouver son animal, aménager son espace et exposer ses découvertes entre deux parties. La cabane doit donner envie de revenir même après une défaite, sans pénalité d’absence, entretien, compte obligatoire ni avantage compétitif. Le passage à 2.0.0 conserve toutes les données acquises.

Lis aussi les décisions 0009 à 0014, 0021, 0039 à 0050 et 0058 à 0061. Examine les clés de profil et de sauvegarde, la boutique plein écran, la collection, les événements rémunérés et les résultats du duel. Préserve toutes les règles des versions précédentes. Aucun partage public de cabane, échange d’objets, visite distante ou nouvelle collecte de données.

Open the [approved interactive cabin mockup](../docs/mockups/cabin-2.0.0.html) locally before implementation. Follow its empty first visit, overhead artwork, bottom toolbar and drag-and-drop interactions in portrait and landscape. Keep “Vitrine”, “Décorer” and “Copain” in that order, with “Décorer” highlighted as specified in [ADR 0051](../docs/adr/ADR-0051-v2.0.0-cabane-du-raton.md). The French mockup uses sample prices, a temporary wallet and six accessible settings for comparison. Implement the game's real unlock rules, persistence, six languages and accessible controls in the appropriate project layers.

Implement one cabin with a single shared layout across six environments. Start in the woods (villa). Unlock each of the other five environments through rare souvenirs from its matching house under [ADR 0055](../docs/adr/ADR-0055-v2.0.0-objets-rares.md). Show progress, count discoveries even after defeat and never require payment or victory. Test the threshold, duplicate events and offline recovery. Keep the floor plan and all player choices intact when switching. The furnished mockups illustrate possible player creations only.

Les quantités, prix, seuils et variantes graphiques non fixés par les ADR sont des choix d’équilibrage. Prévois une sélection réellement variée dans chaque catégorie, documente tes valeurs et ajuste-les après les essais.

## ADR 0051 — Accès à la cabane

- Ajoute au menu une entrée « Ma cabane » identifiable par une illustration. Garde Jouer et Reprendre facilement accessibles. Permets de visiter le refuge après victoire ou défaite, y compris sans pièce de boutique. Prévois un premier accès simple avec un espace utilisable et une aide brève, réouvrable.
- Start with a completely empty interior in a 90° overhead view. Show the chosen animal and costume. Leave all furniture, decoration, displays and companions to the player. Open the collection from “Vitrine” without reserving any floor space. Only check physical display access when a display has been placed. New extensions start empty too. Separate visiting from editing and allow cancellation without spending coins or moving anything.
- La visite est locale et indépendante de la partie. Ne consomme ni temps, ni bonus, ni événement. N’incrémente ni rencontre, ni score, ni mission. Ne lance aucune maison. Préserve les règles de pause et de reconnexion d’un éventuel salon actif.
- Teste une première visite, une visite depuis un bilan de défaite, un profil riche, un appareil hors ligne et une sauvegarde au milieu d’un Défi. Compare avant et après le plan, les positions, le temps, les gains et la maison suivante. Une modification de décoration doit survivre à la reprise de la partie.

## ADR 0052 — Mobilier et inventaire

Crée un catalogue illustré de meubles adaptés à l’échelle des animaux. Varie les usages et les tailles, par exemple assises, tables, rangements, tapis et décorations. Dessine de vraies ressources en pixel art avec aperçus fidèles au rendu final. Distingue clairement « disponible », « possédé », « posé », « rangé » et « solde insuffisant ».

1. Affiche le solde de boutique existant, le prix et l’effet de l’achat avant confirmation. Réutilise les pièces du jeu. Aucun paiement réel, crédit négatif, conversion de score ou monnaie parallèle. Documente la règle de quantité par article et la façon de distinguer deux exemplaires.
2. Enregistre le débit et la propriété ensemble. Une validation répétée, un double toucher, une reprise ou un échec de stockage ne doivent jamais faire perdre les pièces ni doubler un achat. Vérifie les accès concurrents de deux onglets. En cas d’échec, conserve le dernier état valide et explique comment réessayer.
3. Support buying, selecting, previewing, placing, moving, storing and placing owned items again without repaying. Implement touch and mouse drag and drop for placed furniture under [ADR 0052](../docs/adr/ADR-0052-v2.0.0-mobilier.md). Preview validity during the drag. Commit only a valid drop, preserve the original position on interruption and keep purchase confirmation separate. Also support tapping the item then its destination and full keyboard operation. Test all three paths with the same placement rules.
4. Signale la surface au sol et la validité par un motif et une icône. Valide les limites, zones verrouillées, entrées, collisions, superpositions par couche et accès à la vitrine. Si une pose est impossible, laisse la sélection modifiable. Empêche d’enfermer l’animal et maintiens toujours une manière simple de ranger un meuble.
5. Teste le solde exact, insuffisant et nul, les validations rapprochées, le rangement d’une pièce pleine, la rotation de l’écran en cours de pose et le rechargement après chaque opération. Vérifie la cohérence entre la boutique et la cabane après une nouvelle partie.

## ADR 0053 — Murs et sols

Propose plusieurs ensembles graphiques dont les murs et les sols se choisissent indépendamment. Affiche leur rendu dans la vraie cabane avec les meubles en place. Conserve les repères visuels des portes, du mobilier et des zones interactives.

Sépare aperçu temporaire et choix validé. Prévois Appliquer et Annuler. Un aperçu ne débite rien et ne change jamais le profil. Si un revêtement s’acquiert, indique son prix et réutilise la validation d’achat. Vérifie le changement du seul sol, du seul mur, des deux, l’annulation, le déplacement d’un meuble, le rechargement et une extension. Les préférences de thème et d’éclairage des maisons restent indépendantes.

## ADR 0054 — Vitrine à trophées

Relie chaque trophée à l’identifiant stable du succès correspondant. Reconnais les succès antérieurs dès la première ouverture sans rejouer les notifications ni attribuer de nouveau gain. Montre les trophées obtenus, une progression, une illustration, un nom et une explication localisée. Les emplacements encore fermés doivent être compréhensibles et distincts de ceux obtenus.

Permets de parcourir la collection même quand elle dépasse l’espace visible. Préserve l’onglet Succès et l’album des voisins. Teste profil neuf, anciens profils partiels, collection complète, nouvelle réussite après visite, deux succès simultanés, changement de langue et identifiant inconnu. Ne détruis pas une entrée inconnue lors d’un enregistrement.

## ADR 0055 — Objets rares

Crée des souvenirs illustrés à découvrir dans les maisons et à exposer dans la cabane. Donne-leur une identité liée aux six thèmes. Différencie-les des pièces obligatoires, des bonus temporaires, des friandises et des trésors secrets. Ils restent facultatifs, gratuits et accessibles. Aucun besoin de gagner pour les conserver.

- Utilise un tirage déterministe indépendant qui ne déplace ni pièces, ni obstacles, ni occupants. Respecte les étages, les collisions et la sécurité du départ. En l’absence d’emplacement valide, conserve la maison jouable. Ne peuple pas rétroactivement une partie ancienne déjà lancée.
- À la collecte, signale le souvenir sans interrompre le jeu. Conserve immédiatement la découverte dans le profil et l’état de collecte dans la partie. Identifie chaque acquisition pour résister aux reprises et aux notifications répétées. Documente le comportement des exemplaires déjà possédés. Aucun paiement requis pour compléter la collection.
- En duo, fais arbitrer le ramassage par le serveur. Définis explicitement les bénéficiaires en coopération et en duel, respecte les règles de chaque mode et conserve les cabanes locales de chaque profil. Le souvenir ne départage jamais un duel. Vérifie les contacts simultanés et les reconnexions.
- Teste collecte puis défaite, fermeture avant bilan, reprise, changement d’étage, dernière pièce au même instant, deux messages réseau identiques et consultation hors ligne. Contrôle les apparitions sur plusieurs centaines de graines couvrant les six thèmes et les maisons secrètes.

## ADR 0056 — Agrandissement progressif

Ouvre des espaces supplémentaires selon des paliers compréhensibles. Affiche la condition et un aperçu de l’espace à débloquer. Donne à une première cabane un intérêt immédiat. Évite les exigences de présence quotidienne et les pertes d’espace après une absence.

Définis des identifiants de zones stables et des coordonnées conservées quand la surface grandit. Sépare la géométrie du refuge du générateur des maisons. Préserve la position exacte, la propriété et l’orientation éventuelle de chaque meuble. Maintiens les choix de revêtements et l’accès aux espaces ouverts. Une extension acquise le reste.

Teste les limites juste avant et après un palier, deux déblocages successifs, un meuble en bordure, une cabane remplie, un rechargement et une ancienne sauvegarde. Vérifie la caméra et le placement sur téléphone lorsque le refuge dépasse l’écran.

## ADR 0057 — Petits compagnons

In the mockup, select “Copain”, choose a companion, then press “Câlin”. Implement this playful interaction for every playable animal and companion. When the companion is nearby, offer the contextual action by touch and keyboard. Animate both characters. The companion leaps into the player's paws, the player smiles and gives a gentle squeeze, then the companion springs back. Give each companion a distinct comic reaction such as floppy ears, a flicking tail or fluttering wings. Hearts accent the embrace. Keep the gesture readable without sound.

Follow [ADR 0057](../docs/adr/ADR-0057-v2.0.0-petits-compagnons.md) for interruption and reduced motion. Verify the approach, embrace and return visually, including on a narrow phone. Record a short animation or a sequence of frames for each companion in the external acceptance folder. Check repeated taps, movement during the hug, companion changes, no companion, limited space and reduced motion.

Dessine plusieurs compagnons originaux avec silhouettes reconnaissables, déplacements adaptés et animations de repos, promenade et réaction. Permets de comprendre leurs conditions de déblocage, les prévisualiser, en choisir un, en changer et revenir sans compagnon.

Ils restent dans la cabane, distincts des animaux jouables et du chien pisteur. Aucun entretien, faim, sanction, avantage de vitesse, détection, score ou monnaie. Un enfant qui revient après une longue absence retrouve son compagnon dans le même état de disponibilité.

Respecte les zones ouvertes et les meubles. Le compagnon ne bloque jamais un passage ni une interaction. S’il occupe une future pose, déplace-le vers une case sûre. Teste un espace encombré, un agrandissement, le rangement, un changement de compagnon, un retour hors ligne après une longue absence et la réduction des animations.

## Données, économie et architecture

### ADR 0065 · Future account backup

Follow [ADR 0065](../docs/adr/ADR-0065-v2.0.0-cabin-backup.md) alongside ADRs 0051–0057. In 2.0.0, implement and test the portable, versioned local cabin format. Round-trip a furnished cabin into a fresh fictional profile offline without replaying rewards, altering the wallet or replacing a running game. Verify migration and failure recovery. Keep private online backup and restore for a later release with recoverable player authentication. Do not send cabin data with nickname reservations or add a cloud service now.

### Local storage and economy

- Définis des catalogues typés séparés des comportements et du rendu. Une référence stable par meuble, revêtement, trophée, souvenir, zone et compagnon. Documente les prix, seuils, raretés et conditions. Vérifie les références absentes, quantités impossibles et coordonnées invalides. Limite la taille des données persistées.
- Fais évoluer le profil indépendamment du schéma de partie et de la version commerciale. Une ancienne partie reprise après un achat ne doit jamais rétablir l’ancien solde. Une sauvegarde de la cabane ne doit jamais effacer les gains reçus depuis son ouverture. Teste les échecs d’écriture, le stockage indisponible, les anciennes données partielles et deux onglets. Prévois une récupération sans effacement du profil.
- Mesure le temps nécessaire pour obtenir un premier meuble à partir des gains normaux d’un enfant, puis une composition variée et une extension. Évite qu’un nouvel arrivant doive renoncer durablement aux animaux ou costumes. Conserve leur prix et les récompenses existantes. N’ajoute ni boutique privée côté serveur ni synchronisation obligatoire. Si le pilotage règle la fréquence des souvenirs, valide les bornes et assure le repli hors ligne.
- Conserve en cache les décors stables et limite le rafraîchissement aux zones modifiées. Mesure le coût en mémoire, taille du fichier autonome et temps de chargement, ainsi que la fluidité d’une cabane pleine avec compagnon. Vérifie le démarrage hors réseau après installation complète et la présence de toutes les illustrations dans la distribution autonome.

## Tests et captures propres à la 2.0.0

Capture the empty first visit and verify all six environments with zero placements. Repeat with the same player-placed furniture, including an item at the edge. Check that switching environments preserves the entire layout and wallet. Put everything away, reload offline and restore the empty layout from a portable save. Verify that owned items remain in storage, no objects respawn and the collection remains accessible.

Construis un parcours de bout en bout avec un ancien profil fictif et une partie en cours. Visite la cabane, constate les trophées, achète un meuble, déplace-le, annule un aperçu, valide un nouveau sol, reprends la maison, trouve un souvenir, perds la partie et retrouve le souvenir après fermeture hors ligne. Débloque ensuite une extension et sélectionne un compagnon. Compare le solde attendu, l’inventaire et les coordonnées après chaque étape.

Teste aussi un nouveau profil sans pièces, un profil complet, les interactions entre achats et récompenses des modes Surprises, Défi, coopération et duel, et l’absence de changement des règles de victoire. Vérifie le rôle de chaque bouton avec clavier seul et toucher seul.

Capture l’accès depuis le menu et le bilan de défaite, la première cabane, le catalogue, le solde insuffisant, la pose acceptée et refusée, les revêtements avant et après validation, la vitrine historique, la collecte et l’exposition d’un souvenir, l’extension avant et après, les compagnons et un refuge entièrement aménagé. Livre un guide illustré de la cabane et un tableau des migrations et paramètres économiques.

## Contraintes transversales

- Conserve le jeu pour les moins de 12 ans, la vue verticale à 90°, le pixel art joyeux et original, les six animaux et leurs onze costumes (66 combinaisons), les trois musiques et les préférences audio. Aucun contenu effrayant, religieux ou magique, aucune publicité, aucun achat en argent réel, aucun chat libre. Dessine des illustrations et animations définitives. Les signaux restent compréhensibles sans son et sans dépendre uniquement des couleurs. Respecte la réduction des animations.
- Garde le grand joystick gauche, la marche discrète, l’arrêt immédiat, le bouton d’action contextuel à droite, les flèches, ZQSD, Maj, Espace et Échap. Préserve la caméra de suivi et le plan. Vérifie les priorités d’action, le changement d’orientation et la lisibilité sur petit écran.
- Garde les règles dans `frontend/domain/`, sans DOM, Three.js ou Cloudflare. Coordonne les sessions et la persistance dans `frontend/application/` via les ports injectés. Sépare rendu, entrées, audio, stockage, réseau et pilotage. Conserve le décor en cache, le rendu WebGL groupé et le secours Canvas 2D. Mesure les coûts sur les scènes chargées, évite les allocations et recalculs inutiles par image.
- Partage les règles entre solo et duo. Garde le serveur autoritaire, la génération déterministe, les paramètres d’une partie figés à sa création, la pause en temps de simulation et la reconnexion. La présentation attend les deux confirmations distinctes en duo. Une reprise déjà commencée revient au plateau. Préserve les maisons secrètes tous les cinq niveaux, le cumul du Défi, toutes ses pièces obligatoires et le second propriétaire dès la maison 11 par défaut.
- Protège les profils, pseudonymes, soldes, achats, succès, records, statistiques de l’album, préférences et parties en cours. Relis les anciens schémas dont 1 à 4 et tous ceux ajoutés depuis. Teste les migrations avec de vraies structures de données fictives des versions précédentes. Ne réécris pas la source à la lecture. Ne remplace jamais une sauvegarde illisible par une partie vide. Conserve les anciens générateurs et les identifiants stables.
- Garde le solo hors ligne, l’installation web, la reprise après fermeture et le fichier autonome. Aucun appel réseau obligatoire pour jouer en local. Utilise seulement des profils fictifs et une base locale ou de préproduction isolée. Préserve les autorisations du pilotage, les validations serveur, le contrôle de révision et le journal existant. Ne livre ni diagnostic local ni secrets dans les fichiers publics. Documente migration et retour arrière si les services évoluent.
- Traduis toutes les nouveautés en français, anglais, portugais, espagnol, allemand et italien, y compris noms, aides, erreurs, infobulles, annonces, textes accessibles et textes dessinés. Conserve le sélecteur tactile. Actualise les quatre points de la modale des nouveautés dans `updates.ts` et leurs traductions. Vérifie son apparition unique après mise à jour et sa réouverture depuis l’aide.

## Recette et preuves

Complète les tests du domaine, de l’application, du stockage, des adaptateurs et du protocole avant de clore chaque lot. Reproduis les anomalies par une graine, un scénario ou une fixture et ajoute les tests de non-régression. N’affaiblis aucun test pour obtenir un résultat vert.

Joue réellement avec Playwright. Si Chrome est bloqué dans le terminal, utilise le MCP Playwright. Vérifie au clavier et au tactile les téléphones étroits, tablettes et ordinateurs, en portrait et paysage. Teste les six langues dont l’allemand sur petit écran, la pause, le rechargement, la fermeture, les changements d’étage, la perte du réseau, le démarrage hors ligne, la mise à jour depuis la version précédente et deux clients duo distincts. Vérifie les erreurs de console, le rendu WebGL et Canvas, les performances et les ressources audio. Compare les mesures à la version de départ avec le même scénario.

Place les captures réelles demandées et un `README.md` dans `../jeu_rafgab-recettes/recette-2.0.0/`. Indique dimensions, langue, scénario, résultat attendu et observé. Distingue clairement émulation et matériel physique. Fais relire les changements par des spécialistes indépendants du code, de TypeScript, de la sécurité et des performances selon les modules touchés. Corrige les défauts confirmés et rejoue les scénarios concernés.

## Documentation et livraison locale

1. Mets à jour `README.md`, `PLAN.md`, `LISEZ-MOI.txt`, le registre des ADR et les guides concernés. Documente les paramètres, valeurs initiales et raisons des choix. Actualise les ADR 0051 à 0057. Pour les décisions supplémentaires, prends le prochain numéro libre dans le registre et les archives, selon `ADR-NNNN-v2.0.0-titre-explicite.md`. Déplace uniquement les décisions réalisées dans `docs/adr/archives/`, corrige les liens relatifs et laisse les travaux futurs actifs.
2. Utilise le skill local `skills/raton-release/SKILL.md`, Node.js 22.18 ou plus récent. Respecte les consignes Context7 du projet. Vérifie `package.json`, `scripts/semver.mjs` et `scripts/release.mjs`. Exécute `npm test`. Lorsque le code est prêt, lance **une seule fois** `npm run release -- major` si le calcul depuis 1.9.x donne bien 2.0.0. Si la version est déjà 2.0.0, conserve-la. En cas d’écart, diagnostique sans forcer une rétrogradation ni sauter une étape.
3. Vérifie sur la cible finale `npm test`, `npm run build`, `npm run test:browser` avec les services locaux requis et `npm run deploy -- --dry-run` pour le Worker duo, Pages et les Functions. Recompile après toute correction. N’utilise ni le lanceur de production ni un déploiement réel. Aucun changement de DNS, aucune écriture en production, aucun frais.
4. Livre `dist/`, `Panique.html` et `Panique-solo-2.0.0.zip`. Crée explicitement le ZIP avec `Panique.html`, `tablette.mjs`, `Jouer sur tablette.command` et `LISEZ-MOI.txt` à la racine. Décompresse-le dans un répertoire temporaire, vérifie le numéro affiché, le démarrage hors ligne et le lanceur tablette. Préserve les anciennes archives.
5. Termine par un bilan français reliant chaque ADR aux fonctionnalités, tests et captures. Donne les commandes, les résultats chiffrés, les anomalies corrigées, les décisions prises, les limites, les liens vers les livrables et les vérifications restantes sur tablette physique. Indique explicitement les essais non réalisés et le résultat de la simulation Cloudflare. Attends une demande distincte pour toute publication.
