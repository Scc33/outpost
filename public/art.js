// Pixel scenery, drawn once at low resolution and scaled with nearest neighbours.
let ctx, seed
function random(n) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return Math.floor((seed / 4294967296) * n)
}
function rect(x, y, w, h, c) {
  ctx.fillStyle = c
  ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h))
}
function oval(x, y, w, h, c) {
  for (let i = -h; i <= h; i++) {
    const span = Math.round(w * Math.sqrt(1 - (i / (h + 0.3)) ** 2))
    rect(x - span, y + i, 2 * span + 1, 1, c)
  }
}
function line(x, y, u, v, c) {
  const n = Math.max(Math.abs(x - u), Math.abs(y - v), 1)
  for (let i = 0; i <= n; i++) rect(x + ((u - x) * i) / n, y + ((v - y) * i) / n, 1, 1, c)
}
function gradient(y, h, a, b) {
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, a)
  g.addColorStop(1, b)
  return g
}
function begin(canvas, w, h) {
  canvas.width = w
  canvas.height = h
  ctx = canvas.getContext('2d')
  seed = 87
}

function cloud(x, y, size, light, shade) {
  const lobes = []
  for (let i = 0; i < 16; i++) {
    const t = (i - 8) / 8
    const r = Math.max(2, Math.round(size * (1 - Math.abs(t)) * (0.4 + random(55) / 100)))
    lobes.push([x + t * size * 2, y - r * 0.6, r])
  }
  for (const [u, v, r] of lobes) oval(u, v, r * 1.6, r, light)
  for (const [u, v, r] of lobes)
    oval(u + 2, v + Math.ceil(r * 0.47), r * 1.5, Math.ceil(r * 0.74), shade)
  for (let i = 0; i < 10; i++)
    rect(x - size * 2 + random(size * 4), y + random(size / 3), random(size) + 3, 1, shade)
}

function distant(x, y, r, c, light) {
  for (let dx = -r; dx <= r; dx++) {
    const dy = Math.floor((1 - Math.abs(dx / r)) * r)
    rect(x + dx, y, 1, dy + random(r / 4) + 1, c)
    rect(x + dx, y - random(dy / 3 + 1), 1, Math.ceil(dy / 3) + 1, light)
  }
  rect(x - r / 4, y - r, 3, r, light)
  rect(x - r / 4 - 1, y - r + 3, 5, 2, c)
  rect(x - r / 4 + 1, y - r - 4, 1, 5, c)
  rect(x + r / 3, y - r / 2, 3, r / 2, light)
}

export function sky(canvas, quiet = false) {
  begin(canvas, 500, 300)
  rect(0, 0, 500, 300, gradient(0, 265, '#359ad7', '#bdf3ed'))
  for (let i = 0; i < 80; i++) {
    const x = random(500),
      y = random(200)
    rect(x, y, random(32) + 2, 1, '#ffffff21')
    if (i % 4 === 0) rect(x + 4, y - 1, random(14), 1, '#ffffff29')
  }
  for (let i = 0; i < 12; i++)
    cloud(random(520), 140 + random(66), 12 + random(32), '#d9f6ed', '#b6e4e6')
  for (let i = 0; i < 23; i++) {
    const x = i * 24,
      y = 200 + random(32)
    oval(x, y, 34, 15 + random(32), '#92d4df')
    rect(x - 24, y, 48, 100, '#92d4df')
  }
  distant(30, 152, 24, '#589ec0', '#73bcc8')
  distant(244, 151, 14, '#67abc3', '#82c6cb')
  distant(207, 177, 7, '#83c4d3', '#93d3d9')
  distant(474, 106, 17, '#559abc', '#6ebac9')
  distant(435, 128, 6, '#6eb3c7', '#81cad5')
  cloud(482, 63, 28, '#fffbe5', '#d7f2ee')
  cloud(0, 62, 18, '#ebfbed', '#c5edf0')
  cloud(203, 87, 10, '#e0f7f1', '#caedf1')
  cloud(335, 101, 16, '#fffbe5', '#d7f2ee')
  for (let i = 0; i < 10; i++) cloud(i * 63, 221 + random(34), 25 + random(30), '#fff9da', '#d8eeea')
  rect(0, 251, 500, 50, '#d8eeea')
  for (let i = 0; i < 9; i++) cloud(i * 67, 281 + random(29), 28 + random(30), '#fff8db', '#b3dfeb')
  rect(0, 290, 500, 10, '#b3dfeb')
  for (let i = 0; i < 10; i++) bird(176 + random(70), 110 + random(38), '#347599')
  for (let i = 0; i < 7; i++) bird(414 + random(45), 52 + random(22), '#24618b')
  if (quiet) {
    rect(0, 0, 500, 300, '#2667965e')
    return
  }
  island()
  for (const [x, y, r] of [
    [461, 182, 10],
    [279, 216, 7],
    [252, 186, 3],
    [443, 227, 4],
    [307, 247, 3],
  ]) {
    rock(x, y, r)
    bush(x, y - r / 2, r * 0.6)
  }
  cloud(461, 292, 24, '#fffae4', '#d8f2ef')
  cloud(260, 285, 18, '#fffae4', '#d8f2ef')
  for (let i = 0; i < 6; i++) bird(271 + random(34), 129 + random(20), '#244972')
  for (let i = 0; i < 27; i++) {
    const x = random(110),
      y = 265 + Math.floor(x * 0.48) + random(16)
    bush(x, y, 11 + random(15), true)
    bush(500 - x, y - 12, 13 + random(17), true)
  }
}
function bird(x, y, c) {
  line(x - 2, y - 1, x, y, c)
  line(x, y, x + 2, y - 2, c)
}

