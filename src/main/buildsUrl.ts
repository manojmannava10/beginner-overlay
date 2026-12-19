/**
 * Builds link for the player's own champion. We only LINK to u.gg; we never fetch,
 * scrape, or show its data in the app (see COMPLIANCE.md).
 *
 * u.gg uses the lowercased Data Dragon id (LeeSin → leesin, MissFortune → missfortune).
 * Exceptions where u.gg's slug differs from the Data Dragon id go here.
 */
const UGG_SLUG_OVERRIDES: Record<string, string> = {
  MonkeyKing: 'wukong'
}

export function buildsUrl(championId: string): string {
  const slug = UGG_SLUG_OVERRIDES[championId] ?? championId.toLowerCase()
  return `https://u.gg/lol/champions/${encodeURIComponent(slug)}/build`
}
