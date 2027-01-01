# Game content catalogs — one source file per entry

Implement this refactor in the current checkout of *Panique chez le voisin !*.
Work through implementation, review, fixes and local verification. Report in
French. Keep the current version and all existing gameplay, visuals and text.
Do not publish, change remote settings or modify real profiles or saved games.

## Required authoring workflow

Adding a neighbor, house theme or other entry that uses existing capabilities
must take **one new source file**. Changing its tuning, text or appearance must
take **one edit to that file**. A developer can copy a similar entry, give it
a stable ID, choose its behavior and visual style, set its parameters, write
its six translations and run the usual commands. The game, control panel and
server must discover it automatically. Prove this workflow before delivery.

Do not require a second manual edit to an index, type union, switch, count,
translation table, sprite table, validation list, dashboard form or test
enumeration. A genuinely new algorithm, drawing primitive, asset or persistent
state format may require separate work. Implement such capabilities only when
needed for existing content. Document the extension point and keep ordinary
variants independent of those changes.

Read `AGENTS.md`, `README.md`, `PLAN.md`, `CHANGELOG.md`, `docs/adr/README.md`,
`prompts/README.md`, `docs/VOISINS.md`, `docs/HOUSES.md` and the relevant tests
before editing. Inspect the working tree and preserve ongoing changes. Use
the current implementation as the compatibility baseline. Recheck the live
checkout for work in progress, including `pickups.ts`, private Duel and its
settings. Preserve those changes and their tests. Do not implement planned
features or revert newer work to match an older example in this prompt.

## Establish the baseline first

Before moving data, add characterization tests against the existing engine.
Capture representative fixed seeds, rules, modes, rounds, previous occupants
and previous themes. Record expected casts, rotation, ordered mechanism
placements, powers, pickup effects, trap locations, trigger outcomes and event
budgets. Keep expected results independent of the new catalogs. Run these
tests before and after the refactor.

## Authoring files and runtime boundaries

Use a dedicated source tree such as the following. Each leaf file describes
one entry. The paths below illustrate where to find existing content.

```text
content/
  neighbors/sleeper.ts
  houses/aquarium.ts
  power-ups/magnet.ts
  traps/soap.ts
  mischief/alarm.ts
  mischief/toy.ts
  mechanisms/jet.ts
  events/blackout.ts
  animals/raccoon.ts
  costumes/ninja.ts
  awards/worksite.ts
  missions/trap.ts
```

- Inventory existing content first. Assign every definition one owner,
  including other pickups, interactable props, rewards and their actions.
  Keep shared rules and mode presets in dedicated typed modules. Leave
  runtime state, control flow and unrelated UI copy in their own layers.
- Use typed, declarative entries. Keep gameplay data, presentation references
  and localized copy in separate sections. Give each entry a stable ID and
  explicit ordering or legacy slot where order matters. Reference reusable
  behaviors, placement recipes, drawing styles, sounds and icons by typed
  keys. A new ID must be able to reuse a strategy with different parameters.
  Dispatch on capabilities, never on a closed list of content IDs.
- Discover files deterministically. Prefer a small local build step that
  emits separate read-only domain catalogs and adapter resources, including
  the translation keys and dictionaries. Only simulation data and stable
  identifiers may enter the domain. Keep translations, palettes and art out
  of server simulation. Do not load files at runtime or rely on browser-only
  discovery in Node tests or Workers.
- Integrate discovery into existing development, test and build workflows,
  including direct dashboard and duo builds. Handle file additions, changes
  and removals during development. A clean checkout must work without manual
  generation. Output must be reproducible and stale entries must disappear.
  Avoid circular dependencies, hand-edited generated files and a generic
  scripting language. Keep each source module focused and under 800 lines.
- Reject duplicate IDs or slots, broken references, invalid parameters,
  unsupported strategy keys and missing translations with the source path
  and field. Derive types, iteration order, filters, settings, validation and
  UI lists from the same definitions. Keep legacy exports where useful.
- Define relationships once. A house owns its ordered base pools and recipes.
  Let new items declare eligibility through reusable slots or tags so they can
  appear without editing every eligible house. Resolve membership and order
  once. Retain the exact existing pools and random draws for current content.
  Keep a deliberate change to another entry's design separate from registration.

## Content requirements

### Neighbors

- Preserve the settings column order `classic, sleeper, detective, athlete,
  grandma, handyman, dog`. Give each entry its stable ID, role, named mode
  weights or probability, first eligible Challenge house, pairing constraints
  and allowed phases. Group tunable defaults with their bounds. Derive the
  existing `Balance` representation without changing its layout.
- Use the definitions in `neighbors.ts`, `behavior.ts`, `events.ts`, the album,
  snapshot validation and the dashboard. Remove the hard-coded dog column
  and duplicate lists of fast pursuers. Keep the separate dog draw, repeat
  penalties, pairing fallback and stricter temporary dog exclusions. Surprises
  keeps the Normal cast. Preserve the default second owner from house 11.
