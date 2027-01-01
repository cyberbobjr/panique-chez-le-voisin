# Panique chez le voisin !

**English** · [Français](README_FR.md)

A pixel art stealth game for children under 12. Guide a raccoon through the neighbor’s house, grab the coins and slip away before you get caught. In English, the game is called **Panic Next Door!**

**[Play online](https://raton.promptima.app/)** · [Player guide (French)](LISEZ-MOI.txt) · [Changelog](CHANGELOG.md)

![Main menu with the raccoon and the difficulty buttons](docs/captures/en/menu.png)

The game runs on computers, tablets and phones, solo offline or with a friend online. It is available in French, English, Portuguese, Spanish, German and Italian. It has no ads, no real-money purchases and no free-text chat.

## The game

Each house is generated with its own rooms, furniture, hiding places and occupants. Neighbors patrol with a cone of vision and can hear footsteps. Sneak behind them, walk softly, hide or distract them.

![A game in progress in a house with two neighbors and a dog](docs/captures/en/game.png)

### Modes

| Mode | Goal |
| --- | --- |
| Easy | 20 coins, 1 floor, 3 minutes |
| Normal | 40 coins, 2 floors, 3 minutes |
| Hard | 60 coins, 3 floors, 3 minutes |
| Challenge | An endless series of houses. Every coin is required to reach the next house, and the score adds up. |
| Surprises | 40 coins on two floors, with a warning before each timed event. Play alone or with a friend. |

In Challenge mode, two owners patrol from house 11 onwards. Houses 5, 10, 15 and so on are secret houses, with one optional treasure per floor.

Pick the villa, robot house, castle, aquarium, bakery or toy store, or let the game choose. Try sneaking over creaky boards, spotting a secret passage or jumping over an aisle. Day and night have separate records.

Surprises and later Challenge houses can bring a blackout, a coin shower, a tracking dog, cleaning robots or birthday balloons. Bonus coins and balloons earn shop credit. You can finish without collecting them.

### Neighbors

Before each house, the game introduces the occupants and their weak spot. The timer starts when you press **Start**.

![Introduction of the handyman, the sleepyhead and the tracker dog](docs/captures/en/neighbors.png)

| Character | Behavior | How to beat them |
| --- | --- | --- |
| Neighbor | Chases you on sight | Turn behind a wall |
| Sleepyhead | Wakes up at the slightest noise | Walk softly during the nap |
| Detective | Follows footprints | Walk softly so they fade faster |
| Athlete | Sprints, then catches their breath | Use the pause to get away |
| Granny | Checks hiding places | Leave before the gauge runs out |
| Handyman | Disarms traps | Grab coins while they work |
| Tracker dog | Follows your scent and barks, but never catches you | Give it the treat |

### Items and hiding places

- **Mischief:** television, alarm clock, plush toy, soap, doors to close, cardboard box and banana peel.
- **Power-ups:** lightning bolt, camouflage glasses, magnet, clock and a feather for silent running.
- **Passages:** stairs and air vents.
- **Treasure:** keys and chests, which give shop coins.

Each house also has a daily mission and a summary of your feats.

### Shop and collection

Collected coins unlock 6 animals and 11 outfits, which can all be combined. The shop also holds 35 badges and a free album of the 7 characters you meet.

| Animals | Outfits |
| --- | --- |
| ![Animals tab of the shop](docs/captures/en/animals.png) | ![Outfits tab of the shop](docs/captures/en/outfits.png) |

### Play together

Create a private room and invite a friend with a code or QR code. Both players need the same version and confirm the rules before the timer starts.

- **Cooperation** shares loot. Rescue a caught partner by moving close and pressing the action button. All five modes are available.
- **Raccoon Duel** counts your coins separately in Easy, Normal, Hard or Surprises. The most coins wins after three minutes or when the last coin is taken. Ties stand. If caught, keep your coins and return to the start after five seconds with three seconds of protection. Power-ups go to the first collector. There are no time bonuses.
- A lost connection freezes play for up to one minute. Leaving a live Duel or failing to reconnect in time awards the other player a win. Both keep their coins. Both must accept a rematch.

![Private room with separate play style and difficulty controls](docs/captures/en/duel.png)

### Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | Arrow keys or ZQSD | Joystick on the left |
| Walk silently | Shift while moving | Small thumb movement |
| Act | Space | Button on the right |
| Pause | Escape | Ⅱ button |

On small screens, the camera follows your animal. The **Map** button shows the whole floor.

<img src="docs/captures/en/phone.png" alt="Game on a phone in portrait mode with the joystick" width="260">

## Play without installing

- **Online:** open [raton.promptima.app](https://raton.promptima.app/). After a first full load, you can add the site to your home screen and play solo without a connection.
- **As a single file:** download [Panique.html](Panique.html) and open it in a browser. It contains the whole solo game.
- **On a tablet on the same Wi-Fi:** on a Mac with Node.js, double-click `Jouer sur tablette.command`, then open the address shown.

The current game, records and collection are stored in the browser. Clearing the site data deletes them.

## Installation

Requirement: [Node.js](https://nodejs.org/) 22.18 or later.

```sh
git clone https://github.com/cyberbobjr/panique-chez-le-voisin.git
cd panique-chez-le-voisin
npm install
```

The installation creates three configuration files from the `.example.json` templates. You do not need to edit them to play, develop or run the local demo. See [Cloudflare configuration](#cloudflare-configuration) for other uses.

## Running the game

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the solo game in development mode |
| `npm run preview` | Build and start the full demo, with two-player mode and the control panel |
| `npm run admin` | Open the local diagnostics page |
| `npm test` | Run the automated tests |
| `npm run build` | Check types and generate `dist/` and `Panique.html` |

With `npm run preview`, the game opens at `http://127.0.0.1:8791/` and the control panel at `http://127.0.0.1:8791/pilotage/`. Data stays on your computer.

Browser tests need a build and Chromium:

```sh
npx playwright install chromium
npm run build
npx playwright test tests/browser/canailles.spec.mjs tests/browser/voisins.spec.mjs tests/browser/neighbor-art.spec.mjs
```

## Architecture

The project is written in TypeScript. Three.js handles rendering, with a Canvas 2D fallback. Online services use Cloudflare Pages, Workers, Durable Objects and D1.

| Folder | Role |
| --- | --- |
| [`content/`](docs/CATALOGS.md) | One typed file per game entry, with gameplay data, art references and translation keys |
| [`content/i18n/`](content/i18n/) | One JSON file per language for the game, catalog, control panel and local diagnostics |
| `shared/domain/` | Rules, house generation and profile, used by the game, the rooms, the API and the control panel |
| `shared/application/` | Room messages, their text codec and usage codes |
| `frontend/application/` | Sessions, records, saves, the room seat and external contracts |
| `frontend/adapters/` | Interface, input, rendering, sound, translations and local storage |
| `duo/` | Server for two-player rooms |
| `functions/`, `server/api.ts` | HTTP entry points and request handling |
| `server/application/`, `server/adapters/` | Persistence ports and the D1 adapter, wired in `server/cloudflare.ts` |
| `migrations/` | Database schema |
| `dashboard/`, `admin/` | Settings control panel and local diagnostics |
| `tests/` | Engine, service and browser tests |

## Cloudflare configuration

Git ignores these files. Fill them in only for staging, administration or production metrics.

| File | Content |
| --- | --- |
| `cloudflare.local.json` | Account and zone identifiers |
| `wrangler.preprod-db.json` | Staging D1 database |
| `wrangler.prod-admin.json` | Production D1 database |

Service and domain names match the original deployment. Change them to host another instance. The [operations guide](docs/EN-LIGNE.md) covers staging, the control panel, privacy and publishing.

## Documentation

The player guide is in French. The house settings guide is in English.

- [Player guide](LISEZ-MOI.txt)
- [Neighbors and balancing](docs/VOISINS.md)
- [Houses, events and badge criteria](docs/HOUSES.md)
- [Online services](docs/EN-LIGNE.md)
- [Design decisions](docs/adr/README.md)
- [Planned features](PLAN.md)
- [Instructions for coding agents](AGENTS.md)

## License

Released under the [MIT license](LICENSE). Third-party libraries keep their own licenses.
