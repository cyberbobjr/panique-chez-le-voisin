# Suite de Panique chez le voisin !

Travaille dans le projet jeu_rafgab. Commence par lire AGENTS.md s’il existe, README.md, PLAN.md, package.json, frontend/application/ports.ts, les tests et les deux adaptateurs du jeu et de l’administration. Vérifie l’état réel du dépôt et du projet Cloudflare Pages raton-news-cap, associé à raton.promptima.app. Ne touche ni à newscap.app ni aux autres applications du compte.

Tu es responsable de préparer puis d’implémenter quatre évolutions, par lots jouables et testables. Commence par un court état des lieux et un plan de migration. Continue ensuite sur une préproduction isolée. Préserve les données existantes. Ne publie pas en production, n’engage pas de frais et ne change pas les DNS sans accord explicite.

## Contraintes communes

- Jeu pour les moins de 12 ans. Conserve la vue verticale Three.js, le pixel art joyeux et neutre, les grandes commandes tactiles, le joystick réactif et les six langues FR, EN, PT, ES, DE, IT. Aucun chat libre, aucune publicité, aucun achat en argent réel.
- Garde le solo jouable hors ligne, y compris Panique.html. Préserve la reprise, les pièces, les costumes, les succès, les records et le mode Défi. L’indisponibilité des services distants ne doit jamais bloquer une partie locale.
- Conserve l’architecture hexagonale. Les règles et la simulation restent indépendantes du navigateur et des API Cloudflare. Partage les contrats typés et les règles utiles entre frontend, backend et admin. Fais évoluer les ports existants après avoir vérifié leurs limites.
- Utilise le MCP Cloudflare et la documentation officielle à jour. Sépare les environnements, les bases et les secrets. Prépare des migrations D1 versionnées, des données de test fictives et une procédure de retour arrière. N’affiche jamais les secrets.
- Pour chaque lot, fournis les tests, les critères vérifiés, les limites, la documentation et les changements SemVer. Demande uniquement les arbitrages indispensables, une question à la fois avec trois options dont une recommandée et une réponse libre.

## 1. Pseudo facultatif

Crée un écran de profil avec aperçu du raton et des boutons pour composer ou tirer au sort un pseudo à partir de mots prédéfinis et adaptés aux enfants. Évite toute saisie de nom réel, date de naissance, adresse ou contact. Permets de garder un profil local et de jouer sans inscription. Distingue l’identifiant opaque du joueur, son pseudo public et son moyen d’authentification. Décris les limites en cas de perte du navigateur. Définis la suppression des données et la durée de conservation avant toute collecte distante.

Recette attendue — création, modification, doublons, changement de langue, reprise d’un ancien profil, refus de publier et suppression. Le pseudo seul ne permet jamais de prendre le contrôle d’un profil.

## 2. Classement mondial avec Workers et D1

Propose le schéma et les contrats HTTP avant le code. Ajoute un écran de classement accessible depuis le menu avec les meilleurs scores, la position du joueur et des filtres par difficulté et jour ou nuit. Pour Défi, affiche aussi la maison atteinte. Définis une règle de départage déterministe et sépare les résultats solo et duo.

Garde les records locaux distincts des parties vérifiées. Rends la participation publique facultative. Pour les tentatives classées, fais émettre au serveur un identifiant unique, une graine et une version des règles. Décris puis teste comment le serveur valide réellement le résultat, par exemple en rejouant des entrées horodatées à pas fixe avec des limites de durée et de calcul. Ne fais pas confiance aux points déclarés par le navigateur. Traite explicitement la pause, la reprise, les déconnexions et les séries Défi. Assure l’idempotence, limite les requêtes et utilise des requêtes paramétrées. Affiche clairement les états vide, hors ligne, en attente et refusé.

Recette attendue — une tentative envoyée deux fois compte une seule fois, un résultat incohérent est refusé, les égalités restent stables, une panne réseau ne supprime aucun record local.

## 3. Administration distante sécurisée

Conserve le diagnostic local et crée une administration distante distincte, protégée par Cloudflare Access. Vérifie côté serveur le jeton, l’émetteur, l’audience, l’expiration et les autorisations de chaque action. Protège aussi les routes alternatives et les accès directs au Worker. Sépare lecture, modération et administration. Prévois un journal d’audit minimal et une confirmation explicite pour les actions sensibles.

Permets de consulter les scores, filtrer les anomalies, masquer et rétablir un résultat, modérer les pseudos et visualiser la santé des services. Aucune clé privilégiée dans le navigateur. Prévois une procédure de suppression des données sans exposer d’informations personnelles.

Recette attendue — une requête anonyme est rejetée, un lecteur ne peut pas modérer, une restauration est traçable, les API publiques ne divulguent aucune donnée privée.

## 4. Multijoueur privé à deux

Propose d’abord une maquette tactile du salon et du HUD à deux. Recommandation à valider avant de figer les règles — coopération avec butin commun. Compare brièvement avec un duel et un mode à tour de rôle. Clarifie la capture d’un seul raton, les étages séparés, les bonus, la pause et la progression en Défi.

Prévois une salle par Durable Object, deux WebSockets et une simulation autoritaire côté serveur. Les enfants rejoignent une partie avec un code temporaire, sans annuaire public ni messagerie. Limite les tentatives, refuse le troisième joueur et expire les salles vides. Donne à chaque joueur un marqueur distinct en plus de la couleur et sa propre caméra. Conserve une réponse immédiate du joystick avec prédiction locale et correction progressive. Gère la reconnexion, la mise en veille tablette et la fin de partie sans double récompense.

Recette attendue — deux navigateurs sur la même maison, collecte simultanée d’une pièce comptée une seule fois, passages d’étages, poursuites, latence simulée, perte puis retour du réseau et refus du troisième joueur. Mesure les FPS et le délai de commande en distinguant émulation et matériel réel.

## Livraison

Donne un bilan par lot, les commandes reproductibles, les tests exécutés et les preuves de recette. Documente les coûts potentiels, les limites de capacité et la procédure de déploiement. Termine par une revue de confidentialité adaptée au jeune public et les décisions encore nécessaires avant une ouverture publique.
