# Raymond's Penny Quest 3D

![The Penny Quest title screen with a spinning 3D cube beside the logo](docs/screenshots/title.jpg)

Raymond has an offer. Sit across from him at his table in full 3D, spend twenty seconds
a day cracking penny rolls, sell him the copper, and try to make his weekly quota.
Collect key dates, marks, and rare red pennies as you build up a crew and a coin business.

The whole game is a first-person 3D scene: Raymond, the table, the lantern, the copper
stacks and every penny you crack are real 3D models rendered with Three.js. You look
around the table, break rolls in your own hands and watch the coins land on the felt.

![A taped Kozdra roll held across the table from Raymond](docs/screenshots/first-person.jpg)

## Controls

| Action | Keyboard or controller | Mouse or touch |
| --- | --- | --- |
| Look around the table | WASD, arrow keys or the left gamepad stick | Drag the scene |
| Crack a roll | Space | Click or tap the scene or the Crack button |
| Switch packs | Q / E | Use the arrows beside the pack name |
| Buy the selected quantity | B | Use the gold Buy button |
| Open or put away the phone | P | Use the phone at bottom right or the close button |
| Return to the phone home screen | Escape | Use the back arrow or the home bar |
| Open the Pack Tree | P, then select Tree | Tap the MP star |
| Finish today | Tab to Skip Day and press Enter | Tap the red Skip Day button |

A roll cracks in **0.56 seconds**. Your hands snap it in half, the pennies spill across
the table and the camera follows them onto the felt,
where a gold rim identifies a marked find. The payout shows the total sale price,
the number of pennies and marks, and the MP you earned. Turn on **Inspect every penny**
in the phone’s Settings to choose marks and keep coins individually inside the phone.

Devices without WebGL 2 use a software renderer that draws the same 3D scene at a
lower resolution.

| Cracking a roll | The five pennies and their total |
| --- | --- |
| ![A Kozdra roll snapping in half as its pennies fly toward Raymond](docs/screenshots/opening.jpg) | ![Five pennies on the felt with the sale total and MP earned](docs/screenshots/payout.jpg) |

## Running the game

Install dependencies and build the browser files, then serve the static site.

```sh
npm install
npm run build
python3 -m http.server 8000 --directory dist
# then open http://localhost:8000/index.html
```

Any static file server works. Progress is saved to `localStorage`, so the same origin and
port will restore your run.

The production build is an offline-first PWA. Its service worker installs after caching
the whole game, including the fonts, engine, sorting puzzle, icons, Three.js renderer
and music. `npm run build` stages the
bundle in `dist/` and generates a cache version from its contents. Run
`npm run check:pwa-offline` after building to verify the opening, phone receipts,
the Tree app and software rendering in an offline Chromium session.

## How it plays

- **Counter** — A Kozdra pack costs 5¢ for five pennies held together with duct tape.
  A Copper Gold roll contains 50. Smaller rolls have better ordinary mark odds per penny.
  Special packs can also have their own guaranteed finds.
- **Twenty-second days** — The countdown runs while you are at the table. Opening the
  phone, Settings, blocking dialogs and hidden tabs pause the clock. At zero or on **Skip Day**,
  any unpaid pennies in the open roll are collected before the day closes.
- **Energy** — Regain 1 energy per second between rolls, up to your current cap.
  Short breaks add up. Browsing the phone lets you recharge. If you run out, the
  Crack button counts down and becomes available as soon as you have enough energy.
- **Quota** — The bar below your cash shows how much you can put toward this week’s
  payment after clearing older debt. It turns green when you have enough.
- **Phone** — Open the Tree, Shop, Collection, Items, Debt, leaderboard and Settings.
  Crew appears when you unlock it. The Buyer Board and today’s lead have home shortcuts.
  The red badge counts apps that need attention and one unread receipt. Open the
  home screen to read your latest receipt. It stays there until you leave the run.

  ![Koz OS in front of the first-person table](docs/screenshots/phone.jpg)
- **Collection** — every penny you've kept, filterable by key date / error / mint. Grades run
  from *Mint* down to *GOD DAMN IT GOD DAMN IT*.
  - **Albums** fill as visual coin books across Bronze, Silver, Gold, Complete, and Insane
    tiers. Their permanent odds/value rewards survive run resets.
  - **Pennypedia** is a permanent museum of missing silhouettes and exact variants, retaining
    first-found date, best grade/value, source pack, count, and Raymond lore.

- **Items** — a six-slot editable Dollar wallet and a Charm collection. Wallet Dollars
  modify pack values, marks and rolls. The Energy and Smudge Charms
  passively preserve excess energy and make Smudge Marks possible in every week.

