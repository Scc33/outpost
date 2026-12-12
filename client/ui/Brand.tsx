import { useEffect, useRef, type ReactNode } from 'react'
import { X, Volume2, VolumeX, CircleHelp } from 'lucide-react'

export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 48 50" aria-hidden>
      <path fill="currentColor" d="M24 0 47 42 24 30 1 42z" />
      <path fill="currentColor" d="M24 36 44 46 24 43 4 46z" />
      <path fill="#101a1f" d="M24 14 31 29 24 25 17 29z" />
    </svg>
  )
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close?: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close?.()
      }}
    >
      <header>
        <h2>{title}</h2>
        {close && (
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        )}
      </header>
      {children}
    </dialog>
  )
}
export function Tools({
  help,
  sound,
  toggle,
}: {
  help: () => void
  sound: boolean
  toggle: () => void
}) {
  return (
    <div className="tools">
      <button aria-label="How to play" onClick={help}>
        <CircleHelp />
        <span>How to play</span>
      </button>
      <button className="icon" onClick={toggle} aria-label={sound ? 'Mute' : 'Enable sound'}>
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
    </div>
  )
}
let audio: AudioContext | undefined
export function chime(hz = 450) {
  if (localStorage.getItem('sound') === 'off' || typeof AudioContext === 'undefined') return
  audio ??= new AudioContext()
  const osc = audio.createOscillator(),
    gain = audio.createGain()
  osc.frequency.value = hz
  gain.gain.setValueAtTime(0.07, audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.24)
  osc.connect(gain).connect(audio.destination)
  osc.start()
  osc.stop(audio.currentTime + 0.25)
}
export function Guide({ close }: { close: () => void }) {
  return (
    <Dialog title="How to play" close={close}>
      <div className="guide">
        <h3>Hold the lights</h3>
        <p>
          Score the most stars over 12 bells. Each light connected to your port through friendly islands
          earns one star per bell. Skyspire earns two.
        </p>
        <h3>Move your crew</h3>
        <p>
          Select a friendly port, then a linked island. Or drag between them. Choose how many to send,
          check the estimate and confirm. Your port is always safe.
        </p>
        <p>
          Try sending 12 crew to a light and 8 to a mill. Mills recruit twice as fast as lights and
          connect to Skyspire.
        </p>
        <h3>Read the chart</h3>
        <p>
          Select a distant island to plan a route. A question mark means crew numbers are hidden. You see
          nearby islands and flights between visible endpoints. An unseen flight can change the result.
        </p>
        <p>
          Simultaneous arrivals combine by team. The largest team keeps its lead over second place. Ties
          leave an island neutral. Gifts join the recipient at departure.
        </p>
        <h3>Map controls</h3>
        <p>
          Drag the water or use arrow keys to pan. Scroll, pinch or use + / − to zoom. Press F to fit, H
          to return home and Escape to cancel an order.
        </p>
      </div>
    </Dialog>
  )
}
