import { requiredAt } from '../../shared/requiredAt'
import { ArrowRight, ChevronLeft } from 'lucide-react'
import { time } from '../session'
import { color } from '../ui/color'
import { travel } from '../../shared/rules'
import type { Island, Playing } from '../../shared/types'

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
  const { owner, crew } = requiredAt(state.board, goal)
  const place = requiredAt(islands, goal)
  const [origin, next] = path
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
                <span style={{ color: color(requiredAt(state.board, id).owner) }}>{index + 1}</span>
                {requiredAt(islands, id).name}
                <b>{requiredAt(state.board, id).crew ?? '?'} crew</b>
              </button>
            ))}
          </div>
          {origin !== undefined && next !== undefined ? (
            <>
              <p className="tip">Flight time only. Secure each stop before sending the next crew.</p>
              <button className="primary" onClick={() => route(origin, next)}>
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
