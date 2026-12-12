import type { Captain, Game, Order, View } from './shared/types.js'
import { bell, duration, chart, travel } from './shared/rules.js'

export function newGame(players: Captain[]): Game {
  const islands = chart(players.length)
  const board = islands.map(({ type }, i) => {
    const owner = i
    if (type === 'Port') return { owner, crew: 30 }
    return { owner: -1, crew: type === 'Mill' ? 6 : i === islands.length - 1 ? 14 : 9 }
  })
  return {
    islands,
    players: players.map((p) => ({ ...p, score: 0 })),
    tick: 0,
    board,
    flights: [],
    news: [],
    messages: [],
  }
}

// Only beacons with an unbroken chain back to port can ring.
export function connected(game: Game, player: number) {
  const network = new Set([player])
  for (const id of network) {
    for (const next of game.islands[id].links) {
      if (game.board[next].owner === player) network.add(next)
    }
  }
  return [...network]
}

export function launch(game: Game, player: number, { from, to, crew, gift = false }: Order) {
  const origin = game.board[from]
  if (
    game.tick + travel > duration ||
    !Number.isInteger(from) ||
    origin?.owner !== player ||
    !game.islands[from].links.includes(to) ||
    !Number.isInteger(crew) ||
    crew < 1 ||
    crew >= origin.crew
  ) {
    throw new Error('Choose a linked island and leave at least one crew behind.')
  }
  const target = game.board[to].owner
  if (game.islands[to].type === 'Port' && target !== player)
    throw new Error('Other ports are protected.')
  if (gift && (target < 0 || target === player)) throw new Error('Choose a rival island for a gift.')
  // Gifts permanently change allegiance on launch, even if the island falls.
  game.board[from].crew -= crew
  game.flights.push({
    from,
    to,
    crew,
    owner: gift ? target : player,
    sender: player,
    arrival: game.tick + travel,
  })
}

function announce(game: Game, text: string) {
  game.news.unshift({ tick: game.tick, text })
  game.news.length = Math.min(game.news.length, 40)
}

function arrive(game: Game) {
  const arrivals = new Map<number, Map<number, number>>()
  game.flights = game.flights.filter((f) => {
    if (f.arrival > game.tick) return true
    if (!arrivals.has(f.to)) {
      const { owner, crew } = game.board[f.to]
      arrivals.set(f.to, new Map([[owner, crew]]))
    }
    const teams = arrivals.get(f.to)!
    teams.set(f.owner, (teams.get(f.owner) ?? 0) + f.crew)
    return false
  })
  for (const [id, teams] of arrivals) {
    const [[leader, first], [, second] = [-1, 0]] = [...teams].sort((a, b) => b[1] - a[1])
    const owner = first === second ? -1 : leader
    if (game.board[id].owner !== owner) {
      const name = game.islands[id].name
      announce(
        game,
        owner === -1 ? name + ' fell silent.' : game.players[owner].name + ' took ' + name + '.',
      )
    }
    game.board[id] = { owner, crew: first - second }
  }
}

function visible(game: Game, player: number, id: number) {
  return (
    game.board[id].owner === player || game.islands[id].links.some((i) => game.board[i].owner === player)
  )
}

// Rotate between promising routes. Bots have the same sight and travel limits.
function playBot(game: Game, player: number) {
  const moves = []
  for (const [from, source] of game.board.entries()) {
    if (source.owner !== player || source.crew < 5) continue
    for (const to of game.islands[from].links) {
      if (game.islands[to].type === 'Port') continue
      const target = game.board[to]
      const ally = target.owner === player
      if (ally && (game.islands[from].points || target.crew > 16)) continue
      const crew = Math.ceil(source.crew * 0.65)
      if (!ally && (crew <= target.crew || game.flights.some((f) => f.owner === player && f.to === to)))
        continue
      const priority = (ally ? 0 : 20) + game.islands[to].points * 4 - target.crew + crew
      moves.push({ from, to, crew, priority })
    }
  }
  if (moves.length) {
    moves.sort((a, b) => b.priority - a.priority)
    launch(game, player, moves[(game.tick + player) % Math.min(2, moves.length)])
  }
}

export function advance(game: Game, until: number) {
  while (game.tick < Math.min(until, duration)) {
    game.tick++
    game.board.forEach((base, id) => {
      if (base.owner >= 0 && game.tick % game.islands[id].growth === 0) base.crew++
    })
    arrive(game)
    if (game.tick % bell === 0) {
      const points = game.players.map((p, i) => {
        const gain = connected(game, i).reduce((sum, id) => sum + game.islands[id].points, 0)
        p.score += gain
        return p.name + ' +' + gain
      })
      announce(game, 'Bell ' + game.tick / bell + ' · ' + points.join(' · '))
    }
    if (game.tick + travel <= duration)
      game.players.forEach((p, i) => {
        if (p.bot && game.tick % 7 === (i * 2) % 7) playBot(game, i)
      })
  }
}

export function view(game: Game, me: number): View {
  const seen = game.islands.map((_, i) => visible(game, me, i) || game.tick === duration)
  return {
    tick: game.tick,
    players: game.players,
    news: game.news,
    connected: connected(game, me),
    board: game.board.map((base, i) => (seen[i] ? base : { owner: base.owner, crew: null })),
    flights: game.flights.filter(
      (f) => f.owner === me || f.sender === me || (seen[f.from] && seen[f.to]),
    ),
    messages: game.messages.filter((m) => m.to === -1 || m.from === me || m.to === me),
  }
}
