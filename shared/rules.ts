import type { Island } from './types.js'
// Each match has the same 720 pulses. Only the server converts real time.
export const bell = 60
export const duration = bell * 12
export const travel = 10
export function color(id: number) {
  if (id < 0) return '#c8d7dc'
  return (
    ['#ffb856', '#69cef8', '#ff7975', '#77ddbb'][id] ?? 'hsl(' + ((id * 137.508) % 360) + ' 85% 73%)'
  )
}

// Each captain has a port, a mill and a shared border with each neighbour.
// The first n ids are ports. The spire is always last.
export function chart(n: number) {
  const islands: Island[] = []
  function island(
    name: string,
    angle: number,
    radius: number,
    type: Island['type'],
    points: number,
    growth: number,
  ) {
    const x = 50 + radius * Math.cos(angle)
    const y = 50 + radius * Math.sin(angle)
    islands.push({ name, x, y, type, points, growth, links: [] })
  }
  const step = (Math.PI * 2) / n
  for (let i = 0; i < n; i++) island('Port ' + (i + 1), step * i - Math.PI * 0.75, 41, 'Port', 0, 4)
  for (let i = 0; i < n; i++)
    island('Light ' + (i + 1), step * (i + 0.5) - Math.PI * 0.75, 41, 'Beacon', 1, 12)
  for (let i = 0; i < n; i++) island('Mill ' + (i + 1), step * i - Math.PI * 0.75, 22, 'Mill', 0, 6)
  island('Skyspire', 0, 0, 'Beacon', 2, 12)

  function link(a: number, b: number) {
    islands[a].links.push(b)
    islands[b].links.push(a)
  }
  for (let i = 0; i < n; i++) {
    link(i, 2 * n + i)
    link(2 * n + i, 3 * n)
    for (const side of [n + i, n + ((i + n - 1) % n)]) {
      link(i, side)
      link(2 * n + i, side)
    }
  }
  return islands
}
