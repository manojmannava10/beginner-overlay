# Riot Developer Portal submission

Paste-ready answers for **developer.riotgames.com → Register Product**, plus what Riot needs to see
before it will approve. Keep this file in sync with the app: Riot requires the product's description
to match the current version, and every new feature must be audited through the product page.

Sources checked on 2026-12-20:
- Application process: https://developer.riotgames.com/docs/portal#product-registration_application-process
- General policies (updated May 29, 2025): https://developer.riotgames.com/policies/general
- League game policy and the League Client / Live Client APIs: https://developer.riotgames.com/docs/lol
- FAQ (websites, production keys): https://developer.riotgames.com/docs/faqs
- DevRel update, December 2026: https://developer.riotgames.com/devrel-update-december-2026.html
  (Riot says its policy pages are being revised and the review backlog is long. Re-check the policies
  before submitting.)

## Before you submit (checklist)

Riot: "If your website isn't complete, we're unlikely to approve your product." It won't accept a
GitHub repo in place of a site, and wants to see the user flow.

- [ ] **Website on a domain you own** (live at https://beginner-overlay.vercel.app, built from
      `website/`; deploy with `npx vercel deploy --prod` from that folder) with: what the app does, screenshots or a video, a download
      (or "coming soon"), the [Terms of Use](TERMS.md), the [Privacy Policy](PRIVACY.md), and the
      Riot disclaimer.
- [ ] Fill in the placeholders in `TERMS.md` and `PRIVACY.md` (contact email, license, date).
- [ ] Site verification: the portal gives you a text string to host on the site.
- [ ] **Demo video** (2–3 min) covering: tray menu → lobby → champ select (both tabs, a card, an
      effect tooltip) → loading screen (builds button) → in game holding Tab → after the game.
- [ ] Screenshots of each stage.
- [ ] A Windows test build Riot can install and try (the portable `.exe`).
- [ ] Re-read the policies (they're being revised as of December 2026).

**Which registration?** The app uses **no Riot API key**: only League's local APIs on the player's
computer and Data Dragon. Riot still requires that "All products must be registered in, and audited
by Riot Games through the Developer Portal", and for League Client API apps: "We need to know which
endpoints you're using and how you're using them". Register it as a product for public use (not a
personal project), and say clearly that it needs no API key today.

**Before a wider test:** register before sending builds beyond a few friends. A test build for a
handful of people fits Riot's "products for yourself and a small group"; an open beta counts as
"public consumption".

---

## Form answers

### Product name
Beginner Overlay

### Game
League of Legends

### Short description
A free, open-source desktop overlay that teaches new League of Legends players the champions in
their game. A small side panel lists both teams; clicking a portrait opens a plain-language card
about that champion's abilities and how to play with or against it. Static information only.

### Full description / use case

**Who it's for:** new players. With 170+ champions, beginners often don't know what an enemy
champion does, which abilities to watch for, or what their own champion's kit is. Today they leave
the game to look it up, or they don't.

