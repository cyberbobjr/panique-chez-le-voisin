# Panique chez le voisin ! — 1.5.0 · Mise à jour, reconnexion et réglages

Dans le projet `jeu_rafgab`, vérifie les acquis de la **1.5.0** sur la version actuelle et corrige les régressions avérées. Ce prompt historique est reconstitué à partir des sources disponibles. Ne rétrograde pas le projet, ne réactive pas les fonctions retirées et ne modifie ni les archives de référence ni les données des joueurs. Aucune montée de version ou publication.

Lis `AGENTS.md`, `README.md`, `PLAN.md`, `PROMPT-SUITE.md`, le registre des ADR, `package.json` et les tests associés. Respecte les décisions ultérieures. Utilise uniquement des profils fictifs et des services locaux isolés. Aucune écriture en production, aucun changement DNS ou coût supplémentaire.

## Parcours à vérifier

Consulte `docs/EN-LIGNE.md`, notamment « Recette 1.5.0 », les captures de `docs/production-1.5.0/` et le guide de `Panique-solo-1.5.0.zip`.

- Sur deux compilations locales de test, refuse un téléchargement incomplet ou des ressources de mauvaise version. Vérifie que le bouton de mise à jour apparaît uniquement une fois les fichiers prêts. Coupe le réseau avant activation. Contrôle profil, sauvegarde et autre onglet en jeu.
- En duo, teste la coupure de chaque client, le silence dans chaque sens, le retour avant expiration, la conservation de la pause volontaire, la sortie et l’expiration de la place après une minute. Vérifie les gains et l’absence de doublons.
- Sur une base de démonstration, modifie séparément durée, nombre de propriétaires et vitesse de poursuite des modes simples. Vérifie leur effet sur les nouvelles parties solo et duo et l’isolation du Défi.
- Contrôle la distinction entre trafic HTTP, sondages probables, blocages et parties déclarées à partir de données fictives. Vérifie la lecture d’une sauvegarde historique dans le jeu actuel.

## Correction et preuves

Reproduis chaque régression sur la version actuelle. Ajoute un test qui échoue avant correction, limite les modifications au périmètre démontré et préserve l’architecture hexagonale, la compatibilité des sauvegardes, le solo hors ligne et le serveur duo autoritaire. Conserve le pixel art joyeux à 90°, les six langues, les commandes clavier et tactiles et les musiques. Pour des travaux indépendants, utilise des sous-agents spécialisés avec `fork_turns="none"` et relis leurs changements.

Exécute `npm test` et les scénarios Playwright pertinents en portrait et paysage. Utilise le MCP Playwright si Chrome est bloqué. Si le code change, fais une revue indépendante puis utilise `skills/raton-release/SKILL.md` pour compiler avec `npm run build` au numéro actuel. Garde les preuves dans un nouveau dossier de recette distinct des archives. Présente en français les scénarios, résultats, écarts historiques volontaires, corrections, limites et essais restant à faire sur tablette physique.
