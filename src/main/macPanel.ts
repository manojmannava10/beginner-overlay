import type { BrowserWindow } from 'electron'

/**
 * macOS: stop clicks and drags on the panel from activating our app.
 *
 * Electron's `type: 'panel'` sets the non-activating panel style, but AppKit still activates
 * the app when the window is clicked (the style only takes full effect when set at creation,
 * which Electron doesn't do). Activating our app takes focus from the game, and a borderless
 * League window then drops out of view. `_setPreventsActivation:` is the NSWindow switch that
 * style is supposed to flip. It's private API, so we check it exists and skip it if not.
 *
 * We reach it through the Objective-C runtime with koffi (prebuilt N-API binaries, nothing to
 * compile). It's only loaded on macOS.
 *
 * Returns true if it worked. If it didn't, the panel still works but clicking it may take
 * focus from the game.
 */
export function preventAppActivation(win: BrowserWindow): boolean {
  if (process.platform !== 'darwin') return false
  try {
    const koffi = require('koffi') as typeof import('koffi')
    const objc = koffi.load('/usr/lib/libobjc.A.dylib')
    const sel = objc.func('void *sel_registerName(const char *name)')
    const sendPtr = objc.func('objc_msgSend', 'void *', ['void *', 'void *'])
    const respondsTo = objc.func('objc_msgSend', 'bool', ['void *', 'void *', 'void *'])
    const sendBool = objc.func('objc_msgSend', 'void', ['void *', 'void *', 'bool'])

    // getNativeWindowHandle() is the window's NSView*; ask it for its NSWindow.
    const view = koffi.decode(win.getNativeWindowHandle(), 'void *')
    const nsWindow = view ? sendPtr(view, sel('window')) : null
    if (!nsWindow) return false
    const preventsActivation = sel('_setPreventsActivation:')
    if (!respondsTo(nsWindow, sel('respondsToSelector:'), preventsActivation)) return false
    sendBool(nsWindow, preventsActivation, true)
    return true
  } catch (error) {
    console.error('[panel] Could not make the panel non-activating:', error)
    return false
  }
}
