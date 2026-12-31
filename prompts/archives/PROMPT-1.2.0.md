# Panique chez le voisin ! — 1.2.0 · Profils et salons privés

Dans le projet `jeu_rafgab`, vérifie les acquis de la **1.2.0** sur la version actuelle et corrige les régressions avérées. Ce prompt historique est reconstitué à partir des sources disponibles. Ne rétrograde pas le projet, ne réactive pas les fonctions retirées et ne modifie ni les archives de référence ni les données des joueurs. Aucune montée de version ou publication.

Lis `AGENTS.md`, `README.md`, `PLAN.md`, `PROMPT-SUITE.md`, le registre des ADR, `package.json` et les tests associés. Respecte les décisions ultérieures. Utilise uniquement des profils fictifs et des services locaux isolés. Aucune écriture en production, aucun changement DNS ou coût supplémentaire.

## Parcours à vérifier

Consulte `docs/recette-1.2/` et le guide de `Panique-solo-1.2.0.zip`. Distingue ce qui fonctionne dans le fichier autonome des fonctions de la version web.

- Compose un pseudo à partir des mots proposés, puis tire-en un au hasard. Teste un profil local, une réservation fictive, un doublon et l’impossibilité de s’approprier une réservation avec le seul pseudo.
- Crée un salon privé et rejoins-le par code puis par QR. Refuse un troisième client. Vérifie les deux caméras, le partage du butin, une prise simultanée, les étages séparés et la pause.
- Provoque la capture d’un seul animal, libère-le avec le second puis vérifie la fin de partie quand les deux sont capturés. Vérifie la progression commune en Défi.
- Teste la tablette en portrait et paysage, le profil mobile, le menu et l’isolation du pilotage local. Vérifie que l’indisponibilité des services laisse le solo utilisable.

## Correction et preuves

Reproduis chaque régression sur la version actuelle. Ajoute un test qui échoue avant correction, limite les modifications au périmètre démontré et préserve l’architecture hexagonale, la compatibilité des sauvegardes, le solo hors ligne et le serveur duo autoritaire. Conserve le pixel art joyeux à 90°, les six langues, les commandes clavier et tactiles et les musiques. Pour des travaux indépendants, utilise des sous-agents spécialisés avec `fork_turns="none"` et relis leurs changements.

Exécute `npm test` et les scénarios Playwright pertinents en portrait et paysage. Utilise le MCP Playwright si Chrome est bloqué. Si le code change, fais une revue indépendante puis utilise `skills/raton-release/SKILL.md` pour compiler avec `npm run build` au numéro actuel. Garde les preuves dans un nouveau dossier de recette distinct des archives. Présente en français les scénarios, résultats, écarts historiques volontaires, corrections, limites et essais restant à faire sur tablette physique.
