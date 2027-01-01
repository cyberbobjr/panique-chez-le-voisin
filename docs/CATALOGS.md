# Editing game content

Each file inside a family under [content](../content/) describes one entry. To tune an entry, edit that file. To add a variant, copy a file with the same behavior and edit only the copy. A filename helps people find the entry. The game reads its explicit ID and slot.

## Translate the game

Each file in [content/i18n](../content/i18n/) defines one language. The [athlete](../content/neighbors/athlete.ts) references `neighbor.athlete`, `neighbor.trait.athlete` and `neighbor.tip.athlete`. The [trap mission](../content/missions/trap.ts) references `mission.trap`. To reword a translation, edit its value in the corresponding language file. The game keeps the same IDs and saved slots.

To add a language, copy [fr.json](../content/i18n/fr.json) to a lowercase locale filename such as `nl.json`. Set `name` to the native language name and `order` to an unused positive integer. Translate the values in `game`, `catalog` and `dashboard`. Keep the keys, numbered placeholders and house pictograms. Run `npm test` and `npm run build`. The picker and control panel discover the new language automatically. A regional locale takes precedence over its base language. French is the fallback for an unknown language.

The generator rejects missing, empty or unexpected keys and mismatched placeholders. The [compatibility codec](../shared/application/feedback-codec.ts) contains fixed tokens from older saves and co-op messages. Keep those tokens unchanged when editing translations.

## Add a timed bonus

1. Copy [magnet.ts](../content/power-ups/magnet.ts) to a new TypeScript file in the same folder. Keep the type import and the default export ending in `as const satisfies Entry<'power-ups'>`.
2. Pick an unused lower camel case `id`. Set `slot` to the next integer in the family, starting at zero. Never recycle a published slot or ID.
3. Give `game.token` a unique, permanent wire value. Select the existing magnet timer, set its range in tiles and set `game.seconds`. List compatible house IDs in `game.eligible`, for example `['robots']`. The generator appends this bonus after the house's ordered base pool. Each floor still respects its difficulty cap.
4. Choose a display icon in `art.icon`. Set `text.name` to `power.<id>`. Put the translated values under that key in the `catalog` section of each language file. Keep the same numbered placeholders across languages. In a power name, `{0}` is the duration or the instant time credit. The timer bar, pickup and expiry use the same definition.
5. Run `npm test` and `npm run build` with Node.js 22.18 or newer. Use `npm run dev` to try the variant. The development server watches additions, edits and removals. Check the first affected house with a fictional profile. A previously saved house can intentionally retain the older selection.

For a self-contained one-file variant, the schema also accepts a `translations` map keyed by the new references, with one value per language code. Keep `text` limited to keys. A given key and language may have only one source. Later languages supply those keys in their own `catalog` section. All built-in entries use the central language files.

The [schema](../content/schema.ts) describes literal data. Expressions, callbacks and runtime imports do not belong in entries. Check the reported file and field if the generator rejects a duplicate slot, reference, strategy, parameter or translation.

## Where to edit

| Source | Authoring decisions |
| --- | --- |
| [Neighbors](../content/neighbors/) | Select a human behavior, phases, pairing flag, weight per mode and first Challenge house. Each timing tuple gives the default, minimum and maximum in seconds. The original behavior owns shared dashboard bounds. An explicit dashboard value overrides its variants. The single tracker has independent probability and state. |
| [Houses](../content/houses/) | Choose the permanent dog's starting condition, weight, cycle position, ordered recipe, powers, web allowance, event cap and visual references. Each localized title begins with a pictogram and a space. |
| [Mechanisms](../content/mechanisms/) | Select an effect, compatible placement, dimensions, phase timing, sound key, drawing style and illustrated tip. An eligible house must already have a recipe position for that effect. |
| [Power-ups](../content/power-ups/) | Choose a timer or an instant effect. The clock adds shared time and has no timer bar. The first four wire slots and guaranteed feather belong to the historical generator. |
| [Traps](../content/traps/), [mischief](../content/mischief/) and [objects](../content/objects/) | Reuse a source or interaction, action keys, inventory and repair rules. The seed picks one variant per physical role for the whole house. A puddle's lifetime and each owner's slip time are independent. Shared slip handling lives in [interactions.ts](../shared/domain/interactions.ts). |
| [Events](../content/events/) | Set the first eligible Challenge tier, exclusions, cap on owners, duration or dashboard reference, reward behavior, cue and advice. Append flags after the existing five. |
| [Animals](../content/animals/) and [costumes](../content/costumes/) | Set the price and reuse a drawing style. Outfit dance frames and duration belong to the outfit. Purchase indices follow slots. |
| [Awards](../content/awards/) and [missions](../content/missions/) | Reuse a signal and its threshold. Select the scope for a badge. One-time actions have a count of one. Keep award IDs and daily mission slots stable. |

