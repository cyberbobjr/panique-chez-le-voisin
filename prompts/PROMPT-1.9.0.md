# Panique chez le voisin ! — 1.9.0 · Les inséparables

Implémente intégralement la **1.9.0 « Les inséparables »** dans ce dépôt. Pars de la 1.8.x et livre une version locale prête pour ma recette. Travaille en français jusqu’à la fin des tests, de la revue, des corrections et de la compilation. **Ne publie rien en production.**

## Prise en main et coordination

1. Lis `AGENTS.md`, `README.md`, `PLAN.md`, `PROMPT-SUITE.md`, `docs/adr/README.md`, `docs/EN-LIGNE.md`, les ADR 0045 à 0050 et leurs dépendances archivées. Consulte aussi `docs/VOISINS.md`, les derniers comptes rendus de recette, `package.json`, `frontend/application/ports.ts`, les tests concernés et les fixtures. Les ADR et les décisions récentes priment sur les hypothèses historiques.
2. Vérifie la version et les travaux déjà présents, y compris les corrections locales. Préserve-les. Dresse une courte liste des écarts entre les ADR et le jeu, puis passe à l’implémentation. En cas de reprise, complète ce qui manque. Ne réimplémente pas une version antérieure ni les lots suivants.
3. Définis ensemble les états, identifiants, formats de sauvegarde, messages et invariants avant de répartir les tâches indépendantes entre sous-agents spécialisés. Utilise `fork_turns="none"`, un contexte minimal et une responsabilité explicite par fichier ou module. Confie les lots suivants en parallèle lorsque leurs contrats sont stabilisés — simulation coopérative et génération, arbitrage du duel, protocole et reconnexion, interface tactile et pixel art, traductions, pilotage et tests à deux clients. Garde la coordination, la relecture et l’intégration finale.
4. Communique régulièrement en français les résultats, preuves et éventuels blocages. Prends les décisions techniques courantes. Si un arbitrage produit est indispensable, pose une seule question avec trois propositions, ta recommandation argumentée et une réponse libre. Pour un choix visuel, montre d’abord une maquette. Signale tout risque pour la jouabilité ou la lisibilité et propose une solution adaptée aux enfants.

## Objectif et limites

Rends la coopération amusante même quand les enfants ne peuvent pas se parler. Permets aussi une compétition amicale à deux dans un salon privé. Lis les décisions 0010 à 0014, 0021 à 0044 et 0058 à 0061, les contrats de salon et les scénarios de reconnexion. Conserve les six environnements, les événements de la 1.8, les difficultés, Surprises et le Défi. Ne commence pas la cabane de la 2.0.

Pars de la coopération existante avec butin commun et libération d’un partenaire. Préserve l’accès simple par code ou QR temporaire et le refus du troisième joueur. Aucun annuaire, adversaire public, classement mondial ou messagerie libre. Avant de coder les écrans, réalise une maquette tactile du salon, des deux vues en jeu et des bilans. Compare la lisibilité en portrait et paysage.

## Salon et règles partagées

Depuis « Jouer à deux », rends explicite le choix entre **Coopération** et **Duel**. Préserve la coopération comme parcours habituel. Sépare la façon de jouer à deux de la difficulté. Affiche aux deux enfants avant confirmation le même objectif, les règles de capture et la façon de gagner. Un changement de règle avant le départ invalide les confirmations précédentes. Aucun changement de mode au milieu d’une manche.

Conserve un repère distinct par joueur en plus de la couleur, une caméra par écran et des indications compréhensibles quand les étages diffèrent. Affiche les actions réellement possibles et leur cible. Priorise clairement secours, interaction en cours, mécanisme proche et action ordinaire. Permets l’annulation sans perdre le contrôle du déplacement.

Les tâches à deux offrent des raccourcis ou récompenses facultatives. La maison reste terminable sans elles. Les éléments coopératifs ne doivent jamais bloquer le solo ou le duel. Ne déplace pas les objets des anciennes maisons pour les ajouter.

## Coopération avancée

### ADR 0045 — Diversion en duo

Permets à un joueur de prendre volontairement le rôle de leurre pour ouvrir le passage à son partenaire. Réutilise les stimuli du jeu et rends l’intention lisible via l’action contextuelle. Indique sur les deux écrans quel joueur est poursuivi, par qui et quand il a semé la patrouille. Ne dévoile aucune position cachée à un voisin.

Le serveur choisit les cibles selon ce que chaque voisin perçoit, la distance, les murs, l’étage et sa personnalité. Évite les changements de cible incessants. Teste le réveil du dormeur, l’interruption du bricoleur, une alerte du chien, deux propriétaires avec des cibles différentes et la disparition du leurre derrière un mur. Inverse les rôles puis vérifie que le butin reste commun et que les exploits sont comptés une seule fois.

### ADR 0046 — Deux commandes pour une salle au trésor

Place deux dispositifs identifiables et accessibles depuis l’extérieur. Relie-les visuellement à la salle. Ces commandes ouvrent un trésor facultatif. Les interrupteurs d’éclairage de la 1.6.1 restent retirés.

