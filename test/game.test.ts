import { requiredAt } from '../shared/requiredAt.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { newGame, launch, advance, connected, view } from '../server/game.js'
import { chart, duration, travel, bell } from '../shared/rules.js'

const players = [{ name: 'Ada' }, { name: 'Bo' }]
await test('a symmetric map for two through large rooms', () => {
  for (const n of [2, 3, 4, 7, 16, 33, 100, 512]) {
    const islands = chart(n)
    assert.equal(islands.length, 3 * n + 1)
    for (let i = 0; i < n; i++) {
      assert.equal(requiredAt(islands, i).type, 'Port')
      assert.equal(requiredAt(islands, i).links.length, 3)
      assert.equal(requiredAt(islands, 2 * n + i).links.length, 4)
    }
    for (const [i, island] of islands.entries()) {
      assert.equal(new Set(island.links).size, island.links.length)
      for (const j of island.links) assert.ok(requiredAt(islands, j).links.includes(i))
    }
  }
})

await test('orders require ownership, a route, integer crew and a reserve', () => {
  const game = newGame(players)
  for (const [from, to, crew] of [
    [-1, 2, 10],
    [0, 999, 10],
    [1, 2, 10],
    [0, 6, 10],
    [0, 2, 30],
    [0, 2, 0],
    [0, 2, 1.5],
    [0, 2, -1],
  ] as const) {
    assert.throws(() => launch(game, 0, { from, to, crew }))
  }
  assert.deepEqual(game, newGame(players))
  launch(game, 0, { from: 0, to: 2, crew: 15 })
  advance(game, travel - 1)
  assert.equal(requiredAt(game.board, 2).owner, -1)
  advance(game, travel)
  assert.deepEqual(requiredAt(game.board, 2), { owner: 0, crew: 6 })
  assert.throws(() => launch(game, 0, { from: 2, to: 1, crew: 2 }))
})

await test('simultaneous arrivals are independent of submission order, including ties', () => {
  function battle(order: (0 | 1)[], forces: [number, number]) {
    const game = newGame(players)
    for (const i of order) launch(game, i, { from: i, to: 2, crew: forces[i] })
    advance(game, travel)
    return requiredAt(game.board, 2)
  }
  assert.deepEqual(battle([0, 1], [15, 12]), { owner: 0, crew: 3 })
  assert.deepEqual(battle([1, 0], [15, 12]), { owner: 0, crew: 3 })
  assert.deepEqual(battle([1, 0], [15, 15]), { owner: -1, crew: 0 })
})

await test('crew gifts join the recipient and fog hides distant launches', () => {
  const game = newGame(players)
  launch(game, 0, { from: 0, to: 2, crew: 12 })
  assert.equal(view(game, 1).flights.length, 0)
  assert.equal(requiredAt(view(game, 1).board, 0).crew, null)
  advance(game, travel)
  launch(game, 1, { from: 1, to: 2, crew: 8, gift: true })
  assert.equal(requiredAt(view(game, 0).flights, 0).owner, 0)
  advance(game, 2 * travel)
  assert.deepEqual(requiredAt(game.board, 2), { owner: 0, crew: 12 })
})

await test('only connected beacons score, exactly twelve times', () => {
  const game = newGame(players)
  requiredAt(game.board, 6).owner = 0
  requiredAt(game.board, 2).owner = 0
  advance(game, bell)
  assert.equal(requiredAt(game.players, 0).score, 1)
  requiredAt(game.board, 4).owner = 0
  assert.ok(connected(game, 0).includes(6))
  advance(game, duration * 2)
  assert.equal(requiredAt(game.players, 0).score, 34)
  assert.equal(game.tick, duration)
  assert.throws(() => launch(game, 0, { from: 0, to: 2, crew: 1 }))
})

await test('bots play identically with or without regular polling', () => {
  const roster = Array.from({ length: 8 }, (_, i) => ({ name: String(i), bot: true }))
  const a = newGame(roster),
    b = newGame(roster)
  advance(a, duration)
  for (let i = 1; i <= duration; i++) advance(b, i)
  assert.deepEqual(a, b)
  assert.ok(a.players.some((p) => p.score > 0))
})
