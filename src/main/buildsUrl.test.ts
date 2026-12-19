import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildsUrl } from './buildsUrl.ts'

test('u.gg build URLs use the lowercased Data Dragon id', () => {
  assert.equal(buildsUrl('Garen'), 'https://u.gg/lol/champions/garen/build')
  assert.equal(buildsUrl('MissFortune'), 'https://u.gg/lol/champions/missfortune/build')
  assert.equal(buildsUrl('LeeSin'), 'https://u.gg/lol/champions/leesin/build')
})

test('u.gg slug overrides', () => {
  assert.equal(buildsUrl('MonkeyKing'), 'https://u.gg/lol/champions/wukong/build')
})
