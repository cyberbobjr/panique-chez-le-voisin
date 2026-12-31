# Panique chez le voisin ! — 1.8.0 · Maisons en folie

Implémente intégralement la **1.8.0 « Maisons en folie »** dans ce dépôt. Pars de la 1.7.x et livre une version locale prête pour ma recette. Travaille en français jusqu’à la fin des tests, de la revue, des corrections et de la compilation. **Ne publie rien en production.**

## Prise en main et coordination

1. Lis `AGENTS.md`, `README.md`, `PLAN.md`, `PROMPT-SUITE.md`, `docs/adr/README.md`, `docs/EN-LIGNE.md`, les ADR 0021 à 0044 et leurs dépendances archivées. Consulte aussi `docs/VOISINS.md`, les derniers comptes rendus de recette, `package.json`, `frontend/application/ports.ts`, les tests concernés et les fixtures. Les ADR et les décisions récentes priment sur les hypothèses historiques.
2. Vérifie la version et les travaux déjà présents, y compris les corrections locales. Préserve-les. Dresse une courte liste des écarts entre les ADR et le jeu, puis passe à l’implémentation. En cas de reprise, complète ce qui manque. Ne réimplémente pas une version antérieure ni les lots suivants.
3. Définis ensemble les états, identifiants, formats de sauvegarde, messages et invariants avant de répartir les tâches indépendantes entre sous-agents spécialisés. Utilise `fork_turns="none"`, un contexte minimal et une responsabilité explicite par fichier ou module. Confie les lots suivants en parallèle lorsque leurs contrats sont stabilisés — génération et accessibilité des parcours, simulation des obstacles, événements, pixel art, interface et traductions, persistance, serveur duo, pilotage et tests. Garde la coordination, la relecture et l’intégration finale.
4. Communique régulièrement en français les résultats, preuves et éventuels blocages. Prends les décisions techniques courantes. Si un arbitrage produit est indispensable, pose une seule question avec trois propositions, ta recommandation argumentée et une réponse libre. Pour un choix visuel, montre d’abord une maquette. Signale tout risque pour la jouabilité ou la lisibilité et propose une solution adaptée aux enfants.

## Objectif et génération — ADR 0021

Fais de chaque maison un terrain de jeu reconnaissable par ses déplacements, ses possibilités de fuite et ses risques. Lis particulièrement les ADR archivés 0005, 0012, 0015 à 0020 et 0058 à 0061. Préserve le classique, le dormeur, le détective, le sportif, la mamie, le bricoleur et le chien. Conserve leurs réactions aux bruits et leurs capacités propres.

Garde les identifiants de la Villa, de la Maison des robots, du Château et de l’Aquarium. Ajoute la Pâtisserie et le Magasin de jouets à la sélection manuelle et à la rotation automatique. Donne à chacun des six thèmes ses sols, murs, meubles, animations, repères interactifs et bruitages. Évite les répétitions en rotation. Les préférences du joueur restent prioritaires.

Versionne le générateur avant d’élargir les tirages. Sépare les tirages du plan, des occupants, des mécanismes et des événements. À la reprise d’une 1.7.0 de schéma 4, retrouve exactement les étages, meubles, objets, pièces et occupants sans y ajouter de danger. Place chaque nouveauté selon la géométrie réelle. Vérifie les chemins après placement, les fenêtres de franchissement, les détours et la sécurité des entrées. Prévois un placement de repli déterministe si une configuration échoue.

## Les 17 mécaniques des six maisons

### Villa

- **ADR 0022 · Aspirateur robot.** Dessine un robot autonome animé avec un bruit discret. Il gêne brièvement le passage, se détourne au contact et se dégage en cas de blocage. Attends dans une porte et vérifie qu’il repart. Protège aussi escaliers, cachettes et objets à ramasser.
- **ADR 0023 · Parquet grinçant.** Marque les lattes. Une course déclenche un grincement visible et audible, localisé pour les voisins, le dormeur et le chien. Pas de répétition à l’arrêt. Compare course, marche discrète et plume sur les mêmes lattes.
- **ADR 0024 · Chien endormi.** Réutilise le pisteur, couché, yeux fermés, respiration et Zzz animés. Une traversée discrète le laisse dormir. Un bruit proche déclenche le réveil animé puis le pistage et l’alerte. Conserve la friandise, l’absence de capture directe et un seul chien permanent.

