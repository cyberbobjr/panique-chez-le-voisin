# Recette locale · Drôles de voisins · 1.7.0

**31 décembre 2026.** Version préparée sur le Mac avec Node 26.9.0. Aucun transfert vers Cloudflare, aucune écriture de production. [Ouvrir le solo](../../Panique.html) · [Archive tablette](../../Panique-solo-1.7.0.zip) · [Équilibrage](../VOISINS.md)

![Présentation de la maison 11 avec le bricoleur, le dormeur et le chien](presentation-fr.png)

## Ce qui a été vérifié

| Contrôle | Constat |
| --- | --- |
| Moteur et application | 107 tests réussis, aucun échec ni test ignoré. Série de 500 maisons, seuils, pièces accessibles, mélanges, sommeil, empreintes, odeurs, sprint, inspection, désamorçage, alertes et étages. |
| Reprise | Lecture des schémas 1 à 3 et reprise du schéma 4 en plein comportement. Dans le navigateur, la sauvegarde fictive 1.6.1 retrouve la maison 11, 458 points, l’animal 3, le costume 5 et deux voisins classiques sans nouvelle présentation. |
| Présentation et langues | [Nouveautés](nouveautes.png) lues une fois et rouvertes depuis l’aide. [Maison simple](intro.png), [téléphone portrait](presentation-pt.png) et [paysage](presentation-es.png). FR, EN, PT, ES, DE et IT. Temps écoulé nul avant départ, bouton accessible et aucune largeur excédentaire des fiches aux six formats testés. |
| Commandes | Entrée, Maj, flèches, Échap, joystick émulé et relâchement. En 360 × 740, mouvement de 13,5 à 12,21 cases environ, puis position stable à la reprise en 740 × 360. [Plan et action sur téléphone](telephone.png). |
| Album et succès | [Friandise](friandise.png) donnée au chien, « Bon toutou » enregistré. [Reprise](partie.png) pendant le repas, [rencontre unique après rechargement](album.png), [collection complète](collection.png) et « Tout le quartier ». [Victoire](victoire.png) avec « Sacré duo », maison 12 préparée y compris après rechargement. Profils et positions de démonstration. |
| Rendu | 66 aperçus distincts des costumes et animaux. [Planche de test WebGL](plateau.png) et [secours Canvas 2D](secours.png) avec perte de contexte simulée. La planche rassemble artificiellement huit voisins et un chien pour contrôler les signaux. |
| Performance | Compteur du jeu à 116 images/s lors d’une courte reprise WebGL 2 en 1024 × 768 avec deux voisins et le chien occupé. Mesure ponctuelle sur Mac en émulation. |
| Duo | [Présentation à deux](duo.png). Deux contextes Playwright reliés au code du salon Room avec transport WebSocket simulé. Chronomètre figé avant la seconde confirmation, interruption, reconnexion, pause conservée, reprise simultanée et une seule rencontre par profil. Le test du salon en mémoire vérifie aussi le refus d’un troisième siège et le nouveau départ après victoire. |
| Hors ligne | Fichier autonome sans réseau. Site compilé servi par interception locale, installation du service worker, coupure, retrait des routes de test et rechargement depuis le cache. Partie reprise et trois MP3 disponibles. Les trois pistes sont identiques octet pour octet à celles de la 1.6.1. |
| [Pilotage](pilotage.png) | Réglages fictifs. Fréquence du chien en Normal à 37 % et sommeil à 6,5 s relus après validation. Contrôles désactivés pour le lecteur. |
| Compilation | Types du site et du duo, site statique, fichier autonome, Worker et Functions compilés. Simulation terminée sans envoi. Vite avertit que le fichier JavaScript principal dépasse 500 ko après minification. |
| Archive | Test ZIP réussi. Les quatre fichiers extraits sont identiques aux sources de livraison. |

## Reproduire sur le Mac

Depuis la racine du projet, avec Chrome disponible, utiliser les commandes suivantes. Le dernier contrôle ne transfère aucun fichier.

```sh
rtk npm test
rtk npm run build
rtk env PW_CHANNEL=chrome npx playwright test tests/browser/canailles.spec.mjs tests/browser/voisins.spec.mjs tests/browser/neighbor-art.spec.mjs --workers=1
rtk npm run deploy -- --dry-run
rtk unzip -t Panique-solo-1.7.0.zip
```

Le terminal de recette a bloqué le lancement de Chrome et l’écoute locale. Les parcours du jeu ont été exécutés via le MCP Playwright dans des contextes isolés. La suite intégrale connectée à Wrangler et D1 locaux reste à exécuter sur un Mac autorisant ces processus, avec `rtk npm run preview` puis `rtk env PW_CHANNEL=chrome npm run test:browser` dans un second terminal. Utiliser uniquement une base locale de démonstration. Les tests de salon et de pilotage ci-dessus n’impliquent aucun serveur public.

## À confirmer sur tablette physique

1. Vérifier la lisibilité des empreintes, des Zzz et des jauges en plein jour, notamment sur un petit écran.
2. Tester les deux pouces simultanément près des escaliers et du chien, tourner la tablette sans relâcher le joystick et vérifier l’arrêt.
3. Mesurer la fluidité sur une série longue à partir de la maison 11. Tester le son coupé puis réactivé et la reprise après veille.
4. Sur deux appareils équipés de la même version, vérifier le salon, la coupure du Wi-Fi, la reconnexion et le départ de la maison suivante. Contrôler aussi le solo installé en mode avion.
5. Avec les enfants, observer si l’annonce du sprint et les 2,5 s de l’inspection donnent assez de temps pour réagir.

Empreinte SHA-256 de l’archive solo

```
5fed4ecd23baa604fca36255cc120f4afcbd5d3d15f3b283063c88498c681b14
```
