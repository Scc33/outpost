import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Home, Lobby } from './Home'
import { Match } from './Match'
import { Tools, Guide, chime } from './Brand'
import { useRoom } from './session'
import './style.css'

function App() {
  const session = useRoom()
  const state = session.snapshot
  const [help, setHelp] = useState(false)
  const [sound, setSound] = useState(localStorage.sound !== 'off')
  function toggle() {
    localStorage.sound = sound ? 'off' : 'on'
    setSound(!sound)
    chime()
  }
  const tools = <Tools help={() => setHelp(true)} sound={sound} toggle={toggle} />
  return (
    <>
      {!state ? (
        <>
          <Home session={session} />
          {tools}
        </>
      ) : 'tick' in state ? (
        <Match state={state} session={session} tools={tools} />
      ) : (
        <Lobby session={session} state={state} />
      )}
      {help && <Guide close={() => setHelp(false)} />}
      {session.offline && (
        <div className="offline">
          Connection interrupted · {session.loading || state ? 'Reconnecting…' : 'Please retry'}
        </div>
      )}
    </>
  )
}
document.addEventListener('click', (e) => {
  if ((e.target as Element)?.closest('button:not(.icon)')) chime()
})
createRoot(document.getElementById('root')!).render(<App />)
