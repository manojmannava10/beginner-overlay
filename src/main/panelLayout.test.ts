import { test } from 'node:test'
import assert from 'node:assert/strict'
import { panelBounds, topRatioForY, type DisplayArea } from './panelLayout.ts'

const LAYOUT = {
  panelWidth: 112,
  cardWidth: 340,
  height: 520,
  edgeMargin: 8,
  cardMaxReach: 0.6,
  minimapMaxTop: 0.6,
  minimapGap: 8
}

// 1080p with a 40px taskbar at the bottom (Windows) or a 25px menu bar at the top (macOS).
const WIN_1080: DisplayArea = {
  bounds: { x: 0, y: 0, width: 1920, height: 1080 },
  workArea: { x: 0, y: 0, width: 1920, height: 1040 }
}
const MAC_1080: DisplayArea = {
  bounds: { x: 0, y: 0, width: 1920, height: 1080 },
  workArea: { x: 0, y: 25, width: 1920, height: 1055 }
}

test('default: docked right, bottom edge just above the largest minimap', () => {
  for (const display of [WIN_1080, MAC_1080]) {
    const b = panelBounds(display, LAYOUT, { cardOpen: false, topRatio: null })
    assert.equal(b.x + b.width, 1920 - 8, 'right edge')
    assert.equal(b.width, 112)
    assert.equal(b.height, 520)
    assert.equal(b.y + b.height, 640, 'ends at 60% of 1080 minus the gap')
    // Measured: League's largest minimap starts at ~657px on 1080p.
    assert.ok(b.y + b.height < 657)
  }
})

test('default scales with screen height (1440p)', () => {
  const display: DisplayArea = {
    bounds: { x: 0, y: 0, width: 2560, height: 1440 },
    workArea: { x: 0, y: 0, width: 2560, height: 1400 }
  }
  const b = panelBounds(display, LAYOUT, { cardOpen: false, topRatio: null })
  assert.equal(b.y + b.height, Math.round(1440 * 0.6) - 8)
})

test('default never goes above the work area on short screens', () => {
  const display: DisplayArea = {
    bounds: { x: 0, y: 0, width: 1440, height: 900 },
    workArea: { x: 0, y: 25, width: 1440, height: 875 }
  }
  const b = panelBounds(display, LAYOUT, { cardOpen: false, topRatio: null })
  assert.equal(b.y, 25 + 8)
})

test('open card widens the window leftward, never past 60% of the width', () => {
  const closed = panelBounds(WIN_1080, LAYOUT, { cardOpen: false, topRatio: null })
  const open = panelBounds(WIN_1080, LAYOUT, { cardOpen: true, topRatio: null })
  assert.equal(open.width, 112 + 340)
  assert.equal(open.x + open.width, closed.x + closed.width, 'right edge stays put')
  assert.equal(open.y, closed.y, 'opening a card never moves it vertically')

  const narrow: DisplayArea = {
    bounds: { x: 0, y: 0, width: 1000, height: 800 },
    workArea: { x: 0, y: 0, width: 1000, height: 800 }
  }
  const b = panelBounds(narrow, LAYOUT, { cardOpen: true, topRatio: null })
  assert.ok(b.x >= 600, 'card stays out of the middle')
})

test('dragged position is used, and clamped to the screen', () => {
  const top = panelBounds(WIN_1080, LAYOUT, { cardOpen: false, topRatio: 0 })
  assert.equal(top.y, 8)
  const mid = panelBounds(WIN_1080, LAYOUT, { cardOpen: false, topRatio: 0.25 })
  assert.equal(mid.y, 260)
  const tooLow = panelBounds(WIN_1080, LAYOUT, { cardOpen: false, topRatio: 0.95 })
  assert.equal(tooLow.y + tooLow.height, 1040 - 8, 'stays above the taskbar')
})

test('topRatioForY round-trips and clamps', () => {
  const ratio = topRatioForY(WIN_1080, LAYOUT, 300)
  assert.equal(panelBounds(WIN_1080, LAYOUT, { cardOpen: false, topRatio: ratio }).y, 300)
  assert.equal(topRatioForY(WIN_1080, LAYOUT, -500), 8 / 1040)
  assert.equal(topRatioForY(WIN_1080, LAYOUT, 5000), (1040 - 520 - 8) / 1040)
})

test('works on a display that is not at the origin', () => {
  const display: DisplayArea = {
    bounds: { x: 1920, y: -200, width: 1920, height: 1080 },
    workArea: { x: 1920, y: -200, width: 1920, height: 1040 }
  }
  const b = panelBounds(display, LAYOUT, { cardOpen: false, topRatio: null })
  assert.equal(b.x + b.width, 1920 + 1920 - 8)
  assert.equal(b.y + b.height, -200 + 648 - 8)
})
