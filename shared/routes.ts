import { requiredAt } from './requiredAt.js'
import type { Island, View } from './types.js'

// Search outward from every friendly island at once. Prefer the selected source
// on equal-length paths. Opposing ports are impassable, even as intermediate stops.
export function routeTo(
  islands: Island[],
  board: View['board'],
  me: number,
  selected: number,
  goal: number,
) {
  if (board[selected]?.owner !== me || !islands[goal]) return []
  const previous = new Map<number, number>([[selected, -1]])
  for (const [id, base] of board.entries()) {
    if (base.owner === me) previous.set(id, -1)
  }
  for (const id of previous.keys()) {
    if (id === goal) {
      const steps: number[] = []
      for (let at = goal; at !== -1; at = previous.get(at) ?? -1) steps.push(at)
      return steps.reverse()
    }
    for (const next of requiredAt(islands, id).links) {
      if (requiredAt(islands, next).type !== 'Port' && !previous.has(next)) previous.set(next, id)
    }
  }
  return []
}
