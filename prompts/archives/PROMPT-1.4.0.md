# Panique chez le voisin ! — 1.4.0 · Profil synchronisé et jeu hors ligne

Dans le projet `jeu_rafgab`, vérifie les acquis de la **1.4.0** sur la version actuelle et corrige les régressions avérées. Ce prompt historique est reconstitué à partir des sources disponibles. Ne rétrograde pas le projet, ne réactive pas les fonctions retirées et ne modifie ni les archives de référence ni les données des joueurs. Aucune montée de version ou publication.

Lis `AGENTS.md`, `README.md`, `PLAN.md`, `PROMPT-SUITE.md`, le registre des ADR, `package.json` et les tests associés. Respecte les décisions ultérieures. Utilise uniquement des profils fictifs et des services locaux isolés. Aucune écriture en production, aucun changement DNS ou coût supplémentaire.

## Parcours à vérifier

Consulte le guide de `Panique-solo-1.4.0.zip`, `docs/production-1.4.0/` et les sections profil et installation de `docs/EN-LIGNE.md`.

- Vérifie la création du profil, le bouton OK, le contrôle automatique de disponibilité, le changement de portrait et le retour depuis le menu. Simule l’absence de réseau, deux modifications hors ligne et le retour de la connexion. Seul le dernier choix doit être proposé au serveur.
- Provoque un doublon à la reconnexion. Vérifie que l’enfant peut modifier son pseudo sans perdre sa partie, ses pièces ni ses achats. Vérifie le fonctionnement strictement local de Panique.html.
- Charge entièrement le site local, ferme les onglets, coupe le réseau et relance le solo depuis une session persistante de test. Vérifie le cache des ressources et l’exclusion des API et du pilotage.
- Contrôle le rendu sur tablette, les pseudos dans deux clients et les autorisations du pilotage. Ne modifie aucune ressource distante.

## Correction et preuves

Reproduis chaque régression sur la version actuelle. Ajoute un test qui échoue avant correction, limite les modifications au périmètre démontré et préserve l’architecture hexagonale, la compatibilité des sauvegardes, le solo hors ligne et le serveur duo autoritaire. Conserve le pixel art joyeux à 90°, les six langues, les commandes clavier et tactiles et les musiques. Pour des travaux indépendants, utilise des sous-agents spécialisés avec `fork_turns="none"` et relis leurs changements.

Exécute `npm test` et les scénarios Playwright pertinents en portrait et paysage. Utilise le MCP Playwright si Chrome est bloqué. Si le code change, fais une revue indépendante puis utilise `skills/raton-release/SKILL.md` pour compiler avec `npm run build` au numéro actuel. Garde les preuves dans un nouveau dossier de recette distinct des archives. Présente en français les scénarios, résultats, écarts historiques volontaires, corrections, limites et essais restant à faire sur tablette physique.
