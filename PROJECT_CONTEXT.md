# LoL Beginner Overlay — Project Context

> Context file for building this app. Read this first before writing any code.
> Last updated: 2026-12-18. Riot policies change often, so re-check the linked policy pages before each submission.

---

## 1. What we're building

A **free, open-source desktop overlay for League of Legends, made for newer players.**
It explains champions and abilities as you play, and tracks your own stats so you can improve.

**Guiding rule:** *Explain the game. Never track live enemy information.*

### Decisions made
| Decision | Choice |
|---|---|
| Platform | Our own desktop app (Electron), **not** Overwolf |
| Beginner tips | **Generated** from Riot's static champion data (see §5) |
| Pricing | **Free forever**, no ads, no premium tier |
| License | **Open source** (license still to pick: MIT or GPL-3.0) |
| Target | Newer players (roughly levels 1–100, Iron–Silver) |

---

## 2. Riot compliance rules (the hard limits)

### Must do
- Get game data **only through official APIs**. Since Oct 6, 2026, Vanguard blocks game memory access for unknown third-party apps. Never read game memory.
- **Register the product** on the Riot Developer Portal. Every new feature or change has to be audited through the product's page there.
- **Never ship the Riot API key in the app.** Riot's rules say the key can't be in your code, especially in a distributed binary. That matters because we're open source: **the key lives on our own backend proxy server**, never in the repo or the client.
- Show Riot's "Legal Jibber Jabber" disclaimer somewhere users can see it:
  > "[App name] isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc."
