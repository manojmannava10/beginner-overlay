## What and why

<!-- What does this change, and why is it needed? -->

## Checklist

See [COMPLIANCE.md](../COMPLIANCE.md). Every box must be true:

- [ ] No new data about enemies beyond which champions they're playing
- [ ] Nothing time-based about enemies (cooldowns, timers, respawns, spikes)
- [ ] No input sent or simulated; no game-memory access
- [ ] No secrets, keys, or tokens committed
- [ ] Ally and own-champion cards stay static (no live stats, items, levels, or cooldowns)
- [ ] No data fetched or copied from third-party stat sites (links out are fine)
- [ ] No new network calls, League fields, or saved data, or else PRIVACY.md and RIOT_SUBMISSION.md are updated
- [ ] No analytics, telemetry, or ads
- [ ] Riot's disclaimer still visible
- [ ] `npm test` and `npm run typecheck` pass
