import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createChampionLookup,
  isSupportedGameMode,
  mapGameflowPhase,
  parseClientCommandLine,
  parseInstallPath,
  parseLockfile,
  rosterFromChampSelect,
  rosterFromGameflowSession,
  rosterFromLivePlayers,
  sameRoster
} from './parse.ts'

const lookup = createChampionLookup([
  { id: 'Annie', key: 1, name: 'Annie' },
  { id: 'Chogath', key: 31, name: "Cho'Gath" },
  { id: 'Garen', key: 86, name: 'Garen' },
  { id: 'Hecarim', key: 120, name: 'Hecarim' },
  { id: 'Jinx', key: 222, name: 'Jinx' },
  { id: 'MonkeyKing', key: 62, name: 'Wukong' },
  { id: 'Nunu', key: 20, name: 'Nunu & Willump' },
  { id: 'Seraphine', key: 147, name: 'Seraphine' },
  { id: 'Caitlyn', key: 51, name: 'Caitlyn' }
])

test('champion lookup: numeric keys, display names, and internal names', () => {
  assert.equal(lookup.byKey(86), 'Garen')
  assert.equal(lookup.byKey(0), null)
  assert.equal(lookup.byKey('86'), null)
  assert.equal(lookup.byName("Cho'Gath"), 'Chogath')
  assert.equal(lookup.byName('Nunu & Willump'), 'Nunu')
  assert.equal(lookup.byName('Wukong'), 'MonkeyKing')
  assert.equal(lookup.byName('game_character_displayname_MonkeyKing'), 'MonkeyKing')
  assert.equal(lookup.byName('Character_Seraphine_Name'), 'Seraphine')
  assert.equal(lookup.byName('Not A Champion'), null)
})

test('gameflow phases map to overlay phases', () => {
  assert.equal(mapGameflowPhase('ChampSelect'), 'champSelect')
  assert.equal(mapGameflowPhase('GameStart'), 'game')
  assert.equal(mapGameflowPhase('InProgress'), 'game')
  assert.equal(mapGameflowPhase('Reconnect'), 'game')
  assert.equal(mapGameflowPhase('EndOfGame'), 'postGame')
  for (const p of ['Lobby', 'Matchmaking', 'ReadyCheck']) assert.equal(mapGameflowPhase(p), 'lobby')
  for (const p of ['None', 'TerminatedInError', undefined, 42]) {
    assert.equal(mapGameflowPhase(p), 'none')
  }
})

test('unsupported modes: TFT, Arena, Swarm, Brawl', () => {
  for (const mode of ['TFT', 'CHERRY', 'STRAWBERRY', 'BRAWL']) assert.equal(isSupportedGameMode(mode), false)
  for (const mode of ['CLASSIC', 'ARAM', 'SWIFTPLAY', 'PRACTICETOOL', undefined]) assert.equal(isSupportedGameMode(mode), true)
})

test('champ select: you, ally picks and hovers, enemy locked picks only', () => {
  const session = {
    localPlayerCellId: 2,
    myTeam: [
      { cellId: 3, championId: 0, championPickIntent: 0 },
      { cellId: 2, championId: 0, championPickIntent: 86 }, // you, hovering Garen
      { cellId: 0, championId: 1, championPickIntent: 1 },
      { cellId: 1, championId: 0, championPickIntent: 222 }
    ],
    theirTeam: [
      { cellId: 6, championId: 120, championPickIntent: 0 },
      { cellId: 5, championId: 0, championPickIntent: 0 }
    ]
  }
  assert.deepEqual(rosterFromChampSelect(session, lookup), {
    self: 'Garen',
    allies: ['Annie', 'Jinx', null],
    enemies: [null, 'Hecarim']
  })
})

test('champ select: blind pick never shows enemy picks', () => {
  const session = {
    hasSimultaneousPicks: true,
    localPlayerCellId: 0,
    myTeam: [{ cellId: 0, championId: 86, championPickIntent: 0 }],
    theirTeam: [{ cellId: 5, championId: 120, championPickIntent: 0 }]
  }
  assert.deepEqual(rosterFromChampSelect(session, lookup), { self: 'Garen', allies: [], enemies: [null] })
})

