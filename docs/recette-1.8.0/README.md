# 1.8.0 · Maisons en folie · Local acceptance

Prepared 2026-12-31 from 1.7.0. Local acceptance preceded a separately authorized production release. [Settings and badge criteria](../HOUSES.md) · [Decision register](../adr/README.md) · [Operations and rollback](../EN-LIGNE.md).

## Scope and evidence

The starting build had four visual settings, four modes, 20 badges, schema 4 and no timed house calendar. The local candidate has six environments, 17 mechanics, five modes, five events and 35 badges. Tests used temporary browser profiles, fictional aliases and isolated local Wrangler state. No production accounts or data were used. Chrome on a Mac emulated phone and tablet viewports and touch input. These are browser screenshots, not physical-device measurements.

| Screen and conditions | Expected | Observed |
| --- | --- | --- |
| [Home](accueil.png), French, 1180×820 | Five modes and external links | Surprises displayed 40 coins. GitHub and Ko-fi used the requested URLs in separate tabs with opener and referrer isolation. Destinations were checked without navigating away. |
| [Release notes](nouveautes.png), French, 1180×820 | Four items once per upgrade | Shown once after replacing a temporary 1.7.0 standalone copy at the same path. Reopened via Help. Old seed and generator preserved. |
| [Briefing](presentation.png), French, 1180×820 | Only present mechanics, no countdown until Start | Villa seed 38 showed the available features. Enter started play. |
| [Villa](villa.png), [robots](robots.png), [castle](chateau.png), [aquarium](aquarium.png), [bakery](patisserie.png), [toys](jouets.png), French, 1180×820 | Recognizable floor styles and obstacles | Six distinct boards. Surprises seed 38 for the villa, 1 for the other five. Some saved phases were positioned deliberately for the screenshots. |
| [Train](train.png) and [jump](saut.png), French, 1180×820 | Active train, clear landing, optional jump | Space launched the player. The landing badge persisted. |
| [Warning](annonce.png), [blackout](blackout.png), [shower](rain.png), [dog](dog.png), [cleaning](clean.png), [birthday](party.png), French, 1180×820 | Illustration, title and countdown, preserved phase | Each active effect survived pause and reload. The same countdown resumed with less than one second lost to interaction. |
| [Resumed game](reprise.png), French, 1180×820 | Keep the loaded floor in a busy house | Challenge 11, seed 31, bank 460. Climbed by touch, paused, reloaded and returned downstairs with Space. |
| [Badges](succes.png), French, 1180×820 | 20 existing and 15 new | 35 entries. Separate browser tests covered the names and descriptions in all six languages. |
| [Control panel](pilotage.png), French, 1180×820 | Editable bounded rows | Set rain only with 8 s delay and warning. Reverted the isolated configuration after testing. All six translations checked. |
| [Host](duo-1.png), French, 1180×820 and [guest](duo-2.png), French, 1024×768 | Same room and shared calendar | Two Chrome contexts confirmed separately. Host disconnected during the warning, guest during the shower. Both resumed the same event. |
| [Phone](portrait-de.png), German, 360×740 and [tablet](paysage-de.png), German, 1024×768 | Follow view, overview and movement on touch | A joystick drag moved the player. Release stopped movement through rotation to 740×360 and the larger tablet layout. |

The browser tests also covered the language dialog, small viewports down to 320×568, landscape at 568×320, 66 animal/outfit combinations, WebGL 2, Canvas fallback, reduced motion, delayed room start, a simulated offline week, a PWA update, browser restart and an expired room. The deliberate third-client rejection produced a WebSocket diagnostic. The game scenarios checked for uncaught page errors.

## Traceability

Each screenshot illustrates its environment. The linked assertions cover timing, persistence and negative cases that a still image cannot establish. Additional cross-cutting checks cover [events](../../tests/events.mjs), [rooms](../../tests/district.mjs), [translation keys](../../tests/i18n-houses.mjs), [rendering](../../tests/browser/house-art.spec.mjs), [browser play](../../tests/browser/houses.spec.mjs), [six locales](../../tests/browser/i18n-houses.spec.mjs) and [network behavior](../../tests/browser/online.spec.mjs).

