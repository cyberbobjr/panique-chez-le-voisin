# Houses and events

Each [house](../content/houses/) owns its ordered recipe and base supply pool. [Mechanism](../content/mechanisms/), [bonus](../content/power-ups/) and [event](../content/events/) variants can reuse existing capabilities. Follow the [authoring guide](CATALOGS.md) to preserve saved choices and seeded layouts.

In [Duel](EN-LIGNE.md), the same six layouts and supply slots are used. The generator removes time bonuses only after placing objectives and mechanisms. Both players see the same Surprises calendar. Optional rewards go to the first collector and stay separate from the match score. A fixed announcement area keeps the camera and controls steady in houses with events.

Open **Administration et jeu.command** with the isolated local database. Use the house controls to change one row at a time. Reset loads the defaults into the form. Confirming a save checks the revision, validates every field and records the change. Reload after a conflict. The menu fetches current rules, but a started house or Challenge series keeps its original rules. For a quick local check, select a single event and a short delay.

## Choosing a house

The six weights follow the stable order villa, robots, castle, aquarium, bakery and toys (0–5). Each defaults to 1. Integers 0–100 are accepted, with at least one positive value. Zero excludes a theme from automatic draws. A manual selection wins even at weight zero. Automatic selection (6) skips the previous theme when possible. With equal weights Challenge cycles villa → robots → bakery → toys → castle → aquarium from the chosen starting point. The host chooses in duo.

## Keeping the floor readable

Every floor has 20 required coins and one quiet feather. Each row lists additional powers in first-floor priority order. Rotate the first choice on each new floor. Keep at most three powers on Easy, two on Normal or Surprises and one on Hard. Challenge uses the floor difficulty at houses 1, 3 and 5. Choose the most widely separated available slots first. Ordinary items, props, stairs and hiding places keep their established roles.

| Theme | Extra powers | Web cap | Rain or party cap per floor | Reason |
| --- | --- | ---: | ---: | --- |
| Villa | Disguise, speed, clock | 1 | 5 | Sneak past the sleeping dog or leave a noisy room quickly |
| Robots | Disguise, clock | 0 | 4 | Give time to wait for gates and study beams |
| Castle | Speed, clock, disguise | 1 | 5 | Take a detour or escape a noisy suit of armor |
| Aquarium | Magnet, clock | 0 | 4 | Reach coins without speeding across wet turns |
| Bakery | Speed, magnet, disguise | 0 | 5 | Avoid a second source of slowdown on chocolate |
| Toys | Clock, magnet | 0 | 4 | Wait for trains and collect across busy aisles |

Webs must be more than 1.5 tiles from powers and the feather. Event items stay at least two tiles apart. At density 3 reduce the event cap by one so that three pickups can still earn a badge. Sites occupied by props, mechanisms, collectibles, players or patrols are excluded. Cleaning aims for three or four vacuums per floor according to free space, including existing ones. Skip a machine if no suitable lane exists.

## Presets

The optional `houses` array has eight rows in the order below. Challenge thresholds start at 1. The next three must increase strictly through 9999. The last continues indefinitely. Easy, Normal and Hard always disable events. To disable them in another row clear its five flags. The flag order is blackout, coin shower, temporary dog, cleaning, birthday.

| Mode or first Challenge house | Level | Eligible events by default |
| --- | ---: | --- |
| Easy | 1 | None |
| Normal | 2 | None |
| Hard | 3 | None |
| Surprises | 2 | All five |
| 1 | 1 | None |
| 3 | 2 | Shower, birthday |
| 5 | 2 | Shower, birthday, blackout, cleaning |
| 8 | 3 | All five |

Surprises inherits Normal's owners, time and chase speed when the optional `surprises` rule is absent. Otherwise set 1–8 owners, 15–1,800 seconds and 25–200% pursuit speed. Start with one owner, 180 seconds, 100%. The two floors and Normal cast ease players into the calendar. The [neighbor guide](VOISINS.md) covers the original weights.

