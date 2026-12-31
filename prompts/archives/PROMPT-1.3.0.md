# Panique chez le voisin ! — 1.3.0 · Création du pseudo et choix du portrait

Dans le projet `jeu_rafgab`, vérifie les acquis de la **1.3.0** sur la version actuelle et corrige les régressions avérées. Ce prompt historique est reconstitué à partir des sources disponibles. Ne rétrograde pas le projet, ne réactive pas les fonctions retirées et ne modifie ni les archives de référence ni les données des joueurs. Aucune montée de version ou publication.

Lis `AGENTS.md`, `README.md`, `PLAN.md`, `PROMPT-SUITE.md`, le registre des ADR, `package.json` et les tests associés. Respecte les décisions ultérieures. Utilise uniquement des profils fictifs et des services locaux isolés. Aucune écriture en production, aucun changement DNS ou coût supplémentaire.

## Parcours à vérifier

Consulte le guide de `Panique-solo-1.3.0.zip` et les captures de `docs/production-1.3.0/`. Respecte l’évolution ultérieure de l’écran de validation.

- Sur un premier lancement fictif, compose deux mots autorisés et deux chiffres, essaie le tirage aléatoire et change de portrait. Vérifie le réaffichage du choix dans le menu et le salon.
- Compare le fonctionnement local et la réservation en ligne simulée. Contrôle les cas disponible, déjà pris, perte du réseau et retour. Ne demande aucun nom réel ni contact.
- Vérifie la distinction entre propriété de la réservation et simple connaissance du pseudo. Sur des données fictives, teste les échéances historiques de 90 jours pour le profil et 30 jours pour les statistiques individuelles. Contrôle que le pilotage des pseudos reste protégé.
- Confirme que le jeu autonome conserve le choix local, les parties et les achats sans réseau.

## Correction et preuves

Reproduis chaque régression sur la version actuelle. Ajoute un test qui échoue avant correction, limite les modifications au périmètre démontré et préserve l’architecture hexagonale, la compatibilité des sauvegardes, le solo hors ligne et le serveur duo autoritaire. Conserve le pixel art joyeux à 90°, les six langues, les commandes clavier et tactiles et les musiques. Pour des travaux indépendants, utilise des sous-agents spécialisés avec `fork_turns="none"` et relis leurs changements.

Exécute `npm test` et les scénarios Playwright pertinents en portrait et paysage. Utilise le MCP Playwright si Chrome est bloqué. Si le code change, fais une revue indépendante puis utilise `skills/raton-release/SKILL.md` pour compiler avec `npm run build` au numéro actuel. Garde les preuves dans un nouveau dossier de recette distinct des archives. Présente en français les scénarios, résultats, écarts historiques volontaires, corrections, limites et essais restant à faire sur tablette physique.
