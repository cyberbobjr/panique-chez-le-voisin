# Panique chez le voisin ! — 1.6.0 · Les petites canailles

Dans le projet `jeu_rafgab`, vérifie les acquis de la **1.6.0** sur la version actuelle et corrige les régressions avérées. Ce prompt historique est reconstitué à partir des sources disponibles. Ne rétrograde pas le projet, ne réactive pas les fonctions retirées et ne modifie ni les archives de référence ni les données des joueurs. Aucune montée de version ou publication.

Lis `AGENTS.md`, `README.md`, `PLAN.md`, `PROMPT-SUITE.md`, le registre des ADR, `package.json` et les tests associés. Respecte les décisions ultérieures. Utilise uniquement des profils fictifs et des services locaux isolés. Aucune écriture en production, aucun changement DNS ou coût supplémentaire.

## Parcours à vérifier

Lis les ADR 0001 à 0014 dans `docs/adr/archives/`, les tests des canailles et les captures de `docs/recette-1.6/`.

- **ADR 0001 à 0004.** Allume la télévision sans son, vérifie l’enquête des patrouilles de l’étage et la priorité de la vue. Arme le réveil, suspends à mi-parcours et vérifie une seule sonnerie après trois secondes de jeu. Dépose la peluche sur une case libre puis derrière un mur. Fais glisser deux propriétaires sur une même flaque de savon, une seule fois chacun, puis vérifie sa disparition.
- **ADR 0005 à 0007.** L’interrupteur local est une fonction historique retirée en 1.6.1. Vérifie uniquement la compatibilité des anciens tirages. Ferme une porte devant un poursuivant et observe sa réouverture. En carton, teste discrétion à distance, danger de proximité, arrêt immédiat et sortie.
- **ADR 0008 à 0010.** Provoque calme, soupçon et poursuite. Vérifie les onze gestes de victoire et la réduction des animations. Au bilan, contrôle les cachettes, pièges et fuites. Une capture ne vaut pas fuite, même après reprise.
- **ADR 0011 et 0012.** Vérifie la rotation des quatre missions à minuit UTC en conservant celle de la maison en cours. Termine les maisons 4, 5, 10 et 11 du Défi. Chaque étage secret offre un trésor facultatif créditant dix pièces de boutique une seule fois, sans altérer le score ni le cumul.
- **ADR 0013 et 0014.** Valide « Ni vu ni connu », « Insaisissable », « Farceur » et « Pépite ». Contrôle deux réussites simultanées, une sur la dernière pièce, l’ordre des notifications et les anciennes acquisitions.
- Compare une sauvegarde 1.5 et le schéma 3. Les objets ajoutés ne déplacent ni les murs ni les pièces d’origine. Teste pause, effets en cours et reprise en coopération.

## Correction et preuves

Reproduis chaque régression sur la version actuelle. Ajoute un test qui échoue avant correction, limite les modifications au périmètre démontré et préserve l’architecture hexagonale, la compatibilité des sauvegardes, le solo hors ligne et le serveur duo autoritaire. Conserve le pixel art joyeux à 90°, les six langues, les commandes clavier et tactiles et les musiques. Pour des travaux indépendants, utilise des sous-agents spécialisés avec `fork_turns="none"` et relis leurs changements.

Exécute `npm test` et les scénarios Playwright pertinents en portrait et paysage. Utilise le MCP Playwright si Chrome est bloqué. Si le code change, fais une revue indépendante puis utilise `skills/raton-release/SKILL.md` pour compiler avec `npm run build` au numéro actuel. Garde les preuves dans un nouveau dossier de recette distinct des archives. Présente en français les scénarios, résultats, écarts historiques volontaires, corrections, limites et essais restant à faire sur tablette physique.