- Keep movement, detection, pursuit and phase transitions in the engine.
  Keep the dog's state model distinct from human owner phases.
  A new sleeper variant must inherit sleeping, waking, save validation and
  portrait animation through its chosen capabilities even with a new ID.

### Houses

- Preserve saved indices 0–5 in the order `villa, robots, castle, aquarium,
  bakery, toys`. Keep automatic choice 6 separate from playable houses and
  exploration progress. Preserve the equal-weight Challenge cycle
  `villa → robots → bakery → toys → castle → aquarium` independently of
  storage order. Retain manual overrides and weighted selection.
- Give each house a stable ID, its selection defaults, ordered placement
  recipe, permanent dog starting condition, ordered pool of typed power-up IDs,
  web allowance and event reward cap. Keep mode and Challenge tier overrides in settings.
  Preserve placement order within density loops, including alternating wet
  tiles and jets. Keep geometry, reachability checks and effects in the engine.
- Trace consumers through `profile.ts`, `settings.ts`, `game.ts`, `placement.ts`,
  `supplies.ts`, session rewards, snapshots, duo, menus and dashboard. Replace
  duplicated counts, numeric theme tests and positional lists with catalog
  lookups or typed mappings. Keep historical generator limits explicit.
  A new theme can reuse a floor, furniture, badge, palette and mechanism
  recipe without adding a numeric branch in the renderer or duo routes.

### Power-ups

- Define each power-up once. Use stable semantic IDs and distinguish timed
  effects from instant effects in the type system. Keep these baseline values.

  | ID | Effect |
  | --- | --- |
  | `speed` | 5 s at speed 6.7, with the existing +1 hearing range penalty |
  | `disguise` | 5 s of camouflage using the existing `ghost` timer |
  | `magnet` | 10 s of extended coin pickup within 2.4 tiles |
  | `clock` | Add 15 s immediately to the shared game clock, with no timer bar |
  | `feather` | 10 s of silent steps, reset pulse and stride, remain visible |

- Keep effect execution in the simulation. Read parameters from the catalog
  in `game.ts` and pickup resolution. Preserve movement precedence, detection
  and repeated pickups. Keep per-player timers independent in duo. Coins, event rewards
  and traps remain separate.
- Preserve the exact existing emoji tokens in saves and duo frames through
  an explicit mapping independent of display icons. In `floor.ts` and
  `supplies.ts`, preserve the legacy draw order of the first four powers,
  one guaranteed feather and 20 required coins per floor. Resolve themed
  pools from house recipes and item eligibility. Keep the existing floor rotation,
  difficulty caps, spacing and generator-specific behavior.
- In `power-icons.ts`, `art.ts` and `main.ts`, resolve icons and timer bars by
  ID. Derive each bar's maximum from its effect duration. Remove parallel
  timer and icon lists and index-based duration guesses. Use translation
  placeholders for catalog values in help and pickup messages. Preserve
  existing wording and wire compatibility in every language.

### Traps

- Give each trap a stable typed ID, source, target, trigger, effect, lifetime,
  consumption rule and disarm eligibility. Share the owner slip effect between
  peels and soap. Keep the lifetime of a puddle independent of the slip duration.

  | Trap | Source and target | Baseline behavior |
  | --- | --- | --- |
  | Banana peel | Player drops it for human owners | First trigger consumes the peel and causes a 2.5 s slip |
  | Soap puddle | Player spreads soap for human owners | Lasts 8 s and causes one 2.5 s slip per owner per puddle |
  | Spider web | Generated on the floor for players | First contact consumes the web and slows that player to speed 1.8 for 2 s |

- Keep themed web allowances in the house catalog. Reference the web definition
  for its placement constraints and effect. Preserve the legacy random draws in
  `floor.ts` and the generator 3 spacing rule in `supplies.ts`. Keep distractions,
  escape doors and house mechanisms in their existing categories. Preserve the
  handyman's ability to repair other props without counting them as slip traps.
- Use these definitions in `game.ts`, `mischief.ts`, `behavior.ts` and snapshot
  validation. Preserve action priority, inventory consumption, the peel-before-soap
  check, pursuit resets and movement precedence. Reuse existing action IDs and
  repair job values. Keep repair duration in neighbor settings. Keep live state
  on the floor or actor, including the soap victim mask. Preserve saved fields,
  validation of older saves, duo synchronization and adapter rendering.

### Mischief and interactive objects

- Give the TV, alarm clock, plush toy, escape door and cardboard box their
  own entries. Include applicable pickup, use and release actions, inventory
  rules, trigger, target, duration, sound, visibility and repair eligibility.
  Keep the alarm clock distinct from the instant time bonus.
- Preserve the TV's immediate attraction and 6 s active state, the alarm's
  3 s delay, the toy's line-of-sight conditions, the 2.5 s door closure and
  the box's concealment and movement rules. Preserve noise and wake-up effects,
  floor boundaries, action priority and the handyman's repair order.
- Keep each trap's pickup and deployment references with its definition.
  Share action and inventory handling across categories. Preserve trick and
  trap counts, mission conditions and the historical unused placement draw.