### Maison des robots

- **ADR 0025 · Portes automatiques.** Annonce chaque cycle par voyants, mouvement et son. Différencie les portes de fuite. Retarde la fermeture tant que le seuil est occupé, même à la limite du cycle ou avec deux joueurs. Définis la réaction du bricoleur.
- **ADR 0026 · Tapis roulants.** Anime les flèches. Accélère dans le sens indiqué, ralentis en sens inverse, autorise la traversée latérale. Teste les collisions et l’arrêt instantané au relâchement sur le tapis.
- **ADR 0027 · Surveillance.** Un capteur pivote selon un motif lisible. Le faisceau visible correspond à la détection et respecte les obstacles opaques. Alerte localisée, délai entre alertes, aucune capture par le dispositif. Compare exposition et passage derrière un mur.

### Château

- **ADR 0028 · Passages secrets.** Un indice dans la boiserie permet de révéler un raccourci facultatif avec l’action existante. Anime sa découverte, rends visibles ses deux extrémités, conserve son état et partage-le en duo. Termine aussi par la voie ordinaire.
- **ADR 0029 · Armures.** Au premier choc, l’armure vacille, tombe et attire les voisins par un bruit métallique. Les morceaux laissent le sol libre. Un second choc, une reprise ou un retour d’étage ne reproduisent pas la chute.
- **ADR 0030 · Ponts mobiles.** Anime les ponts au-dessus des douves, annonce la transition et attends la fin de toute traversée. Garde un détour praticable. Teste un arrêt sur le pont et un second joueur qui arrive pendant la transition. Aucune chute ni noyade.

### Aquarium

- **ADR 0031 · Sol glissant.** Signale les zones humides par des reflets. Élargis légèrement les virages sans traverser les murs. Au relâchement, arrête immédiatement le joueur, y compris au tactile.
- **ADR 0032 · Jets d’eau.** Montre la source, la préparation, le jet actif, les éclaboussures puis la récupération. Dévie brièvement le joueur avec contrôle des collisions. Teste face à un mur, entre deux meubles et près d’un deuxième jet. Empêche les enchaînements forcés sans issue.
- **ADR 0033 · Tunnels transparents.** Relie deux zones sous les bassins. Les entrées restent visibles et la silhouette suit la traversée. Protège du regard extérieur des voisins et des capteurs. Vérifie la cohérence des cônes et de la détection à l’entrée, au milieu et à la sortie.

### Pâtisserie

Crée un décor chaleureux avec carrelage, comptoirs, vitrines, gâteaux, biscuits, sacs de farine, bols et rouleaux. Distingue clairement gourmandises décoratives et objets jouables.

- **ADR 0034 · Chocolat.** Les flaques ralentissent brièvement, avec pattes collantes animées et bruitage. Plafonne le ralentissement et rétablis la vitesse normale après deux flaques successives.
- **ADR 0035 · Farine.** Après contact, marque un nombre limité et configurable de pas réels en blanc. Réutilise les empreintes du détective et leur effacement. Laisse les odeurs du chien indépendantes. Teste les derniers pas, l’expiration, la perte de piste et le changement d’étage. Aucun suivi omniscient.

### Magasin de jouets

Dessine des étagères, peluches, cubes, circuits, jouets miniatures, boîtes et tapis de jeu originaux. Les chemins et les jouets mobiles restent lisibles sur téléphone.

- **ADR 0036 · Petites voitures.** Anime les trajectoires dans les allées et les changements de direction au contact. Signale les passages et teste le dégagement d’un couloir étroit.
- **ADR 0037 · Trains électriques.** Locomotive et wagons suivent les mêmes rails. Protège les passages à niveau avec des signaux anticipés. Permets la traversée dans les deux sens après le dernier wagon. Ne coince personne entre deux wagons.
- **ADR 0038 · Trampolines.** L’action contextuelle propose un saut facultatif vers une réception marquée. Anime compression, saut, ombre et réception en vue de dessus. Contrôle et réserve une destination libre et accessible. Teste réception occupée puis dégagée et demandes simultanées en duo.