const ink = '#252d4b'
function bush(x, y, r, deep = false) {
  const palette = deep
    ? ['#183055', '#164563', '#15706e', '#43956a']
    : ['#16465a', '#13645b', '#319056', '#81bc48']
  const n = Math.ceil(r)
  oval(x, y, n, n, palette[0])
  for (let i = 0; i < 19; i++) {
    const a = x + random(n * 2) - n,
      b = y + random(n * 1.4) - n
    const k = Math.ceil(n / 3) + random(n / 4)
    oval(a, b, k, k, palette[1])
    oval(a - 1, b - 1, k, k - 1, palette[2])
    rect(a - k, b - k, k + 1, 1, palette[3])
  }
}

function rock(x, y, r) {
  for (let i = -r; i <= r; i++) {
    const h = Math.round((r - Math.abs(i)) * 1.2) + random(r * 0.4) + 1
    rect(x + i, y, 1, h, ink)
    rect(x + i, y, 1, h * 0.85, i < 0 ? '#725263' : '#463e60')
    rect(x + i, y - 1, 1, 3, '#529846')
  }
}
function island() {
  const edges = []
  for (let i = -85; i <= 85; i++) {
    const x = 362 + i,
      t = Math.sqrt(1 - (i / 86) ** 2)
    const y = Math.floor(156 + 19 * t + 3 * Math.sin(i / 8) + random(3))
    edges.push(y)
    const h = Math.floor(t * (41 + 14 * Math.cos(i / 7) + 18 * Math.cos(i / 22) + random(8))) + 3
    rect(x, y - 10, 1, h + 12, ink)
    rect(x, y, 1, h - 2, '#37324c')
    const f = (i + 86) % 12
    rect(x, y, 1, h * (0.62 + random(32) / 100), f < 6 ? '#59435b' : '#443751')
    rect(x, y, 1, h * (0.28 + random(38) / 100), f < 3 ? '#a56157' : f < 8 ? '#785063' : '#4b3b56')
    rect(x, y, 1, random(9) + 5, '#3b3449')
    if (random(5) === 0) rect(x, y + h + random(10), 1 + random(2), 3, ink)
    rect(x, 156 - 19 * t, 1, y - 153 + 19 * t, '#67a844')
    rect(x, y - 4, 1, random(9) + 5, '#246443')
    rect(x, y - 4, 1, random(5) + 3, '#94c944')
    if (random(3) === 0) rect(x, y, 1, random(18) + 3, '#326742')
  }
  for (let i = 0; i < 330; i++) {
    const x = random(144) + 290
    rect(
      x,
      edges[x - 277] - random(16),
      random(4) + 1,
      1,
      ['#c1d951', '#48974e', '#92c646', '#faea86'][random(4)],
    )
  }
  for (let i = 0; i < 23; i++) bush(291 + random(143), 143 + random(9), 6 + random(9))
  for (let i = 0; i < 18; i++) pine(292 + random(139), 150 + random(6), 16 + random(19))
  // Curtain walls and the keep
  wall(326, 116, 69, 34)
  tower(340, 129, 37, 19)
  tower(380, 123, 33, 16)
  tower(362, 124, 52, 24, true)
  wall(329, 130, 64, 21)
  tower(328, 154, 31, 17)
  tower(393, 152, 37, 18, true)
  wall(347, 124, 27, 30)
  roof(344, 124, 33, 17)
  oval(360, 145, 7, 8, ink)
  rect(353, 144, 15, 11, ink)
  rect(355, 144, 11, 11, '#654047')
  for (let i = 0; i < 3; i++) rect(356 + i * 4, 144, 1, 11, '#a56448')
  rect(354, 150, 12, 2, ink)
  rect(357, 131, 6, 6, '#e45b3a')
  rect(359, 132, 2, 4, '#ffdc60')
  for (let i = 0; i < 13; i++) rect(355 - i * 2, 155 + i, 12 + random(6), 1, '#efbd77')
  house(312, 160, 18)
  house(410, 155, 19)
  house(381, 163, 16)
  house(335, 165, 15)
  for (const [x, y, h] of [
    [301, 158, 26],
    [287, 163, 17],
    [423, 154, 30],
    [400, 164, 19],
    [315, 166, 14],
    [432, 160, 20],
  ])
    pine(x, y, h)
  for (let i = 0; i < 22; i++) bush((i % 2 ? 368 : 279) + random(63), 157 + random(13), 3 + random(4))
  // River and twin falls
  for (let i = 0; i < 15; i++)
    rect(302 + i * 0.7, 164 + i, 10 + random(5), 1, i % 3 ? '#50cce0' : '#9beae1')
  for (const [x, y, w, h] of [
    [311, 177, 14, 105],
    [399, 172, 6, 75],
  ]) {
    for (let k = 0; k < w; k++) {
      const length = h - random(20)
      rect(x + k, y, 1, length, gradient(y, length, k % 4 ? '#39c1e8' : '#affff3', '#c4ffff05'))
      for (let j = 0; j < 4; j++) rect(x + k, y + random(length * 0.8), 1, 2 + random(10), '#ecffff87')
      rect(x + k, y - 1, 1, random(5) + 1, '#dbffff')
    }
  }
  for (let i = 0; i < 40; i++) {
    const x = 278 + random(167)
    if (x < 308 || (x > 326 && x < 397) || x > 406) bush(x, edges[x - 277] - 1, 2 + random(3))
  }
  // Wooden landing stage
  for (let i = 0; i < 4; i++) {
    const x = 255 + i * 8
    line(x, 163, 283, 181, ink)
    rect(x, 154, 2, 12, ink)
    rect(x, 154, 1, 8, '#dd8951')
  }
  rect(253, 160, 34, 4, ink)
  rect(253, 160, 34, 2, '#ecab67')
  flag(280, 160, 22)
}
function pine(x, y, h) {
  rect(x - 1, y - h, 3, h, '#413044')
  for (let i = 0; i < h - 3; i++) {
    const w = Math.floor(i / 5) + Math.floor((i % 7) / 3)
    rect(x - w, y - h + i, w * 2 + 1, 1, '#154758')
    rect(x - w, y - h + i, w + 1, 1, i % 7 < 4 ? '#1a7860' : '#245b53')
    if (i % 3) rect(x - w, y - h + i, 1, 1, '#70ad50')
  }
}
function wall(x, y, w, h) {
  rect(x - 1, y - 1, w + 2, h + 2, ink)
  rect(x, y, w, h, '#ffdc9e')
  rect(x + w * 0.65, y, w * 0.35, h, '#ba7763')
  for (let i = 0; i < (w * h) / 22; i++) {
    const dx = random(w - 2)
    rect(x + dx, y + random(h), 2, 1, dx > w * 0.65 ? '#965966' : '#e5aa76')
  }
  rect(x, y, w, 3, '#ac6959')
  for (let i = 0; i < w - 2; i += 5) rect(x + i, y - 3, 3, 4, '#ffdd9e')
  for (let i = 3; i < w - 2; i += 7) rect(x + i, y + 6, 2, 5, ink)
}
function roof(x, y, w, h) {
  for (let i = 0; i <= h; i++) {
    const span = Math.round(((i / h) ** 1.3 * w) / 2)
    const mid = x + Math.floor(w / 2)
    rect(mid - span - 1, y - h + i, span * 2 + 3, 2, ink)
    rect(mid - span, y - h + i, span * 2 + 1, 1, '#932f43')
    rect(mid - span, y - h + i, Math.ceil(span * 1.25), 1, i % 4 ? '#e64e32' : '#bd3836')
    rect(mid - span, y - h + i, 2, 1, '#ff9750')
  }
  rect(x - 1, y, w + 2, 1, '#ffab53')
}
function flag(x, y, h) {
  rect(x, y - h, 1, h, ink)
  rect(x - 1, y - h - 1, 3, 2, '#ffca44')
  for (let i = 1; i < h * 0.8; i++) {
    const dy = y - h + 2 + Math.round(Math.sin(i / 3))
    rect(x + i, dy, 1, Math.max(1, h / 3 - i * 0.29), '#df3631')
    rect(x + i, dy, 1, 1, '#ff8541')
  }
}
function tower(x, y, h, w, banner = false) {
  wall(x - w / 2, y - h, w, h)
  rect(x - w / 2 - 1, y - h + 13, w + 2, 2, '#9d635a')
  rect(x - w / 2 - 1, y - h + 13, w + 2, 1, '#fed592')
  rect(x - 3, y - h + 20, 3, 6, ink)
  if (banner) flag(x, y - h - w + 5, w)
  roof(x - w / 2 - 3, y - h, w + 6, w + 2)
}
function house(x, y, w) {
  wall(x - w / 2, y - 11, w, 11)
  roof(x - w / 2 - 2, y - 11, w + 4, 10)
  rect(x - 1, y - 6, 4, 7, ink)
}