Le serveur exige deux sièges distincts sur deux commandes distinctes dans une fenêtre de simultanéité tolérante à la latence. Signale à chacun la première activation, le délai restant, la réussite ou le nouvel essai. Refuse les actions lointaines, anciennes, dupliquées et celles d’un seul enfant qui passe successivement aux deux commandes. N’exige pas une synchronisation à l’image près.

À l’ouverture, anime les deux commandes et l’accès. Aucun objectif obligatoire à l’intérieur. Teste aux deux limites du délai, sous latence asymétrique, après pause et reconnexion, puis valide la collecte unique du trésor. Ne multiplie pas les récompenses après une nouvelle entrée.

### ADR 0047 — Grille à soulever

Un joueur maintient la grille levée pendant que l’autre franchit le seuil. Affiche clairement qui la tient, comment la relâcher et quand passer. Le geste doit fonctionner au clavier, au tactile et après une perte de contact tactile. Le chemin de retour ordinaire reste accessible.

Modélise les états fermée, ouverture, maintien, attente de dégagement et fermeture. Si le porteur relâche, s’éloigne, est capturé ou perd la connexion, la grille attend un seuil libre. Tiens compte de la place réellement occupée par les personnages. Teste un arrêt sous la grille, un retour en arrière, une pause, une coupure et une reconnexion des deux côtés. Aucun écrasement ni enfermement.

### ADR 0048 — Coffre à porter ensemble

Génère un coffre et une destination clairement associés. Vérifie que le trajet est praticable pour les deux porteurs et le volume du coffre. Un premier joueur propose de soulever, le second rejoint à proximité. Montre la prise, le déplacement, la pose, l’arrivée et la récompense.

Le serveur combine les directions des deux joueurs. Des commandes opposées doivent mener à un comportement stable et compréhensible. Évite tremblement, traversée de mur et téléportation. Gère coins, portes, obstacles mobiles, tapis, ponts et changements d’étage. Préfère un trajet valide sur un même étage si la traversée à deux ne peut pas être garantie.

En cas de séparation, abandon de prise ou capture, pose le coffre sur un emplacement libre et récupérable. Traite la déconnexion selon la suspension du salon, puis résous toute prise devenue invalide. Vérifie la reprise, la pose quand la case est occupée, la capture à l’arrivée et l’unicité de la livraison. Le gain de boutique reste distinct du total des pièces obligatoires.

## ADR 0049 — Trois expressions rapides

Propose uniquement « Viens ! », « Attention ! » et « Par ici ! ». Donne à chaque message une illustration, un accès facile au pouce ou au clavier, un retour immédiat et une durée courte. Évite toute interférence avec le joystick, l’action, la pause, les alertes et le plan. Si un repère est associé au message, borne-le à une position de jeu valide et traite explicitement les étages différents.

Transmets seulement un identifiant autorisé. Le serveur fixe l’auteur, contrôle le salon, l’état de jeu et la fréquence, refuse les valeurs inconnues et les textes libres. Chaque destinataire traduit dans sa propre langue. Les signaux restent éphémères, sans historique de conversation ni répétition à la reconnexion. Teste deux langues différentes, les trois signaux, les rafales, les identifiants invalides, le silence audio et les départs du salon.

## ADR 0050 — Duel de ratons

Crée un duel privé dans la même maison avec **un voisin commun** et deux scores individuels. La plus grande collecte gagne. Une égalité reste une égalité. Ne modifie pas les règles du Défi coopératif pour satisfaire le duel. Définis la compatibilité des modes et évite les options contradictoires dans le salon.

1. Assure un départ simultané, des positions initiales équitables, des objectifs accessibles des deux côtés et une même simulation pour tous. Vérifie que l’hôte ne reçoit pas systématiquement le meilleur départ.
2. Distingue clairement le score personnel, celui de l’autre joueur, les pièces restantes et le temps. Sépare score de manche, pièces de boutique, records coopératifs et progression du Défi. Aucune perte de biens acquis en cas de défaite.
3. Attribue chaque pièce une seule fois côté serveur. Traite les contacts dans un même pas de simulation avec une règle déterministe et équitable, indépendante de l’ordre des connexions et de l’arrivée des paquets. Teste les rôles inversés, des séries de contacts simultanés et la dernière pièce disputée.
4. Les ADR laissent ouverts la capture individuelle, les bonus, la fin au temps, l’abandon et l’expiration de la reconnexion. Explicite ces décisions dans un ADR et l’écran de départ. Conserve la victoire par collecte, le droit à l’égalité et un temps de jeu raisonnable pour les deux enfants. Évite qu’une coupure permette de gagner ou de rejouer une récompense. Si plusieurs règles changent réellement le but du jeu, soumets l’arbitrage avant de les figer.
5. Présente un bilan encourageant aux deux joueurs avec les deux collectes, le résultat et les options de revanche sur une nouvelle maison ou de retour au salon. Exige deux accords pour repartir. Teste égalité, fin au temps, capture, déconnexion au dernier contact et réception répétée du même bilan.