| ADR | Feature | Scenario | Observed | Checks and capture |
| --- | --- | --- | --- | --- |
| [0021](../adr/archives/ADR-0021-v1.8.0-maisons-a-regles-propres.md) | Distinct houses | Rebuild 1,020 houses with all barriers closed | Every required coin and floor remained reachable. The first 60 matched the previous geometry and required objects. | [mechanics-houses](../../tests/mechanics-houses.mjs) · [image](presentation.png) |
| [0022](../adr/archives/ADR-0022-v1.8.0-villa-aspirateur-robot.md) | Villa vacuum | Wait in a doorway on seed 3 | The robot reversed and walking resumed after the brief bump. | [mechanics](../../tests/mechanics.mjs) · [image](villa.png) |
| [0023](../adr/archives/ADR-0023-v1.8.0-villa-parquet-grincant.md) | Creaking boards | Repeat a crossing while running, sneaking and silenced | Only noisy movement alerted the nearby sleeper. | [mechanics](../../tests/mechanics.mjs) · [image](villa.png) |
| [0024](../adr/archives/ADR-0024-v1.8.0-villa-chien-endormi.md) | Sleeping tracker | Walk quietly past the sleeper, then make noise nearby | Quiet movement preserved sleep and noise started waking. | [mechanics](../../tests/mechanics.mjs) · [image](villa.png) |
| [0025](../adr/archives/ADR-0025-v1.8.0-robots-portes-automatiques.md) | Automatic gates | Hold the gate with two players through the warning | Closing waited for clearance. | [mechanics](../../tests/mechanics.mjs) · [image](robots.png) |
| [0026](../adr/archives/ADR-0026-v1.8.0-robots-tapis-roulants.md) | Conveyors | Compare both directions, a sideways step and release | Speeds were ordered and release stopped motion. | [mechanics](../../tests/mechanics.mjs) · [image](robots.png) |
| [0027](../adr/archives/ADR-0027-v1.8.0-robots-surveillance.md) | Rotating sensors | Compare open sight and a wall | Only exposed movement triggered the sensor. Repeated alerts respected cooldown. | [mechanics](../../tests/mechanics.mjs) · [image](robots.png) |
| [0028](../adr/archives/ADR-0028-v1.8.0-chateau-passages-secrets.md) | Hidden shortcuts | Activate, return and reload | The passage stayed open in both directions. Ordinary paths stayed available. | [mechanics](../../tests/mechanics.mjs) · [image](chateau.png) |
| [0029](../adr/archives/ADR-0029-v1.8.0-chateau-armures.md) | Falling armor | Hit the armor twice and restore the run | Only the first impact raised an alarm. | [mechanics](../../tests/mechanics.mjs) · [image](chateau.png) |
| [0030](../adr/archives/ADR-0030-v1.8.0-chateau-ponts-mobiles.md) | Drawbridges | Wait on the bridge with a second player entering | Closure was deferred and the detour stayed usable. | [mechanics](../../tests/mechanics.mjs) · [image](chateau.png) |
| [0031](../adr/archives/ADR-0031-v1.8.0-aquarium-sol-glissant.md) | Wet floors | Turn on a wet strip, release and push against a wall | The turn widened, release stopped the player and the wall held. | [mechanics](../../tests/mechanics.mjs) · [image](aquarium.png) |
| [0032](../adr/archives/ADR-0032-v1.8.0-aquarium-jets-d-eau.md) | Water jets | Test furniture, a wall and a neighboring nozzle | The player stayed on open tiles and avoided a second push. | [mechanics](../../tests/mechanics.mjs) · [image](aquarium.png) |
| [0033](../adr/archives/ADR-0033-v1.8.0-aquarium-tunnels-transparents.md) | Transparent tunnels | Check both ends and reload inside | Shelter ended at the exit and only a full crossing earned credit. | [mechanics](../../tests/mechanics.mjs) · [image](aquarium.png) |
| [0034](../adr/archives/ADR-0034-v1.8.0-patisserie-chocolat.md) | Chocolate | Cross two puddles | The second did not extend the active slowdown and normal speed returned. | [mechanics](../../tests/mechanics.mjs) · [image](patisserie.png) |
| [0035](../adr/archives/ADR-0035-v1.8.0-patisserie-farine.md) | Flour | Test steps, expiry, stairs and losing pursuit | Flour ran out and only a real escape counted. | [mechanics](../../tests/mechanics.mjs) · [image](patisserie.png) |
| [0036](../adr/archives/ADR-0036-v1.8.0-jouets-petites-voitures.md) | Toy cars | Block a car at the turnaround on seed 42 | It cleared the door and the player escaped. | [mechanics](../../tests/mechanics.mjs) · [image](jouets.png) |
| [0037](../adr/archives/ADR-0037-v1.8.0-jouets-trains-electriques.md) | Electric train | Walk both ways after the tail | The crossing reopened as a unit and credited both directions. | [mechanics](../../tests/mechanics.mjs) · [image](train.png) |
| [0038](../adr/archives/ADR-0038-v1.8.0-jouets-trampolines.md) | Trampoline | Try an occupied pad and simultaneous launches | One jump reserved the landing and survived reloading in flight. | [mechanics](../../tests/mechanics.mjs) · [image](saut.png) |
| [0039](../adr/archives/ADR-0039-v1.8.0-mode-surprises.md) | Surprises | Pause around every transition and reconnect two clients | Phases resumed without a second payout. Standard difficulties remained event-free. | [events](../../tests/events.mjs) · [image](annonce.png) |
| [0040](../adr/archives/ADR-0040-v1.8.0-panne-de-courant.md) | Power outage | Resume in darkness, expire the effect and finish during it | The light preference persisted and only a dark finish earned the badge. | [events](../../tests/events.mjs) · [image](blackout.png) |
| [0041](../adr/archives/ADR-0041-v1.8.0-pluie-de-pieces.md) | Coin shower | Check final-tick contact, simultaneous claims, stale receipts and ignoring the shower | Each pickup counted once and victory remained possible. | [events](../../tests/events.mjs) · [image](rain.png) |
| [0042](../adr/archives/ADR-0042-v1.8.0-le-chien-est-lache.md) | Temporary dog | Feed the visitor, reload and expire | It left without altering owner count. A permanent tracker retained its state. | [events](../../tests/events.mjs) · [image](dog.png) |
| [0043](../adr/archives/ADR-0043-v1.8.0-grand-menage.md) | Cleaning time | Run cleaning on a small floor and a villa | Several vacuums moved, temporary ones departed and routes remained available. | [events](../../tests/events.mjs) · [image](clean.png) |
| [0044](../adr/archives/ADR-0044-v1.8.0-anniversaire.md) | Birthday | Contact the same balloon from both seats and resume | One payment survived, with the badge after three distinct contacts. | [events](../../tests/events.mjs) · [image](party.png) |
| [0062](../adr/archives/ADR-0062-v1.8.0-save-compatibility-and-progression.md) | Save compatibility and shared progression | Open the 1.7.0 house 11 fixture | Seed 7890 and bank 458 survived. A damaged checkpoint remained untouched. Both seats reconnected mid-jump. | [district](../../tests/district.mjs) · [image](reprise.png) |
| [0063](../adr/archives/ADR-0063-v1.8.0-server-persistence-ports.md) | Server persistence ports | Run with in-memory ports and local D1 | Invalid writes were rejected, stale revisions returned 409 and the dashboard kept its access checks. | [server-ports](../../tests/server-ports.mjs) · [image](pilotage.png) |
| [0064](../adr/archives/ADR-0064-v1.8.0-theme-specific-supplies.md) | Theme-specific supplies | Compare six themes across five modes and reload generations 2 and 3 | Objectives, residents and mechanisms matched. New floors carried one to three powers plus a feather. | [supplies](../../tests/supplies.mjs) · [image](portrait-de.png) |

