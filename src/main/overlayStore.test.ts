import { test } from 'node:test'
import assert from 'node:assert/strict'
import { OverlayStore } from './overlayStore.ts'

const ROSTER = {
  self: 'Garen',
  allies: ['Lux', 'MissFortune', 'Amumu', 'Malphite'],
  enemies: ['Ahri', 'Darius', 'Jinx', 'LeeSin', 'Leona']
}

const enemy = (championId: string) => ({ kind: 'enemy' as const, championId })
const ally = (championId: string) => ({ kind: 'ally' as const, championId })
const self = (championId: string) => ({ kind: 'self' as const, championId })

function storeIn(phase: Parameters<OverlayStore['setPhase']>[0]): OverlayStore {
  const store = new OverlayStore()
  store.setRoster(ROSTER)
  store.setPhase(phase)
  return store
}

test('none and postGame: always hidden, hotkey and Tab do nothing', () => {
  for (const phase of ['none', 'postGame'] as const) {
    const store = storeIn(phase)
    assert.equal(store.visible, false)
    store.pressHotkey()
    store.setTabHeld(true)
    assert.equal(store.visible, false)
  }
})

test('lobby, champSelect and loading: shown automatically, F1 toggles, Tab ignored', () => {
  for (const phase of ['lobby', 'champSelect', 'loading'] as const) {
    const store = storeIn(phase)
    assert.equal(store.visible, true)
    store.pressHotkey()
    assert.equal(store.visible, false)
    store.setTabHeld(true)
    assert.equal(store.visible, false)
    store.pressHotkey()
    assert.equal(store.visible, true)
  }
})

test('inGame: visible only while Tab is held', () => {
  const store = storeIn('inGame')
  assert.equal(store.visible, false)
  store.setTabHeld(true)
  assert.equal(store.visible, true)
  store.setTabHeld(false)
  assert.equal(store.visible, false)
})

test('inGame: F1 pins open without Tab, and unpins', () => {
  const store = storeIn('inGame')
  store.pressHotkey()
  assert.equal(store.visible, true)
  assert.equal(store.snapshot.pinned, true)
  store.setTabHeld(true)
  store.setTabHeld(false)
  assert.equal(store.visible, true, 'releasing Tab keeps a pinned panel open')
  store.pressHotkey()
  assert.equal(store.visible, false)
})

test('card toggles on the same portrait, switches on another, and closes', () => {
  const store = storeIn('champSelect')
  store.toggleCard(enemy('Ahri'))
  assert.deepEqual(store.snapshot.selected, enemy('Ahri'))
  store.toggleCard(enemy('Jinx'))
  assert.deepEqual(store.snapshot.selected, enemy('Jinx'))
  store.toggleCard(enemy('Jinx'))
  assert.equal(store.snapshot.selected, null)
  store.toggleCard(enemy('Leona'))
  store.closeCard()
  assert.equal(store.snapshot.selected, null)
})

test('card closes when the panel hides (Tab released, F1, phase change)', () => {
  const store = storeIn('inGame')
  store.setTabHeld(true)
  store.toggleCard(enemy('Darius'))
  store.setTabHeld(false)
  assert.equal(store.snapshot.selected, null)

  store.setTabHeld(true)
  store.pressHotkey() // pin while holding Tab
  store.toggleCard(enemy('Darius'))
  store.setTabHeld(false)
  assert.deepEqual(store.snapshot.selected, enemy('Darius'), 'pinned panel keeps its card')

  store.setPhase('postGame')
  assert.equal(store.snapshot.selected, null)
  assert.equal(store.snapshot.pinned, false)
})

test('ignores cards for hidden panels and unknown champions', () => {
  const store = storeIn('inGame')
  store.toggleCard(enemy('Ahri'))
  assert.equal(store.snapshot.selected, null)
  store.setTabHeld(true)
  store.toggleCard(enemy('Teemo'))
  assert.equal(store.snapshot.selected, null)
})

test('subscribers are notified on changes', () => {
  const store = storeIn('champSelect')
  let calls = 0
  store.subscribe(() => calls++)
  store.toggleCard(enemy('Ahri'))
  store.pressHotkey()
  assert.equal(calls, 2)
})

test('ally and self cards open, and are distinct from an enemy with the same champion', () => {
  const store = new OverlayStore()
  store.setRoster({ self: 'Ahri', allies: ['Jinx'], enemies: ['Jinx'] })
  store.setPhase('loading')
  store.toggleCard(ally('Jinx'))
  assert.deepEqual(store.snapshot.selected, ally('Jinx'))
  store.toggleCard(enemy('Jinx'))
  assert.deepEqual(store.snapshot.selected, enemy('Jinx'), 'enemy Jinx is a different card')
  store.toggleCard(self('Ahri'))
  assert.deepEqual(store.snapshot.selected, self('Ahri'))
  store.toggleCard(self('Ahri'))
  assert.equal(store.snapshot.selected, null)
})

test('cards must match the roster and the right kind', () => {
  const store = storeIn('champSelect')
  store.toggleCard(self('Lux')) // Lux is an ally, not the player
  store.toggleCard(ally('Garen')) // Garen is the player, not an ally
  store.toggleCard(enemy('Lux'))
  assert.equal(store.snapshot.selected, null)
})

test('builds link: only in champSelect and loading, while the panel is shown', () => {
  const store = new OverlayStore()
  store.setRoster(ROSTER)
  assert.equal(store.buildsChampionId, null, 'none')
  store.setPhase('champSelect')
  assert.equal(store.buildsChampionId, 'Garen')
  store.pressHotkey() // hidden by F1
  assert.equal(store.buildsChampionId, null)
  store.setPhase('loading')
  assert.equal(store.buildsChampionId, 'Garen')
  store.setPhase('inGame')
  store.pressHotkey() // pinned open
  assert.equal(store.buildsChampionId, null, 'never mid-match')
  store.setPhase('postGame')
  assert.equal(store.buildsChampionId, null)
})