## Serveur, performances et réglages

- Conserve le salon privé autoritaire, la validation des sièges, les limites d’accès, l’expiration et la réservation de place durant la reconnexion. Le client envoie ses intentions. Le serveur vérifie la proximité, les transitions, la compatibilité des actions et les gains. Ne fais confiance ni aux coordonnées ni aux points déclarés par le client.
- Versionne les messages. Prévois les clients incompatibles, les actions en retard, les doubles envois et les paquets d’une manche précédente. Après reconnexion, renvoie l’état complet utile au siège, y compris les cibles, commandes, grille, coffre, pièces, scores, pause et confirmations. Ne rejoue aucun effet déjà compté. Une pause volontaire reste en vigueur après le retour du réseau.
- Garde la commande locale réactive et la correction progressive. Mesure la latence des actions, le débit, la taille des instantanés et les images par seconde sur chaque client. Teste les coupures dans les deux sens et la mise en veille tablette.
- Centralise et borne la fréquence des mécanismes, la tolérance de synchronisation, les distances, les délais de relâchement, les gains et la cadence des signaux. Intègre les paramètres utiles au pilotage existant. Vérifie les valeurs par défaut d’une ancienne configuration et le rejet d’un réglage incohérent.

## Tests et captures propres à la 1.9.0

- Sur plusieurs centaines de graines couvrant les six thèmes, vérifie les accès séparés aux commandes, le détour de la grille, la livraison du coffre et les pièces obligatoires hors des zones facultatives. Compare les parcours solo, coopération et duel. Préserve les événements 1.8 lorsque le mode les permet.
- Utilise deux contextes Playwright indépendants et un troisième pour vérifier le refus d’entrée. Joue une coopération complète, échange les rôles, libère un partenaire, change d’étage, gagne une maison du Défi, puis joue un duel complet et une égalité. Répète avec langues différentes, latence simulée, perte et retour de connexion, expiration et pause. Vérifie l’accord des deux bilans et la conservation des données locales de chaque profil.
- Capture les deux vues du salon, de la diversion, des commandes, de la grille, du coffre et des trois signaux. Montre les scores du duel, les bilans victoire et égalité, la reconnexion et les commandes sur petits écrans. Documente la table des transitions, les règles de départage, le protocole et les paramètres de pilotage.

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

Place les captures réelles demandées et un `README.md` dans `docs/recette-1.9.0/`. Indique dimensions, langue, scénario, résultat attendu et observé. Distingue clairement émulation et matériel physique. Fais relire les changements par des spécialistes indépendants du code, de TypeScript, de la sécurité et des performances selon les modules touchés. Corrige les défauts confirmés et rejoue les scénarios concernés.

## Documentation et livraison locale

1. Mets à jour `README.md`, `PLAN.md`, `LISEZ-MOI.txt`, le registre des ADR et les guides concernés. Documente les paramètres, valeurs initiales et raisons des choix. Actualise les ADR 0045 à 0050. Pour les décisions supplémentaires, prends le prochain numéro libre dans le registre et les archives, selon `ADR-NNNN-v1.9.0-titre-explicite.md`. Déplace uniquement les décisions réalisées dans `docs/adr/archives/`, corrige les liens relatifs et laisse les travaux futurs actifs.
2. Utilise le skill local `skills/raton-release/SKILL.md`, Node.js 22.18 ou plus récent et le préfixe `rtk`. Respecte les consignes Context7 du projet. Vérifie `package.json`, `scripts/semver.mjs` et `scripts/release.mjs`. Exécute `rtk npm test`. Lorsque le code est prêt, lance **une seule fois** `rtk npm run release -- minor` si le calcul depuis 1.8.x donne bien 1.9.0. Si la version est déjà 1.9.0, conserve-la. En cas d’écart, diagnostique sans forcer une rétrogradation ni sauter une étape.
3. Vérifie sur la cible finale `rtk npm test`, `rtk npm run build`, `rtk npm run test:browser` avec les services locaux requis et `rtk npm run deploy -- --dry-run` pour le Worker duo, Pages et les Functions. Recompile après toute correction. N’utilise ni le lanceur de production ni un déploiement réel. Aucun changement de DNS, aucune écriture en production, aucun frais.
4. Livre `dist/`, `Panique.html` et `Panique-solo-1.9.0.zip`. Crée explicitement le ZIP avec `Panique.html`, `tablette.mjs`, `Jouer sur tablette.command` et `LISEZ-MOI.txt` à la racine. Décompresse-le dans un répertoire temporaire, vérifie le numéro affiché, le démarrage hors ligne et le lanceur tablette. Préserve les anciennes archives.
5. Termine par un bilan français reliant chaque ADR aux fonctionnalités, tests et captures. Donne les commandes, les résultats chiffrés, les anomalies corrigées, les décisions prises, les limites, les liens vers les livrables et les vérifications restantes sur tablette physique. Indique explicitement les essais non réalisés et le résultat de la simulation Cloudflare. Attends une demande distincte pour toute publication.
