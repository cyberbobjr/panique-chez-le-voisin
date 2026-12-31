# Panique chez le voisin ! — 1.9.0 · Les inséparables

Implement 1.9.0 from 1.8.x and deliver a tested local build for acceptance. Work and report in French. Do not publish, modify DNS, write to production or incur charges.

## Scope and preparation

The three workstreams are private Duel, two-player interface improvements and technical improvements. Follow [ADR 0050](../docs/adr/archives/ADR-0050-v1.9.0-duel-de-ratons.md) for all five approved decisions. Preserve the existing Aquarium water jet fix, including its warning, direction arrow, translated guide and regression tests.

Keep existing cooperation with shared loot and partner rescue. Defer ADRs 0045–0049 entirely, including the diversion, synchronized switches, liftable gate, carried chest and quick messages. Do not implement the 2.0 cabin.

1. Read `AGENTS.md`, both READMEs, `PLAN.md`, `CHANGELOG.md`, the ADR register, `docs/EN-LIGNE.md`, `docs/VOISINS.md`, `docs/HOUSES.md`, recent acceptance reports, `package.json`, `frontend/application/ports.ts`, room contracts, relevant tests and fixtures. Review archived decisions 0010–0014, 0021–0044 and 0058–0064 as applicable. Preserve local changes. Compare the current implementation with the approved scope and complete only missing work.
2. Agree on states, stable identifiers, save formats, protocol and invariants before delegating independent tasks to specialist agents. Use `fork_turns="none"`, minimal context and explicit file ownership. Split simulation and arbitration, room protocol and reconnection, interface and pixel art, translations, control panel and two-client tests as appropriate. Coordinate integration and review.
3. Report progress, evidence and blockers regularly in French. Make routine technical decisions. For an essential new product decision, ask one question at a time with three closed choices, a reasoned recommendation and a free answer. Show a mockup before requesting a visual choice. Keep the five approved rules intact.

## Private Duel

- Use the same house and one shared neighbor for two players. Start both simultaneously with fair positions and objectives reachable by either player. Check that the host has no systematic advantage.
- Offer Easy (20 coins, 1 floor), Normal (40, 2), Hard (60, 3) and Surprises (40, 2, shared random events). Keep all six themes. Exclude Challenge from Duel in the interface and on the server. Preserve Challenge in solo and cooperation.
- On capture, keep the player's coins. The opponent continues. Respawn the captured player at their start after 5 seconds with 3 seconds of immunity from capture. Show both states clearly. The shared clock keeps running during capture.
- Give each power-up exclusively to the first collector and remove it for both. Exclude clocks from Duel only. Award each regular coin once. Arbitrate simultaneous claims fairly and deterministically on the server, independently of connection order or packet timing. Separate optional shop rewards from match scores, cooperative records and Challenge progression.
- Finish after 3 minutes of play or on the last regular coin, whichever comes first. The higher collection wins. Preserve draws. A voluntary departure during play immediately awards the opponent a win by forfeit. On connection loss, suspend play for up to 60 seconds. Restore the same round on timely return or award the opponent a win by forfeit on expiry. Keep both players' collected coins in either case. Prevent duplicate payouts and loss of previously acquired goods.
- Present both collections and the result to both children. Offer a return to the room or a rematch in a new house. Require both players to agree before restarting.

## Two-player interface

Create touch mockups of the room, both players' views and results before coding the screens. Compare portrait and landscape layouts. Preserve private access by temporary code or QR and reject a third player. Keep public matchmaking, directories, global rankings and free messaging out of scope.

In “Play together”, default to cooperation and separate the choice of Cooperation or Duel from the difficulty. Show both children the same objective, capture rules and win conditions before they confirm. Invalidate previous confirmations after a rule change. Lock rules and play style during the round.

Use a distinct marker for each player in addition to color, one camera per screen and clear floor indicators when separated. Show personal score, opponent score, regular coins remaining and shared time in Duel. Show only available actions and their targets. Prioritize cooperative rescue, an ongoing interaction, a nearby mechanism and then ordinary actions. Allow cancellation without losing movement control. Keep rescue exclusive to cooperation.

## Server, reconnection and settings

- Keep rooms server-authoritative. Validate seats, access limits, expiration, intentions, proximity, legal transitions and gains. Derive positions and scores from simulation. Version messages and handle incompatible clients, duplicates, late actions and previous-round packets.
- On reconnect, restore the useful full state for each seat, including floor, pickups, power-ups, events, scores, clock, capture, respawn, immunity, pause, confirmations and any settled result. Never replay a credited effect. Freeze simulation timers during a network suspension. Preserve a voluntary pause after reconnection. Measure the connection deadline in real time.
- Maintain responsive local input and gradual correction. Measure action latency, bandwidth, snapshot sizes and frame rates on both clients. Test network loss in both directions and tablet sleep.
- Centralize and validate Duel settings with the approved defaults. Integrate relevant settings into the existing control panel. Test older configurations and reject inconsistent values. Preserve permissions, server validation, revision checks and the audit log.

