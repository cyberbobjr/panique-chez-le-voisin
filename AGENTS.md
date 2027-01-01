# Panique chez le voisin !

Ce fichier s’applique à tout le projet `jeu_rafgab`. Répondre en français. Lire
`README.md`, `PLAN.md` et les tests liés à la demande avant de modifier le jeu.
Consulter `CHANGELOG.md` pour l’historique, `docs/adr/README.md` et
`prompts/README.md` pour les évolutions prévues. Limiter les modifications à la demande en cours.

Si une décision produit est indispensable, poser une question à la fois avec
trois choix, une recommandation et une réponse libre. Pour une décision
visuelle, présenter une maquette avant la question.

## Outils

- Pour toute demande concernant une bibliothèque, un framework, un SDK, une
  API, une CLI ou un service cloud, consulter la documentation à jour via
  Context7. Appeler `resolve-library-id` sauf si l’identifiant exact est fourni,
  puis `query-docs` pour chaque sujet distinct. Préciser la version concernée.
  Cette procédure ne concerne pas la revue de code, la logique métier, les
  concepts généraux, le refactoring ou l’écriture de scripts autonomes.
- Utiliser le MCP Cloudflare pour vérifier les ressources réellement déployées.
  Ne jamais afficher de secrets ni les intégrer aux fichiers publics.

## Expérience de jeu

- Jeu pour les moins de 12 ans. Garder la vue de dessus à 90°, le pixel art
  joyeux et les thèmes neutres, sans symboles magiques ou religieux. Aucune
  publicité, aucun achat en argent réel, aucun chat libre.
- Préserver les commandes clavier et tactiles, le grand joystick gauche, la
  marche discrète, l’arrêt immédiat et le bouton d’action contextuel à droite.
  Sur petit écran, conserver le suivi du raton et la vue du plan.
- Traduire chaque nouveau texte dans les six langues FR, EN, PT, ES, DE et IT,
  y compris les aides, les libellés accessibles, les messages dessinés et les
  costumes. Garder le sélecteur de langue sous forme de modale tactile.
- Maintenir le solo hors ligne, la pause, la reprise et la collection. En Défi,
  toutes les pièces sont requises. Une victoire conserve le cumul et prépare
  la maison suivante. Deux propriétaires patrouillent dès la maison 11.

## Architecture hexagonale

- Interdire le couplage fort et les anti-patterns. Respecter l’architecture
  hexagonale et les principes SOLID, DRY et KISS dans chaque modification.
  Appliquer les patrons de conception du Gang of Four (GoF) chaque fois
  qu’ils permettent de résoudre simplement un problème concret. Éviter les
  abstractions sans usage et les règles dupliquées entre solo, duo et pilotage.
- Séparer les identifiants métier des textes affichés. Utiliser des clés
  stables et typées pour les actions, le catalogue et les réglages. Centraliser
  les libellés dans les traductions des adaptateurs. Une traduction ou une
  reformulation ne doit changer ni la simulation ni le format de sauvegarde.
  Vérifier ces frontières en revue et dans les tests.
- Garder les fichiers de code source sous 800 lignes autant que possible.
  Au-delà de 800 lignes, considérer la taille comme un signal probable de
  violation du principe de responsabilité unique (SRP, Single Responsibility
  Principle). Avant d’ajouter du code, identifier les raisons indépendantes
  de modifier le fichier et extraire les responsabilités distinctes dans des
  modules cohérents et testés. Justifier en revue tout dépassement conservé.
  Éviter les découpages arbitraires et la compression de lignes pour contourner
  le seuil. Pour les fichiers générés, intervenir sur les sources du générateur.

- `shared/domain/` contient les règles, la génération des maisons et le profil,
  partagés avec le Worker de salon `duo/`, l’API `server/` et le tableau de bord.
  Garder la simulation indépendante du DOM, de Three.js et de Cloudflare.
