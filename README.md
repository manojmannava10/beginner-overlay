# Beginner Overlay

A free, open-source desktop overlay that helps **new League of Legends players** learn the champions
in their game. A small side panel shows the enemy team and your own team; click a portrait to read a
plain-language card about that champion.

> **Status: proof of concept.** Both teams are **mock data** (see `src/main/mockRoster.ts`):
> enemies Ahri, Darius, Jinx, Lee Sin, Leona; your team Garen (you), Lux, Miss Fortune, Amumu, Malphite.
> The game phase is switched by hand with dev keys. The app does not connect to League yet.

"Beginner Overlay" is a working name.

## Game display mode

**Run League in Borderless or Windowed mode.** Overlays can't draw over exclusive fullscreen.
In League: Settings → Video → Window Mode → **Borderless**.

## Run it

Requirements: Node.js 22.18 or newer, Windows 10/11 (main target). macOS works for development.

```bash
npm install
npm run dev
```

The app has no main window or taskbar entry. It shows a **tray icon** (teal dot) with a menu
to switch phases (in dev) and to **Quit**. You can also stop it with Ctrl+C in the terminal.

Other scripts:

| Script | What it does |
|---|---|
| `npm run dev` | Start the app with hot reload |
| `npm run build` | Typecheck, then build to `out/` |
| `npm run typecheck` | TypeScript checks only |
| `npm test` | Checks champion data, then runs the unit tests (phase rules, card sections, builds URL) |
| `npm run validate:data` | Checks every `data/champions/*.json` file has every field |

### macOS permissions (dev only)
The global keyboard listener needs permission. Allow your terminal app under
**System Settings → Privacy & Security → Accessibility** and **Input Monitoring**, then restart
`npm run dev`. Without it, Tab and F1 won't work, but the tray menu still does.

## How to use it

The app starts in phase **none** (panel hidden). Switch phases with the dev keys or the tray menu:

| Keys | Phase | Panel behavior |
|---|---|---|
| Ctrl+Shift+1 | none | Hidden |
| Ctrl+Shift+2 | champSelect | Shows automatically. **F1** hides/shows it |
| Ctrl+Shift+3 | loading | Shows automatically. **F1** hides/shows it |
| Ctrl+Shift+4 | inGame | Shows only while **Tab is held**. **F1** pins it open/closed |
| Ctrl+Shift+5 | postGame | Hidden |

To start in a given phase, copy `.env.example` to `.env` and set `MAIN_VITE_DEV_START_PHASE`.

The panel has two tabs at the top: **Enemies** and **Your team**. Your team lists your own champion
first, marked **You** with a gold border. Each new phase opens on the Enemies tab.

Click a portrait to open its card. Click the same portrait again, or ✕, to close it.
Each card type has its own accent color: **red = enemy, blue = ally, gold = you**.

| Card | Champion select | Loading screen | In game |
|---|---|---|---|
| **Enemy** | Summary, tips against | Abilities, summary, ⚠️ watch-outs | Abilities, tips against, ⚠️ watch-outs |
| **Ally** | Summary, abilities, 🤝 playing with them | same | same |
| **You** | Abilities, how to play (combo + basics), **Open builds on u.gg** | same | Abilities, how to play (no builds button) |

The **Open builds on u.gg** button opens `https://u.gg/lol/champions/<champion>/build` in your default
browser. It's hidden in game so it can't pull you out of a match. The app never loads or shows u.gg
data itself; it's only a link.

The panel **never takes focus**. Clicking it leaves your keyboard in the game (or whatever app
was focused). It's docked to the right edge of the primary display for now.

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
- `src/main/mockRoster.ts`: the mock teams (swap for real data later)
- `src/main/buildsUrl.ts`: the u.gg link (and slug exceptions like `MonkeyKing` → `wukong`)
- `src/main/panelWindow.ts`: the non-focusable, always-on-top panel window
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
Run `npm run validate:data` after editing.

`id` must match the Data Dragon champion id, because portraits come from
`https://ddragon.leagueoflegends.com/cdn/<latest version>/img/champion/<id>.png`.
If Data Dragon can't be reached, the panel shows plain placeholders.

## Rules for contributors

Read **[COMPLIANCE.md](COMPLIANCE.md)** before contributing. In short: static champion info only;
no enemy cooldowns, timers, item tracking, power spike alerts, or MMR; no memory reading; no input
sending; no API keys in the code; no ads, analytics, or telemetry; never scrape third-party stat
sites (linking out is fine).

## Legal

Beginner Overlay isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games
or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all
associated properties are trademarks or registered trademarks of Riot Games, Inc.

License: not chosen yet (MIT or GPL-3.0).
