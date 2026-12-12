import { requiredAt } from '../../shared/requiredAt'
import { useState, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { LogOut, Clock3, Bell, Send, X, ArrowRight } from 'lucide-react'
import type { Playing } from '../../shared/types'
import { bell, chart, duration } from '../../shared/rules'
import { frame, overview } from '../map/camera'
import { MapBoard } from '../map/MapBoard'
import { Feed } from './Feed'
import { RoutePanel } from './RoutePanel'
import { routeTo } from '../../shared/routes'
import { Orders } from './Orders'
import { chime, Dialog, Mark } from '../ui/Brand'
import { time, exit, type Session } from '../session'

export function Match({
  session,
  state,
  tools,
}: {
  session: Session
  state: Playing
  tools: ReactNode
}) {
  const { players, me, board } = state
  const islands = useMemo(() => chart(players.length), [players.length])
  const [selection, setSelection] = useState<{ from: number; to: number | null }>({ from: me, to: null })
  const { from, to } = board[selection.from]?.owner === me ? selection : { from: me, to: null }
  const [goal, setGoal] = useState<number | null>(null)
  const path = useMemo(
    () => (goal === null ? [] : routeTo(islands, board, me, from, goal)),
    [islands, board, me, from, goal],
  )
  const [leaving, setLeaving] = useState(false)
  const [camera, setCamera] = useState(() =>
    players.length > 7 ? frame(requiredAt(islands, me), players.length / 5) : overview,
  )
  const [now, setNow] = useState(session.sync)
  const last = useRef(state.tick)
  useEffect(() => {
    if (Math.floor(state.tick / bell) > Math.floor(last.current / bell)) chime(820)
    last.current = state.tick
  }, [state.tick])
  useEffect(() => {
    const timer = setInterval(() => setNow(performance.now()), 200)
    return () => clearInterval(timer)
  }, [])
  const elapsed = state.elapsed + Math.max(0, now - session.sync)
  const remaining = state.ms * duration - elapsed
  const count = Math.floor(state.tick / bell)
  const next = (count + 1) * bell * state.ms - elapsed
  const { setError } = session
  const active = state.flights.filter((f) => f.sender === me || requiredAt(board, f.to).owner === me)
  const practice = players.filter((p) => !p.bot).length === 1
  function select(id: number) {
    setGoal(null)
    setSelection({ from: id, to: null })
    setError('')
  }
  function focus(id: number) {
    setCamera(frame(requiredAt(islands, id), Math.max(camera.zoom, 1.7, players.length / 5)))
  }
  function home() {
    select(me)
    focus(me)
  }
  function route(origin: number, id: number) {
    if (
      !requiredAt(islands, origin).links.includes(id) ||
      (requiredAt(islands, id).type === 'Port' && id !== me)
    ) {
      select(origin)
      setGoal(id)
      return
    }
    setError('')
    setGoal(null)
    setSelection({ from: origin, to: id })
  }
  function fromList(id: number) {
    choose(id)
    const island = requiredAt(islands, id)
    if (Math.max(Math.abs(island.x - camera.x), Math.abs(island.y - camera.y)) * camera.zoom > 44)
      focus(id)
  }
  function choose(id: number) {
    if (
      id === from ||
      (requiredAt(board, id).owner === me &&
        (id === to || !requiredAt(islands, from).links.includes(id)))
    )
      select(id)
    else route(from, id)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) select(from)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  return (
    <main className="match">
      <header className="bar">
        <button className="logo" onClick={() => setLeaving(true)} aria-label="Main menu">
          <Mark />
          <span>Outpost</span>
        </button>
        <span className="mode">{practice ? 'Practice' : state.code}</span>
        <div className="clock">
          <Clock3 />
          {time(remaining)}
          <span>
            <Bell />
            {remaining <= 0 ? 'Final bell' : `Bell ${count + 1} · ${time(next)}`}
          </span>
        </div>
        {tools}
        <button className="icon" aria-label="Leave match" onClick={() => setLeaving(true)}>
          <LogOut />
        </button>
      </header>
      <div className="play">
        <MapBoard
          {...{
            islands,
            state,
            source: from,
            target: goal ?? to,
            path,
            choose,
            route,
            camera,
            setCamera,
            home,
            elapsed,
          }}
        />
        <aside>
          {session.error && (
            <button role="alert" onClick={() => setError('')}>
              {session.error}
              <X />
            </button>
          )}
          {goal !== null && state.tick < duration ? (
            <RoutePanel {...{ state, islands, goal, path, focus, route, cancel: () => select(from) }} />
          ) : (
            <Orders
              {...{
                state,
                session,
                islands,
                from,
                to,
                select: fromList,
                cancel: () => select(from),
                switchTo: select,
              }}
            />
          )}
          {active.length > 0 && (
            <div className="inflight">
              {active.map((f, i) => (
                <button key={i} onClick={() => focus(f.to)}>
                  <Send />
                  {f.crew}
                  <ArrowRight />
                  {requiredAt(islands, f.to).name}
                  <b>{time(f.arrival * state.ms - elapsed)}</b>
                </button>
              ))}
            </div>
          )}
          <Feed {...{ state, session, islands, focus }} />
          {players.length > 5 && (
            <select aria-label="Find island" value="" onChange={(e) => focus(Number(e.target.value))}>
              <option disabled value="">
                Find island…
              </option>
              {islands.map((a, i) => (
                <option key={i} value={i}>
                  {a.name}
                </option>
              ))}
            </select>
          )}
        </aside>
      </div>
      {leaving && (
        <Dialog title="Leave match?" close={() => setLeaving(false)}>
          <div className="stack">
            <p>The clock keeps running. You can resume the last room you played in this browser.</p>
            <button className="primary" onClick={exit}>
              Leave match
            </button>
          </div>
        </Dialog>
      )}
    </main>
  )
}
