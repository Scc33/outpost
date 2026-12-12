import { requiredAt } from '../shared/requiredAt.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, launch, newGame, view } from '../server/game.js'
import { travel } from '../shared/rules.js'
import { forecast } from '../shared/arrival.js'
import { overview, transform } from '../client/map/camera.js'
import { routeTo } from '../shared/routes.js'
import { lobby } from '../server/lobby.js'

await test('the order estimate matches recruitment and reinforcements in flight', () => {
  const game = newGame([{ name: 'A' }, { name: 'B' }])
  game.board[2] = { owner: 1, crew: 9 }
  game.board[4] = { owner: 1, crew: 9 }
  advance(game, 5)
  launch(game, 1, { from: 4, to: 2, crew: 5 })
  advance(game, 9)
  const order = { from: 0, to: 2, crew: 20 }
  const preview = forecast({ ...view(game, 0), me: 0 }, requiredAt(game.islands, 2).growth, order)
  assert.deepEqual(preview?.before, { owner: 1, crew: 15 })
  launch(game, 0, order)
  advance(game, 9 + travel)
  assert.deepEqual(preview.after, requiredAt(game.board, 2))
})

await test('preview uses visible information only', () => {
  const game = newGame([{ name: 'A' }, { name: 'B' }])
  const order = { from: 0, to: 2, crew: 10 }
  launch(game, 1, { from: 1, to: 2, crew: 15 })
  const state = { ...view(game, 0), me: 0 }
  assert.deepEqual(forecast(state, 12, order)?.after, { owner: 0, crew: 1 })
  assert.equal(forecast(state, 12, { ...order, to: 6 }), null)
  assert.equal(forecast(state, 12, { ...order, to: -1 }), null)
})

await test('stale orders cannot give crew to a new owner', () => {
  const call = lobby()
  const a = call('create', { minutes: 60, name: 'A' }, 0)
  const b = call('join', { code: a.code, name: 'B' }, 0)
  call('start', a, 0)
  call('launch', { ...b, from: 1, to: 2, crew: 15 }, 0)
  assert.throws(
    () => call('launch', { ...a, from: 0, to: 2, crew: 15, expectedOwner: -1 }, 60000),
    /changed hands/,
  )
})

await test('zoom and pan preserve the cursor position in world space', () => {
  const size = { width: 1000, height: 500 }
  const anchor = { x: 750, y: 125 }
  const zoomed = transform(overview, size, anchor, anchor, 2)
  assert.deepEqual(zoomed, { x: 62.5, y: 37.5, zoom: 2 })
  const moved = transform(zoomed, size, anchor, { x: 500, y: 250 }, 2)
  assert.deepEqual(moved, { x: 75, y: 25, zoom: 2 })
  assert.deepEqual(transform(zoomed, size, anchor, anchor, 1), overview)
})

await test('planning starts at the closest friendly island and never crosses enemy ports', () => {
  const game = newGame([{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }])
  const plan = (to: number) => routeTo(game.islands, game.board, 0, 0, to)
  assert.deepEqual(plan(12), [0, 8, 12])
  assert.deepEqual(plan(1), [])
  assert.deepEqual(plan(999), [])
  assert.deepEqual(routeTo(game.islands, game.board, 0, 1, 12), [])
  assert.deepEqual(plan(9), [0, 4, 9])
  requiredAt(game.board, 8).owner = 0
  assert.deepEqual(plan(12), [8, 12])
  assert.deepEqual(plan(4), [0, 4])
})
