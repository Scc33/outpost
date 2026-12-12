import { pin } from './art.js'
import { color, travel } from './rules.js'
const $ = (selector) => document.querySelector(selector)

export function mountMap(islands, { players, me }) {
  $('#bases').innerHTML = islands
    .map(
      (a, i) =>
        `<button class="base" data-id="${i}" style="left:${a.x}%;top:${a.y}%"><canvas></canvas><b></b><small>${a.name}</small></button>`,
    )
    .join('')
  const map = $('#map')
  const size = players.length
  const fit = () => {
    const compact = map.clientWidth < 620
    const min = size * (compact ? 68 : 102)
    $('#jump').hidden = min <= Math.min(map.clientHeight, map.clientWidth)
    $('#world').style.minWidth = min + 'px'
    $('#world').style.minHeight = Math.max(compact ? 410 : 545, min) + 'px'
  }
  new ResizeObserver(fit).observe(map)
  fit()
  $('#jump').innerHTML =
    '<option value="">Find island…</option>' +
    islands.map((island, i) => '<option value="' + i + '">' + island.name + '</option>').join('')
  $('#jump').onchange = (event) => {
    if (event.target.value) center(Number(event.target.value))
    event.target.value = ''
  }
  center(me)
}
export function center(id) {
  const base = $('#bases').children[id]
  $('#map').scrollTo(
    base.offsetLeft - $('#map').clientWidth / 2,
    base.offsetTop - $('#map').clientHeight / 2,
  )
}
export function drawMap(islands, state, from, to) {
  let paths = ''
  islands.forEach((a, i) => {
    const { owner, crew } = state.board[i]
    const el = $('#bases').children[i]
    if (el.dataset.owner !== String(owner)) {
      pin(el.querySelector('canvas'), a.type, color(owner))
      el.dataset.owner = owner
      el.style.setProperty('--team', color(owner))
    }
    el.classList.toggle('selected', from === i)
    el.classList.toggle('target', to === i)
    const points = a.points ? ` <em>${a.points}★</em>` : ''
    el.querySelector('b').innerHTML = (crew ?? '?') + points
    el.title =
      a.name +
      ' · ' +
      (state.players[owner]?.name ?? 'Neutral') +
      (state.connected.includes(i) ? ' · Connected' : '')
    for (const j of a.links) {
      if (i > j) continue
      const active = (from === i || from === j) && !(a.type === 'Port' && i !== state.me)
      paths += `<line class="${active ? 'active' : ''}" x1="${a.x}" y1="${a.y}" x2="${islands[j].x}" y2="${islands[j].y}"/>`
    }
  })
  $('#lanes').innerHTML = paths
}
export function drawFlights(islands, state, elapsed) {
  $('#flights').innerHTML = state.flights
    .map((f) => {
      const start = islands[f.from],
        end = islands[f.to]
      const t = Math.min(1, 1 - (f.arrival - elapsed / state.ms) / travel)
      return `<span class="flight" style="color:${color(f.owner)};left:${start.x + (end.x - start.x) * t}%;top:${start.y + (end.y - start.y) * t}%">✦ ${f.crew}</span>`
    })
    .join('')
}