## Surprises et calendrier — ADR 0039

Ajoute **Surprises** comme cinquième mode en solo et duo avec explication, réglages et records propres par éclairage. Commence près de la difficulté Normal. Les événements surviennent uniquement en Surprises et progressivement en Défi. En Facile, Normal et Difficile, les règles des maisons restent actives sans aucun événement.

Prévois un début tranquille, une annonce illustrée et sonore, un délai de réaction, la phase active, un indicateur du temps restant puis une accalmie. Évite les effets incompatibles et les superpositions avec le joueur ou les commandes. Le serveur fixe le calendrier et les transitions. Sauvegarde les identifiants, échéances, objets, gains et phases. Reprends juste avant, pendant et après un effet sans redémarrage ni double paiement. Fige les durées en pause et nettoie les effets à la fin de la maison.

### Cinq événements

- **ADR 0040 · Panne de courant.** Réduis progressivement la lumière tout en gardant visibles joueur et dangers proches. Restaure exactement l’éclairage précédent, de jour et de nuit. Aucun stroboscope. Corrige l’ADR qui cite les interrupteurs locaux retirés en 1.6.1. Ne les réintroduis pas.
- **ADR 0041 · Pluie de pièces.** Pendant exactement 15 secondes de simulation, propose des pièces bonus distinctes, accessibles et animées. Annonce leur disparition. Crédite la boutique séparément, une fois par pièce. Teste la victoire en ignorant tous les bonus.
- **ADR 0042 · Le chien est lâché.** Annonce un pisteur temporaire qui entre loin des deux joueurs, renifle, aboie puis repart. Prévois une friandise utilisable. Ne modifie pas le nombre de propriétaires. Si un chien permanent est présent, évite le cumul injuste, conserve son état et documente la règle de remplacement ou de report.
- **ADR 0043 · Grand ménage.** Réutilise plusieurs aspirateurs synchronisés dans tous les thèmes. Ajuste leur densité à la surface et au robot éventuel de la Villa. Signale arrivée et départ. Vérifie qu’au moins une issue reste disponible dans une petite maison.
- **ADR 0044 · Anniversaire.** Des ballons facultatifs flottent, éclatent au contact avec quelques confettis et donnent une récompense de boutique unique. Ne masque aucune pièce ni action. Teste deux contacts simultanés et la disparition des ballons restants.

## Présentation, progression et pilotage

Enrichis l’écran avant la partie et chaque maison du Défi. Affiche le numéro, une illustration, le thème, uniquement les mécaniques présentes, un conseil court, les portraits animés des voisins, le chien éventuel et la possibilité de surprises. Ne révèle pas l’emplacement des secrets. Préserve le grand bouton Commencer et la synchronisation du départ.

Introduis les règles graduellement. Facile doit rester accueillant. Évite de combiner une poursuite rapide, une visibilité réduite et une seule issue temporaire. Documente les compatibilités. Adapte le pilotage par difficulté et palier du Défi avec des valeurs bornées pour les thèmes, poids, densités, vitesses, sensibilités, cycles, glissades, jets, ralentissements, empreintes, activation des événements, délais, durées et récompenses. Conserve les règles historiques sans nouveaux champs. Teste les réglages invalides et le retour aux valeurs par défaut.

## Quinze succès complémentaires demandés

Utilise des identifiants stables et la file de notifications existante. Préserve les vingt succès antérieurs. Fixe et documente les seuils manquants. Vérifie pour chacun le cas positif, le cas limite négatif et l’absence de doublon après reprise.

| Succès | Critère |
| --- | --- |
| Pas un bruit | Traverser un parquet sensible sans grincement |
| Dors bien | Passer près du chien endormi sans le réveiller |
| Entre les lasers | Traverser une zone surveillée sans alerte du capteur |
| Passage de roi | Découvrir un passage secret |
| Quelle pagaille ! | Faire tomber une armure |
| Comme un poisson | Parcourir entièrement un tunnel |
| Pattes chocolatées | Traverser du chocolat puis terminer la maison |
| Tout en farine | Semer le détective après avoir laissé des traces de farine |
| Attention au train ! | Franchir le passage après le dernier wagon |
| Quel bond ! | Réussir la réception d’un saut |
| Sous les étoiles | Terminer une maison pendant la panne |
| Plein les poches | Prendre plusieurs bonus d’une même pluie |
| Joyeux anniversaire ! | Éclater plusieurs ballons d’un même événement |
| Grand explorateur | Terminer les six environnements distincts |
| Roi des surprises | Terminer une partie Surprises avec au moins un événement vécu |