**How it helps players get better:** each card explains a champion in beginner terms: what each
ability does (with the effects it applies, like stuns and slows, and their static numbers from the
game's own tooltips), a short "how they play" summary, and general tips phrased as suggestions,
never instructions. Hovering an underlined effect such as *stun* or *knock-up* explains what it means.
Players learn the game's vocabulary and the champions faster, and need fewer outside sites mid-game.

**What it shows, by stage** (detected from the League client):

| Stage | Panel |
|---|---|
| Home screen | Hidden |
| Lobby / queue | "Waiting for champ select", with the Riot disclaimer |
| Champ select | Your team's picks and hovers (as the client shows you). Enemy picks only once **locked**, and **none in blind pick** |
| Loading screen | All ten champions. Your own card has a button that opens u.gg builds in your browser |
| In game | Shown only while the player **holds Tab** (the scoreboard key) or pins it with F1 |
| After the game | Hidden |
| TFT, Arena, Swarm, Brawl | Hidden (not supported) |

**What it does not do:**
- No enemy cooldowns, ultimate tracking, timers (jungle, objectives, summoner spells), item or
  level tracking, power spike alerts, or MMR/ELO estimates.
- No information the player couldn't already see in the client: enemy hovers and blind-pick enemy
  picks are never shown; in game it shows only which champions are on each team, as the scoreboard does.
- No win rates, tier lists, or one "correct" build. Tips are general and static.
- Never reads or writes game memory. Never sends, blocks, or simulates input (it only listens for
  whether Tab and F1 are held, and those keys keep working in the game as usual).
- Never changes anything in the client (no auto-accept, auto-pick, or auto-ban).
- Doesn't identify, analyze, or show players (no names, Riot IDs, or lookups).
- No ads, analytics, telemetry, accounts, or data collection. Free, open source.
- Doesn't fetch or show data from third-party stat sites. The u.gg button only opens a link in the
  player's browser, and only before the game starts.

### APIs and endpoints used

**League Client API** (local, `https://127.0.0.1:<port>`, read-only `GET` requests, Riot root
certificate pinned). Credentials come from the client's lockfile, or from the client process's
command line if the lockfile isn't found. They're used only for these requests and never stored or logged.

| Endpoint | Fields used | Why |
|---|---|---|
| `GET /lol-gameflow/v1/gameflow-phase` | the phase | Which stage to show (polled about once a second) |
| `GET /lol-champ-select/v1/session` | `localPlayerCellId`, `hasSimultaneousPicks`, `myTeam[].cellId/championId/championPickIntent`, `theirTeam[].cellId/championId` | Which champions to show in champ select |
| `GET /lol-gameflow/v1/session` | `gameData.queue.gameMode` / `map.gameMode`, `gameData.teamOne/teamTwo[].championId/puuid` | Game mode (to stay hidden in unsupported modes) and both teams for the loading screen. `puuid` only finds which entry is the player |
| `GET /lol-summoner/v1/current-summoner` | `puuid` | Finds the player's own entry (above). Never shown or stored |

**Live Client Data API** (local, `https://127.0.0.1:2999/liveclientdata/`, read-only):

| Endpoint | Fields used | Why |
|---|---|---|
| `gamestats` | `gameTime`, `gameMode` | Tells the loading screen from the game (clock started or not) |
| `playerlist` | `championName` / `rawChampionName`, `team`, `riotId` (`summonerName` as a fallback) | Which champions are on each team, read **once** per game. The name fields only find the player. No items, levels, scores, or runes |
| `activeplayername` | the player's Riot ID | Finds the player in `playerlist` |

**Data Dragon:** champion portrait images and `versions.json`. Champion ids, names, and keys
(`champion.json`) are bundled at build time.

**Riot Games API:** not used. No API key exists in the app or the repo.

### Monetization
None. Free, no ads, no paid features, no donations.

### Website / product URL
https://beginner-overlay.vercel.app (free Vercel address for now; Riot's FAQ says it usually wants a
domain you own, so expect to move to one before applying for anything beyond registration)

### Source code
https://github.com/manojmannava10/beginner-overlay (public, MIT). The repo includes `COMPLIANCE.md`, the rules every change must follow.

---

## Questions to raise with Riot

1. **Ability numbers.** Cards show static ability values (e.g. "slows by 25–45%"), the same numbers the
   game's own tooltips show. Data Dragon's tooltips leave the numbers out, so we copied them by hand
   from CommunityDragon (a community mirror of game files) using a developer script. The app never
   contacts CommunityDragon. Is this acceptable, or is there an official source we should use? If
   it isn't, we'll remove the numbers.
2. **Visual style.** The overlay uses its own dark gothic theme (black, tarnished silver, wine red)
   with open-license fonts and no Riot fonts, icons, or UI assets. The Riot disclaimer, which names
   the app, appears in the lobby view and on every card. Please tell us if anything looks too close
   to the official client.
3. **In-game display.** In game the panel only shows while Tab (the scoreboard key) is held, or when
   the player pins it with F1. Is that acceptable, or would you prefer it be limited to before the
   game?