export function airship(canvas) {
  begin(canvas, 100, 60)
  for (const x of [22, 34, 63, 75]) line(x, 28, Math.floor(46 + (x - 46) * 0.52), 48, ink)
  for (let i = 0; i < 16; i++) {
    rect(77 + i, 10 + Math.floor(i / 3), 5, 28 - Math.floor(i / 2), ink)
    rect(77 + i, 11 + Math.floor(i / 3), 4, 26 - Math.floor(i / 2), '#ae4141')
  }
  oval(45, 24, 41, 19, ink)
  for (let y = -18; y <= 18; y++) {
    const w = Math.round(40 * Math.sqrt(1 - (y / 18.8) ** 2))
    for (let dx = -w; dx <= w; dx++) {
      const band = Math.abs(dx / w)
      const red = band > 0.79 || (band > 0.24 && band < 0.45)
      const index = y < -12 ? 0 : y < -4 ? 1 : y < 5 ? 2 : y < 12 ? 3 : 4
      const color = red
        ? ['#ffaf53', '#ff7740', '#eb4430', '#c33135', '#832f42']
        : ['#fffde1', '#ffe4a1', '#f7b75f', '#d88047', '#984953']
      rect(45 + dx, 24 + y, 1, 1, color[index])
    }
  }
  rect(27, 46, 40, 4, ink)
  rect(30, 49, 33, 4, ink)
  rect(34, 52, 25, 3, ink)
  rect(29, 46, 36, 2, '#f6ba56')
  rect(32, 49, 29, 2, '#a75939')
  for (let i = 0; i < 5; i++) rect(35 + i * 5, 48, 2, 2, '#fff59f')
  rect(62, 50, 8, 2, ink)
  rect(70, 46, 2, 10, '#ae5c41')
  rect(76, 23, 20, 2, ink)
  rect(76, 22, 20, 1, '#ffbe4d')
}