test('champ select: garbage in, empty roster out', () => {
  assert.deepEqual(rosterFromChampSelect(null, lookup), { self: null, allies: [], enemies: [] })
})

test('gameflow session: finds your team by puuid (either side)', () => {
  const session = {
    gameData: {
      teamOne: [
        { championId: 147, puuid: 'a' },
        { championId: 120, puuid: 'b' }
      ],
      teamTwo: [
        { championId: 51, puuid: 'me' },
        { championId: 222, puuid: 'c' }
      ]
    }
  }
  assert.deepEqual(rosterFromGameflowSession(session, 'me', lookup), {
    self: 'Caitlyn',
    allies: ['Jinx'],
    enemies: ['Seraphine', 'Hecarim']
  })
  assert.equal(rosterFromGameflowSession({ gameData: {} }, 'me', lookup), null)
})

test('live playerlist: teams by ORDER/CHAOS, you by Riot ID', () => {
  const players = [
    { championName: "Cho'Gath", rawChampionName: 'game_character_displayname_Chogath', team: 'ORDER', riotId: 'Ally#1' },
    { championName: 'Seraphine', rawChampionName: 'Character_Seraphine_Name', team: 'ORDER', riotId: 'Me#TAG' },
    { championName: 'Jinx', rawChampionName: 'game_character_displayname_Jinx', team: 'CHAOS', riotId: 'Foe#1' },
    { championName: 'Wukong', rawChampionName: 'game_character_displayname_MonkeyKing', team: 'CHAOS', riotId: 'Foe#2' }
  ]
  assert.deepEqual(rosterFromLivePlayers(players, 'me#tag', lookup), {
    self: 'Seraphine',
    allies: ['Chogath'],
    enemies: ['Jinx', 'MonkeyKing']
  })
  assert.equal(rosterFromLivePlayers([], 'Me#TAG', lookup), null)
})

test('sameRoster compares contents', () => {
  const r = { self: 'Garen', allies: ['Jinx', null], enemies: [] }
  assert.equal(sameRoster(r, { self: 'Garen', allies: ['Jinx', null], enemies: [] }), true)
  assert.equal(sameRoster(r, { self: 'Garen', allies: ['Jinx'], enemies: [] }), false)
  assert.equal(sameRoster(null, null), true)
  assert.equal(sameRoster(r, null), false)
})

test('lockfile and client command line give the port and password', () => {
  assert.deepEqual(parseLockfile('LeagueClient:1234:50351:s3cret-Pa55:https\n'), { port: 50351, password: 's3cret-Pa55' })
  assert.equal(parseLockfile(''), null)
  assert.equal(parseLockfile('LeagueClient:1234:notaport:x:https'), null)
  const mac =
    '/Applications/League of Legends.app/Contents/LoL/League of Legends.app/Contents/MacOS/LeagueClientUx ' +
    '--riotclient-auth-token=other --riotclient-app-port=50208 --remoting-auth-token=abc_DEF-123 --app-port=50351'
  assert.deepEqual(parseClientCommandLine(mac), { port: 50351, password: 'abc_DEF-123' })
  const win = '"C:\\Games\\League of Legends\\LeagueClientUx.exe" "--remoting-auth-token=tok" "--app-port=6000"'
  assert.deepEqual(parseClientCommandLine(win), { port: 6000, password: 'tok' })
  // Helper processes have neither flag.
  assert.equal(parseClientCommandLine('LeagueClientUx Helper --type=gpu-process'), null)
})

test("reads League's install path from the Riot Client's product settings", () => {
  const win = 'product_install_full_path: "C:/Games/Riot Games/League of Legends"\r\nproduct_install_root: "C:/Games"\r\n'
  assert.equal(parseInstallPath(win), 'C:/Games/Riot Games/League of Legends')
  const mac = 'foo: 1\nproduct_install_full_path: "/Applications/League of Legends.app"\n'
  assert.equal(parseInstallPath(mac), '/Applications/League of Legends.app')
  assert.equal(parseInstallPath('nothing here'), null)
})
