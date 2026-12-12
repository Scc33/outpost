import { useEffect, useRef, useState } from 'react'
import type { Commands, Seat, Snapshot } from '../shared/types'
import { duration } from '../shared/rules'

export function time(ms: number) {
  const s = Math.ceil(Math.max(ms, 0) / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60)
}
export function readSeat(raw: string | undefined): Seat | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw)
    if (typeof value.code === 'string' && typeof value.token === 'string')
      return { code: value.code, token: value.token }
  } catch {
    return null
  }
  return null
}
const recent = readSeat(localStorage.recent)
export const invite = /^#[a-f0-9]{6}$/i.test(location.hash) ? location.hash.slice(1).toUpperCase() : ''
const current = readSeat(sessionStorage.seat)
const initial = invite ? ([current, recent].find((s) => s?.code === invite) ?? null) : current

export function exit() {
  delete sessionStorage.seat
  history.replaceState(null, '', location.pathname)
  location.reload()
}

export function useRoom() {
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(false)
  const [seat, setSeat] = useState(initial)
  const [sync, setSync] = useState(0)
  const finished = snapshot && 'tick' in snapshot && snapshot.tick === duration
  const pending = useRef<AbortController | null>(null)
  const sending = useRef(false)
  function forget() {
    if (readSeat(localStorage.recent)?.token === seat?.token) delete localStorage.recent
    delete sessionStorage.seat
  }
  async function request<K extends keyof Commands>(action: K, data: Commands[K]) {
    const poll = action === 'poll'
    if (sending.current || (poll && pending.current)) return false
    if (!poll) {
      sending.current = true
      setBusy(true)
      setError('')
      pending.current?.abort()
    }
    const controller = new AbortController()
    pending.current = controller
    const timeout = window.setTimeout(() => controller.abort('timeout'), 8000)
    try {
      const response = await fetch('/api/' + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...seat, ...data }),
        signal: controller.signal,
      })
      const result = await response.json()
      if (pending.current !== controller) return false
      if (!response.ok) {
        setError(result.error)
        if (poll && response.status === 400) {
          setOffline(false)
          forget()
          setSeat(null)
          setSnapshot(undefined)
        }
        return false
      }
      if (action === 'leave') {
        forget()
        exit()
        return true
      }
      const next: Snapshot = result
      setOffline(false)
      if (!seat || seat.token !== next.token) setSeat({ code: next.code, token: next.token })
      if (!snapshot || !poll) {
        sessionStorage.seat = JSON.stringify({ code: next.code, token: next.token })
        localStorage.recent = sessionStorage.seat
        history.replaceState(null, '', location.pathname)
      }
      if ('tick' in next && next.tick === duration) forget()
      setSync(performance.now())
      setSnapshot(next)
      return true
    } catch {
      if (pending.current === controller) {
        setOffline(true)
        if (!poll) setError('No confirmation received. Check the map before retrying.')
      }
      return false
    } finally {
      clearTimeout(timeout)
      if (pending.current === controller) pending.current = null
      if (!poll) {
        sending.current = false
        setBusy(false)
      }
    }
  }
  const poll = useRef(() => {})
  useEffect(() => {
    poll.current = () => void request('poll', {})
  })
  useEffect(() => {
    if (!seat || finished) return
    poll.current()
    const interval = setInterval(() => poll.current(), 1000)
    return () => clearInterval(interval)
  }, [seat, finished])
  return {
    snapshot,
    request,
    sync,
    error,
    setError,
    busy,
    offline,
    loading: !!seat && !snapshot,
    recent: readSeat(localStorage.recent),
    resume: () => setSeat(recent),
  }
}
export type Session = ReturnType<typeof useRoom>
