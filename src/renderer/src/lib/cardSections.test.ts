import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cardSections } from './cardSections.ts'

test('enemy card: unchanged per-phase sections', () => {
  assert.deepEqual(cardSections('enemy', 'champSelect'), ['summary', 'abilities', 'tipsAgainst'])
  assert.deepEqual(cardSections('enemy', 'loading'), ['abilities', 'summary', 'watchOutFor'])
  assert.deepEqual(cardSections('enemy', 'inGame'), ['abilities', 'tipsAgainst', 'watchOutFor'])
})

test('ally card: summary, abilities, tips with, in every phase', () => {
  for (const phase of ['champSelect', 'loading', 'inGame'] as const) {
    assert.deepEqual(cardSections('ally', phase), ['summary', 'abilities', 'tipsWith'])
  }
})

test('own card: builds link only in champ select and loading', () => {
  assert.deepEqual(cardSections('self', 'champSelect'), ['abilities', 'howToPlay', 'buildsLink'])
  assert.deepEqual(cardSections('self', 'loading'), ['abilities', 'howToPlay', 'buildsLink'])
  assert.deepEqual(cardSections('self', 'inGame'), ['abilities', 'howToPlay'])
})

test('no card outside the panel phases', () => {
  for (const kind of ['enemy', 'ally', 'self'] as const) {
    assert.equal(cardSections(kind, 'none'), undefined)
    assert.equal(cardSections(kind, 'postGame'), undefined)
  }
})
