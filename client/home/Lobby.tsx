import { useState } from 'react'
import { ArrowRight, Copy, Check } from 'lucide-react'
import { Dialog } from '../ui/Brand'
import { Cover } from './Cover'
import type { Session } from '../session'
import { color } from '../ui/color'
import type { Waiting } from '../../shared/types'

export function Lobby({ session, state }: { session: Session; state: Waiting }) {
  const [bots, setBots] = useState(false)
  const [copied, setCopied] = useState(false)
  async function copyLink() {
    const link = location.origin + '/#' + state.code
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      window.prompt('Copy invite link', link)
    }
  }
  return (
    <main className="home">
      <Cover />
      <Dialog title="Ready room">
        <div className="stack">
          <p>Share this code with your crew</p>
          <div className="row spread">
            <strong className="code">{state.code}</strong>
            <button onClick={() => void copyLink()}>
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
                onClick={() => void session.request('start', { bots })}
              >
                Start game
                <ArrowRight />
              </button>
            </>
          ) : (
            <p>Waiting for the host to start…</p>
          )}
          <button disabled={session.busy} onClick={() => void session.request('leave', {})}>
            Leave room
          </button>
          {session.error && <p role="alert">{session.error}</p>}
        </div>
      </Dialog>
    </main>
  )
}
