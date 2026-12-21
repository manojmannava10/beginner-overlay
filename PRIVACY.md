# Privacy Policy

_Draft. Last updated: [date of publishing]. Host this on the product website before applying to Riot._

Beginner Overlay ("the app") is a free desktop overlay that explains League of Legends champions to
new players. It is built so that it **does not collect personal data**.

## What the app does not do

- No accounts, sign-in, or registration.
- No analytics, telemetry, crash reporting, tracking, or advertising.
- Nothing about you or your games is sent to us or to anyone else. We have no server that receives
  data from the app.

## What the app reads on your computer

While League of Legends is running, the app reads from League's own local interfaces on your
computer (`127.0.0.1`, the League Client API and the Live Client Data API):

- the current stage of the game (lobby, champion select, loading screen, in game, after the game);
- the game mode, so the overlay stays hidden in modes it doesn't support;
- which champions are on each team, and which player is you (matched by your account's internal
  ID, which is never shown or stored).

To connect, the app reads the League client's local connection details (port and password) from
the client's lockfile or process list. They're used only for those local requests and are never
saved, logged, or sent anywhere.

This information stays in the app's memory while it runs and is discarded when it closes. The app
does not read or change game memory, and it does not send input to the game.

## What the app saves on your computer

- The panel's position on screen, so it comes back where you left it.
- The app's browser engine keeps its normal cache of downloaded champion portraits.

Nothing else is saved.

## Internet requests

- **Data Dragon** (`ddragon.leagueoflegends.com`, run by Riot Games): to download champion portrait
  images and the current game version. These are ordinary web requests, so Riot's servers see your
  IP address as with any website. See Riot's privacy notice: https://www.riotgames.com/en/privacy-notice
- **Builds button:** in champion select and on the loading screen, your own champion's card has an
  "Open builds on u.gg" button. Clicking it opens u.gg in your normal web browser. The app itself
  never contacts u.gg. u.gg's own privacy policy applies to your visit.

## Children

The app collects no personal data from anyone, including children.

## Changes

If a future version changes any of this (for example, an optional feature that needs an account),
this policy will be updated first, and the change will be listed in the release notes.

## Contact

Questions: [contact email for the project].

---

Beginner Overlay isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games
or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all
associated properties are trademarks or registered trademarks of Riot Games, Inc.
