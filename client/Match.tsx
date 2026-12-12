import { useState, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { LogOut, Clock3, Bell, Star, Send, X, ArrowRight } from 'lucide-react'
import type { Playing, Island } from '../shared/types'
import { bell, chart, color, duration } from '../shared/rules'
import { frame, overview } from '../shared/camera'
import { MapBoard } from './Map'
import { RoutePanel } from './RoutePanel'
import { routeTo } from '../shared/routes'
import { Orders } from './Orders'
import { chime, Dialog, Mark } from './Brand'
import { time, exit, type Session } from './session'

function Feed({
  state,
  session,
  islands,
  focus,
}: {
  state: Playing
  session: Session
  islands: Island[]
  focus: (i: number) => void
}) {
  const [tab, setTab] = useState('Scores')
  const [read, setRead] = useState(0)
  const { messages, players } = state
  const humans = players.filter((p) => !p.bot)
  const tabs = humans.length === 1 ? ['Scores', 'Log'] : ['Scores', 'Log', 'Chat']
  const unread = messages.length > read && tab !== 'Chat'
  const points = state.connected.reduce((n, i) => n + islands[i].points, 0)
  return (
    <section className="feed">
      <nav>
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              setTab(t)
              setRead(messages.length)
            }}
          >
            {t}
            {t === 'Chat' && unread ? ' •' : ''}
          </button>
        ))}
      </nav>
      {tab === 'Scores' ? (
        <>
          <div className="list scores">
            {players
              .map((p, i) => ({ p, i }))
              .sort((a, b) => b.p.score - a.p.score)
              .map(({ p, i }) => (
                <button key={i} onClick={() => focus(i)} title={'Find Port ' + (i + 1)}>
                  <i style={{ background: color(i) }} />
                  {p.name}
                  {i === state.me ? ' (you)' : ''}
                  <b>
                    {p.score}
                    <Star />
                  </b>
                </button>
              ))}
          </div>
          <p className="tip">
            Your next bell · +{points} {points === 1 ? 'star' : 'stars'}
          </p>
        </>
      ) : tab === 'Log' ? (
        <div className="list">
          {state.news.map((n, i) => (
            <p key={i}>{n.text}</p>
          ))}
          {!state.news.length && <p>Captures and scores will appear here.</p>}
        </div>
      ) : (
        <>
          <div className="list chat">
            {[...messages].reverse().map((m, i) => (
              <p key={i}>
                <b style={{ color: color(m.from) }}>
                  {players[m.from].name}
                  {m.to >= 0 ? ' → ' + players[m.to].name : ''}
                </b>{' '}
                {m.text}
              </p>
            ))}
            {!messages.length && <p>No messages yet.</p>}
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const form = e.currentTarget
              const data = new FormData(form)
              if (
                await session.request('chat', {
                  to: Number(data.get('to')),
                  text: String(data.get('text')),
                })
              )
                form.querySelector('input')!.value = ''
            }}
          >
            <select name="to" aria-label="Recipient">
              <option value="-1">Everyone</option>
              {players.map((p, i) =>
                p.bot || i === state.me ? null : (
                  <option key={i} value={i}>
                    Private · {p.name}
                  </option>
                ),
              )}
            </select>
            <div className="row">
              <input
                name="text"
                placeholder="Message"
                required
                maxLength={200}
                disabled={session.busy}
              />
              <button aria-label="Send message" className="primary">
                <Send />
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  )
}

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
  const { from, to } = board[selection.from].owner === me ? selection : { from: me, to: null }
  const [goal, setGoal] = useState<number | null>(null)
  const path = useMemo(
    () => (goal === null ? [] : routeTo(islands, board, me, from, goal)),
    [islands, board, me, from, goal],
  )
  const [leaving, setLeaving] = useState(false)
  const [camera, setCamera] = useState(() =>
    players.length > 7 ? frame(islands[me], players.length / 5) : overview,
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
  const active = state.flights.filter((f) => f.sender === me || board[f.to].owner === me)
  const practice = players.filter((p) => !p.bot).length === 1
  function select(id: number) {
    setGoal(null)
    setSelection({ from: id, to: null })
    setError('')
  }
  function focus(id: number) {
    setCamera(frame(islands[id], Math.max(camera.zoom, 1.7, players.length / 5)))
  }
  function home() {
    select(me)
    focus(me)
  }
  function route(origin: number, id: number) {
    if (!islands[origin].links.includes(id) || (islands[id].type === 'Port' && id !== me)) {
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
    const island = islands[id]
    if (Math.max(Math.abs(island.x - camera.x), Math.abs(island.y - camera.y)) * camera.zoom > 44)
      focus(id)
  }
  function choose(id: number) {
    if (id === from || (board[id].owner === me && (id === to || !islands[from].links.includes(id))))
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
          {!!active.length && (
            <div className="inflight">
              {active.map((f, i) => (
                <button key={i} onClick={() => focus(f.to)}>
                  <Send />
                  {f.crew}
                  <ArrowRight />
                  {islands[f.to].name}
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
