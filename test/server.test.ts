import { requiredAt } from '../shared/requiredAt.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lobby } from '../server/lobby.js'
import { storage } from '../server/storage.js'
import { duration } from '../shared/rules.js'

function tick(state: object) {
  assert.ok('tick' in state)
  return state.tick
}

await test('one host, at least two seats, no fixed player ceiling', () => {
  const call = lobby()
  const host = call('create', { minutes: 43, name: 'Ada' }, 0)
  assert.throws(() => call('start', host, 0))
  const visitor = call('join', { code: host.code, name: 'Bo' }, 0)
  assert.throws(() => call('start', visitor, 0))
  for (let i = 2; i < 100; i++) call('join', { code: host.code, name: String(i) }, 0)
  const game = call('start', host, 0)
  assert.ok('board' in game)
  assert.equal(game.players.length, 100)
  assert.equal(game.board.length, 301)
  assert.equal(tick(call('poll', visitor, 43 * 60000)), duration)
  assert.throws(() => call('join', { code: host.code, name: 'Late' }, 0))
})

await test('custom clocks scale every rule and end exactly at the requested time', () => {
  for (const minutes of [1, 11, 60, 121, 1440, 4320]) {
    const call = lobby()
    const seat = call('create', { minutes, name: 'Ada', practice: true }, 100)
    const total = minutes * 60000
    assert.equal(tick(call('poll', seat, 100 + total / 2)), duration / 2)
    assert.equal(tick(call('poll', seat, 100 + total - 1)), duration - 1)
    assert.equal(tick(call('poll', seat, 100 + total)), duration)
  }
  for (const minutes of [-1, 0, 1.2, '7', null])
    assert.throws(() => lobby()('create', { minutes, name: 'Ada' }, 0))
})

await test('private chat is delivered only to the two participants', () => {
  const call = lobby()
  const a = call('create', { minutes: 10, name: 'A' }, 0)
  const b = call('join', { code: a.code, name: 'B' }, 0)
  const c = call('join', { code: a.code, name: 'C' }, 0)
  call('start', a, 0)
  call('chat', { ...a, to: 1, text: 'Hello' }, 0)
  const inbox = call('poll', b, 0)
  assert.ok('messages' in inbox)
  assert.equal(requiredAt(inbox.messages, 0).text, 'Hello')
  const other = call('poll', c, 0)
  assert.ok('messages' in other)
  assert.deepEqual(other.messages, [])
  assert.throws(() => call('poll', { code: a.code }, 0))
})

await test('a restart restores seats and orders and catches up to the clock', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'outpost-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const call = lobby(storage(dir))
  const a = call('create', { minutes: 60, name: 'A' }, 0)
  const b = call('join', { code: a.code, name: 'B' }, 0)
  call('start', a, 0)
  call('launch', { ...a, from: 0, to: 2, crew: 20 }, 0)
  const restored = lobby(storage(dir))
  const state = restored('poll', b, 300000)
  assert.ok('tick' in state)
  assert.equal(requiredAt(state.players, 0).score, 1)
  assert.equal(state.me, 1)
  assert.deepEqual(state, call('poll', b, 300000))
  assert.throws(() => restored('poll', b, 7200001))
  assert.deepEqual(storage(dir).load(), [])
})

await test('a failed save does not leave an unacknowledged order in memory', () => {
  let offline = false
  const call = lobby({
    load: () => [],
    remove: () => {},
    save: () => {
      if (offline) throw new Error('Disk full')
    },
  })
  const host = call('create', { name: 'A', minutes: 60, practice: true }, 0)
  offline = true
  assert.throws(() => call('launch', { ...host, from: 0, to: 4, crew: 10 }, 0), /Disk full/)
  assert.deepEqual(call('poll', host, 0), host)
})
