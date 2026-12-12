import { randomBytes, randomUUID } from 'node:crypto'
import { advance, launch, newGame, view } from './game.js'
import { duration } from '../shared/rules.js'
import type { Captain, Game, Snapshot } from '../shared/types.js'

export interface Room {
  code: string
  created: number
  minutes: number
  ms: number
  players: Captain[]
  tokens: string[]
  start?: number
  game?: Game
}
export interface Store {
  load(): [string, Room][]
  save(room: Room): void
  remove(code: string): void
}

export class CommandError extends Error {}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new CommandError(message)
}

function addCaptain(room: Room, name: unknown) {
  check(
    typeof name === 'string' && name.trim() && name.length <= 16,
    'Enter a name up to 16 characters.',
  )
  check(!room.game, 'Game already underway.')
  check(
    !room.players.some((p) => p.name.toLowerCase() === name.trim().toLowerCase()),
    'That name is taken.',
  )
  room.players.push({ name: name.trim(), bot: false })
  const token = randomUUID()
  room.tokens.push(token)
  return token
}

function start(room: Room, now: number, bots: boolean) {
  check(!room.game, 'Game already underway.')
  if (bots) {
    const count = room.players.length + 3
    for (let i = 0; room.players.length < count; i++) {
      const name = ['Piper', 'Juno', 'Atlas'][i] ?? 'Bot ' + i
      if (!room.players.some((p) => p.name.toLowerCase() === name.toLowerCase()))
        room.players.push({ name, bot: true })
    }
  }
  check(room.players.length >= 2, 'Invite another captain or add bots.')
  room.start = now
  room.game = newGame(room.players)
}

function act(game: Game, me: number, action: string, data: Record<string, unknown>) {
  if (action === 'launch') {
    const { from, to, crew, gift = false, expectedOwner } = data
    check(
      typeof from === 'number' &&
        typeof to === 'number' &&
        typeof crew === 'number' &&
        typeof gift === 'boolean',
      'Invalid order.',
    )
    check(
      expectedOwner === undefined || expectedOwner === game.board[to]?.owner,
      'The island changed hands. Review your order.',
    )
    try {
      launch(game, me, { from, to, crew, gift })
    } catch (error) {
      throw new CommandError(error instanceof Error ? error.message : 'Invalid order.')
    }
  }
  if (action === 'chat') {
    const { to, text } = data
    check(
      typeof to === 'number' &&
        Number.isInteger(to) &&
        (to === -1 || (game.players[to]?.bot === false && to !== me)),
      'Invalid recipient.',
    )
    check(typeof text === 'string' && text.trim() && text.length <= 200, 'Write up to 200 characters.')
    game.messages.push({ from: me, to, text: text.trim() })
    if (game.messages.length > 150) game.messages.shift()
  }
}

export function lobby(store?: Store) {
  const rooms = new Map(store?.load())
  function remove(code: string) {
    store?.remove(code)
    rooms.delete(code)
  }
  function dispatch(action: 'leave', payload: unknown, now: number): null
  function dispatch(action: string, payload: unknown, now: number): Snapshot
  function dispatch(action: string, payload: unknown, now: number): Snapshot | null {
    check(
      ['create', 'join', 'start', 'poll', 'leave', 'chat', 'launch'].includes(action),
      'Unknown action.',
    )
    check(payload && typeof payload === 'object', 'Invalid request.')
    const data = payload as Record<string, unknown>
    for (const [key, room] of rooms) {
      const expires = room.start === undefined ? room.created : room.start + room.minutes * 60000
      if (now > expires + 3600000) remove(key)
    }
    const { code: requestedCode, name, practice, bots } = data
    let code = typeof requestedCode === 'string' ? requestedCode : ''
    let token = data['token']
    let room: Room
    if (action === 'create') {
      check(rooms.size < 200, 'Server full. Try again later.')
      const { minutes } = data
      check(
        typeof minutes === 'number' &&
          Number.isSafeInteger(minutes) &&
          minutes >= 1 &&
          Number.isSafeInteger(minutes * 60000),
        'Choose a duration of at least one whole minute.',
      )
      do {
        code = randomBytes(3).toString('hex').toUpperCase()
      } while (rooms.has(code))
      room = { code, created: now, minutes, ms: (minutes * 60000) / duration, players: [], tokens: [] }
      token = addCaptain(room, name)
      if (practice === true) start(room, now, true)
    } else {
      check(code, 'Missing room code.')
      const current = rooms.get(code)
      check(current, 'Room not found. Check your code or host a new game.')
      // Publish commands only after the snapshot is on disk. A failed write is safe to retry.
      room = action === 'poll' ? current : structuredClone(current)
      if (action === 'join') token = addCaptain(room, name)
    }
    check(typeof token === 'string', 'Missing seat.')
    const me = room.tokens.indexOf(token)
    check(me >= 0, 'Seat unavailable. Rejoin the room.')
    if (action === 'leave') {
      check(!room.game, 'The match has started.')
      room.tokens.splice(me, 1)
      room.players.splice(me, 1)
      if (!room.players.length) {
        remove(code)
        return null
      }
    }
    if (action === 'start') {
      check(me === 0, 'Only the host can start.')
      start(room, now, bots === true)
    }
    const waiting = { code, token, me, minutes: room.minutes, ms: room.ms, players: room.players }
    let result: Snapshot = waiting
    if (room.game && room.start !== undefined) {
      const elapsed = Math.max(0, now - room.start)
      advance(room.game, Math.floor((elapsed * duration) / (room.minutes * 60000)))
      act(room.game, me, action, data)
      result = { ...waiting, ...view(room.game, me), elapsed }
    } else check(action !== 'chat' && action !== 'launch', 'Waiting for the game to start.')
    if (action !== 'poll') {
      store?.save(room)
      rooms.set(code, room)
    }
    return action === 'leave' ? null : result
  }
  return dispatch
}
