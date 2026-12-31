# Panique chez le voisin ! — 1.0.0 · Socle du jeu solo

Dans le projet `jeu_rafgab`, vérifie les acquis de la **1.0.0** sur la version actuelle et corrige les régressions avérées. Ce prompt historique est reconstitué à partir des sources disponibles. Ne rétrograde pas le projet, ne réactive pas les fonctions retirées et ne modifie ni les archives de référence ni les données des joueurs. Aucune montée de version ou publication.

Lis `AGENTS.md`, `README.md`, `PLAN.md`, `PROMPT-SUITE.md`, le registre des ADR, `package.json` et les tests associés. Respecte les décisions ultérieures. Utilise uniquement des profils fictifs et des services locaux isolés. Aucune écriture en production, aucun changement DNS ou coût supplémentaire.

## Parcours à vérifier

Appuie-toi sur la conception initiale de `PLAN.md`. Distingue les hypothèses du plan des fonctionnalités dont l’existence est vérifiable. Les valeurs initiales servent de référence historique. Ne les impose pas aux règles configurables d’aujourd’hui.

- Vérifie la boucle menu, démarrage, collecte unique, affichage du score, détection, poursuite, capture, fin du temps et bilan. Une simple détection ne vaut pas capture.
- Contrôle la génération reproductible des étages, les meubles, escaliers, cachettes et boucles de fuite. Vérifie que le départ est sûr et que les pièces restent accessibles. Teste le passage d’un étage à l’autre sans réapparition des pièces prises.
- Compare les difficultés, le chronomètre, le gel des bonus en pause et les records locaux. Vérifie que les murs bloquent le regard et le déplacement de façon cohérente.
- Joue au clavier puis avec joystick et action simultanés. Vérifie la reprise locale sans service en ligne. Documente les évolutions ultérieures pour ne pas confondre une évolution volontaire avec une régression.

## Correction et preuves

Reproduis chaque régression sur la version actuelle. Ajoute un test qui échoue avant correction, limite les modifications au périmètre démontré et préserve l’architecture hexagonale, la compatibilité des sauvegardes, le solo hors ligne et le serveur duo autoritaire. Conserve le pixel art joyeux à 90°, les six langues, les commandes clavier et tactiles et les musiques. Pour des travaux indépendants, utilise des sous-agents spécialisés avec `fork_turns="none"` et relis leurs changements.

Exécute `npm test` et les scénarios Playwright pertinents en portrait et paysage. Utilise le MCP Playwright si Chrome est bloqué. Si le code change, fais une revue indépendante puis utilise `skills/raton-release/SKILL.md` pour compiler avec `npm run build` au numéro actuel. Garde les preuves dans un nouveau dossier de recette distinct des archives. Présente en français les scénarios, résultats, écarts historiques volontaires, corrections, limites et essais restant à faire sur tablette physique.
