import { requiredAt } from './requiredAt.js'
import type { Base, Flight, Playing, Order } from './types.js'
import { travel } from './rules.js'

// All arrivals on one pulse resolve together, regardless of request order.
export function resolve(base: Base, arrivals: Base[]): Base {
  const teams = new Map([[base.owner, base.crew]])
  for (const { owner, crew } of arrivals) teams.set(owner, (teams.get(owner) ?? 0) + crew)
  const ranked = [...teams].sort((a, b) => b[1] - a[1])
  const [leader, first] = requiredAt(ranked, 0)
  const second = ranked[1]?.[1] ?? 0
  return { owner: first === second ? -1 : leader, crew: first - second }
}

function simulate(base: Base, tick: number, growth: number, flights: Flight[], proposed?: Base) {
  let result = { ...base }
  for (let step = tick + 1; step <= tick + travel; step++) {
    if (result.owner >= 0 && step % growth === 0) result.crew++
    const arrivals: Base[] = flights.filter((f) => f.arrival === step)
    if (step === tick + travel && proposed) arrivals.push(proposed)
    if (arrivals.length) result = resolve(result, arrivals)
  }
  return result
}

// Run only information the captain can see. Hidden flights can change the outcome.
export function forecast(
  state: Pick<Playing, 'tick' | 'me' | 'board' | 'flights'>,
  growth: number,
  order: Order,
) {
  const target = state.board[order.to]
  if (!target || target.crew === null) return null
  const { owner, crew } = target
  const inbound = state.flights.filter((f) => f.to === order.to)
  const before = simulate({ owner, crew }, state.tick, growth, inbound)
  const after = simulate({ owner, crew }, state.tick, growth, inbound, {
    owner: order.gift ? owner : state.me,
    crew: order.crew,
  })
  return { before, after }
}
