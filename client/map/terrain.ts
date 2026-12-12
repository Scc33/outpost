import type { Point } from './camera'

// A shaded relief chart drawn once per map, independent of troop and camera updates.
// The canvas includes a ten percent margin around the playable area for panning.
export function terrain(canvas: HTMLCanvasElement, islands: readonly Point[], cover: boolean) {
  const width = (canvas.width = cover ? 1920 : 1440)
  const height = (canvas.height = 1200)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const image = ctx.createImageData(width, height)
  let seed = 119
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const samples = Float32Array.from({ length: 256 * 256 }, () => random() - 0.5)
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y)
    const dx = x - i,
      dy = y - j
    const u = dx * dx * (3 - 2 * dx),
      v = dy * dy * (3 - 2 * dy)
    const a = (j & 255) * 256,
      b = ((j + 1) & 255) * 256,
      l = i & 255,
      r = (i + 1) & 255
    return (
      ((samples[a + l] ?? 0) * (1 - u) + (samples[a + r] ?? 0) * u) * (1 - v) +
      ((samples[b + l] ?? 0) * (1 - u) + (samples[b + r] ?? 0) * u) * v
    )
  }
  const heights = new Float32Array(width * height).fill(-1)
  function rise(x: number, y: number, r: number) {
    const cx = ((x + 10) * width) / 120,
      cy = ((y + 10) * height) / 120
    const rx = (r * width) / 120,
      ry = (r * height) / 120
    for (let j = Math.max(0, Math.floor(cy - 2 * ry)); j < Math.min(height, cy + 2 * ry); j++) {
      for (let i = Math.max(0, Math.floor(cx - 2 * rx)); i < Math.min(width, cx + 2 * rx); i++) {
        const k = j * width + i
        heights[k] = Math.max(
          heights[k] ?? -1,
          1 - Math.sqrt(((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2),
        )
      }
    }
  }
  const size = cover ? 8.5 : Math.min(6.5, 95 / islands.length)
  for (const { x, y } of islands) {
    rise(x, y, size * (0.77 + random() * 0.34))
    const angle = random() * Math.PI * 2
    for (let i = 0; i < 6; i++) {
      const d = (random() * 2 - 1) * size * 1.65
      rise(x + Math.cos(angle) * d, y + Math.sin(angle) * d, size * (0.25 + random() * 0.42))
    }
  }
  for (const [x, y, r] of [
    [-4, -5, 16],
    [95, -8, 12],
    [108, 82, 15],
    [104, 101, 16],
    [7, 108, 14],
    [-6, 66, 9],
    [61, 109, 8],
  ] as const)
    rise(x, y, r)
  for (let j = 0, k = 0; j < height; j++) {
    for (let i = 0; i < width; i++, k++) {
      let n = 0,
        frequency = 0.006,
        weight = 1.12
      for (let o = 0; o < 7; o++) {
        n += weight * noise(i * frequency, j * frequency)
        weight *= 0.59
        frequency *= 2.09
      }
      heights[k] = (heights[k] ?? -1) + n * 0.95
    }
  }
  for (let k = 0; k < heights.length; k++) {
    const h = heights[k] ?? -1
    const grain = random() - 0.5
    const slope =
      (heights[k - 1] ?? h) -
      (heights[k + 1] ?? h) +
      (heights[k - width] ?? h) -
      (heights[k + width] ?? h)
    let r, g, b
    if (h > 0) {
      const ridge = Math.min(1, h) * 21 + Math.max(-48, Math.min(65, slope * 390)) + grain * 23
      const coast = h < 0.042 ? 48 : 0
      r = 57 + ridge + coast
      g = 74 + ridge + coast
      b = 68 + ridge * 0.88 + coast * 0.75
    } else {
      const depth = Math.exp(h * 2.25)
      const line = Math.abs(h * 6 - Math.round(h * 6)) < 0.037
      const t = depth * 45 + (line ? 5 + depth * 12 : 0) + grain * 5
      r = 9 + t * 0.34
      g = 28 + t * 1.24
      b = 37 + t * 1.28
    }
    const idx = k * 4
    image.data[idx] = r
    image.data[idx + 1] = g
    image.data[idx + 2] = b
    image.data[idx + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
}