## Compatibility and presentation

- Preserve the joyful original pixel art, 90° overhead view, six animals, eleven outfits, all 66 combinations, three music tracks and audio preferences. Keep content suitable for children under 12. Exclude frightening, religious or magical content, ads, real-money purchases and free chat. Finish illustrations and animations, support reduced motion and make cues understandable without sound or color alone.
- Keep the large left joystick, quiet walking, immediate stop, contextual action on the right, arrows, ZQSD, Shift, Space, Escape, follow camera and map. Check action priority, rotation and small screens.
- Keep rules in `frontend/domain/` independent of the DOM, Three.js and Cloudflare. Coordinate sessions and persistence in `frontend/application/` through injected ports. Separate rendering, input, audio, storage, networking and control panel. Preserve cached scenery, batched WebGL and Canvas 2D fallback. Avoid unnecessary per-frame work.
- Share common rules across modes. Preserve seeded generation, settings fixed at creation, two distinct ready confirmations and direct return to the board on resume. Preserve secret houses every fifth Challenge round, cumulative scores, all required coins and the second owner from house 11 by default.
- Protect profiles, nicknames, balances, purchases, badges, records, album statistics, preferences and current runs. Test migration from all previous supported schemas with fictional fixtures. Keep old generators and stable identifiers. Reading must leave the original save untouched. Never replace an unreadable save with an empty game.
- Preserve offline solo, web installation, resume after closing and the standalone file. Local play must work without network access. Use only fictional profiles and isolated local or staging data. Keep diagnostics and secrets private. Document migration and rollback if services change.
- Translate all new text into French, English, Portuguese, Spanish, German and Italian, including help, errors, tooltips, announcements, accessibility labels and drawn text. Keep the touch language modal. Update the four release highlights in `updates.ts` and their translations in `i18n.ts`. Check first display after upgrade and reopening from help.

## Acceptance and evidence

1. Complete domain, application, storage, adapter and protocol tests. Cover every acceptance check in ADR 0050. Reproduce issues with a seed, fixture or scenario and add regression tests without weakening existing checks. Across several hundred seeds covering all six themes, compare access, starts, pickups and event behavior across solo, cooperation and Duel.
2. Run Playwright with two independent contexts and a third admission attempt. If local Chrome is blocked, use Playwright MCP. Complete a cooperative game, swap roles, rescue a partner, change floors and win a Challenge house. Play full Duels including a draw, contested last coin, simultaneous pickups, captures, both players waiting to respawn, timeout, forfeit and rematch. Check both results and each profile's earnings under repeated delivery.
3. Repeat with different languages, simulated latency, pause, disconnection, recovery and expiration. Verify the 5-second wait, 3-second immunity, 3-minute limit and 60-second reconnection deadline at their boundaries. Check keyboard and touch on narrow phones, tablets and computers in both orientations. Test all six languages including German on small screens, reload, closing, offline startup and upgrade from the previous release.
4. Check console errors, audio, WebGL and Canvas. Compare performance with the starting build under identical conditions. Capture both room views, in-game scores, capture, respawn, victory, draw, forfeit, reconnection and small-screen controls. Save real screenshots and a README in `../jeu_rafgab-recettes/recette-1.9.0/` with dimensions, language, scenario, expected and observed behavior. Distinguish emulation from physical devices. Document transitions, claim arbitration, protocol and settings.
5. Have independent specialists review code, TypeScript, security and performance as appropriate. Correct confirmed defects and replay affected scenarios.

## Documentation and local delivery

1. Update both READMEs, `PLAN.md`, `CHANGELOG.md`, `LISEZ-MOI.txt`, the ADR register and relevant guides. Explain defaults and decisions. Update ADR 0050 and archive completed decisions only, fixing relative links. Leave deferred decisions active. Use the next unused ADR number across active and archived files for any new decision.
2. Follow `skills/raton-release/SKILL.md`, Node.js 22.18+ and project Context7 instructions. Check `package.json`, `scripts/semver.mjs` and `scripts/release.mjs`. Run `npm test`. When ready, run `npm run release -- minor` exactly once if the calculation from 1.8.x yields 1.9.0. Keep an existing 1.9.0. Investigate any discrepancy without downgrading or skipping a release.
3. On the final version run `npm test`, `npm run build`, `npm run test:browser` with local services and `npm run deploy -- --dry-run` for the Worker, Pages and Functions. Rebuild after fixes. Never use the production launcher or deploy.
4. Deliver `dist/`, `Panique.html` and `Panique-solo-1.9.0.zip`. Put `Panique.html`, `tablette.mjs`, `Jouer sur tablette.command` and `LISEZ-MOI.txt` at the archive root. Extract it into a temporary directory, verify the displayed version, offline startup and tablet launcher. Preserve older archives.
5. Report in French with links between decisions, features, tests and screenshots. Include commands, measured results, fixes, decisions, limitations, deliverables, unperformed checks, remaining physical tablet tests and the local Cloudflare simulation outcome. Publication requires a separate request.
