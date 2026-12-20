# Testing Beginner Overlay on Windows

Thanks for helping test! This is an early **test build**. It connects to your League client and
follows your game on its own: the lobby, champ select, the loading screen, and the game itself.

You don't need Git, Node.js, or a terminal. Just the `.exe` file.

> **Please don't test in ranked.** Practice Tool, Swiftplay, normal draft, and ARAM are all fine.

## 1. Download and run

1. Download `Beginner-Overlay-<version>-portable-x64.exe` from the link you were sent.
   If your browser says the file "isn't commonly downloaded", choose **Keep**.
2. Double-click it. It's a portable app: nothing gets installed.
3. Windows will probably show **"Windows protected your PC"** (SmartScreen). That's because the app
   isn't code-signed yet. Click **More info**, then **Run anyway**.
   - If Windows 11 **Smart App Control** blocks it with no "Run anyway" button, you can't run it on that
     PC. Please tell us (that's useful to know too).
4. The first start takes a few seconds (the portable exe unpacks itself each time).

There's no window and no taskbar button, only a **tray icon** (a small teal dot) in the bottom-right
of the taskbar. If you don't see it, click the **^** arrow next to the clock. Nothing else shows until
you're in a lobby.

Right-click the tray icon to see:
- the build version (e.g. "Beginner Overlay 0.1.0 (test build)")
- **League: connected** or **League: not running**, and the current phase
- **Test: detect phase from League** (an on/off switch; leave it **on** for normal testing)
- **Test: set phase by hand** (for testing without a game, see section 5)
- **Reset panel position** and **Quit Beginner Overlay** (this is how you close the app)

Running the exe again while it's already running does nothing (only one copy runs at a time).
To remove it, quit from the tray and delete the exe.

## 2. Before you start League

Set League to **Borderless** or **Windowed**: Settings → Video → Window Mode → **Borderless**.
Overlays can't draw over exclusive fullscreen.

You can start the overlay before or after the League client; it finds the client within a few seconds.

## 3. What it should do

| Where you are in League | What the panel does |
|---|---|
| Home screen | Hidden |
| Lobby, queue, match found | Shows "Waiting for champ select". **F1** hides/shows it |
| Champ select | Shows both teams. **F1** hides/shows it |
| Loading screen | Shows all 10 champions. **F1** hides/shows it |
| In game | Shows only while you **hold Tab**. **F1** pins it open/closed |
| After the game | Hidden |

The panel sits on the right edge of your main screen, just above where League's minimap is at its
biggest size. It has two tabs, **Enemies** and **Your team** (you're first, marked **You**). Click a
portrait to open its card; click it again (or ✕) to close it. Words like *stuns* or *slows* in a card
are underlined: hover one for a short explanation.

The overlay only *listens* for Tab and F1. It never blocks them, so they still do their normal thing
in League (F1 also centers League's camera on your champion).

Portraits load from Riot's Data Dragon, so you need an internet connection. Without one you'll see
plain placeholders instead of pictures (that's fine).

## 4. Checklist

For each test, write down **Pass** or **Fail** (and what happened if it failed).

**(a) Connecting**
1. Start the League client and the overlay (either order).
2. Right-click the tray icon within about 10 seconds.

Pass: it says **League: connected**. Fail: **League: not running** while the client is open (please
tell us where League is installed, e.g. `C:\Riot Games\League of Legends` or another drive).

**(b) Lobby**
1. Click **Play** and pick a mode. The panel shows "Waiting for champ select".
2. Press **F1**: it hides. Press F1 again: it shows.

**(c) Champ select** (normal draft or ARAM; Swiftplay skips champ select, so go to (e))
1. The panel switches to the teams by itself.
2. **Your team** tab: your hover or pick appears first, marked **You**. Teammates' picks fill in.
3. **Enemies** tab: enemy champions appear as they **lock in** (League hides their hovers).
4. Click a few portraits: cards open. Hover an underlined word: a short explanation appears.

**(d) Focus test** (in champ select, or use section 5 to test without a game)
1. Open Notepad and type a few words.
2. Click the panel: the tabs, a few portraits, the ✕ on a card.
3. Without clicking back into Notepad, keep typing.

Pass: the text still goes into Notepad. Clicking the panel never takes the keyboard away.

**(e) Loading screen**
1. The panel shows all 10 champions by itself.
2. Open your own card (Your team → first portrait): it has an **Open builds on u.gg** button.
   Clicking it opens u.gg in your normal browser.

**(f) In game**
1. **Hold Tab**: the panel shows. Release Tab: it hides.
2. While holding Tab, **click an enemy portrait**: its card opens.
   - Your champion should **not** walk to where you clicked.
   - Your keyboard should still control the game (try abilities or camera keys).
3. Your own card should **not** have the builds button in game.
4. **Alt-Tab** out of the game and back in, then hold Tab: the panel still shows on top of the game.
5. Press **F1**: the panel pins open without Tab; press F1 again to unpin.
   **Known clash:** F1 also moves League's camera to your champion. Please tell us how annoying
   that is (not at all / a bit / very).
6. Check the teams on both tabs match the scoreboard.

**(g) Panel position** (in game, with the panel pinned by F1)
1. Does the panel overlap your **minimap**? (Tell us your minimap size: League Settings →
   Interface → Minimap Scale.)
2. Drag the small bar at the top of the panel up and down. It follows your mouse and stays on the
   right edge, and the game stays in front.
3. Quit from the tray and start the exe again: the panel comes back where you left it.
4. Double-click the bar: the panel goes back to its default spot.

**(h) After the game**
The panel hides at the end-of-game screen. Going back to a lobby shows "Waiting for champ select" again.

**(i) Anything that looks wrong**
Take a screenshot (Win+Shift+S) and send it with a short note: text cut off, panel in the wrong
place, blurry, flickering, panel not on top, wrong champions, a key that stopped working, anything.

If the tray menu shows **⚠ Keyboard listener failed**, Tab and F1 won't work; please report that.
If Tab and F1 work on the desktop but not inside League, tell us that too.

## 5. Testing without a game (optional)

Right-click the tray icon → **Test: set phase by hand** and pick a phase. The panel switches to
made-up teams (you're Garen) so you can try it on the desktop. Or use these keys:

| Keys | Phase |
|---|---|
| Ctrl+Shift+1 | None (hidden) |
| Ctrl+Shift+2 | Lobby / queue |
| Ctrl+Shift+3 | Champion select |
| Ctrl+Shift+4 | Loading screen |
| Ctrl+Shift+5 | In game (hold Tab) |
| Ctrl+Shift+6 | Post game (hidden) |

The tray's phase line says **(set by hand)** while you're in this mode. **Turn Test: detect phase
from League back on before you play**, or the panel won't follow your game.

## 6. What to send back

- Your checklist results (a)–(i), with screenshots
- The build version from the tray menu (e.g. 0.1.0)
- **Windows version**: press Win+R, type `winver`, press Enter (e.g. "Windows 11, Version 24H2")
- **Display resolution** and **scaling %**: Settings → System → Display
  (e.g. "1920 × 1080, 125%"). If you have more than one monitor, list each one and say which is main.
- League's window mode (Borderless or Windowed), and where League is installed if it's not
  `C:\Riot Games\League of Legends`
- Which modes you played (Practice Tool, Swiftplay, normal draft, ARAM)