- Don't use the official Riot logo, and don't imply that Riot endorses the app.
- Show Riot IDs (gameName#tagLine), not the old summoner names.

### Allowed
- Static data that's available before the game starts (champion info, abilities, general tips)
- The player's **own** stats and training tools built on their **own** match history
- Highlighting decisions with **several options** (for example, 2–3 build paths with reasons)

### Not allowed (never build these)
- Enemy ability or ultimate cooldown tracking
- Jungle, objective, or summoner spell timers
- Power spike alerts (for example, "enemy hit level 6")
- Any game-session information the player couldn't otherwise know
- Dictating decisions ("buy THIS item now") or anything that reduces build or champion diversity
- MMR or ELO calculators or estimates
- Identifying or analyzing players the game hides (streamer mode, anonymous lobbies)
- Brawl mode or League Classic data
- Augment or Arena item win rates
- Ads anywhere, and especially in-game upsell prompts (not relevant to us, but never add them)
- Betting or gambling features

### When in doubt
If a feature uses live data about **other players**, assume it's not allowed until we've checked the policy or asked Riot in the Developer Portal.

---

## 3. Features

### MVP (v1)
The app uses **one interaction everywhere: an enemy panel + click.** A side panel shows the enemy champion portraits, and clicking one opens its card. There's no hover detection anywhere.

**Champion select** (from the League Client API)
- The enemy panel **appears automatically** beside the League client
- Portraits fill in as enemies **lock in** (the game hides enemy hovers, so only locked picks show)
- **Click a portrait** → card shows:
  - **Summary** (what the champion is and how it plays, in plain language)
  - **Tips for playing against them** (2–3, static, generated)
- No difficulty rating, and no rune or build suggestions
- The hotkey hides or shows the panel

**Loading screen**
- The enemy panel **appears automatically** with all 5 enemy portraits (Tab does nothing on the loading screen)
- **Click a portrait** → card shows:
  - **Ability descriptions** (passive, Q, W, E, R in plain language)
  - **Summary**
  - **"Watch out for" tips**, each marked with a ⚠️ hazard icon
- The hotkey hides or shows the panel

**In game** (enemy panel, no hover detection)
- **Hold Tab** → a side panel appears next to the scoreboard with **5 enemy champion portraits**
- **Click a portrait** → that champion's card opens:
  - **What their abilities do**
  - **Tips for playing against them**
  - ⚠️ **Watch-outs**
- **Release Tab** → the panel and card close (unless pinned)
- **Pin hotkey** (configurable, for example F1) → toggles the same panel open without holding Tab, so it's easy to read and click
- Static info only. No enemy cooldowns, items, timers, or alerts.

**After the game**
- **1–3 plain takeaways** from your own match (for example, "4 deaths before 10 min")

### Removed from the earlier plan
- Hover detection (replaced by the panel + click everywhere)
- Difficulty rating
- Rune and build suggestions
- In-game own-champion combo, ability lookup, and CS/KDA benchmark

### Later
- Progress over time across your own matches (needs Riot Sign On)
- A glossary of League terms (CS, wave management, vision, and so on)
- A "learn a champion" mode
- Personal goals set between games

---

## 4. Architecture

```
┌──────────────────────────── User's PC ────────────────────────────┐
│  Electron app (open source)                                       │
│   ├─ League Client API (local LCU)  → champ select, lobby state   │
│   ├─ Live Client Data API (:2999)   → own player in-game stats    │
│   ├─ Bundled static data            → champs, abilities, tips     │
│   └─ Enemy panel window (non-focusable, click to open cards)      │
└───────────────────────────────┬───────────────────────────────────┘
                                │ HTTPS
┌───────────────────────────────▼───────────────────────────────────┐
│  Our backend proxy (holds the Riot API key; NOT in client)        │
│   ├─ Match-V5 / Account-V1 / Summoner-V4 calls for own stats      │
│   ├─ Caching + rate limiting                                      │
│   └─ RSO (Riot Sign On) callback — later phase                    │
└───────────────────────────────────────────────────────────────────┘
┌───────────────────────────────────────────────────────────────────┐
│  Website: landing page + download + Terms of Service + Privacy    │
│  Policy + riot.txt verification file (required for prod key)      │
└───────────────────────────────────────────────────────────────────┘
```

### Data sources
| Source | Used for | Notes |
|---|---|---|
| **Data Dragon** | Champions, abilities, items, runes, icons | Static and versioned by patch. Pull it at build time. |
| **League Client API (LCU)** | Champion select, lobby, the player's account | Local. The port and auth token come from the client's lockfile. |
| **Live Client Data API** | In-game data | `https://127.0.0.1:2999/liveclientdata/`, available only during a game. Use `activeplayer*` and `gamestats`. **Don't use the enemy endpoints** for any advantage features. |
| **Riot API** (via our backend) | Match history and post-game stats | Needs a production key before public release. |

### Data rules for the Live Client Data API
- ✅ `activeplayer`, `activeplayerabilities`, `activeplayerrunes`, `gamestats`
- ⚠️ `playerlist`: only for knowing which 5 champions are on the enemy team, so the panel shows the right portraits. Never use it to track enemy items, levels, or cooldowns.
- ❌ Don't build anything on `eventdata` for enemy timing (dragon, baron, or kill timers)

### Enemy panel (used in every phase)
- **Detecting the game phase:** the League Client API's gameflow phase (`ChampSelect`, `InProgress`, and so on). Show or hide the panel to match.
- **Detecting Tab and the hotkey:** use `uiohook-napi` as a global keyboard listener. It only reads input, never sends any.
- **Which champions to show:**
  - Champion select: the League Client API's champion select session (`theirTeam`, locked picks only)
  - Loading screen: the League Client API's gameflow session (both team rosters)
  - In game: the Live Client Data API's `playerlist`, filtered to the enemy team
- **Where the panel sits:** docked to the side of the League client (champion select) or game window (loading screen and in game). Only the window's position and size are needed, not any in-game layout.
- **Panel window:** an Electron `BrowserWindow` that's transparent, always on top, and **`focusable: false`**
  - `focusable: false` matters: clicking the panel must **not** take focus from the game. Otherwise League loses keyboard input and the player has to click back in.
  - The window only accepts clicks on its own area, so clicks never land in the game behind it (no accidental move commands)
- **Card position:** next to the panel, never over the center of the screen
- **Must test:** clicking the panel while holding Tab in a real game. Confirm the game keeps focus and the Tab release is still detected.

- **Display mode:** the game must run in **borderless or windowed** mode. Overlays can't draw over exclusive fullscreen. Tell users this during setup.

### Suggested stack (confirm when we start)
- Electron + TypeScript + React (or Svelte) for the app
- Node (Express or Fastify) or a serverless backend for the proxy
- A simple website (Next.js or Astro) on Vercel or Netlify
- GitHub for the repo, issues, and releases

---

## 5. Generated beginner tips

**Approach: generate offline at build time, then ship as static data.**
1. Pull each champion's abilities from Data Dragon for the current patch.
2. Run a generation script (LLM) that writes, for each champion:
   - `summary`: a short plain-language overview of the champion
   - `abilities`: a plain-language description of the passive, Q, W, E, and R
   - `tipsAgainst`: 2–3 tips for playing against them
   - `watchOutFor`: 1–3 hazard tips (shown with ⚠️ on the loading screen)
3. Save the results as versioned JSON (`data/tips/<patch>/<champion>.json`) in the repo.
4. Review by hand before release (at least spot-check new and changed champions).
5. Re-run the script when a patch changes a champion's kit.

**Why offline:** the tips stay **static data**, which is clearly allowed. Nothing is generated live from in-game state, so the app never drifts toward "dictating decisions". It also needs no AI costs at runtime and works offline. And contributors can open PRs to fix tips, which suits an open-source project.

---

## 6. Riot approval and publishing plan

### Key facts
- You can't run a public product on a development API key. Public release needs a **production key**.
- Riot judges two things: (1) is the use case good and approved? and (2) can the developer deliver on it?
- Riot will **not** accept a GitHub repo in place of a working app or website. It needs a **website** showing what the app does, along with the **Terms of Service** and **Privacy Policy**.
- Production keys are for larger, professional projects. Showing a player's own stats is an approved use case.
- **RSO** (Riot Sign On) is only available after the production app is approved. Riot sends an invitation to apply.
- Approval time varies by project and region. Messages from Riot arrive in the Developer Portal inbox.

### Steps
**Phase 0 — Setup**
- [ ] Log in to developer.riotgames.com and get the development key (it expires every 24h; local testing only)
- [ ] Read the General Policies and the League of Legends Game Policy in full
- [ ] Pick the app name and check it doesn't use "League", "Riot", or Riot logos in its branding

**Phase 1 — Build the prototype (dev key, private)**
- [ ] Proof of concept for the enemy panel (confirm clicks don't take focus from the game or the client)
- [ ] Electron app with the panel in all three phases, plus post-game takeaways
- [ ] Generated tips for all champions
- [ ] Backend proxy holding the key (even during development, so the architecture is right)
- [ ] Legal Jibber Jabber disclaimer in the app and on the site

**Phase 2 — Get ready to apply**
- [ ] Website live with: what the app does, screenshots or a video, a download (or "coming soon"), **Terms of Service**, **Privacy Policy**, and the disclaimer
- [ ] `riot.txt` verification file hosted on the site (the portal gives you the contents)
- [ ] A test build Riot can actually install and try (they want "fully functional and testable", or at least a mostly testable prototype)
- [ ] A short demo video walking through every feature

**Phase 3 — Register the product and apply for the production key**
- [ ] Developer Portal → **Register Product** → choose League of Legends
- [ ] In the description, be clear and complete:
  - Who it's for (new players) and what problem it solves (learning champions and abilities)
  - Every feature, by game phase
  - Which APIs are used and how (LCU, Live Client Data limited to the active player, Data Dragon, Riot API via our backend)
  - An explicit list of what the app **doesn't** do (no timers, no enemy cooldowns, no power spike alerts, no MMR)
  - Free, no ads, open source (link the repo as a *bonus*, not as a replacement for the site)
- [ ] Watch the Developer Portal messages and answer Riot's questions quickly

**Phase 4 — After approval**
- [ ] Swap the production key into the backend (environment variable only)
- [ ] Public release: GitHub Releases plus the website download, with code-signed builds if possible
- [ ] Apply for RSO when invited (needs ToS/Privacy URLs, redirect URLs, contact email) so users can link their account for match history and progress tracking
- [ ] **Every new feature must be audited** through the product page before it ships

### Open-source specific notes
- Keep `.env` in `.gitignore`. Add an `.env.example` with placeholder values only.
- Contributors build against their **own** dev key and a local backend.
- Add a `COMPLIANCE.md` to the repo listing the "not allowed" features, so PRs that add them get rejected.

---

## 7. Open questions
- [ ] App name
- [ ] License: MIT or GPL-3.0?
- [ ] Which LLM to use for tip generation, and the review process
- [ ] Hosting for the backend and website (free tiers to start?)
- [ ] Hosting costs: free app, so donations (GitHub Sponsors or Ko-fi)? Monetization methods must be approved by Riot, so check with Riot before adding donations.
- [ ] Code signing for Windows builds (unsigned builds trigger SmartScreen warnings)
- [ ] macOS support in v1, or Windows only?

---

## 8. Reference links
- Developer Portal: https://developer.riotgames.com
- General policies: https://developer.riotgames.com/policies/general
- League of Legends docs and game policy: https://developer.riotgames.com/docs/lol
- Production key FAQ: https://support-developer.riotgames.com/hc/en-us/articles/22801383038867-Production-Key-Applications
- Memory access change (Oct 2026): https://support.riotgames.com/ar-ae/riot/performance/game-memory-access-removed-for-third-party-apps
- Riot's third-party app stance: https://support.riotgames.com/hc/en-us/articles/225266848
- Data Dragon: https://developer.riotgames.com/docs/lol#data-dragon