- **Shop** — upgrades (magnifier, gloves, grader contact, copper radar), energy drinks,
  printers, and the higher-tier empire buildings as they unlock. Its **Gumball Machine** costs
  5 MP per roll and can drop Charms, free pack bundles, Dollars, or nothing.

- **Market** — find the copper speculation index in the Shop. Hype affects penny values
  and drifts over time. Press releases and endorsements can push it higher.

- **Crew** — hired workers (unlocks after week 2) who crack packs for you using pipe currency.
- **Debt** — Raymond collects his quota each week, paying down old debt first. **Reset Run**
  keeps purchased Tree upgrades, red pennies, Pennypedia discoveries, and album tiers while
  resetting Copper Draft permits, the active collection, and machinery.
- **Raymond's Terms** — every run receives three clauses that can change pack prices and
  availability, weekly goals, drop odds, valuations, or copper-hype volatility.
- **Copper Draft** — choose one of three permits each week to improve mark odds, raise
  coin values, save energy, get cheaper packs or reduce debt.
- **Pack Mastery** — Open packs to earn MP. Spend them on permanent upgrades in Tree → Pack Tree.
  - **Guilty Pockets** unlocks purchases of 2, 5, 10, 25 and 50 packs across five ranks.
  - **Big Red Button** opens 20% of stored packs, rounded up once across the inventory.
    It starts with the selected type. **Bigger Red Button** opens the entire stock.
    Both use no energy. Saved packs and mastery gifts wait for your next press.
    Very large batches show up to 160 coins on the felt. The total includes every penny.
  - **Dividend Deliveries** pays 5% of cash on hand, rounded down to whole pennies, at
    day’s end before machinery, crew and weekly dues.
- **Dollar Tree** — permanent, mutually exclusive mastery branches that alter Gumball Dollar
  odds, distribute free marks, specialize Raymond/Smudge pennies, or permanently trade pack
  buying for five free triple-value CEO packs each day.
- **Copper Bucket** — collects a capped trickle of free pennies while the game is closed or
  backgrounded. Its permanent Tree branch upgrades collection speed and away-time capacity,
  and a return popup shows exactly what accrued.

- **Settings** — cash out red pennies, volume, UI scale, and accessibility toggles (reduced
  flashing / motion).

Starting energy depends on difficulty, and bedding upgrades increase the cap.
Weekly goals scale with the week number. Balance constants and pack definitions
live in [game/10-config/](game/10-config/).

## Project layout

| Path | What it is |
| --- | --- |
| [index.html](index.html) | Loads the engine and renderer before starting the game. |
| [koz-engine.js](koz-engine.js) | Generated browser bundle for the focused `koz-engine-lib` imports PennyQuest uses. |
| [game.js](game.js) | Generated from [game/manifest.json](game/manifest.json). Edit the listed source files and run `npm run build:game`. |
| [game/3d/](game/3d/) | Three.js scene, coin physics, procedural models and Koz Engine camera. Bundled locally as `table3d.js` by `npm run build:game`. |
| [first-person.js](game/60-ui/first-person.js) | Input, roll playback and phone app navigation. |
| [fps.css](fps.css) | First-person HUD and phone layout. |
| [style.css](style.css) | Shared controls, screens and the illustrated fallback. |
| [game/engine-compat/](game/engine-compat/) | Narrow host compatibility modules for APIs not yet shipped by `koz-engine-lib@0.1.0`. |
| [data/](data/) | `game-content.json` (single content source), item and icon sprite definitions, world maps. |
| [tools/](tools/) | `build-icon-atlas.js` (rasterizes icon sprites into the atlas) and `editor-server.js`. |
| [editor/](editor/) | Content/world editor UI served by the editor server. |
| [assets/images/](assets/images/) | Generated UI icon atlas (`ui-icons.png` / `.json` / `.css`). |

The game bundles the Koz Engine controls, camera rig and other modules listed in
[game/engine-browser-entry.js](game/engine-browser-entry.js).

## Tooling

Project tools run through the dependencies declared in `package.json`.

**Icon atlas.** After editing [data/iconSprites.js](data/iconSprites.js), regenerate the sheet:

```sh
node tools/build-icon-atlas.js
```

It emits `ui-icons.png`, `ui-icons.json`, and `ui-icons.css` into `assets/images/`.
Output is deterministic (same input bytes → same output bytes).

**Content editor.** Start the editor server, then open the editor in a browser:

```sh
node tools/editor-server.js
# defaults to http://127.0.0.1:4173
```

It serves the repo root and autosaves edits straight into `data/game-content.json` with
revision-checked, backup-retaining writes. See [editor/README.md](editor/README.md) for the
full feature list and workflow. `HOST`, `PORT`, and `KOZ_GAME_CONTENT_PATH` are configurable
via environment variables.
