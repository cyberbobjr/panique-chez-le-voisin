# Journal des versions

Les changements notables du jeu sont consignés ici, du plus récent au plus ancien. Le format s’inspire de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et les numéros suivent [SemVer](https://semver.org/lang/fr/).

Les versions antérieures à la 1.7.0 ont été reconstituées à partir des guides, des captures et des décisions archivées. Aucun contenu fiable n’a été retrouvé pour la 1.1.0. Une date indique la préparation de la version, pas sa mise en production.

## [Non publié]

### Ajouté

- Licence MIT, journal des versions et captures d’écran du jeu actuel.
- Création automatique des configurations locales à partir de modèles lors de `npm install`.

### Modifié

- README recentré sur le jeu actuel, son installation et son lancement, en anglais (`README.md`) et en français (`README_FR.md`).
- Identifiants Cloudflare déplacés dans des fichiers locaux ignorés par Git.

## [1.7.0] - 2026-12-31 · Drôles de voisins

### Ajouté

- Cinq nouveaux propriétaires : dormeur, détective, sportif, mamie et bricoleur.
- Chien pisteur et friandise pour le distraire.
- Présentation des occupants avant chaque maison. Le temps démarre avec **Commencer**, quand les deux joueurs sont prêts en duo.
- Album gratuit **Voisins**, avec les rencontres et les victoires.
- Huit succès, pour un total de vingt.
- Réglages de présence et de comportement des voisins dans le pilotage.

### Compatibilité

- Sauvegardes au schéma 4. Les parties des schémas 1 à 3 reprennent avec leurs voisins classiques et leur plan d’origine.
- Les deux joueurs d’un salon doivent utiliser la 1.7.0 avec le serveur correspondant.

## [1.6.1] - 2026-12-31

### Ajouté

- Boutique en plein écran avec onglets.
- Animaux jouables : souris, singe, renard, lapin et panda, combinables avec tous les costumes.
- Fenêtre des nouveautés après une mise à jour, accessible aussi depuis l’aide.

### Supprimé

- Interrupteur local de la 1.6.0. Les autres objets des anciennes maisons gardent leur place.

## [1.6.0] - 2026-12-31 · Les petites canailles

### Ajouté

- Bêtises : télévision, réveil, peluche, savon, interrupteur, portes de fuite et carton mobile.
- Expressions du raton selon le danger et geste de victoire propre à chaque costume.
- Bilan des exploits et mission du jour facultative.
- Maisons secrètes du Défi, avec un trésor facultatif par étage.
- Quatre succès et messages de réussite.

### Compatibilité

- Sauvegardes au schéma 3. Les schémas 1 et 2 restent lisibles.

## [1.5.0] - 2026-12-31

### Ajouté

- Bouton de mise à jour dans le menu quand une version est entièrement téléchargée.
- Reconnexion automatique en duo, avec une place réservée jusqu’à une minute.
- Réglages séparés pour Facile, Normal et Difficile dans le pilotage.
- Console de trafic pour la production.

## [1.4.0] - 2026-12-31

### Ajouté

- Vérification automatique du pseudo et synchronisation du profil au retour du réseau.
- Installation du site et jeu solo hors ligne après le premier chargement.
- Raccourcis Cloudflare dans le pilotage local.

## [1.3.0] - 2026-12-31

### Ajouté

- Création du pseudo par choix de mots ou tirage au hasard, et choix d’un portrait.
- Suivi des pseudos et statistiques individuelles dans le pilotage.

## [1.2.1] - 2026-12-31

Version connue par deux captures de production, l’administration et le duo. Le détail des correctifs n’a pas été conservé.

## [1.2.0] - 2026-12-31

### Ajouté

- Profils avec pseudo réservé en ligne.
- Salons privés à deux par code ou QR code, avec butin commun et libération du partenaire.
- Pilotage des règles du jeu.

## [1.0.0]

### Ajouté

- Jeu solo en vue de dessus, avec maisons générées, étages, cachettes et poursuites.
- Difficultés, chronomètre, bonus et records locaux.
- Commandes au clavier et au joystick tactile, avec reprise de la partie.