## Reproduction and corrections

- The [generation suite](../../tests/mechanics-houses.mjs) uses seeds `i × 65537` for i = 0…1019, six themes, five modes and 17 Challenge houses including 5, 10 and 11. It repeats each draw and closes barriers before checking paths. The first 60 compare older plans. Zero failing seeds in the final run.
- A separate stress run used `i × 65537 + 13` for i = 0…599, theme `i % 6`, Challenge 11, every bounded field at its maximum and an active shower. All 1,800 floors passed geometry, objective, reward access and calendar round-trip checks. At least three temporary rewards remained on each floor. Ordinary extra powers and webs together fell from 9,000 to 2,399 across those floors. This count excludes feathers, required coins, props and new mechanisms.
- A toy car could reverse too soon beside a door on seed 42. A handyman could fail to see the near face of an escape door. Regression tests cover the turnaround and repair. Filtering supplies before placement also moved devices on known seeds. Generation now selects the optional subset last.
- Code, TypeScript, security and performance reviews led to checks for damaged checkpoints, a pending receipt after 16 duo houses, final-tick contact, fractional time at phase boundaries, automatic theme repeats, reduced motion and smaller duo frames. A corrupted first shower with nine credits and zero pickups is rejected. Each legitimate pickup remains resumable.
- Typed keys isolate actions, missions, player catalog and house controls from translations. The original power codes remain stable in saves and rendering has its own icon mapping. The server can run against memory ports and D1 queries stay in the adapter. Grid, floor generation, owner state and supply selection now have separate modules. The simulation file is 795 lines. Existing large browser files retain their rendering, startup and stylesheet responsibilities to avoid an unrelated rewrite. New house art, effects and event indicators are separate.

