# Recette locale 1.6.0 · 31 décembre 2026

Les [décisions 0001 à 0014](../adr/README.md) sont celles de la version testée. Les parties de recette utilisent des profils fictifs dans des contextes isolés.

## Contrôles automatisés

- `rtk npm test` a validé 68 tests, dont la reprise d’une sauvegarde produite en 1.5.0, les objets sur 100 maisons du Défi, les règles de poursuite, les missions et les interactions du duo.
- `rtk node --experimental-strip-types --experimental-test-coverage --test-coverage-include="frontend/domain/*.ts" --test-coverage-include="frontend/application/*.ts" --test tests/*.mjs` permet de mesurer la couverture sur ces deux répertoires.
- `rtk npm run release -- minor` a préparé la version une fois. Pour vérifier ou reconstruire cette version, utiliser uniquement `rtk npm run build`.

## Navigateur

La commande de reproduction est `rtk npx playwright test tests/browser/canailles.spec.mjs`. Le bac à sable a empêché le démarrage du navigateur par la CLI. Les parcours ont été exécutés via le navigateur du MCP Playwright, avec des sauvegardes fictives et le fichier autonome hors connexion.

| Parcours | Résultat observé |
| --- | --- |
| [Nouveautés en français](nouveautes.png) et [en italien](novita.png) | Après une mise à jour, affichage unique au démarrage puis relecture via l’aide dans les six langues. |
| [Portrait 768 × 1024](portrait.png) | Maison 5 secrète, activation du réveil au toucher, mission et défi Farceur validés. |
| Reprise en paysage 1024 × 768 | Après rechargement, les trois bêtises et le numéro de maison sont conservés. Le clavier déplace le raton. |
| [Défi Pépite](defi.png) | En Canvas 2D, Espace ouvre le trésor. Le solde passe à 10 et le compteur reste à 0 sur 60. |
| [Victoire](victoire.png) et [petit écran](petit.png) | Le bilan affiche 1 fuite, 2 cachettes et 3 voisins piégés. Rejouer lance une nouvelle partie. |
| [Allemand sur téléphone 375 × 667](allemand.png) | Action tactile de la peluche et pause en WebGL 2. |
| Onze costumes et six langues | Onze séquences d’animation distinctes détectées dans le navigateur. Les libellés du bilan suivent la langue choisie. |
| Duo simulé | Deux pages ont reçu les états produits par le moteur Duo via une connexion simulée. La réception répétée du même état conserve 10 pièces par profil et le même bilan des deux côtés. |

Les dimensions et le tactile sont émulés. Aucun essai sur tablette physique. Voir séparément les [contrôles en production](../EN-LIGNE.md#recette-160) avec un salon réseau réel. Le serveur local n’a pas pu écouter sur la boucle locale dans cet environnement. La recette hors ligne porte sur le fichier autonome.
