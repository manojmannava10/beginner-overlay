# Compliance rules

This app must follow Riot Games' developer policies. These rules are **not negotiable**.
Pull requests that break them will be closed, however useful the feature looks.

**Guiding rule: explain the game. Never track live enemy information.**

Riot changes its policies often. Re-read them before adding a feature:
- General policies: https://developer.riotgames.com/policies/general
- League of Legends game policy: https://developer.riotgames.com/docs/lol

Every new feature must also be registered and audited through our product page on the
Riot Developer Portal before it ships, and the product description there must match the current
version. The paste-ready description and the list of endpoints we use are in
[RIOT_SUBMISSION.md](RIOT_SUBMISSION.md): update it in the same PR as any feature or endpoint change.

## Hard rules

### Game data
- **Never read or write game memory.** Get data only through official APIs (League Client API,
  Live Client Data API, Data Dragon, Riot API through our backend).
- **Never send, simulate, or block input.** `uiohook-napi` is used only to *read* whether Tab
  and the hotkey are pressed. Do not use `keyTap`, `keyToggle`, or any input-sending API.

### Static champion info only
- **No enemy cooldown or ultimate tracking.**
- **No timers** (jungle, objectives, summoner spells, or anything else).
- **No enemy item tracking** and no enemy level tracking.
- **No power spike alerts** (for example, "enemy hit level 6").
- **No MMR or ELO estimates or calculators.**
- No game-session information the player couldn't otherwise know.
- Don't identify or analyze players the game hides (streamer mode, anonymous lobbies).
- No Brawl mode or League Classic data. No Augment or Arena item win rates.
- Don't dictate decisions ("buy THIS item now"). Tips are general and static.

Champion cards show only static data generated ahead of time and bundled with the app.
When using the Live Client Data API, `playerlist` may only be used to know **which champions are on
each team** (to show the right portraits). Never read enemy or ally items, levels, or scores from it,
and never build on `eventdata` for enemy timing.

### League Client API and Live Client Data API (how the app knows the phase and teams)
- **Read-only GET requests to 127.0.0.1 only.** Never POST, PUT, PATCH, or DELETE to the client
  (no auto-accept, no auto-pick, no changing anything in the client).
- The League client's password (from its lockfile or command line) is only used for those local
  requests. Never log it, store it, or send it anywhere.
- What's read, and nothing else (see `src/main/league/parse.ts`):
  - Champ select session: champion ids, `cellId`, `localPlayerCellId`, and `hasSimultaneousPicks`.
    Your team's hovers are shown (the client shows them to you); the enemy team only shows locked
    picks, and **no enemy picks at all in blind pick** (`hasSimultaneousPicks`), because the client
    hides them until loading.
  - Gameflow phase and session: the phase, the game mode, each player's champion id and team, and
    your own `puuid` (from `/lol-summoner/v1/current-summoner`) only to find which entry is you.
  - Live Client Data API: `gamestats` (the game clock, to tell loading from in game),
    `activeplayername`, and `playerlist` limited to `championName`/`rawChampionName`, `team`, and
    `riotId` (`summonerName` as a fallback; only to find you).
- Player names, Riot IDs, and puuids are never shown, stored, or sent anywhere.
- The overlay stays hidden in TFT, Arena, Swarm, and Brawl.

If a feature uses live data about **other players**, assume it is not allowed until we've
checked the policy or asked Riot through the Developer Portal.

### Your team and your own champion
- Ally cards and your-own cards show **static info only**, like enemy cards. No live stats,
  items, levels, or cooldowns for anyone: not enemies, not allies, not the player.

### Items and builds
- **Never scrape or copy data from third-party stat sites** (u.gg, op.gg, and so on).
  Don't fetch their pages or APIs, and don't show their numbers in the app.
