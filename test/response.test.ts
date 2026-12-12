import assert from 'node:assert/strict'
import test from 'node:test'
import { isSnapshot, readSeat } from '../client/response.js'
import { lobby } from '../server/lobby.js'

await test('saved seats keep only the room code and token', () => {
  for (const raw of [null, '{', 'null', '{}', '{"code":3,"token":"x"}']) {
    assert.equal(readSeat(raw), null)
  }
  assert.deepEqual(readSeat('{"code":"ABC123","token":"x","unrelated":true}'), {
    code: 'ABC123',
    token: 'x',
  })
})

await test('the client accepts lobby, match, launch and chat responses from the server', () => {
  const call = lobby()
  const host = call('create', { minutes: 30, name: 'A' }, 0)
  assert.ok(isSnapshot(host))
  const guest = call('join', { code: host.code, name: 'B' }, 0)
  assert.ok(isSnapshot(guest))
  assert.ok(isSnapshot(call('start', host, 0)))
  assert.ok(isSnapshot(call('launch', { ...host, from: 0, to: 2, crew: 12 }, 0)))
  assert.ok(isSnapshot(call('chat', { ...guest, to: 0, text: 'Hello' }, 0)))
  assert.ok(isSnapshot(call('poll', host, 1800000)))
})

await test('the client rejects incomplete snapshots and broken references', () => {
  const state = lobby()('create', { minutes: 10, name: 'A', practice: true }, 0)
  assert.ok('board' in state)
  for (const invalid of [
    null,
    {},
    { ...state, me: -1 },
    { ...state, board: state.board.slice(1) },
    { ...state, connected: [state.board.length] },
    { ...state, messages: [{ from: 99, to: -1, text: 'Hello' }] },
    { ...state, flights: [{ from: 0, to: -1, owner: 0, sender: 0, crew: 3, arrival: 10 }] },
  ]) {
    assert.equal(isSnapshot(invalid), false)
  }
})
