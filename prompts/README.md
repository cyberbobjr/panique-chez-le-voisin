# Prompts de Panique chez le voisin !

Example for a local acceptance run in the `jeu_rafgab` repository.

> Read and follow `prompts/PROMPT-1.9.0.md` through local delivery and acceptance testing. Do not publish.

Pour la suite, remplace le numéro par celui de la cible. Chaque fichier contient le prompt entier. Exécute une seule version à la fois, dans l’ordre du [plan](../PLAN.md). Vérifie le numéro de départ dans `package.json`. La préparation locale et la publication font l’objet de demandes séparées.

Keep acceptance reports and screenshots locally in `../jeu_rafgab-recettes/recette-<version>/`.

## Maintenance

- [Game content catalogs — one source file per entry](PROMPT-CATALOGS.md) · Automatic registration, localized content, compatibility checks and tests for adding new entries. Keep the current version.

## Release prompts

| Prompt autonome | Point de départ | Périmètre du [registre des ADR](../docs/adr/README.md) |
| --- | --- | --- |
| [1.8.0 · Maisons en folie](PROMPT-1.8.0.md) | 1.7.x · mineure | 0021 à 0044 · Six thèmes, 17 mécaniques, Surprises et cinq événements. Le prompt ajoute quinze succès complémentaires. |
| [1.9.0 · Les inséparables](PROMPT-1.9.0.md) | 1.8.x · minor | ADR 0050 · Private Duel, two-player interface and technical improvements. |
| [2.0.0 · La cabane des ratons](PROMPT-2.0.0.md) | 1.9.x · majeure | 0051–0057, 0065 · Local cabin, furniture, finishes, trophies, souvenirs, extensions, companions and a portable save format for future account backup. |

## Versions antérieures

Ces prompts servent à vérifier les acquis et à corriger les régressions sur le jeu actuel. Ils sont reconstitués à partir du plan, des guides, des captures et des décisions archivées. Les intitulés descriptifs des anciennes versions servent de repères. Aucun périmètre fiable n’a été trouvé pour la 1.1.0.

- [1.7.0 · Drôles de voisins](archives/PROMPT-1.7.0.md)
- [1.6.1 · Boutique plein écran et retrait des interrupteurs](archives/PROMPT-1.6.1.md)
- [1.6.0 · Les petites canailles](archives/PROMPT-1.6.0.md)
- [1.5.0 · Mise à jour, reconnexion et réglages](archives/PROMPT-1.5.0.md)
- [1.4.0 · Profil synchronisé et jeu hors ligne](archives/PROMPT-1.4.0.md)
- [1.3.0 · Création du pseudo et choix du portrait](archives/PROMPT-1.3.0.md)
- [1.2.1 · Administration et duo](archives/PROMPT-1.2.1.md)
- [1.2.0 · Profils et salons privés](archives/PROMPT-1.2.0.md)
- [1.0.0 · Socle du jeu solo](archives/PROMPT-1.0.0.md)
