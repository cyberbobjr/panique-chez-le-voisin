# Changelog

Notable changes to the game, newest first. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and version numbers follow [SemVer](https://semver.org/).

Versions before 1.7.0 were reconstructed from archived guides, screenshots and design decisions. No reliable record of 1.1.0 was found. Dates show when a version was prepared, not when it went live.

## [Unreleased]

### Added

- MIT license, changelog and screenshots of the current game.
- Local configuration files created automatically from templates by `npm install`.

### Changed

- README focused on the current game, its installation and how to run it, in English (`README.md`) and French (`README_FR.md`).
- Changelog written in English.
- Cloudflare identifiers moved to local files ignored by Git.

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
