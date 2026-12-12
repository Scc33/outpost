import { ArrowRight, ChevronLeft } from 'lucide-react'
import { time } from './session'
import { color, travel } from '../shared/rules'
import type { Island, Playing } from '../shared/types'

interface Props {
  state: Playing
  islands: Island[]
  goal: number
  path: number[]
  cancel: () => void
  focus: (id: number) => void
  route: (from: number, to: number) => void
}

export function RoutePanel({ state, islands, goal, path, cancel, focus, route }: Props) {
  const { owner, crew } = state.board[goal]
  const place = islands[goal]
  return (
    <section className="planner">
      <button className="link" onClick={cancel}>
        <ChevronLeft />
        Back to orders
      </button>
      <h2>{place.name}</h2>
      <p>
        <b style={{ color: color(owner) }}>{state.players[owner]?.name ?? 'Neutral'}</b> ·{' '}
        {crew === null ? 'Crew hidden' : crew + ' crew'}
      </p>
      {place.type === 'Port' ? (
        <p>Ports are permanent. Choose a linked mill or light to contest this captain’s supply lines.</p>
      ) : (
        <>
          <div className="section-label">
            Shortest route · {time((path.length - 1) * travel * state.ms)}
          </div>
          <div className="destinations">
            {path.map((id, index) => (
              <button key={id} onClick={() => focus(id)}>
                <span style={{ color: color(state.board[id].owner) }}>{index + 1}</span>
                {islands[id].name}
                <b>{state.board[id].crew ?? '?'} crew</b>
              </button>
            ))}
          </div>
          {path.length >= 2 ? (
            <>
              <p className="tip">Flight time only. Secure each stop before sending the next crew.</p>
              <button className="primary" onClick={() => route(path[0], path[1])}>
                Preview first flight
                <ArrowRight />
              </button>
            </>
          ) : (
            <button onClick={cancel}>Return to orders</button>
          )}
        </>
      )}
    </section>
  )
}
