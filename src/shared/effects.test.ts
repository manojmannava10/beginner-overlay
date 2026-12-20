import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseRichText, plainText, richTextErrors } from './effects.ts'

test('parses [[key|text]] and [[key]] markup', () => {
  assert.deepEqual(parseRichText('[[stun|Stuns]] for 1.5s, then [[slow]].'), [
    { text: 'Stuns', effect: 'stun' },
    { text: ' for 1.5s, then ' },
    { text: 'slow', effect: 'slow' },
    { text: '.' }
  ])
  assert.deepEqual(parseRichText('No effects here.'), [{ text: 'No effects here.' }])
  assert.equal(plainText('[[slow|Slows by 30%]] enemies'), 'Slows by 30% enemies')
})

test('unknown keys show as plain text and are reported', () => {
  assert.deepEqual(parseRichText('[[zap|Zaps]]'), [{ text: 'Zaps' }])
  assert.deepEqual(richTextErrors('[[zap|Zaps]]'), ['unknown effect "zap"'])
  assert.deepEqual(richTextErrors('[[stun|Stuns]'), ['broken [[effect|text]] markup'])
  assert.deepEqual(richTextErrors('[[root|Roots]] them'), [])
})
