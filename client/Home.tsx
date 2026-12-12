import { useState, useMemo } from 'react'
import {
  ArrowRight,
  RadioTower,
  Compass,
  Copy,
  Plus,
  Check,
  RotateCcw,
  LogIn,
  Anchor,
  Wind,
} from 'lucide-react'
import { Dialog, Mark } from './Brand'
import { Relief, position } from './Map'
import { invite, time, type Session } from './session'
import { color, duration, travel } from '../shared/rules'
import type { Waiting } from '../shared/types'

const coast = [
  { x: 52, y: 24, name: 'Greywater', team: 1 },
  { x: 72, y: 16, name: 'Northlight', team: -1 },
  { x: 92, y: 31, name: 'Sable', team: 2 },
  { x: 62, y: 51, name: 'Westhaven', team: 0 },
  { x: 79, y: 45, name: 'Skyspire', team: 0 },
  { x: 49, y: 74, name: 'Briar', team: -1 },
  { x: 72, y: 81, name: 'Saltmarsh', team: 0 },
  { x: 92, y: 68, name: 'Eastwatch', team: 2 },
]
const routes = [
  [0, 1],
  [0, 3],
  [1, 4],
  [1, 2],
  [2, 4],
  [2, 7],
  [3, 4],
  [3, 5],
  [3, 6],
  [4, 6],
  [4, 7],
  [5, 6],
  [6, 7],
]
function Cover() {
  const [focus, setFocus] = useState(3)
  return (
    <div className="cover">
      <Relief points={coast} cover />
      <svg className="routes" viewBox="0 0 100 100" preserveAspectRatio="none">
        {routes.map(([a, b]) => (
          <line
            key={a + '-' + b}
            className={focus === a || focus === b ? 'available' : ''}
            x1={coast[a].x}
            y1={coast[a].y}
            x2={coast[b].x}
            y2={coast[b].y}
          />
        ))}
      </svg>
      {coast.map((p, i) => (
        <button
          key={i}
          style={position(p, p.team)}
          className="station"
          aria-pressed={focus === i}
          onClick={() => setFocus(i)}
        >
          <span>
            {i === 3 || i === 0 || i === 7 ? <Anchor /> : i === 5 || i === 2 ? <Wind /> : <RadioTower />}
          </span>
          <small>{p.name}</small>
        </button>
      ))}
    </div>
  )
}
type Mode = 'Host game' | 'Join game' | 'Solo practice'
function Setup({ session, mode, close }: { session: Session; mode: Mode; close: () => void }) {
  const practice = mode === 'Solo practice'
  const join = mode === 'Join game'
  const [length, setLength] = useState(practice ? '10' : '60')
  const [unit, setUnit] = useState(1)
  const minutes = Number(length) * unit
  return (
    <Dialog title={mode} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const name = String(data.get('captain')).trim()
          localStorage.captain = name
          if (join)
            void session.request('join', { name, code: String(data.get('code')).trim().toUpperCase() })
          else void session.request('create', { name, minutes, practice })
        }}
      >
        <label>
          Captain name
          <input
            name="captain"
            placeholder="Your name"
            required
            maxLength={16}
            defaultValue={localStorage.captain || (practice ? 'Captain' : '')}
          />
        </label>
        {join ? (
          <label>
            Room code
            <input name="code" required maxLength={6} placeholder="6 characters" defaultValue={invite} />
          </label>
        ) : (
          <>
            <label>
              Match length
              <span className="row">
                <input
                  aria-label="Duration"
                  type="number"
                  value={length}
                  min={1}
                  required
                  onChange={(e) => setLength(e.target.value)}
                />
                <select
                  aria-label="Time unit"
                  value={unit}
                  onChange={(e) => setUnit(Number(e.target.value))}
                >
                  <option value="1">Minutes</option>
                  <option value="60">Hours</option>
                  <option value="1440">Days</option>
                </select>
              </span>
            </label>
            <p>
              {practice ? '3 bots' : '2+ captains'} · 12 bells ·{' '}
              {time((minutes * 60000 * travel) / duration)} per flight
            </p>
          </>
        )}
        {session.error && <p role="alert">{session.error}</p>}
        <button className="primary" disabled={session.busy}>
          {join ? 'Join room' : practice ? 'Start practice' : 'Create room'}
          <ArrowRight />
        </button>
      </form>
    </Dialog>
  )
}
export function Home({ session }: { session: Session }) {
  const recent = session.recent
  const [mode, setMode] = useState<Mode | null>(invite ? 'Join game' : null)
  const cover = useMemo(() => <Cover />, [])
  function open(next: Mode | null) {
    session.setError('')
    setMode(next)
  }
  return (
    <main className="home">
      {cover}
      <section className="intro">
        <div className="kicker">
          <i /> Real-time strategy
        </div>
        <h1>
          <Mark />
          Outpost
        </h1>
        <p>Claim the islands. Hold your supply lines.</p>
        <div className="choices">
          {session.loading ? (
            <p>Connecting…</p>
          ) : (
            <>
              {recent && (
                <button className="resume" onClick={session.resume}>
                  <RotateCcw />
                  Resume {recent.code}
                  <ArrowRight />
                </button>
              )}
              <button className="primary" onClick={() => open('Host game')}>
                <Plus />
                Host game
                <ArrowRight />
              </button>
              <button onClick={() => open('Join game')}>
                <LogIn />
                Join game
                <ArrowRight />
              </button>
              <button onClick={() => open('Solo practice')}>
                <Compass />
                Solo practice
                <ArrowRight />
              </button>
            </>
          )}
        </div>
        {!mode && session.error && <p role="alert">{session.error}</p>}
      </section>
      {mode && !session.loading && <Setup session={session} mode={mode} close={() => open(null)} />}
    </main>
  )
}
export function Lobby({ session, state }: { session: Session; state: Waiting }) {
  const [bots, setBots] = useState(false)
  const [copied, setCopied] = useState(false)
  return (
    <main className="home">
      <Cover />
      <Dialog title="Ready room">
        <div className="stack">
          <p>Share this code with your crew</p>
          <div className="row spread">
            <strong className="code">{state.code}</strong>
            <button
              onClick={async () => {
                const link = location.origin + '/#' + state.code
                try {
                  await navigator.clipboard.writeText(link)
                  setCopied(true)
                } catch {
                  window.prompt('Copy invite link', link)
                }
              }}
            >
              {copied ? <Check /> : <Copy />}
              {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>
          <p>
            {state.minutes} min · 12 bells · {state.players.length} joined
          </p>
          <div className="roster">
            {state.players.map((p, i) => (
              <div key={p.name} style={{ color: color(i) }}>
                {i + 1}. {p.name} {i === state.me ? '(you)' : ''}
              </div>
            ))}
          </div>
          {state.me === 0 ? (
            <>
              <label className="row">
                <input type="checkbox" checked={bots} onChange={(e) => setBots(e.target.checked)} />
                Add 3 bots
              </label>
              <button
                className="primary"
                disabled={session.busy || (!bots && state.players.length < 2)}
                onClick={() => session.request('start', { bots })}
              >
                Start game
                <ArrowRight />
              </button>
            </>
          ) : (
            <p>Waiting for the host to start…</p>
          )}
          <button disabled={session.busy} onClick={() => session.request('leave', {})}>
            Leave room
          </button>
          {session.error && <p role="alert">{session.error}</p>}
        </div>
      </Dialog>
    </main>
  )
}
