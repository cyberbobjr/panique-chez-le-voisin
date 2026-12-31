# Panique chez le voisin ! — 1.7.0 · Drôles de voisins

Dans le projet `jeu_rafgab`, vérifie les acquis de la **1.7.0** sur la version actuelle et corrige les régressions avérées. Ce prompt historique est reconstitué à partir des sources disponibles. Ne rétrograde pas le projet, ne réactive pas les fonctions retirées et ne modifie ni les archives de référence ni les données des joueurs. Aucune montée de version ou publication.

Lis `AGENTS.md`, `README.md`, `PLAN.md`, `PROMPT-SUITE.md`, le registre des ADR, `package.json` et les tests associés. Respecte les décisions ultérieures. Utilise uniquement des profils fictifs et des services locaux isolés. Aucune écriture en production, aucun changement DNS ou coût supplémentaire.

## Parcours à vérifier

Lis les ADR archivés 0015 à 0020 et 0058 à 0061, `docs/VOISINS.md`, `docs/recette-1.7.0/`, les tests de quartier, de comportement et de rendu. Vérifie les réglages initiaux ci-dessous sur une configuration fictive par défaut.

- **ADR 0015 · Dormeur.** Après six secondes calmes, cinq secondes de sieste avec yeux fermés et Zzz. Compare plume, marche discrète et bruit. Pas de cône ni de capture pendant le sommeil et les 0,8 seconde de réveil. Vérifie « Sur la pointe des pieds » à deux cases ou moins.
- **ADR 0016 · Détective.** Empreintes accessibles à quatre cases au même étage, effacées après quatre secondes ou 1,4 seconde en marche discrète. Teste perte de vue, escalier observé et expiration sans connaissance artificielle de la cible. « Sans laisser de traces » exige poursuite et recherche terminées sans capture.
- **ADR 0017 · Sportif.** Bandeau, annonce de 0,8 seconde, sprint de 1,2 seconde à 155 %, récupération de trois secondes à 55 % avec souffle visible. « À bout de souffle » exige un véritable sprint semé.
- **ADR 0018 · Mamie.** Lunettes, allure à 72 %, inspection annoncée de 2,5 secondes, cinq secondes de répit. Vérifie une cachette vide, une sortie pendant l’avertissement pour « Pas vu, pas pris » et une inspection réussie.
- **ADR 0019 · Bricoleur.** Salopette et boîte à outils. Teste séparément savon, banane, peluche, télévision, réveil et porte. L’intervention de 1,5 seconde cesse si la cible disparaît ou si le voisin voit le joueur. « En plein chantier » exige une pièce pendant le désamorçage du savon ou de la banane. Aucun interrupteur lumineux.
- **ADR 0020 · Chien.** Vérifie le pixel art animal, le flair sur les odeurs de sept secondes dans un rayon de six cases, les escaliers, l’aboiement à 1,7 case et l’alerte visible. Aucune capture directe. À 2,5 cases ou moins, donne la friandise avec l’action existante. Vérifie huit secondes de distraction, une seule consommation en duo et « Bon toutou ».
- **ADR 0058 et 0059.** Contrôle sur au moins 500 maisons les poids et seuils, le classique, la limitation des répétitions, le chien dès la huitième maison du Défi et le second humain dès la onzième par défaut. Vérifie le pilotage, l’indépendance du plan et le refus des réglages invalides. Le départ attend deux sièges distincts, conserve les confirmations après coupure et ne répète pas la présentation après reprise.
- **ADR 0060 et 0061.** Vérifie le quatrième onglet Voisins gratuit, sept silhouettes puis fiches, illustrations, conseils, notifications et progression. Une rencontre et une victoire au plus par type et par maison. Vérifie « Tout le quartier » et « Sacré duo », la conservation des douze succès antérieurs et le total historique de vingt. Relis les schémas 1 à 3 avec propriétaires classiques et le schéma 4 avec les phases, pistes, friandise et compteurs. Teste la pause pendant chaque phase et la reprise après fermeture.

## Correction et preuves

Reproduis chaque régression sur la version actuelle. Ajoute un test qui échoue avant correction, limite les modifications au périmètre démontré et préserve l’architecture hexagonale, la compatibilité des sauvegardes, le solo hors ligne et le serveur duo autoritaire. Conserve le pixel art joyeux à 90°, les six langues, les commandes clavier et tactiles et les musiques. Pour des travaux indépendants, utilise des sous-agents spécialisés avec `fork_turns="none"` et relis leurs changements.

Exécute `npm test` et les scénarios Playwright pertinents en portrait et paysage. Utilise le MCP Playwright si Chrome est bloqué. Si le code change, fais une revue indépendante puis utilise `skills/raton-release/SKILL.md` pour compiler avec `npm run build` au numéro actuel. Garde les preuves dans un nouveau dossier de recette distinct des archives. Présente en français les scénarios, résultats, écarts historiques volontaires, corrections, limites et essais restant à faire sur tablette physique.
