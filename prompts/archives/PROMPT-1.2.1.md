# Panique chez le voisin ! — 1.2.1 · Administration et duo

Dans le projet `jeu_rafgab`, vérifie les acquis de la **1.2.1** sur la version actuelle et corrige les régressions avérées. Ce prompt historique est reconstitué à partir des sources disponibles. Ne rétrograde pas le projet, ne réactive pas les fonctions retirées et ne modifie ni les archives de référence ni les données des joueurs. Aucune montée de version ou publication.

Lis `AGENTS.md`, `README.md`, `PLAN.md`, `PROMPT-SUITE.md`, le registre des ADR, `package.json` et les tests associés. Respecte les décisions ultérieures. Utilise uniquement des profils fictifs et des services locaux isolés. Aucune écriture en production, aucun changement DNS ou coût supplémentaire.

## Parcours à vérifier

Utilise les captures `docs/production-1.2.1/administration.png` et `docs/production-1.2.1/duo.png` comme repères. Elles documentent deux écrans. Ne leur attribue pas une liste de correctifs non établie.

- Compare les parcours d’administration et de salon avec `docs/recette-1.2/`. Décris les différences démontrables et les points impossibles à dater.
- Dans une démonstration isolée, vérifie les paramètres visibles, le refus des données invalides et la conservation des valeurs précédentes. Teste le refus d’accès à une fonction protégée sans autorisation.
- Sur deux clients fictifs, vérifie l’invitation, le démarrage, les marqueurs distincts, le score commun et la reprise après une coupure. Contrôle les informations personnelles absentes des captures et des fichiers publics.

## Correction et preuves

Reproduis chaque régression sur la version actuelle. Ajoute un test qui échoue avant correction, limite les modifications au périmètre démontré et préserve l’architecture hexagonale, la compatibilité des sauvegardes, le solo hors ligne et le serveur duo autoritaire. Conserve le pixel art joyeux à 90°, les six langues, les commandes clavier et tactiles et les musiques. Pour des travaux indépendants, utilise des sous-agents spécialisés avec `fork_turns="none"` et relis leurs changements.

Exécute `npm test` et les scénarios Playwright pertinents en portrait et paysage. Utilise le MCP Playwright si Chrome est bloqué. Si le code change, fais une revue indépendante puis utilise `skills/raton-release/SKILL.md` pour compiler avec `npm run build` au numéro actuel. Garde les preuves dans un nouveau dossier de recette distinct des archives. Présente en français les scénarios, résultats, écarts historiques volontaires, corrections, limites et essais restant à faire sur tablette physique.
