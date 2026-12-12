import { useState, useMemo } from 'react'
import { ArrowRight, Compass, Plus, RotateCcw, LogIn } from 'lucide-react'
import { Dialog, Mark } from '../ui/Brand'
import { Cover } from './Cover'
import { invite, time, type Session } from '../session'
import { duration, travel } from '../../shared/rules'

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
          const captain = data.get('captain')
          const code = data.get('code')
          if (typeof captain !== 'string') return
          const name = captain.trim()
          localStorage.setItem('captain', name)
          if (join) {
            if (typeof code !== 'string') return
            void session.request('join', { name, code: code.trim().toUpperCase() })
          } else void session.request('create', { name, minutes, practice })
        }}
      >
        <label>
          Captain name
          <input
            name="captain"
            placeholder="Your name"
            required
            maxLength={16}
            defaultValue={localStorage.getItem('captain') || (practice ? 'Captain' : '')}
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
