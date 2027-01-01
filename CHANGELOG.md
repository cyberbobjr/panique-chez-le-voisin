# Changelog

Notable changes to the game, newest first. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and version numbers follow [SemVer](https://semver.org/).

Versions before 1.7.0 were reconstructed from archived guides, screenshots and design decisions. No reliable record of 1.1.0 was found. Dates show when a version was prepared, not when it went live.

## [Unreleased]

### Changed

- The game rules moved to `shared/domain/` and the room messages to `shared/application/`. The room server and the API no longer import browser code.
- Solo, cooperation and Duel run one tick pipeline over an explicit shared house. Each play style supplies only its own rules.
- Large modules are split by responsibility: simulation, rendering, page, room client, room server, saves and collection. Domain modules no longer import each other in cycles.

### Fixed

- The published control panel no longer contains the Cloudflare account and D1 database identifiers. The direct Cloudflare links appear only in local builds.
- Coins from a surprise event in an outdated tab are added to the stored collection. Unsaved choices in that tab give way to the newer collection.
- The API logs unexpected failures with the method, the route and the error name, without request data.
- The game ignores malformed room messages.

### Compatibility

- Save schema 5, room protocol v2, seeded houses, purchases and settings are unchanged. No D1 migration.

## [1.9.1] - 2027-01-01 · In your language

### Changed

- Game content now uses one typed file per entry across twelve families. The game, room server and control panel discover variants during development and builds. Definitions use stable translation keys for labels, descriptions and hints.
- Each language has a single JSON file for the game, catalog, control panel and local diagnostics. The language picker discovers new files automatically.

### Compatibility

- Solo and co-op now use stable result and notification IDs internally. Older saves and room messages retain their original format.
- Existing saves, settings columns, seeded layouts, purchases and Duel rules retain their original identities. Choice 6 remains automatic. Appended variants can record layout limits and active timer sources without a schema migration.

## [1.9.0] - 2026-12-31 · Les inséparables

### Added

- Private Raccoon Duel in Easy, Normal, Hard and Surprises. Race for individual coins in a shared house, return after capture and agree on a new house for a rematch.
- Separate scores, a remaining coin count, capture and protection timers, a shared briefing and a result for each child. Challenge and rescue remain available in cooperation.
- Four validated Duel timers in the control panel with the existing access checks, revision control and audit log.

### Changed

- Room protocol v2 binds intentions to a round and a connection sequence. A Duel can recover after a reload in the same tab, including during a voluntary pause. The server keeps a finished round for five minutes.
- Each player earns shop coins separately in a Duel. The wallet and its receipt are written together. A stale tab cannot overwrite a newer collection.

### Compatibility

- Solo schema 5, generator IDs and existing purchases are retained. The optional Duel settings are excluded from solo checkpoints. Both clients and the room server need protocol v2. No D1 migration.

### Fixed

- Birthday, blackout, coin shower, dog and cleaning announcements keep the board and controls in place through every event phase.
- Muting the game now survives reloading the page or reopening the standalone file when local storage is available.
- Aquarium jets show a water drop before firing and an arrow in the direction of the push. The warning leaves the drop visible, and the house guide explains when to cross.

## [1.8.0] - 2026-12-31 · Wild houses

### Added

- MIT license, changelog and screenshots of the current game.
- Local configuration files created automatically from templates by `npm install`.
- Bakery and toy store, 17 house mechanics, six illustrated introductions and 15 additional badges.
- Surprises in solo and duo, five timed events, separate day and night records and configurable Challenge tiers.
- GitHub and Ko-fi links on the home screen and localized house controls in all six languages.

### Changed

- README focused on the current game, its installation and how to run it, in English (`README.md`) and French (`README_FR.md`).
- Changelog written in English.
- Cloudflare identifiers moved to local files ignored by Git.
- Typed action, mission and catalog keys separate display language from gameplay. Duo sends mechanisms for the visible floor during play.
- Each floor keeps its feather and 20 required coins. Additional powers, web traps and event rewards are limited by theme.
- The HTTP adapter receives typed ports for access, settings, profiles and statistics. D1 queries and batches live in the persistence adapter.

### Fixed

- Moving toys can leave a narrow doorway. The handyman can see the near side of a closed escape door.
- A stale save or repeated network frame cannot pay a collected event reward twice.

### Compatibility

- Schema 5 keeps the legacy generator for games saved with schemas 1–4. Old profiles, purchases and records keep their identifiers. Duo requires matching house protocol support. No D1 migration.

## [1.7.0] - 2026-12-31 · Funny neighbors

### Added

- Five new owners: sleepyhead, detective, athlete, granny and handyman.
- Tracker dog, and a treat to distract it.
- Introduction of the occupants before each house. The timer starts with **Start**, once both players are ready in two-player mode.
- Free **Neighbors** album, with encounters and wins.
- Eight badges, for a total of twenty.
- Control panel settings for neighbor presence and behavior.

### Compatibility

- Saves use schema 4. Games from schemas 1 to 3 resume with their classic neighbors and original layout.
- Both players in a room must use 1.7.0 with the matching server.

## [1.6.1] - 2026-12-31

### Added

- Full-screen shop with tabs.
- Playable animals: mouse, monkey, fox, rabbit and panda, which can be combined with every outfit.
- “What’s new” window after an update, also available from the help screen.

### Removed

- Light switch introduced in 1.6.0. Other items in existing houses keep their place.

## [1.6.0] - 2026-12-31 · Little rascals

### Added

- Mischief: television, alarm clock, plush toy, soap, light switch, escape doors and movable cardboard box.
- Raccoon expressions that change with danger, and a victory move for each outfit.
- Summary of feats and optional daily mission.
- Secret houses in Challenge mode, with one optional treasure per floor.
- Four badges and success messages.

### Compatibility

- Saves use schema 3. Schemas 1 and 2 can still be read.

## [1.5.0] - 2026-12-31

### Added

- Update button in the menu once a version is fully downloaded.
- Automatic reconnection in two-player mode, with the seat kept for up to one minute.
- Separate settings for Easy, Normal and Hard in the control panel.
- Traffic console for production.

## [1.4.0] - 2026-12-31

### Added

- Automatic nickname check, and profile sync when the network returns.
- Installable site and offline solo play after the first load.
- Cloudflare shortcuts in the local control panel.

## [1.3.0] - 2026-12-31

### Added

- Nickname creation by choosing words or drawing at random, and portrait selection.
- Nickname tracking and individual statistics in the control panel.

## [1.2.1] - 2026-12-31

Known only from two production screenshots, of the administration and two-player mode. Details of the fixes were not kept.

## [1.2.0] - 2026-12-31

### Added

- Profiles with a nickname reserved online.
- Private two-player rooms joined by code or QR code, with shared loot and partner rescue.
- Control panel for the game rules.

## [1.0.0]

### Added

- Top-down solo game with generated houses, floors, hiding places and chases.
- Difficulty levels, timer, power-ups and local records.
- Keyboard and touch joystick controls, with game resume.