- **Linking out is fine.** The "Open builds on u.gg" button only opens the page in the user's
  browser. Main builds the URL (the renderer can't pick one), and the link is only offered in
  champ select and loading, never mid-match.
- Any future in-app item info must come from **Riot's own APIs** (Data Dragon, Riot API) and show
  **2–3 options with reasons**, never one forced build.

### Ability numbers (open question for Riot)
- The percentages and durations on the cards (e.g. "slows by 25–45%") are static numbers written
  into `data/champions/*.json` by hand, checked against `scripts/ability-digest.mjs`.
- That script reads Riot's ability text from **Data Dragon** (official), but the numbers from
  **CommunityDragon** (a community mirror of the game's files), because Data Dragon leaves them out.
  CommunityDragon is not an official Riot API.
- It's a developer tool only: the app itself never contacts CommunityDragon, and the numbers are
  the same static values the game shows in its own tooltips.
- **To raise with Riot** when registering the product: confirm this is acceptable, or switch to an
  official source if Riot offers one. If not acceptable, remove the numbers from the cards.

### Secrets
- **Never put an API key in the code**, in the app bundle, or in the repo.
- The Riot API key lives only on our backend proxy, read from an environment variable.
- Use `.env` (gitignored) for local secrets. `.env.example` holds placeholders only.
- Never give a secret a `MAIN_VITE_`, `PRELOAD_VITE_`, or `RENDERER_VITE_` prefix:
  electron-vite would bundle it into the app.

### Money and privacy
- **No ads**, anywhere, including in-game upsell prompts.
- **No analytics, no telemetry, no tracking.** The only internet request the app makes is to
  Data Dragon for champion portraits. Everything else stays on the player's computer: read-only
  requests to the League client and game on 127.0.0.1. (The builds button hands a URL to the
  user's browser; the app itself never requests u.gg.)
- No betting or gambling features.
- Any donation or monetization method must be approved by Riot first.
- The [Privacy Policy](PRIVACY.md) must stay accurate: update it before adding anything that saves,
  sends, or reads new data. The website copies (`website/privacy.html`, `website/terms.html`) must
  match PRIVACY.md and TERMS.md.

### Branding
- Keep Riot's "Legal Jibber Jabber" disclaimer "in a location that is readily visible to players"
  (today: in the panel's lobby view, at the bottom of every champion card, and in the README,
  TERMS.md, and PRIVACY.md; it must also go on the website):
  > "[App name] isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games
  > or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all
  > associated properties are trademarks or registered trademarks of Riot Games, Inc."
- Don't use the official Riot logo, and don't imply that Riot endorses the app.
- Riot: "Products cannot closely resemble Riot's games or products in style or function." The UI
  may echo the game's fantasy style, but must not pass for part of the official client. Use our own
  work only: no Riot fonts (Beaufort, Spiegel), art, icons, or UI assets. Our theme is dark gothic
  (black stone, tarnished silver, wine red), unlike the client's navy and gold. Display text uses
  Grenze Gotisch and labels use Cinzel (both SIL Open Font License), bundled with the app.
  Champion portraits come from Data Dragon, which Riot provides for this purpose.
- The app name must not use "League", "LoL", or "Riot".
- Show Riot IDs (gameName#tagLine), not old summoner names.

## Reviewer checklist

Before approving a PR, check:
- [ ] No new data about enemies beyond which champions they're playing
- [ ] Nothing time-based about enemies (cooldowns, timers, respawns, spikes)
- [ ] No input sent or simulated; no memory access
- [ ] No secrets, keys, or tokens committed
- [ ] Ally and own-champion cards are static info only (no live stats, items, levels, cooldowns)
- [ ] No data fetched or copied from third-party stat sites (links out are fine)
- [ ] No new network calls except official Riot endpoints or our own backend
- [ ] Requests to the League client are read-only GETs, and no new fields are read without a reason
- [ ] No analytics, telemetry, or ads
- [ ] Disclaimer still visible
- [ ] RIOT_SUBMISSION.md and PRIVACY.md still describe what the app does
