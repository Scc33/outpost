export interface Point {
  x: number
  y: number
}
export interface Camera extends Point {
  zoom: number
}
export interface Size {
  width: number
  height: number
}
export const overview: Camera = { x: 50, y: 50, zoom: 1 }
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

// Coordinates in world units (0–100), with a small margin for labels at the edge.
export function frame(center: Point, zoom: number): Camera {
  const edge = Math.max(0, 50 / zoom - 6)
  return { x: clamp(center.x, edge, 100 - edge), y: clamp(center.y, edge, 100 - edge), zoom }
}

// Keep the world point under the cursor (or pinch midpoint) fixed as scale changes.
export function transform(
  start: Camera,
  size: Size,
  anchor: Point,
  target: Point,
  zoom: number,
): Camera {
  const axis = (a: number, b: number, span: number) =>
    100 * ((a / span - 0.5) / start.zoom - (b / span - 0.5) / zoom)
  return frame(
    {
      x: start.x + axis(anchor.x, target.x, size.width),
      y: start.y + axis(anchor.y, target.y, size.height),
    },
    zoom,
  )
}
