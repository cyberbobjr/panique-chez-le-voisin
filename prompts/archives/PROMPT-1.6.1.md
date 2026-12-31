# Panique chez le voisin ! — 1.6.1 · Boutique plein écran et retrait des interrupteurs

Dans le projet `jeu_rafgab`, vérifie les acquis de la **1.6.1** sur la version actuelle et corrige les régressions avérées. Ce prompt historique est reconstitué à partir des sources disponibles. Ne rétrograde pas le projet, ne réactive pas les fonctions retirées et ne modifie ni les archives de référence ni les données des joueurs. Aucune montée de version ou publication.

Lis `AGENTS.md`, `README.md`, `PLAN.md`, `PROMPT-SUITE.md`, le registre des ADR, `package.json` et les tests associés. Respecte les décisions ultérieures. Utilise uniquement des profils fictifs et des services locaux isolés. Aucune écriture en production, aucun changement DNS ou coût supplémentaire.

## Parcours à vérifier

Lis l’ADR 0005 archivé, les guides des archives 1.6.0 et 1.6.1 et les tests portant sur les anciennes maisons.

- Sur une ancienne graine, vérifie que le tirage réservé à l’ancien interrupteur ne décale ni meubles, ni pièces, ni autres objets. L’action, l’effet lumineux et ses libellés restent absents. Préserve le choix Jour ou Nuit.
- Contrôle la boutique plein écran, la navigation tactile et clavier, le retour au menu et les onglets Animaux, Costumes et Succès. Conserve les onglets ajoutés ultérieurement. Vérifie les six animaux et leurs onze costumes, les achats à solde exact ou insuffisant et la conservation de l’apparence de la partie en cours.
- Vérifie la modale des nouveautés après mise à jour, sa fermeture, le second lancement sans répétition et la réouverture depuis l’aide dans les six langues.
- Reprends une fixture de la 1.6.1 dans le jeu actuel et compare la mission, les compteurs d’exploits, les effets temporaires, le cumul du Défi et les identifiants de collection.

## Correction et preuves

Reproduis chaque régression sur la version actuelle. Ajoute un test qui échoue avant correction, limite les modifications au périmètre démontré et préserve l’architecture hexagonale, la compatibilité des sauvegardes, le solo hors ligne et le serveur duo autoritaire. Conserve le pixel art joyeux à 90°, les six langues, les commandes clavier et tactiles et les musiques. Pour des travaux indépendants, utilise des sous-agents spécialisés avec `fork_turns="none"` et relis leurs changements.

Exécute `npm test` et les scénarios Playwright pertinents en portrait et paysage. Utilise le MCP Playwright si Chrome est bloqué. Si le code change, fais une revue indépendante puis utilise `skills/raton-release/SKILL.md` pour compiler avec `npm run build` au numéro actuel. Garde les preuves dans un nouveau dossier de recette distinct des archives. Présente en français les scénarios, résultats, écarts historiques volontaires, corrections, limites et essais restant à faire sur tablette physique.
