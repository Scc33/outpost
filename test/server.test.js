import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lobby } from '../server.js'
import { storage } from '../storage.js'
import { duration } from '../public/rules.js'

test('one host, at least two seats, no fixed player ceiling', () => {
  const call = lobby()
  const host = call('create', { minutes: 43, name: 'Ada' }, 0)
  assert.throws(() => call('start', host, 0))
  const visitor = call('join', { code: host.code, name: 'Bo' }, 0)
  assert.throws(() => call('start', visitor, 0))
  for (let i = 2; i < 100; i++) call('join', { code: host.code, name: String(i) }, 0)
  const game = call('start', host, 0)
  assert.equal(game.players.length, 100)
  assert.equal(game.board.length, 301)
  assert.equal(call('poll', visitor, 43 * 60000).tick, duration)
  assert.throws(() => call('join', { code: host.code, name: 'Late' }, 0))
})

test('custom clocks scale every rule and end exactly at the requested time', () => {
  for (const minutes of [1, 11, 60, 121, 1440, 4320]) {
    const call = lobby()
    const seat = call('create', { minutes, name: 'Ada', practice: true }, 100)
    const total = minutes * 60000
    assert.equal(call('poll', seat, 100 + total / 2).tick, duration / 2)
    assert.equal(call('poll', seat, 100 + total - 1).tick, duration - 1)
    assert.equal(call('poll', seat, 100 + total).tick, duration)
  }
  for (const minutes of [-1, 0, 1.2, '7', null])
    assert.throws(() => lobby()('create', { minutes, name: 'Ada' }, 0))
})

test('private chat is delivered only to the two participants', () => {
  const call = lobby()
  const a = call('create', { minutes: 10, name: 'A' }, 0)
  const b = call('join', { code: a.code, name: 'B' }, 0)
  const c = call('join', { code: a.code, name: 'C' }, 0)
  call('start', a, 0)
  call('chat', { ...a, to: 1, text: 'Hello' }, 0)
  assert.equal(call('poll', b, 0).messages[0].text, 'Hello')
  assert.deepEqual(call('poll', c, 0).messages, [])
  assert.throws(() => call('poll', { code: a.code }, 0))
})

test('a restart restores seats and orders and catches up to the clock', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'outpost-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const call = lobby(storage(dir))
  const a = call('create', { minutes: 60, name: 'A' }, 0)
  const b = call('join', { code: a.code, name: 'B' }, 0)
  call('start', a, 0)
  call('launch', { ...a, from: 0, to: 2, crew: 20 }, 0)
  const restored = lobby(storage(dir))
  const state = restored('poll', b, 300000)
  assert.equal(state.players[0].score, 1)
  assert.equal(state.me, 1)
  assert.deepEqual(state, call('poll', b, 300000))
  assert.throws(() => restored('poll', b, 7200001))
  assert.deepEqual(storage(dir).load(), [])
})
