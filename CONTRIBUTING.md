# Contributing

Thanks for helping new players learn the game! Fixes to champion cards are the most useful
contribution, and you don't need to write any code for them.

## The one rule

**Read [COMPLIANCE.md](COMPLIANCE.md) first.** It lists what Riot Games allows. Pull requests that add
enemy timers, cooldowns, item or level tracking, power spike alerts, MMR estimates, game-memory
reading, input sending, ads, or tracking will be closed, however useful they look.

## Fixing a champion card

Cards live in `data/champions/<ChampionId>.json` (for example `Ahri.json`).

1. Follow [data/champions/STYLE.md](data/champions/STYLE.md): plain words, tips written as
   suggestions (not orders), effects marked up like `[[stun|stuns]]`.
2. Check numbers against the game's own tooltips. `node scripts/ability-digest.mjs Ahri` prints
   Riot's ability text with the current patch's numbers filled in.
3. Run `npm run validate:data` to catch formatting and wording problems.
4. Open a pull request saying what was wrong and how you checked it (for example, the patch notes).

## Working on the app

```bash
npm install
npm run dev        # start the app with hot reload (see README.md for macOS permissions)
npm test           # data checks and unit tests
npm run typecheck
```

- Keep pull requests small and focused, and explain why the change is needed.
- Add or update tests for logic in `src/main/league/parse.ts` and `src/main/overlayStore.ts`.
- New network requests, new fields read from League, or new data saved to disk need a note in the
  pull request, plus updates to [PRIVACY.md](PRIVACY.md) and [RIOT_SUBMISSION.md](RIOT_SUBMISSION.md),
  because Riot audits every change.
- Never commit secrets. `.env` is git-ignored; `.env.example` holds placeholders only.

## Reporting bugs

Open an issue with the bug report template: what happened, what you expected, your OS, the app
version (from the tray menu), and a screenshot if you can. Please blur other players' names.

Security problems go through [SECURITY.md](SECURITY.md) instead, not public issues.

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
