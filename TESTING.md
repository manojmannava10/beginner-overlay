# Testing Beginner Overlay on Windows

Thanks for helping test! This is an early **test build**. It uses **made-up teams** (it doesn't connect
to League yet), so you switch the "game phase" by hand with keys or the tray menu.

You don't need Git, Node.js, or a terminal. Just the `.exe` file.

> **Only test in the Practice Tool.** Never test in ranked or any matchmade game.

## 1. Download and run

1. Download `Beginner-Overlay-<version>-portable-x64.exe` from the link you were sent.
   If your browser says the file "isn't commonly downloaded", choose **Keep**.
2. Double-click it. It's a portable app: nothing gets installed.
3. Windows will probably show **"Windows protected your PC"** (SmartScreen). That's because the app
   isn't code-signed yet. Click **More info**, then **Run anyway**.
   - If Windows 11 **Smart App Control** blocks it with no "Run anyway" button, you can't run it on that
     PC. Please tell us (that's useful to know too).
4. The first start takes a few seconds (the portable exe unpacks itself each time).

**Nothing appears on screen at first.** That's expected: the app starts in phase **None** with the panel
hidden. There's no window and no taskbar button, only a **tray icon** (a small teal dot) in the
bottom-right of the taskbar. If you don't see it, click the **^** arrow next to the clock.

Right-click the tray icon to see:
- the build version (e.g. "Beginner Overlay 0.1.0 (test build)") and the current phase
- **Test: switch phase** and **Test: press hotkey (same as F1)**
- **Quit Beginner Overlay**: this is how you close the app

Running the exe again while it's already running does nothing (only one copy runs at a time).
To remove it, quit from the tray and delete the exe.

## 2. Before you start League

Set League to **Borderless** or **Windowed**: Settings → Video → Window Mode → **Borderless**.
Overlays can't draw over exclusive fullscreen.

## 3. Switching phases

| Keys | Phase | What the panel does |
|---|---|---|
| Ctrl+Shift+1 | None | Hidden |
| Ctrl+Shift+2 | Lobby / queue | Shows by itself, waiting for champ select. **F1** hides/shows it |
| Ctrl+Shift+3 | Champion select | Shows by itself. **F1** hides/shows it |
| Ctrl+Shift+4 | Loading screen | Shows by itself. **F1** hides/shows it |
| Ctrl+Shift+5 | In game | Shows only while you **hold Tab**. **F1** pins it open/closed |
| Ctrl+Shift+6 | Post game | Hidden |

You can also use the tray menu: right-click → **Test: switch phase**.

The panel sits on the right edge of your main screen, just above where League's minimap is at its
biggest size. You can **drag the small bar at the top of the panel** to move it up or down; it
remembers where you put it. Double-click that bar (or right-click the tray icon → **Reset panel
position**) to put it back. It has two tabs, **Enemies** and **Your team**.
Click a portrait to open its card; click it again (or ✕) to close it. The teams are always the same
mock teams: you're Garen.

The overlay only *listens* for Tab, F1 and Ctrl+Shift+1…6. It never blocks them, so those keys
also still do their normal thing in whatever app is in front.

Portraits load from Riot's Data Dragon, so you need an internet connection. Without one you'll see
plain placeholders instead of pictures (that's fine).

## 4. Checklist

For each test, write down **Pass** or **Fail** (and what happened if it failed).

**(a) Notepad focus test**
1. Press Ctrl+Shift+3 (Champion select). The panel shows.
2. Open Notepad and type a few words.
3. Click the panel: the tabs, a few portraits, the ✕ on a card.
4. Without clicking back into Notepad, keep typing.

Pass: the text still goes into Notepad. Clicking the panel never takes the keyboard away from Notepad.

**(b) F1 test**
1. Stay in Champion select (Ctrl+Shift+3). Click an empty spot on the desktop.
2. Press F1: the panel hides. Press F1 again: it shows.
3. Do the same with Notepad in front.

Pass: the panel hides/shows on each press. Windows or Notepad may also open its own help page when
you press F1; that's expected (we don't block F1). Fail: the panel doesn't react, or F1 stops
working in other apps.

**(c) In-game test (Practice Tool only, never ranked)**
1. **Before launching the game**, press Ctrl+Shift+5 (In game). The panel hides.
2. Start a **Practice Tool** game in Borderless or Windowed mode.
3. **Hold Tab**: the panel shows (next to League's scoreboard).
4. While still holding Tab, **click an enemy portrait**: its card opens.
   - Your champion should **not** walk to where you clicked.
   - Your keyboard should still control the game (try your abilities or camera keys).
5. **Release Tab**: the panel and card hide.
6. **Alt-Tab** out of the game and back in, then hold Tab again: the panel still shows on top of the game.
7. Press **F1**: the panel pins open without Tab; press F1 again to unpin.
   **Known clash:** F1 also moves League's camera to your champion. Please tell us how annoying
   that is (not at all / a bit / very).

**(d) Builds link test**
1. Press Ctrl+Shift+3 (Champion select).
2. Open the **Your team** tab and click **Garen** (first in the list, marked **You** with a gold border).
3. Click **Open builds on u.gg**: your normal web browser opens u.gg's Garen build page.
4. Repeat in Loading screen (Ctrl+Shift+4).
5. In game (Ctrl+Shift+5, hold Tab), your own card should **not** have the button.

**(e) Panel position test**
1. In game (Practice Tool), press **F1** to pin the panel open.
2. Does the panel overlap your **minimap**? (Tell us your minimap size: League Settings →
   Interface → Minimap Scale.)
3. Drag the small bar at the top of the panel up and down. The panel follows your mouse and
   stays on the right edge.
4. Quit from the tray and start the exe again: the panel comes back where you left it.
5. Double-click the bar: the panel goes back to its default spot.

**(f) Anything that looks wrong**
Take a screenshot (Win+Shift+S) and send it with a short note: text cut off, panel in the wrong
place, blurry, flickering, panel not on top, a key that stopped working, anything.

If the tray menu shows **⚠ Keyboard listener failed**, Tab and F1 won't work; please report that.
If Tab and F1 work on the desktop but not inside League, tell us that too.

## 5. What to send back

- Your checklist results (a)–(f), with screenshots
- The build version from the tray menu (e.g. 0.1.0)
- **Windows version**: press Win+R, type `winver`, press Enter (e.g. "Windows 11, Version 24H2")
- **Display resolution** and **scaling %**: Settings → System → Display
  (e.g. "1920 × 1080, 125%"). If you have more than one monitor, list each one and say which is main.
- League's window mode (Borderless or Windowed)