- `shared/application/` contient les messages du salon, le codec de retour et
  le contrat d’usage, partagés par le jeu et les Workers.
- `frontend/application/` coordonne les sessions, les records et les sauvegardes.
  Définir les contrats externes dans `ports.ts`. Injecter les adaptateurs.
- `frontend/adapters/browser/` gère les entrées, l’interface, les traductions,
  le son et le rendu. Préserver le décor en cache, le rendu groupé WebGL et
  le secours Canvas 2D. Isoler le stockage local dans `frontend/adapters/storage/`.
- Les sauvegardes reconstruisent les maisons à partir de la graine. Avant de
  changer le générateur, prévoir et tester la compatibilité des parties en cours.
  Garder les identifiants des costumes et succès déjà acquis. Le schéma de
  sauvegarde évolue indépendamment du numéro SemVer.
- `admin/` fournit un diagnostic local. Le garder hors du site public.
- `dashboard/` ne dépend pas de `admin/`. Ses liens directs vers Cloudflare ne
  sont intégrés qu’avec `RATON_LOCAL_LINKS=1`, réservé aux commandes locales.
  Ne jamais publier un pilotage compilé avec cette variable.
  Ne jamais effacer les parties ou profils existants pour réaliser un test.
- Côté serveur, déclarer les ports dans `server/application/ports.ts`.
  Réserver les requêtes SQL et les appels D1 aux adaptateurs de persistance
  dans `server/adapters/`. Injecter ces adaptateurs depuis `server/cloudflare.ts`.
  Les routes HTTP et les règles métier doivent pouvoir être testées sans D1.

## Documentation

- Rédiger toute la documentation en anglais. Seule exception : `README_FR.md`, la
  version française du README.
- Rédiger les messages de commit en anglais, au format `<type>: <description>`.
- `README.md` est en anglais et `README_FR.md` en français. Mettre à jour les deux
  ensemble. Ils décrivent uniquement le jeu actuel : présentation, captures,
  installation, lancement et architecture. Ne pas y ajouter d’historique, de notes
  de version ou de fonctions retirées.
- `CHANGELOG.md` reçoit tout changement notable sous « Unreleased », dans la
  rubrique Added, Changed, Fixed, Removed ou Compatibility. À la préparation
  d’une version, renommer cette section avec le numéro et la date, puis en ouvrir
  une nouvelle.
- `docs/captures/` contient les images de `README_FR.md` et `docs/captures/en/`
  celles de `README.md`. Les refaire quand l’écran
  concerné change, avec un profil fictif.
- Keep acceptance reports and screenshots outside the repository in
  `../jeu_rafgab-recettes/recette-<version>/`. Never commit `docs/recette-*/`.
  Preserve existing local archives and `docs/production-*` unchanged.
- `LISEZ-MOI.txt` est le guide du joueur, livré avec le jeu autonome.
- `docs/EN-LIGNE.md` est le guide d’exploitation et `docs/adr/` le registre des
  décisions.
- À chaque version, actualiser les quatre points des nouveautés dans
  `frontend/adapters/browser/updates.ts` et leurs traductions dans `i18n.ts`.

## Dépôt public et confidentialité

- Le dépôt `cyberbobjr/panique-chez-le-voisin` est public, sous licence MIT.
  Ne commiter ni secret, ni identifiant Cloudflare, ni nom, adresse e-mail ou
  chemin personnel. Contrôler aussi les captures.
- `cloudflare.local.json`, `wrangler.prod-admin.json`, `wrangler.preprod-db.json`
  et `docs/PRODUCTION.local.md` restent locaux et ignorés par Git. Seuls les
  modèles `.example.json` sont versionnés. Si la structure d’une configuration
  change, mettre à jour son modèle.
- `scripts/setup.mjs`, lancé par `npm install`, crée les configurations absentes
  sans remplacer les existantes.
