import { requiredAt } from '../../shared/requiredAt'
import { useState } from 'react'
import { ArrowRight, ChevronRight, ChevronLeft, Minus, Plus, Send, Users, Star } from 'lucide-react'
import { forecast } from '../../shared/arrival'
import { clamp } from '../map/camera'
import { color } from '../ui/color'
import { duration, travel } from '../../shared/rules'
import type { Playing, Island } from '../../shared/types'
import { type Session, time, exit } from '../session'
import { symbol } from '../map/Relief'

interface Props {
  state: Playing
  session: Session
  islands: Island[]
  from: number
  to: number | null
  select: (id: number) => void
  cancel: () => void
  switchTo: (id: number) => void
}
export function Orders(props: Props) {
  const { state, islands, from, to, select } = props
  if (state.tick === duration) {
    const best = Math.max(...state.players.map((p) => p.score))
    const winners = state.players.filter((p) => p.score === best)
    return (
      <section className="stack">
        <h2>{winners.length > 1 ? 'Shared victory' : 'Victory'}</h2>
        <p>
          {winners.map((p) => p.name).join(', ')} · {best} stars
        </p>
        <button className="primary" onClick={exit}>
          Main menu
        </button>
      </section>
    )
  }
  if (to !== null)
    return <Dispatch {...props} key={[from, to, requiredAt(state.board, to).owner].join('-')} to={to} />
  const origin = requiredAt(islands, from)
  const crew = requiredAt(state.board, from).crew
  return (
    <section className="origin">
      <div className="row spread">
        <h2>
          {symbol(origin.type)}
          {origin.name}
        </h2>
        <strong className="crew">
          <Users />
          {crew}
        </strong>
      </div>
      <p>
        {state.connected.includes(from) ? 'Connected' : 'Cut off'} · +1 crew every{' '}
        {time(origin.growth * state.ms)}
      </p>
      <div className="section-label">Choose destination</div>
      <div className="destinations">
        {origin.links
          .filter((i) => requiredAt(islands, i).type !== 'Port' || i === state.me)
          .map((i) => {
            const a = requiredAt(islands, i),
              base = requiredAt(state.board, i)
            return (
              <button key={i} onClick={() => select(i)}>
                <span style={{ color: color(base.owner) }}>{symbol(a.type)}</span>
                {a.name}
                {a.points > 0 && (
                  <em>
                    {a.points}
                    <Star />
                  </em>
                )}
                <b>
                  {base.crew}
                  <Users />
                </b>
                <ChevronRight />
              </button>
            )
          })}
      </div>
      <p className="tip">Or drag between linked islands on the map.</p>
    </section>
  )
}

function Dispatch({ state, session, islands, from, to, cancel, switchTo }: Props & { to: number }) {
  const target = requiredAt(state.board, to)
  const total = requiredAt(state.board, from).crew ?? 0
  const max = total - 1
  const [requested, setRequested] = useState(Math.max(1, Math.round(max / 2)))
  const [gift, setGift] = useState(false)
  const crew = clamp(requested, 1, Math.max(1, max))
  const order = { from, to, crew, gift, expectedOwner: target.owner }
  const preview = forecast(state, requiredAt(islands, to).growth, order)
  const ally = target.owner === state.me
  const tooLate = state.tick + travel > duration
  const name = (owner: number) =>
    owner < 0 ? 'Neutral' : owner === state.me ? 'You' : requiredAt(state.players, owner).name
  return (
    <section className="dispatch">
      <button className="link" onClick={cancel}>
        <ChevronLeft />
        {requiredAt(islands, from).name} · {total} available
      </button>
      <div className="row spread">
        <h2>{requiredAt(islands, to).name}</h2>
        <span className="mono">{time(travel * state.ms)} flight</span>
      </div>
      <p>
        {name(target.owner)} · {target.crew} crew
      </p>
      {ally && (
        <button className="link" onClick={() => switchTo(to)}>
          Send from here <ArrowRight />
        </button>
      )}
      {max < 1 || tooLate ? (
        <p className="tip">
          {tooLate ? 'Too late to reach the final bell.' : 'Waiting for another crew member.'}
        </p>
      ) : (
        <>
          <div className="row stepper">
            <button
              aria-label="Decrease crew"
              disabled={crew === 1}
              onClick={() => setRequested(crew - 1)}
            >
              <Minus />
            </button>
            <input
              type="range"
              aria-label="Crew to send"
              min={1}
              max={max}
              value={crew}
              onChange={(e) => setRequested(Number(e.target.value))}
            />
            <button
              aria-label="Increase crew"
              disabled={crew === max}
              onClick={() => setRequested(crew + 1)}
            >
              <Plus />
            </button>
          </div>
          <div className="row amounts">
            {[25, 50, 75, 100].map((percent) => (
              <button
                key={percent}
                onClick={() => setRequested(Math.max(1, Math.round((percent * max) / 100)))}
              >
                {percent === 100 ? 'Max' : percent + '%'}
              </button>
            ))}
          </div>
          {!ally && target.owner >= 0 && (
            <label className="row">
              <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} />
              Gift to {name(target.owner)}
            </label>
          )}
          {preview && (
            <div className="estimate">
              <div className="row spread">
                <span>Estimated control</span>
                <b style={{ color: color(preview.after.owner) }}>
                  {name(preview.after.owner)} · {preview.after.crew}
                </b>
              </div>
              <p>{total - crew} stay behind. Hidden flights may change the result.</p>
            </div>
          )}
          <button
            className="primary"
            disabled={session.busy || session.offline}
            onClick={() => {
              void session.request('launch', order).then((sent) => {
                if (sent) cancel()
              })
            }}
          >
            <Send />
            {gift ? 'Gift' : 'Send'} {crew} crew
          </button>
        </>
      )}
    </section>
  )
}
