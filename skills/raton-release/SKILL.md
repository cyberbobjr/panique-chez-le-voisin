---
name: raton-release
description: Compiler, tester, préparer ou publier Panique chez le voisin dans jeu_rafgab. Utiliser pour un build, une release, une publication Cloudflare du jeu, une reprise après échec ou une vérification de raton.promptima.app.
---

# Panique chez le voisin

Travailler à la racine de jeu_rafgab. Lire AGENTS.md et la section « Mise en ligne et retour arrière » de docs/EN-LIGNE.md. Utiliser les scripts du dépôt avec Node 22.18+ et Wrangler local. Répondre en français.

## Choisir la version et le parcours

- Lire la version avec `node -p "require('./package.json').version"`. Si les dépendances manquent, lancer `npm ci` sur une installation neuve.
- Pour compiler et valider localement, exécuter `npm run deploy -- --dry-run`. Cette simulation teste, reconstruit le site et le fichier autonome, compile le Worker et les Functions sans déploiement. S’arrêter ici pour une demande de build seul.
- Pour préparer **une nouvelle version** demandée, vérifier la cible avec scripts/semver.mjs et exécuter une seule fois `npm run release -- minor` en adaptant le niveau à patch, minor ou major. Vérifier les nouveautés en six langues dans frontend/adapters/browser/updates.ts et i18n.ts. Dans CHANGELOG.md, renommer la section « Unreleased » avec le numéro et la date, puis en ouvrir une nouvelle. Si le numéro demandé est déjà présent, sauter la montée de version. Ne jamais deviner un nouveau numéro à la suite d’un échec.
- Pour publier, vérifier que l’utilisateur a demandé cette mise en production. Une demande explicite suffit. Ne rien publier à partir d’une demande de création de skill, de maintenance du lanceur ou de test. L’autorisation ne couvre ni changement DNS, ni dépense, ni migration de données.

Si l’utilisateur demande un arrêt au premier échec, ne lancer aucune reprise ni solution de secours après cet échec.

## Publier ensemble

Via le MCP Cloudflare, relever le déploiement canonique du projet Pages raton-news-cap, sa branche main, le domaine raton.promptima.app et la version active du Worker raton-rafgab-duo. Conserver les identifiants précédents pour le retour arrière. Vérifier que les liaisons DB, ROOMS et GUARD attendues sont préservées.

Vérifier le réseau du terminal **avant** de lancer Wrangler avec authentification. Lire uniquement le drapeau avec `node -p "process.env.CODEX_SANDBOX_NETWORK_DISABLED || '0'"`. Le serveur duo passe en premier et peut interrompre des salons en cours. Pages publie ensuite le site avec les Functions.

- Si le drapeau vaut `1` ou `true`, passer directement au [parcours connecteur](references/cloudflare.md). Exécuter `npm run deploy -- --prepare-mcp --version X.Y.Z`, puis **effectuer les transferts via le MCP Cloudflare dans cette même tâche**. Le dossier indiqué par RATON_MCP_DIR est prêt à envoyer. Ne pas demander une connexion Wrangler ou un jeton. Si le lanceur a déjà fourni ce dossier avec le code 2, le réutiliser.
- Si le réseau est disponible, lancer `npm run deploy -- --production --version X.Y.Z` avec le numéro vérifié. Les deux parcours incluent les tests et la compilation.

- En cas d’échec avant le premier envoi, corriger la cause et reprendre avec la même cible. Si Wrangler ne peut pas résoudre api.cloudflare.com dans le terminal, vérifier la connexion MCP indépendamment. Utiliser [le parcours connecteur](references/cloudflare.md) si le problème est réseau. Un refus de permission reste bloquant.
- Si le Worker a réussi et Pages a échoué, vérifier sur Cloudflare ce qui est réellement actif. Si Pages a échoué, reprendre la même commande une fois la cause corrigée et le reçu `.wrangler/pending-duo.json` confirmé. Sans reçu, notamment après un transfert MCP, vérifier que le Worker actif correspond au build prévu puis publier uniquement Pages selon docs/EN-LIGNE.md. Si le transfert est incertain, réconcilier les identifiants avant toute écriture.
- Si les deux services ont été publiés, relancer uniquement `npm run verify:production` en cas de problème de recette. Ne pas répéter les mutations pour un échec du navigateur. Ne pas restaurer une version incompatible avec les sauvegardes. Arrêter les relances si la même erreur persiste sans nouvelle piste.

## Confirmer

Relire les deux déploiements actifs via le MCP Cloudflare. Contrôler le domaine HTTPS, la version du menu, Jouer, les trois pistes, un salon duo temporaire et la reprise hors ligne. Le script scripts/verify-production.mjs utilise des profils fictifs et intercepte les écritures. Si Chrome local est bloqué, reprendre ces contrôles dans des contextes isolés du MCP Playwright. Ne jamais lancer la suite de démonstration locale contre le domaine public.

Donner le lien de jeu, la version, les services vérifiés, les contrôles manquants et les erreurs éventuelles. Distinguer simulation locale, transfert accepté et production vérifiée. Ne jamais afficher de secret.