| Integer field | Bounds | Level 1 / 2 / 3 | Effect |
| --- | --- | --- | --- |
| density | 1–3 | 1 / 2 / 3 | Repeated devices or pairs per floor, subject to space |
| speed | 50–150 | 70 / 90 / 110 | Percent of 1.25 tiles/s for vacuums and 2.6 for cars |
| range | 3–7 | 4 / 5 / 6 | Sensor range in tiles. Add two for creaks and laser alerts, three for armor |
| cycle | 4–12 | 9 / 8 / 7 | Seconds per barrier, beam, jet or train cycle |
| slide | 10–60 | 20 / 30 / 40 | Percent of previous heading retained per 1/60 s on wet ground while moving |
| jet | 10–70 | 20 / 30 / 40 | Push in hundredths of a tile, subject to collision |
| sticky | 40–90 | 80 / 70 / 60 | Percent of speed retained for 0.9 s. No stacking |
| steps | 2–12 | 4 / 6 / 8 | White footsteps, independent of scent |
| delay | 8–90 | 21 / 18 / 15 | Quiet opening in seconds |
| warning | 3–8 | 4 / 4 / 4 | Prepare before the active phase |
| rest | 8–90 | 23 / 20 / 17 | Quiet seconds between events |
| duration | 6–25 | 12 / 12 / 12 | Active seconds except coin showers, fixed at 15 |
| reward | 1–5 | 1 / 1 / 1 | Shop coins per temporary pickup, independent of score |

The opening lets players read the board. Faster cycles still give a warning and wait for an occupied threshold. Doors, bridges and train crossings must leave a route when closed. A train warns for 0.9 s, blocks for 1.6 s and recovers for 0.4 s. Conveyor assistance is ±38% along the arrows. Repeated bumps are suppressed for 1.5 s, jets for 1.2 s. A jump takes 0.6 s and reserves a landing. Adjacent walls still block movement. Release always stops manual motion.

One simulation clock prevents overlapping events. Intro, pause and connection loss stop time. A permanent tracker, an athlete, a detective or more than two owners excludes a temporary dog. Draw another allowed event or disable the calendar if none remain. Light returns to the selected day or night setting. End-of-house cleanup removes temporary effects. The shop records a cumulative paid amount per run, so a replayed frame or an older checkpoint cannot credit the same amount again.

## Fifteen new badges

IDs remain stable across locales. The existing twenty badges retain their IDs. One notification per newly unlocked ID passes through the existing queue.

| ID | Trigger |
| --- | --- |
| quietFloor | Leave a board by a different tile without creaking |
| sleepDog | Move quietly within 1.7 tiles of a sleeping tracker |
| laser | Leave the visible sensor area at least 1.5 tiles from entry without detection |
| royal | Discover a passage |
| armor | Knock down an intact suit |
| fish | Enter a tunnel, traverse the interior and exit at the opposite end |
| chocolate | Cross a puddle by a different tile, then win |
| flour | Leave white tracks during a detective pursuit and escape |
| train | Cross perpendicular to the tracks after the last wagon |
| jump | Land successfully |
| stars | Collect the last required coin during a blackout |
| pockets | Collect three bonus coins in one shower |
| birthday | Pop three balloons at one party |
| explorer | Clear all six different themes |
| surprise | Win Surprises after at least one active event |

## Compatibility

Schemas 1–4 use generator 1 for the current house, without added hazards. Schema 5 stores the generator separately. Generator 2 retains the initial full set of pickups. Generator 3 filters optional slots only after the floor, residents and mechanisms have been determined. Dog and treat sites are established before filtering. The next house uses current generation. Reading a save never rewrites it. Preserve an unreadable source even when starting a temporary run.

See [operations and rollback](EN-LIGNE.md), [decisions](adr/README.md) and [house tests](../tests/browser/houses.spec.mjs).