### Mechanisms, events and collections

- Centralize reusable mechanism parameters, placement constraints, phases,
  cues and illustrated advice. Houses compose these by reference. Centralize
  event eligibility, timing references, exclusions, rewards and presentation.
  Keep event sequencing and collision algorithms in the simulation. Preserve
  the five existing event slots and their settings order.
- Apply the same authoring workflow to animals, outfits, achievements and
  daily missions. Derive shop rows, prices, appearance references, objectives,
  thresholds, localized hints and rewards where applicable. Keep existing
  unlocks, purchase IDs, mission rotation and receipt deduplication. Reuse
  typed predicates for variants of existing objectives.

## Boundaries and compatibility

- At runtime, only adapters consume localized text, sprites and palettes.
  Keep drawing code in adapters. Derive ID mappings automatically. Share neighbor name
  keys between the briefing, album and dashboard. Resolve names, traits and
  tips through translations in FR, EN, PT, ES, DE and IT. Never derive an ID
  from a label or import browser code into the domain.
- Keep settings editable through the existing dashboard. Validate incoming
  rules, preserve older payloads with missing optional sections and isolate
  mutable settings from catalog defaults. An ongoing series keeps its rules.
- Preserve save schemas 1–5, generators 1–3, profile and award IDs, duo
  frames and settings payloads. Keep random draws and their order identical.
  Keep the existing content. Do not introduce a migration or a new editor.
- Separate persisted slots from display order. Reserve theme choice 6 for
  automatic selection even when another playable theme is added. Use stable
  lookups for the menu, profile, exploration progress, snapshot decoder and
  duo route. Support historical settings arrays without shifting columns or
  silently changing the cast or layout of a saved house. Keep compatibility
  checks strict for unknown values. Never infer a saved ID from a file name.

## Prove the one-file workflow

Make this an automated acceptance test in an isolated copy or temporary
content directory. Use the real discovery and build path. For each case,
start from the baseline and add exactly one file with a new ID and distinct
labels. Do not edit any other authored source or inject a test-only registry.

| Test addition | Required observations |
| --- | --- |
| A sleeper variant | Appears in settings, can be drawn, sleeps and wakes, renders in briefing and album, resumes correctly |
| A seventh playable house | Selectable manually and by weight, renders its recipe, works in solo and duo, keeps saved choice 6 automatic |
| A timed pickup variant | Appears in a compatible pool and applies its configured duration with the correct HUD and expiry |
| A trap or toy variant | Can be found, placed and triggered with the configured target and repair rules |

Verify discovery and typed references for every other family. Check that
changing one entry's translated name leaves gameplay and saved identities
unchanged. Remove the temporary entries, rebuild and verify the original
catalogs and seed fixtures. Ship no sample content. Report the single authored
path for each case separately from automatically generated outputs.

## Acceptance and delivery

1. Test unique IDs, stable order, complete mappings and translations, valid
   defaults, invalid settings and impossible saved phases. Verify that changing
   locale leaves generated houses and serialized identities unchanged.
2. Test all five pickups, refresh versus accumulation, expiry, pause, reload
   during an effect and simultaneous duo collection of one item. Verify the
   clock is credited once, timed effects belong to the collector and the
   magnet only extends coin pickup. Check the HUD and translated help against
   the catalog. Reject unknown power IDs and test legacy token round trips.
3. Test peel consumption, two owners crossing one puddle, re-entry by the same
   owner, expiry and a fresh puddle. Check web slowdown and recovery, unaffected
   targets, interrupted and completed disarming, pause, reload and duo play.
   Verify that only actual slips increment `feats.traps` and that the trap
   mission, `slip` and `worksite` retain their distinct triggers.
4. Cover all six themes, all five modes, Challenge thresholds, custom weights,
   legacy fixtures, a mid-phase reload, solo offline play and duo reconnect.
   Extend the existing suites in `tests/`, especially `game.mjs`, `session.mjs`,
   `canailles.mjs`, `district.mjs`, `neighbors.mjs`, `mechanics-houses.mjs`,
   `supplies.mjs`, `events.mjs`, `i18n-houses.mjs` and applicable Duel suites.
   Test the alarm delay, toy visibility, door reopening, box and TV, including
   pause, interruption and shared timers. Investigate any baseline difference.
5. Use Node.js 22.18+ and the local `raton-release` skill for local verification.
   Run `npm run deploy -- --dry-run` to test and build without publishing.
   Regenerate tracked outputs from source. Run relevant browser tests against
   the local demo with fictitious profiles. Check the briefing, album, theme
   picker and dashboard in portrait and landscape with touch and keyboard.
6. Document where to edit a definition and how to add a new entry safely,
   including any adapter work and persisted format implications. Update the
   relevant guides and the Unreleased changelog in English. Review the diff
   for duplicated rules, unintended behavior changes and unrelated edits.
7. In the final report, link the content folders and authoring guide. Show
   the one-file test results, compatibility evidence and any checks skipped.
   Distinguish emulation from physical tablet testing.
