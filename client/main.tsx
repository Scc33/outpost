import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Home } from './home/Home'
import { Lobby } from './home/Lobby'
import { Match } from './match/Match'
import { Tools, Guide, chime } from './ui/Brand'
import { useRoom } from './session'
import './style.css'

function App() {
  const session = useRoom()
  const state = session.snapshot
  const [help, setHelp] = useState(false)
  const [sound, setSound] = useState(localStorage.getItem('sound') !== 'off')
  function toggle() {
    localStorage.setItem('sound', sound ? 'off' : 'on')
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
  if (e.target instanceof Element && e.target.closest('button:not(.icon)')) chime()
})
const root = document.getElementById('root')
if (!root) throw new Error('Missing app root')
createRoot(root).render(<App />)