## Tests et captures propres à la 1.8.0

- Génère au moins 1 000 maisons couvrant les six thèmes, cinq modes et paliers du Défi. Contrôle déterminisme, accessibilité de chaque objectif et étage, détours, sécurité des départs et cycles dynamiques. Consigne les graines défaillantes. Vérifie les maisons 5, 10 et 11, deux voisins, le chien et les événements. Compare des plans antérieurs avec les mêmes graines.
- Sauvegarde puis restaure les positions des mobiles, sens, phases, armures, raccourcis, sauts, ralentissements, traces, chien, calendrier et récompenses. Teste la coupure de chaque client pendant les transitions. Contrôle les doubles contacts et le coût réseau. Mesure les performances avec deux voisins, un chien et plusieurs mobiles en plein événement.
- Capture l’accueil, les nouveautés, une présentation, chacun des six thèmes avec ses mécanismes, le train, un saut, chacun des cinq événements, les succès, une partie chargée, deux écrans duo, le portrait téléphone et le paysage tablette. Rédige un guide des réglages des maisons et événements.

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

Place les captures réelles demandées et un `README.md` dans `docs/recette-1.8.0/`. Indique dimensions, langue, scénario, résultat attendu et observé. Distingue clairement émulation et matériel physique. Fais relire les changements par des spécialistes indépendants du code, de TypeScript, de la sécurité et des performances selon les modules touchés. Corrige les défauts confirmés et rejoue les scénarios concernés.

## Documentation et livraison locale

1. Mets à jour `README.md`, `PLAN.md`, `LISEZ-MOI.txt`, le registre des ADR et les guides concernés. Documente les paramètres, valeurs initiales et raisons des choix. Actualise les ADR 0021 à 0044. Pour les décisions supplémentaires, prends le prochain numéro libre dans le registre et les archives, selon `ADR-NNNN-v1.8.0-titre-explicite.md`. Déplace uniquement les décisions réalisées dans `docs/adr/archives/`, corrige les liens relatifs et laisse les travaux futurs actifs.
2. Utilise le skill local `skills/raton-release/SKILL.md`, Node.js 22.18 ou plus récent et le préfixe `rtk`. Respecte les consignes Context7 du projet. Vérifie `package.json`, `scripts/semver.mjs` et `scripts/release.mjs`. Exécute `rtk npm test`. Lorsque le code est prêt, lance **une seule fois** `rtk npm run release -- minor` si le calcul depuis 1.7.x donne bien 1.8.0. Si la version est déjà 1.8.0, conserve-la. En cas d’écart, diagnostique sans forcer une rétrogradation ni sauter une étape.
3. Vérifie sur la cible finale `rtk npm test`, `rtk npm run build`, `rtk npm run test:browser` avec les services locaux requis et `rtk npm run deploy -- --dry-run` pour le Worker duo, Pages et les Functions. Recompile après toute correction. N’utilise ni le lanceur de production ni un déploiement réel. Aucun changement de DNS, aucune écriture en production, aucun frais.
4. Livre `dist/`, `Panique.html` et `Panique-solo-1.8.0.zip`. Crée explicitement le ZIP avec `Panique.html`, `tablette.mjs`, `Jouer sur tablette.command` et `LISEZ-MOI.txt` à la racine. Décompresse-le dans un répertoire temporaire, vérifie le numéro affiché, le démarrage hors ligne et le lanceur tablette. Préserve les anciennes archives.
5. Termine par un bilan français reliant chaque ADR aux fonctionnalités, tests et captures. Donne les commandes, les résultats chiffrés, les anomalies corrigées, les décisions prises, les limites, les liens vers les livrables et les vérifications restantes sur tablette physique. Indique explicitement les essais non réalisés et le résultat de la simulation Cloudflare. Attends une demande distincte pour toute publication.
