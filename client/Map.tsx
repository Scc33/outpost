import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  memo,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react'
import {
  Plus,
  Minus,
  Scan,
  LocateFixed,
  Anchor,
  Wind,
  RadioTower,
  Star,
  Navigation2,
} from 'lucide-react'
import { overview, frame, transform, clamp, type Point, type Camera } from '../shared/camera'
import { color, travel } from '../shared/rules'
import type { Island, Playing } from '../shared/types'
import { terrain } from './terrain'

export function symbol(type: Island['type']) {
  return type === 'Port' ? <Anchor /> : type === 'Mill' ? <Wind /> : <RadioTower />
}
export const position = (p: Point, team = -1) =>
  ({ left: p.x + '%', top: p.y + '%', '--team': color(team) }) as CSSProperties
export const Relief = memo(function Relief({
  points,
  cover = false,
}: {
  points: Point[]
  cover?: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    terrain(canvas.current!, points, cover)
  }, [points, cover])
  return (
    <>
      <canvas className="terrain" ref={canvas} />
      <div className="grid" />
    </>
  )
})

interface MapProps {
  islands: Island[]
  state: Playing
  source: number
  target: number | null
  path: number[]
  choose: (id: number) => void
  route: (from: number, to: number) => void
  camera: Camera
  setCamera: (c: Camera) => void
  home: () => void
  elapsed: number
}
export function MapBoard(props: MapProps) {
  const { islands, state, source, target, choose, route, camera, setCamera, home, elapsed } = props
  const map = useRef<HTMLDivElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const [hover, setHover] = useState<number>()
  const [drag, setDrag] = useState<{ from: number; end: Point }>()
  const gesture = useRef<{ start: Point; from: number | null; moving: boolean } | null>(null)
  const [size, setSize] = useState({ width: 1, height: 1 })
  const max = Math.max(3, (islands.length / 3) * 0.5)
  const compact = Math.min(size.width, size.height) * camera.zoom < islands.length * 23
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height }),
    )
    observer.observe(map.current!)
    return () => observer.disconnect()
  }, [])
  function zoom(factor: number, at = { x: size.width / 2, y: size.height / 2 }) {
    setCamera(transform(camera, size, at, at, clamp(camera.zoom * factor, 1, max)))
  }
  useEffect(() => {
    const el = map.current!
    function wheel(e: WheelEvent) {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      zoom(Math.exp(-clamp(e.deltaY, -100, 100) * 0.0025), {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      })
    }
    function key(e: KeyboardEvent) {
      if (
        document.querySelector('dialog[open]') ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target as Element)?.matches('input,textarea,select')
      )
        return
      const step = 9 / camera.zoom
      switch (e.key.toLowerCase()) {
        case 'h':
          home()
          break
        case 'f':
          setCamera(overview)
          break
        case '+':
        case '=':
          zoom(1.3)
          break
        case '-':
          zoom(1 / 1.3)
          break
        case 'arrowup':
          setCamera(frame({ ...camera, y: camera.y - step }, camera.zoom))
          break
        case 'arrowdown':
          setCamera(frame({ ...camera, y: camera.y + step }, camera.zoom))
          break
        case 'arrowleft':
          setCamera(frame({ ...camera, x: camera.x - step }, camera.zoom))
          break
        case 'arrowright':
          setCamera(frame({ ...camera, x: camera.x + step }, camera.zoom))
          break
        default:
          return
      }
      e.preventDefault()
    }
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  })
  function point(e: PointerEvent) {
    const r = map.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  function hit(x: number, y: number) {
    const id = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-base]')?.dataset.base
    return id === undefined ? null : Number(id)
  }
  function down(e: PointerEvent) {
    if (e.button !== 0) return
    const p = point(e)
    pointers.current.set(e.pointerId, p)
    map.current!.setPointerCapture(e.pointerId)
    if (pointers.current.size > 1) {
      gesture.current = null
      setDrag(undefined)
      return
    }
    gesture.current = { start: p, from: hit(e.clientX, e.clientY), moving: false }
  }
  function move(e: PointerEvent) {
    const touches = pointers.current
    const prev = touches.get(e.pointerId)
    if (!prev) return
    const p = point(e)
    const other = [...touches.values()].find((q) => q !== prev)
    touches.set(e.pointerId, p)
    const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
    if (other) {
      const middle = (a: Point) => ({ x: (a.x + other.x) / 2, y: (a.y + other.y) / 2 })
      const ratio = distance(other, p) / Math.max(1, distance(other, prev))
      setCamera(transform(camera, size, middle(prev), middle(p), clamp(camera.zoom * ratio, 1, max)))
      return
    }
    const g = gesture.current
    if (!g || (!g.moving && distance(g.start, p) < 6)) return
    g.moving = true
    if (g.from !== null && state.board[g.from].owner === state.me) {
      setHover(hit(e.clientX, e.clientY) ?? undefined)
      setDrag({
        from: g.from,
        end: {
          x: camera.x + ((p.x / size.width - 0.5) * 100) / camera.zoom,
          y: camera.y + ((p.y / size.height - 0.5) * 100) / camera.zoom,
        },
      })
    } else setCamera(transform(camera, size, prev, p, camera.zoom))
  }
  function end(e: PointerEvent) {
    pointers.current.delete(e.pointerId)
    const g = gesture.current
    gesture.current = null
    setDrag(undefined)
    setHover(undefined)
    if (e.type !== 'pointerup' || !g) return
    const id = hit(e.clientX, e.clientY)
    if (!g.moving && id !== null) {
      if (compact) setCamera(frame(islands[id], Math.min(max, camera.zoom * 2)))
      choose(id)
    } else if (
      g.moving &&
      g.from !== null &&
      id !== null &&
      id !== g.from &&
      state.board[g.from].owner === state.me
    )
      route(g.from, id)
  }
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
      const both = state.board[i].owner === state.me && state.board[j].owner === state.me
      lines.push(
        <line
          key={i + '-' + j}
          x1={a.x}
          y1={a.y}
          x2={islands[j].x}
          y2={islands[j].y}
          className={focus || planned ? 'focus' : active ? 'available' : both ? 'connected' : ''}
        />,
      )
    }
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
            {drag && (
              <line
                className="focus"
                x1={islands[drag.from].x}
                y1={islands[drag.from].y}
                x2={drag.end.x}
                y2={drag.end.y}
              />
            )}
          </svg>
          {islands.map((island, i) => {
            const { owner, crew } = state.board[i]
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
                  {!!island.points && (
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
            const a = islands[flight.from],
              b = islands[flight.to]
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
            {islands[hover].name} /{' '}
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
