import { islandCount } from '../shared/rules.js'
import type { Seat, Snapshot } from '../shared/types.js'

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isSeat(value: unknown): value is Seat {
  return isObject(value) && typeof value['code'] === 'string' && typeof value['token'] === 'string'
}

export function readSeat(raw: string | null): Seat | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    return isSeat(value) ? { code: value.code, token: value.token } : null
  } catch {
    return null
  }
}

export function errorMessage(value: unknown) {
  return isObject(value) && typeof value['error'] === 'string'
    ? value['error']
    : 'Invalid server response.'
}

function isList(value: unknown, check: (item: unknown) => boolean) {
  return Array.isArray(value) && value.every(check)
}

function isIndex(id: unknown, length: number) {
  return typeof id === 'number' && Number.isInteger(id) && id >= 0 && id < length
}

// Check references before rendering. A partial poll must never replace a usable snapshot.
export function isSnapshot(value: unknown): value is Snapshot {
  if (!isObject(value) || !isSeat(value)) return false
  const { players, me, minutes, ms, tick, elapsed, board, connected, flights, news, messages } = value
  const playing = 'tick' in value
  if (
    !Array.isArray(players) ||
    !isIndex(me, players.length) ||
    typeof minutes !== 'number' ||
    minutes <= 0 ||
    typeof ms !== 'number' ||
    ms <= 0
  )
    return false
  if (
    !isList(
      players,
      (p) =>
        isObject(p) &&
        typeof p['name'] === 'string' &&
        (p['bot'] === undefined || typeof p['bot'] === 'boolean') &&
        (!playing || typeof p['score'] === 'number'),
    )
  )
    return false
  if (!playing) return board === undefined && elapsed === undefined

  const player = (id: unknown) => isIndex(id, players.length)
  if (!Array.isArray(board) || board.length !== islandCount(players.length)) return false
  const island = (id: unknown) => isIndex(id, board.length)

  return (
    typeof tick === 'number' &&
    typeof elapsed === 'number' &&
    isList(
      board,
      (b) =>
        isObject(b) &&
        (b['owner'] === -1 || player(b['owner'])) &&
        (b['crew'] === null || typeof b['crew'] === 'number'),
    ) &&
    isList(connected, island) &&
    isList(
      flights,
      (f) =>
        isObject(f) &&
        island(f['from']) &&
        island(f['to']) &&
        player(f['owner']) &&
        player(f['sender']) &&
        typeof f['arrival'] === 'number' &&
        typeof f['crew'] === 'number',
    ) &&
    isList(news, (n) => isObject(n) && typeof n['tick'] === 'number' && typeof n['text'] === 'string') &&
    isList(
      messages,
      (m) =>
        isObject(m) &&
        player(m['from']) &&
        (m['to'] === -1 || player(m['to'])) &&
        typeof m['text'] === 'string',
    )
  )
}