export function title(canvas) {
  const glyphs = {
    O: ['0111110', '1100011', '1100011', '1100011', '1100011', '1100011', '0111110'],
    U: ['1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '0111110'],
    T: ['111111', '111111', '001100', '001100', '001100', '001100', '001100'],
    P: ['1111110', '1100011', '1100011', '1111110', '1100000', '1100000', '1100000'],
    S: ['0111111', '1100000', '1100000', '0111110', '0000011', '0000011', '1111110'],
  }
  begin(canvas, 164, 38)
  for (const [dy, pad, c] of [
    [4, 2, '#152643'],
    [2, 2, '#152643'],
    [0, 2, '#152643'],
    [3, 0, '#9f4c29'],
    [2, 0, '#e58931'],
    [0, 0, gradient(5, 22, '#fffdee', '#ffde8a')],
  ]) {
    let offset = 3
    for (const letter of 'OUTPOST') {
      const glyph = glyphs[letter]
      glyph.forEach((row, y) =>
        [...row].forEach((bit, x) => {
          if (bit === '1') rect(offset + x * 3 - pad, 3 + y * 4 + dy - pad, 3 + pad * 2, 4 + pad * 2, c)
        }),
      )
      offset += glyph[0].length * 3 + 3
    }
  }
}

export function pin(canvas, type, color) {
  begin(canvas, 64, 50)
  rock(32, 32, 22)
  oval(32, 32, 22, 4, '#427e42')
  oval(32, 31, 20, 3, '#b4d74c')
  pine(18, 31, 17)
  pine(46, 30, 13)
  if (type === 'Port') {
    tower(29, 30, 16, 12)
    tower(38, 31, 12, 9)
    rect(29, 0, 12, 5, color)
  } else if (type === 'Beacon') {
    wall(28, 13, 9, 18)
    rect(26, 11, 13, 3, ink)
    oval(32, 7, 8, 7, '#fff1a861')
    oval(32, 7, 4, 4, '#fdac37')
    oval(32, 7, 2, 3, '#fffac2')
    rect(29, 18, 7, 4, color)
  } else {
    house(32, 31, 13)
    for (const d of [-1, 1]) {
      for (const e of [-1, 1]) {
        line(32, 15, 32 + 10 * d, 15 + 10 * e, ink)
        for (let i = 4; i < 11; i++) rect(32 + i * d, 15 + i * e, 2, 3, '#ffefcc')
      }
    }
    rect(31, 14, 4, 4, '#9f4832')
  }
}