- Noter les identifiants de déploiement dans `docs/PRODUCTION.local.md`.
- Ne pas versionner les archives `.zip`, `dist/` et `test-results*/`.
  `Panique.html` est versionné et régénéré par la compilation.

## Vérification et versions

Utiliser Node.js 22.18 ou plus récent. La version du jeu vient de `package.json`.

| Commande | Usage |
| --- | --- |
| `npm run dev` | Lancer le jeu en développement |
| `npm run admin` | Ouvrir le diagnostic local |
| `npm run preview` | Lancer la démonstration locale avec duo et pilotage |
| `npm test` | Exécuter les tests automatisés |
| `npm run build` | Vérifier les types et générer `dist/` et `Panique.html` |
| `npm run release -- minor` | Préparer une version fonctionnelle compatible |

Après une modification du code, compléter les tests pertinents, exécuter les
tests et compiler. Pour l’interface, contrôler portrait, paysage, tactile et
clavier. Vérifier la reprise après rechargement, le fonctionnement hors ligne
et les traductions affectées. Distinguer émulation et tablette physique dans
le bilan. Signaler les contrôles non réalisés.

Les originaux M4A sont dans `assets/`, les copies MP3 intégrées au jeu dans
`assets/web/`. Relancer la compilation après le remplacement d’une copie MP3.

Modifier les sources puis régénérer les livrables. La compilation seule conserve
le numéro. Utiliser `patch` pour une correction, `minor` pour une fonctionnalité
compatible et `major` pour une rupture de compatibilité.

## Publication Cloudflare

Pour une demande de build, préparation de version, déploiement ou reprise de publication du jeu, utiliser le skill local [$raton-release](skills/raton-release/SKILL.md). Il est directement accessible dans le dépôt.

- La production est `https://raton.promptima.app`, projet Pages
  `raton-news-cap`, branche `main`. Préserver le site principal de Promptima,
  `newscap.app` et les autres projets du compte.
- Obtenir une autorisation explicite pour publier en production, modifier le
  DNS ou engager des frais. Une demande de publication vaut autorisation pour
  la version demandée.
- Le lanceur `Publier sur Cloudflare.command` et `npm run deploy -- --production --version X.Y.Z` conservent le numéro de package.json. Ils vérifient le build et déploient le Worker duo puis Pages avec les Functions. Préparer séparément une nouvelle version via release uniquement si demandé. Une reprise conserve le numéro.
- Si `CODEX_SANDBOX_NETWORK_DISABLED` vaut `1` ou `true`, utiliser directement `npm run deploy -- --prepare-mcp --version X.Y.Z` puis publier via le connecteur Cloudflare selon le skill. Ne jamais confondre la préparation et la publication confirmée.
- Pour une simulation sans publication, utiliser `npm run deploy -- --dry-run`. Pour une recette seule après transfert, utiliser `npm run verify:production`.
- Vérifier le déploiement actif, la version visible sur le domaine HTTPS, le
  bouton Jouer et les ressources audio. Distinguer une compilation locale
  d’une publication confirmée.

## Évolutions à conserver en mémoire

Suivre les décisions de `docs/adr/` et le prompt de la version concernée dans
`prompts/` lorsque ces lots seront demandés.
Travailler en préproduction isolée, avec des données fictives et un retour
arrière documenté. Le jeu local doit rester disponible en cas de panne réseau.

1. Pseudo facultatif composé de mots adaptés aux enfants, sans identité réelle.
2. Classement mondial via Workers et D1, avec validation serveur, dédoublonnage
   des tentatives et séparation des scores locaux et vérifiés.
3. Administration distante protégée par Cloudflare Access, autorisations
   contrôlées côté serveur et journal des actions de modération.
4. Multijoueur privé à deux via WebSockets et Durable Objects, avec invitation,
   simulation commune et reconnexion. La coopération avec butin partagé est
   une proposition à valider avant de fixer les règles.
