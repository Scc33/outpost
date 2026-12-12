export function color(id: number) {
  if (id < 0) return '#c8d7dc'
  return (
    ['#ffb856', '#69cef8', '#ff7975', '#77ddbb'][id] ?? 'hsl(' + ((id * 137.508) % 360) + ' 85% 73%)'
  )
}