A single mechanism ID in a house recipe places it once. A nested array repeats in order for each density step. The [aquarium](../content/houses/aquarium.ts) places one tunnel and alternates wet lanes and jets. Changing the base recipe or reordering a pool changes that house's design. To add an eligible variant, use the new entry's eligibility list.

## Compatibility and generated files

The original six house slots are villa, robots, castle, aquarium, bakery and toys. Choice 6 always means automatic and never counts toward exploration. The next playable house uses slot 6, choice 7 and the next free cycle position, initially 6. The equal-weight Challenge cycle follows `cycle` independently of slot. Older weight vectors keep their previous columns. The dashboard fills missing appended weights and event flags with zero for existing configurations. [Neighbor settings](VOISINS.md) and [house presets](HOUSES.md) explain the controls.

Keep schemas 1–5 and generation algorithms 1–3 readable. Existing saves omit the layout field and use the original slot counts in [layout.ts](../shared/domain/layout.ts). When appended variants expand a generator 3 layout, a new checkpoint records the applicable slot counts. An active alternate timer can also record its source ID. This allows reconstruction without additional random draws. Keep published tokens, actions, phases, purchase slots and reward IDs stable. Retiring published content, changing seeded geometry or adding persistent state requires a compatibility review and old-save tests.

[The generator](../scripts/catalogs.mjs) validates the files and resolves references in slot order before tests, Vite builds, dashboard builds and Worker builds. It writes [simulation data](../shared/domain/catalog.generated.ts), [adapter resources](../frontend/adapters/browser/catalog.generated.ts) and [dashboard messages](../dashboard/messages.generated.ts) separately. The room server only needs simulation data. Regenerate tracked outputs including `Panique.html` through the build. Never edit generated files by hand.

For a new algorithm, extend the typed capability in the schema, then add one entry keyed by the effect to [device rules](../shared/domain/device-rules.ts) for a mechanism's hooks or to [event rules](../shared/domain/event-rules.ts) for an event. Declare a mechanism's static flags in [device traits](../shared/domain/device-traits.ts). Declare only the flags and hooks the effect needs. The compiler rejects a catalog effect without an entry, and the tests check that every effect is covered. Keep mode and tier overrides in [settings.ts](../shared/domain/settings.ts) and [rules.ts](../shared/domain/rules.ts). New drawing primitives, assets and sound playback belong in [browser adapters](../frontend/adapters/browser/). Test the behavior in solo, cooperation and Duel before adding variants.

## Verify the workflow

Run `npm run test:catalogs` with Playwright Chromium installed, or `PW_CHANNEL=chrome npm run test:catalogs` with local Chrome. [The acceptance test](../tests/catalog-workflow.mjs) builds disposable copies without generated files. It tests a new language using only one JSON file. It adds a sleeper, a house, a timed bonus and a trap separately, checks all other families, removes additions and rebuilds. It compares all three catalogs byte for byte and reruns the [fixed seed fixtures](../tests/catalog-baseline.mjs). No sample enters the shipped catalog.

For the full local check, run `npm run deploy -- --dry-run` and use `npm run test:browser` against an isolated `npm run preview` demo. Use disposable storage for tests that edit dashboard settings.
