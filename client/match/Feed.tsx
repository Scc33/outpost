import { requiredAt } from '../../shared/requiredAt'
import { useState } from 'react'
import { Star, Send } from 'lucide-react'
import type { Playing, Island } from '../../shared/types'
import { color } from '../ui/color'
import type { Session } from '../session'

export function Feed({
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
  const points = state.connected.reduce((n, i) => n + requiredAt(islands, i).points, 0)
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
                  {requiredAt(players, m.from).name}
                  {m.to >= 0 ? ' → ' + requiredAt(players, m.to).name : ''}
                </b>{' '}
                {m.text}
              </p>
            ))}
            {!messages.length && <p>No messages yet.</p>}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const form = e.currentTarget
              const data = new FormData(form)
              const text = data.get('text')
              const input = form.querySelector('input')
              if (typeof text !== 'string' || !input) return
              void session.request('chat', { to: Number(data.get('to')), text }).then((sent) => {
                if (sent) input.value = ''
              })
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