## Measurements

Run `PW_CHANNEL=chrome node scripts/measure-houses.mjs <clean-1.7.0-directory>` with both standalone builds present. Same seed 31, Challenge 11, villa, 1024×768, two owners and one permanent dog. The fixture suppresses capture for a repeatable scene. Chrome samples animation frames over three seconds after a one-second warmup. Node measures 600 simulation ticks and serializes 100 host frames, corresponding to ten seconds at the server send rate.

| Build and scene | Vacuums on floor | WebGL 2 FPS | Node sample | JSON bytes/s per host |
| --- | ---: | ---: | ---: | ---: |
| 1.7.0 | 0 | 60 | 9 ms | 21,758 |
| 1.8.0 | 1 | 60 | 9 ms | 30,881 |
| 1.8.0 during cleaning | 3 | 60 | 7 ms | 34,534 |

The baseline JSON payload grew by 42%. Cleaning reached 59% over 1.7.0. Values exclude transport overhead and compression. The Node timing is a short sample subject to warmup and timing noise. It does not show a speedup during cleaning. The full briefing includes all floors. Active play transmits mechanisms only for the visible floor. Test sustained play and network conditions on hardware before publishing.

## Local delivery

| Command | Result |
| --- | --- |
| `npm test` | 108 tests before implementation, 148 passing on the final candidate |
| `npm run release -- minor` | One invocation from 1.7.0, resulting in 1.8.0 |
| `npm run build` | Both TypeScript checks, Vite, Pages assets and standalone file built. Vite warns about the main JS chunk of 717.91 kB before gzip, 214.17 kB compressed. |
| `PW_CHANNEL=chrome HOUSE_EVIDENCE=docs/recette-1.8.0 npm run test:browser` | 28 browser tests, one worker, local Pages and rooms on ports 8791 and 8792 |
| `npm run deploy -- --dry-run` | Local Pages build, Functions compilation and room Worker bundle of 93.01 KiB, 25.68 KiB gzip. No transfer or DNS change. |
| `zip -j Panique-solo-1.8.0.zip Panique.html tablette.mjs "Jouer sur tablette.command" LISEZ-MOI.txt` | Four root entries. Integrity, extraction, byte comparison and executable bit passed. Previous archives preserved. |
| `PW_CHANNEL=chrome SOLO_PATH=<extracted-file> npx playwright test tests/browser/houses.spec.mjs --grep autonomous --workers=1` | Offline start, displayed v1.8.0, controls, floor change, events and resume passed in the extracted build. |

Node 26.9.0. The three embedded MP3 payloads matched the 1.7.0 originals byte for byte. The actual extracted macOS launcher was run with a simulated private Wi-Fi interface and a loopback-only listener. GET returned the identical standalone file, HEAD returned 200 and a request for the script returned 404.

ZIP SHA-256 `9a6130a8582edd51826e550966a7963d25caab74e415e3a0e79dc703fecc2fd8`

## Remaining hardware checks

No physical tablet, private Wi-Fi transfer between devices, real camera scan, actual OS installation, speaker listening test or multi-device HTTPS trial was performed. Check two-thumb movement, rotation, sound and mute, background and resume, offline cold launch, battery use, sustained frame rate and reconnection on the target tablet. Confirm that children can read the crossings and the brief mission banner.

## Production confirmation · 2026-12-31

After local acceptance, a separate publication request authorized the release. The connector uploaded four changed assets. All 14 assets were available before the duo update. Cloudflare confirmed 100% of traffic on the new room Worker and a successful canonical Pages deployment with Functions on main. The database, room namespace, rate limiter and guard bindings were preserved. No DNS or database migration was required. Rollback identifiers are stored only in the ignored local operations file.

`npm run verify:production` passed on [the public game](https://raton.promptima.app/). The service worker and asset references matched the build. Chrome displayed v1.8.0 and the Play button, loaded all three audio tracks, started a solo game and joined two temporary clients to a room. Both resumed after a simulated disconnect. The solo PWA resumed offline. All six restricted dashboard requests returned 403. The three unknown routes returned lightweight 404 pages. The script intercepted profile and analytics writes. No real player was used.
