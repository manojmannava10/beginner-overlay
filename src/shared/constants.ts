/**
 * Working name. The final name is still an open question (see PROJECT_CONTEXT.md §7).
 * It must not use "League", "LoL", "Riot", or Riot logos.
 */
export const APP_NAME = 'Beginner Overlay'

/** Riot's required "Legal Jibber Jabber". Keep it visible in the UI. */
export const RIOT_DISCLAIMER =
  `${APP_NAME} isn't endorsed by Riot Games and doesn't reflect the views or opinions of ` +
  'Riot Games or anyone officially involved in producing or managing Riot Games properties. ' +
  'Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.'

/** Panel layout, in DIPs. Main uses these to size the window; the renderer to lay it out. */
export const LAYOUT = {
  panelWidth: 112,
  cardWidth: 340,
  height: 520,
  /** Gap between the panel and the screen edge. */
  edgeMargin: 8,
  /**
   * The card may never reach further left than this fraction of the screen width,
   * so it never covers the middle of the screen.
   */
  cardMaxReach: 0.6
} as const
