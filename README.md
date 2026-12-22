# Champ Notes

A free, open-source desktop overlay that helps **new League of Legends players** learn the champions
in their game. A small side panel shows the enemy team and your own team; click a portrait to read a
plain-language card about that champion.

**Website and download: https://champ-notes.vercel.app** (Windows and macOS). All installers are also
on the [Releases page](https://github.com/manojmannava10/champ-notes/releases).

<p align="center">
  <img src="website/images/enemy-card.png" width="452" alt="The overlay on the loading screen: the enemy team in a narrow panel, with Darius's card open beside it." />
</p>

- Free, no ads, no accounts, no tracking. [MIT licensed](LICENSE).
- Static champion info only: no enemy timers, cooldowns, or tracking. See [COMPLIANCE.md](COMPLIANCE.md).
- Reads League's own local APIs, read-only. Never reads game memory or sends input.

> **Status: early test release (0.1.0).** The app detects champ select, the loading screen, and the
> game from your running League client, and shows the real teams. Every champion has a card (173,
> patch 16.24). Tested on macOS; Windows testing is in progress.

**Testing on Windows?** You don't need any of the setup below: see **[TESTING.md](TESTING.md)**.
**Want to help?** See **[CONTRIBUTING.md](CONTRIBUTING.md)**. Found a security problem? See **[SECURITY.md](SECURITY.md)**.

## Game display mode

**Run League in Borderless or Windowed mode.** Overlays can't draw over exclusive fullscreen.
In League: Settings → Video → Window Mode → **Borderless**.

## Run it

Requirements: Node.js 22.18 or newer, on Windows 10/11 or macOS 12+.

```bash
npm install
npm run dev
```

The app has no main window or taskbar entry. It shows a **tray icon** (teal dot) with a menu that
shows whether League is connected, lets you set phases by hand (in dev), and **Quit**. You can also
stop it with Ctrl+C in the terminal.

Other scripts:

| Script | What it does |
|---|---|
| `npm run dev` | Start the app with hot reload |
| `npm run build` | Typecheck, then build to `out/` |
| `npm run dist:win` | Typecheck, build with the tester phase switcher on, then package the portable Windows x64 `.exe` into `dist/` (see below) |
| `npm run dist:mac` | Typecheck, build, then package macOS `.dmg` files (Apple Silicon and Intel) into `dist/` (see below) |
| `npm run typecheck` | TypeScript checks only |
| `npm test` | Checks champion data, then runs the unit tests (phase rules, card sections, builds URL) |
| `npm run validate:data` | Checks every `data/champions/*.json` file has every field, and that every champion has a card |
| `npm run sync:champions` | Refreshes `data/champion-index.json` from Data Dragon and lists champions without a card |
| `node scripts/ability-digest.mjs <Id>…` | Prints Riot's ability text with the current patch's numbers filled in, for writing and checking cards |

### Windows tester build
`npm run dist:win` makes `dist/Champ-Notes-<version>-portable-x64.exe`, a single file testers
double-click (instructions for them: [TESTING.md](TESTING.md)). It works from macOS too; no Wine needed.
Packaging settings are in `electron-builder.yml`.

- It sets `MAIN_VITE_TESTER_BUILD=true` at build time, which keeps the phase switcher
  (Ctrl+Shift+1…6 and the tray's **Test: switch phase**) in the packaged app. DevTools stay off.
  `npm run build` and `npm run dev` don't set it.
- It isn't code-signed (no certificate yet), so Windows SmartScreen warns on first run.
- `uiohook-napi` ships a prebuilt N-API binary; it's unpacked next to `app.asar` and never rebuilt.
- It overwrites `out/` with the tester build. Run `npm run build` afterwards if you need a normal build there.

### macOS build (public download)
Both `dist:mac` and `dist:win` run `scripts/after-pack.cjs`, which stops the build if the app package
contains anything besides `out/`, `package.json`, and `node_modules/` (so source, docs, and `website/`
can never ship by accident).

`npm run dist:mac` builds the normal app (no test controls) for Apple Silicon and Intel, then
`scripts/make-dmg.mjs` packs each into an LZMA-compressed `.dmg` (smaller than electron-builder's own
formats). It's ad-hoc signed only, with no Apple Developer ID, so users approve it once under
System Settings → Privacy & Security → **Open Anyway** (the website explains this).

To publish a new Mac version on the website: copy the Apple Silicon `.dmg` into `website/downloads/`
(git-ignored), update the link, version, and SHA-256 (`shasum -a 256 <file>`) in `website/index.html`,
then run `npx vercel deploy --prod` from `website/`. Check the download link afterwards: if it
returns 404, run the deploy once more (a new large file sometimes only uploads on the second run). Pushing to GitHub doesn't deploy the site
(`vercel.json` turns that off), because the installers aren't in git. Vercel's free plan rejects files over 100 MB,
which is why the Intel `.dmg` (about 107 MB) isn't on the site yet.

### Publishing a release
1. `npm run dist:mac` and `npm run dist:win:release` (the public Windows build, without the tester
   controls, named `Champ-Notes-<version>-windows-x64.exe`).
2. Create a GitHub release tagged `v<version>` with both `.dmg` files, the Windows `.exe`, and a
   `SHA256SUMS.txt` (`shasum -a 256 <files>`).
3. On the website, the Windows and Intel Mac buttons link to the release files (they're over Vercel's
   100 MB limit); the Apple Silicon `.dmg` is also served from the site. Update the links, sizes, and
   checksums in `website/index.html`, then deploy.

### macOS permissions (dev only)
The global keyboard listener needs permission. Allow your terminal app under
**System Settings → Privacy & Security → Accessibility** and **Input Monitoring**, then restart
`npm run dev`. Without it, Tab and F1 won't work, but the tray menu still does.

## How to use it

Start the app, then open League and play. The phase and both teams come from League:

| Phase | Detected from | Teams from |
|---|---|---|
| champSelect | League client: gameflow phase `ChampSelect` | Champ select session (your team's picks and hovers, enemy locked picks) |
| loading | Gameflow `GameStart`/`InProgress`, game clock not started yet | Gameflow session (both teams) |
| inGame | The game's Live Client Data API reports the clock running | Confirmed once from `playerlist` |
| postGame | Gameflow `WaitingForStats`/`PreEndOfGame`/`EndOfGame` | (panel hidden) |
| lobby | Gameflow `Lobby`/`Matchmaking`/`ReadyCheck` | None yet: the panel says it's waiting for champ select |
| none | Anything else, League closed, or TFT/Arena/Swarm/Brawl | (panel hidden) |

All of this is read-only and stays on your computer (127.0.0.1). The code is in `src/main/league/`.

**Testing without a game (dev and tester builds).** Set a phase by hand from the tray menu (**Dev: set
phase by hand**). The keys below work in the tester build, and in dev only with
`MAIN_VITE_DEV_PHASE_KEYS=true` in `.env` (they're off by default because macOS screenshot shortcuts
can set them off mid-game). Setting a phase by hand switches to mock teams (you're Garen vs. Ahri,
Darius, Jinx, Lee Sin, Leona). **Dev: detect phase from League** in the tray is an on/off switch:
untick it to enter test mode (mock teams, current phase kept), tick it to go back to League.

| Keys | Phase | Panel behavior |
|---|---|---|
| Ctrl+Shift+1 | none | Hidden |
| Ctrl+Shift+2 | lobby | Shows automatically ("waiting for champ select"). **F1** hides/shows it |
| Ctrl+Shift+3 | champSelect | Shows automatically. **F1** hides/shows it |
| Ctrl+Shift+4 | loading | Shows automatically. **F1** hides/shows it |
| Ctrl+Shift+5 | inGame | Shows only while **Tab is held**. **F1** pins it open/closed |
| Ctrl+Shift+6 | postGame | Hidden |

To start in a given phase with mock teams, copy `.env.example` to `.env` and set `MAIN_VITE_DEV_START_PHASE`.

The panel has two tabs at the top: **Enemies** and **Your team**. Your team lists your own champion
first, marked **You** with a pale glow. Each new phase opens on the Enemies tab.

Click a portrait to open its card. Click the same portrait again, or ✕, to close it.
Effects in card text (stuns, slows, magic damage, shields, and so on) are **underlined and colored**
like the game's own tooltips; hovering one shows a one-line explanation. Ability numbers show the
range from first to max rank (e.g. "slows by 25–45%").
Each card type has its own accent color: **red = enemy, blue = ally, bone white = you**.

| Card | Champion select | Loading screen | In game |
|---|---|---|---|
| **Enemy** | Summary, abilities, tips against | Abilities, summary, ⚠️ watch-outs | Abilities, tips against, ⚠️ watch-outs |
| **Ally** | Summary, abilities, 🤝 playing with them | same | same |
| **You** | Abilities, how to play (combo + basics), **Open builds on u.gg** | same | Abilities, how to play (no builds button) |

The **Open builds on u.gg** button opens `https://u.gg/lol/champions/<champion>/build` in your default
browser. It's hidden in game so it can't pull you out of a match. The app never loads or shows u.gg
data itself; it's only a link.

The panel **never takes focus**. Clicking it leaves your keyboard in the game (or whatever app
was focused). It's docked to the right edge of the primary display for now.

**Panel position.** By default the panel's bottom edge sits just above League's minimap at its
largest size (League's HUD scales with screen height, so this works at any resolution). Players
can drag the grip at the top of the panel to move it up or down; it stays on the right edge, so the
card still never covers the middle of the screen. The position is saved in `settings.json` in the
app's user-data folder (local only). Double-click the grip, or use **Reset panel position** in the
tray menu, to go back to the default.

Why tabs instead of stacking both teams: ten stacked portraits make the panel about 850px tall. On a
1080p screen that covers the in-game minimap, and at 125% display scaling it doesn't fit at all.
With tabs the panel stays 520px tall.

## Project layout

```
src/main       Electron main process: panel window, phase state, keyboard listener, tray
src/preload    Safe IPC bridge (contextIsolation on, nodeIntegration off, sandboxed)
src/renderer   React UI: enemy panel and champion card
src/shared     Types and constants shared by main and renderer
data/champions Static champion JSON, one file per champion (<DataDragonId>.json)
```

Key files:
- `src/main/overlayStore.ts`: the phase and visibility rules (single source of truth)
- `src/main/league/detector.ts`: polls the League client and game, decides the phase and teams
- `src/main/league/parse.ts`: what's read from each League response (pure, tested)
- `src/main/mockRoster.ts`: the mock teams used when a phase is set by hand
- `src/main/buildsUrl.ts`: the u.gg link (and slug exceptions like `MonkeyKing` → `wukong`)
- `src/main/panelWindow.ts`: the non-focusable, always-on-top panel window
- `src/main/macPanel.ts`: macOS only, stops clicks and drags on the panel from activating the app
  (which would take focus from the game). Uses `koffi` to make one Objective-C call.
- `src/main/keyboard.ts`: read-only Tab/F1 listener
- `src/renderer/src/lib/cardSections.ts`: what each card type shows in each phase

### Champion data
Each file in `data/champions/` follows this shape (see `ChampionInfo` in `src/shared/types.ts`):

```json
{
  "id": "LeeSin",
  "name": "Lee Sin",
  "summary": "…",
  "abilities": { "passive": "…", "q": "…", "w": "…", "e": "…", "r": "…" },
  "tipsAgainst": ["2–3 tips"],
  "watchOutFor": ["1–3 hazards"],
  "tipsWith": ["1–2 tips for playing alongside them"],
  "howToPlay": {
    "combo": "a simple combo in plain words, e.g. Q to hit, Q again to fly to them, E to slow",
    "basics": ["2–3 tips for playing them yourself"]
  }
}
```

Every champion needs every field, because any champion can be an enemy, an ally, or yours.
Card text can mark effects as `[[key|shown text]]` (keys and hover text in `src/shared/effects.ts`).
Tips are written as suggestions, not orders. **[data/champions/STYLE.md](data/champions/STYLE.md)**
has the writing rules. Run `npm run validate:data` after editing: it checks the fields, the effect
markup, and the tone.

The cards were drafted from Riot's official ability text (Data Dragon) with numbers from the game
files (CommunityDragon; see COMPLIANCE.md), and need a human review pass before release, especially after balance patches and reworks. When Riot releases a
champion, run `npm run sync:champions` and add a card for it. Until then that champion shows as an empty slot.


`id` must match the Data Dragon champion id, because portraits come from
`https://ddragon.leagueoflegends.com/cdn/<latest version>/img/champion/<id>.png`.
If Data Dragon can't be reached, the panel shows plain placeholders.

## Rules for contributors

Read **[COMPLIANCE.md](COMPLIANCE.md)** before contributing. In short: static champion info only;
no enemy cooldowns, timers, item tracking, power spike alerts, or MMR; no memory reading; no input
sending; no API keys in the code; no ads, analytics, or telemetry; never scrape third-party stat
sites (linking out is fine). Any feature or endpoint change also updates
[RIOT_SUBMISSION.md](RIOT_SUBMISSION.md), because Riot audits every change through the Developer Portal.

## Legal

Champ Notes isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games
or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all
associated properties are trademarks or registered trademarks of Riot Games, Inc.

License: [MIT](LICENSE), for this project's own code and text. It doesn't cover League of Legends,
champion names, or champion images (Riot Games, Inc.; see above), or the bundled fonts, Cinzel and
Grenze Gotisch (SIL Open Font License 1.1; see `website/fonts/` and each `@fontsource` package).

Website: https://champ-notes.vercel.app (source in `website/`; the privacy and terms pages
there mirror PRIVACY.md and TERMS.md, so change both together).

[Privacy Policy](PRIVACY.md) (the app collects no personal data) · [Terms of Use](TERMS.md) ·
[Riot Developer Portal submission](RIOT_SUBMISSION.md) (product description, endpoints used, open
questions for Riot)
