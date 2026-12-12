import { useState } from 'react'
import { RadioTower, Anchor, Wind } from 'lucide-react'
import { Relief, position } from '../map/Relief'

const coast = [
  { x: 52, y: 24, name: 'Greywater', team: 1 },
  { x: 72, y: 16, name: 'Northlight', team: -1 },
  { x: 92, y: 31, name: 'Sable', team: 2 },
  { x: 62, y: 51, name: 'Westhaven', team: 0 },
  { x: 79, y: 45, name: 'Skyspire', team: 0 },
  { x: 49, y: 74, name: 'Briar', team: -1 },
  { x: 72, y: 81, name: 'Saltmarsh', team: 0 },
  { x: 92, y: 68, name: 'Eastwatch', team: 2 },
] as const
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
] as const
export function Cover() {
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
