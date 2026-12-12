import { requiredAt } from '../../shared/requiredAt'
import type { ReactNode } from 'react'
import { Plus, Minus, Scan, LocateFixed, Star, Navigation2 } from 'lucide-react'
import { overview, clamp } from './camera'
import { travel } from '../../shared/rules'
import { color } from '../ui/color'
import { Relief, symbol, position } from './Relief'
import { useMapControls, type MapControls } from './useMapControls'

interface MapProps extends MapControls {
  source: number
  target: number | null
  path: number[]
  elapsed: number
}

export function MapBoard(props: MapProps) {
  const { islands, state, source, target, choose, camera, setCamera, home, elapsed } = props
  const { map, drag, hover, setHover, size, compact, zoom, down, move, end } = useMapControls(props)
  const selected = drag?.from ?? source
  const dest = drag ? hover : (target ?? hover)
  const pos = (v: number) => 50 - v * camera.zoom + '%'
  const lines: ReactNode[] = []
  for (const [i, a] of islands.entries())
    for (const j of a.links) {
      if (i > j) continue
      const active =
        (drag || !props.path.length) &&
        (selected === i || selected === j) &&
        !(a.type === 'Port' && i !== state.me)
      const focus = active && (i === dest || j === dest)
      const planned = props.path.some(
        (id, k) => (id === i && props.path[k + 1] === j) || (id === j && props.path[k + 1] === i),
      )
      const b = requiredAt(islands, j)
      const both =
        requiredAt(state.board, i).owner === state.me && requiredAt(state.board, j).owner === state.me
      lines.push(
        <line
          key={i + '-' + j}
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          className={focus || planned ? 'focus' : active ? 'available' : both ? 'connected' : ''}
        />,
      )
    }
  const dragStart = drag && requiredAt(islands, drag.from)
  const inspect = hover !== undefined ? state.board[hover] : null
  return (
    <section className="board">
      <div
        ref={map}
        className={'viewport' + (compact ? ' compact' : '')}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        aria-label="Interactive map"
      >
        <div
          className="world"
          style={{
            width: camera.zoom * 100 + '%',
            height: camera.zoom * 100 + '%',
            left: pos(camera.x),
            top: pos(camera.y),
          }}
        >
          <Relief points={islands} />
          <svg className="routes" viewBox="0 0 100 100" preserveAspectRatio="none">
            {lines}
            {drag && dragStart && (
              <line
                className="focus"
                x1={dragStart.x}
                y1={dragStart.y}
                x2={drag.end.x}
                y2={drag.end.y}
              />
            )}
          </svg>
          {islands.map((island, i) => {
            const { owner, crew } = requiredAt(state.board, i)
            const title =
              island.name +
              ' · ' +
              (state.players[owner]?.name ?? 'Neutral') +
              ' · ' +
              (crew ?? 'Unknown') +
              ' crew'
            return (
              <button
                key={i}
                data-base={i}
                aria-label={title}
                aria-pressed={i === selected || i === target}
                style={position(island, owner)}
                className={
                  'base ' +
                  island.type +
                  (selected === i ? ' source' : '') +
                  (target === i ? ' target' : '')
                }
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(undefined)}
                onClick={(e) => {
                  if (e.detail === 0) choose(i)
                }}
              >
                <span className="ring">
                  <span>{crew ?? '?'}</span>
                </span>
                <span className="base-label">
                  {symbol(island.type)}
                  {island.name}
                  {island.points > 0 && (
                    <em>
                      {island.points}
                      <Star />
                    </em>
                  )}
                </span>
              </button>
            )
          })}
          {state.flights.map((flight, i) => {
            const a = requiredAt(islands, flight.from),
              b = requiredAt(islands, flight.to)
            const t = clamp(1 - (flight.arrival - elapsed / state.ms) / travel, 0.08, 0.92)
            const angle = Math.atan2((b.y - a.y) * size.height, (b.x - a.x) * size.width)
            return (
              <span
                key={i}
                className="flight"
                style={position({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, flight.owner)}
              >
                <Navigation2 style={{ transform: `rotate(${angle + Math.PI / 2}rad)` }} />
                {flight.crew}
              </span>
            )
          })}
        </div>
      </div>
      <div className="map-readout">
        {inspect && hover !== undefined ? (
          <>
            {requiredAt(islands, hover).name} /{' '}
            <b style={{ color: color(inspect.owner) }}>
              {state.players[inspect.owner]?.name ?? 'Neutral'}
            </b>{' '}
            / {inspect.crew ?? '?'} crew
          </>
        ) : (
          'North Reach'
        )}
      </div>
      <div className="map-tools">
        <button aria-label="Zoom in" onClick={() => zoom(1.35)}>
          <Plus />
        </button>
        <button aria-label="Zoom out" onClick={() => zoom(1 / 1.35)}>
          <Minus />
        </button>
        <button aria-label="Fit map" title="Fit map (F)" onClick={() => setCamera(overview)}>
          <Scan />
        </button>
        <button aria-label="My port" title="My port (H)" onClick={home}>
          <LocateFixed />
        </button>
      </div>
    </section>
  )
}
