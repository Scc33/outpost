import { sky, airship, title } from './art.js'
import { bell, duration, travel, chart, color } from './rules.js'

import { mountMap, center, drawMap, drawFlights } from './map.js'

const $ = (selector) => document.querySelector(selector)
const icons = {
  plus: 'M6 1h4v5h5v4h-5v5H6v-5H1V6h5z',
  group: 'M4 2h5v6H4zM1 10h10v5H1zM11 4h4v4h-4zM12 9h3v5h-2v-4h-1z',
  bot: 'M7 0h2v3h5v2h2v7h-2v2H2v-2H0V5h2V3h5zM4 6v4h2V6zM10 6v4h2V6z',
  book: 'M1 2h6v1h2V2h6v12H9v1H7v-1H1zM3 4v8h4V4zM9 4v8h4V4z',
  back: 'M1 7h2V5h2V3h2V1h2v5h6v4H9v5H7v-2H5v-2H3V9H1z',
  sound: 'M1 6h3V4h2V2h2v12H6v-2H4v-2H1zM10 5h2v6h-2zM13 2h2v12h-2z',
  mute: 'M1 6h3V4h2V2h2v12H6v-2H4v-2H1zM10 5h2v2h-2zM14 5h2v2h-2zM12 7h2v2h-2zM10 9h2v2h-2zM14 9h2v2h-2z',
}
function icon(name) {
  return `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${icons[name]}"/></svg>`
}
document.querySelectorAll('i').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
sky($('#sky'))
airship($('#airship'))
title($('#title'))
let sound = localStorage.sound !== 'off'
let audio
function speaker() {
  $('#sound').innerHTML = '<i>' + icon(sound ? 'sound' : 'mute') + '</i>'
  $('#sound').setAttribute('aria-pressed', sound)
}
function chime(hz = 440) {
  if (!sound || !window.AudioContext) return
  audio ??= new AudioContext()
  const oscillator = audio.createOscillator()
  const gain = audio.createGain()
  oscillator.type = 'triangle'
  oscillator.frequency.value = hz
  gain.gain.setValueAtTime(0.1, audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.2)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start()
  oscillator.stop(audio.currentTime + 0.2)
}
speaker()
$('#sound').onclick = () => {
  sound = !sound
  localStorage.sound = sound ? 'on' : 'off'
  speaker()
  chime()
}

// Keep user text out of attributes and escape it in HTML fragments.
function escape(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}
function time(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const pad = (n) => String(n).padStart(2, '0')
  return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60)
}
const modal = $('#modal')
let timer
function notify(text) {
  const toast = $('#toast')
  ;(modal.open ? modal : document.body).append(toast)
  toast.textContent = text
  clearTimeout(timer)
  timer = setTimeout(() => (toast.textContent = ''), 3500)
}
function show(html) {
  document.body.append($('#toast'))
  modal.innerHTML = html
  if (!modal.open) modal.showModal()
}
const cancel = '<button type="button" data-action="close">Back</button>'
const help = `<h2>How to play</h2>
  <p>Score the most stars over 12 bells. Each bell awards one star per light connected to your port. The central Skyspire is worth two.</p>
  <p><b>Choose your port</b>, pick a linked island, then send crew. To claim a neutral light with 9 crew, send at least 10. Each flight takes one sixth of a bell.</p>
  <p><b>Build a route.</b> Mills recruit twice as fast as lights. Hold a mill to connect Skyspire. Ports stay yours all game.</p>
  <p><b>Plan together.</b> Only nearby crews are visible. Make deals in chat or gift crew to a rival. Gifts change sides at launch.</p>
  <p>Crews arriving together combine by team. The largest team keeps its lead over second place. A tie leaves the island neutral. Tied scores share victory.</p>
  <div class="stack">${cancel}</div>`

let state,
  islands,
  from,
  to,
  tab = 'news',
  amount,
  receivedAt,
  busy = false
let seat = JSON.parse(sessionStorage.seat || 'null')
const recent = JSON.parse(localStorage.recent || 'null')
if (recent) {
  $('#resume').hidden = false
  $('#resume').textContent = 'Resume room ' + recent.code
}
function forget() {
  if (JSON.parse(localStorage.recent || 'null')?.token === seat?.token) delete localStorage.recent
}
function setup(action) {
  const practice = action === 'practice'
  const join = action === 'join'
  show(`<h2>${practice ? 'Solo practice' : join ? 'Join game' : 'Host game'}</h2>
    <form id="setup">
      <label>Captain name<input name="captain" maxlength="16" required placeholder="Your name" autocomplete="nickname"></label>
      ${
        join
          ? '<label>Room code<input name="code" maxlength="6" required placeholder="6 characters" autocomplete="off"></label>'
          : `<label>Match length<span class="row"><input type="number" name="lengthValue" value="${practice ? 10 : 60}" min="1" required>
       <select name="unit" aria-label="Time unit"><option value="1">Minutes</option><option value="60">Hours</option><option value="1440">Days</option></select></span></label>
       <span id="preview"></span>`
      }
      <div class="row">${cancel}<button class="gold">${join ? 'Join' : practice ? 'Play' : 'Create room'}</button></div>
    </form>`)
  const form = $('#setup')
  form.elements.captain.value = localStorage.captain || (practice ? 'Captain' : '')
  const minutes = () => Number(form.elements.lengthValue.value) * Number(form.elements.unit.value)
  if (!join) {
    form.oninput = () => {
      $('#preview').textContent =
        (practice ? '3 bots' : '2+ captains') +
        ' · 12 bells · ' +
        time((minutes() * 60000 * travel) / duration) +
        ' per flight'
    }
    form.oninput()
  } else form.elements.code.value = location.hash.slice(1, 7)
  form.onsubmit = (event) => {
    event.preventDefault()
    const name = form.elements.captain.value.trim()
    localStorage.captain = name
    send(
      join ? 'join' : 'create',
      join
        ? { name, code: form.elements.code.value.trim().toUpperCase() }
        : { name, minutes: minutes(), practice },
    )
  }
}
function waiting() {
  const host = state.me === 0
  if (!$('#lobby') || !!$('#start') !== host) {
    show(`<div id="lobby"><h2>Ready room</h2>
      <p>Share the code with your crew</p>
      <p class="row"><b id="code">${state.code}</b><button class="small" data-action="invite">Copy link</button></p>
      <p>${state.minutes} min · 12 bells</p><div id="roster"></div>
      <div class="stack">
      ${host ? '<label class="row"><input id="bots" type="checkbox">Add 3 bots</label><button id="start" class="gold" data-action="start">Start game</button>' : 'Waiting for the host to start…'}
      <button data-action="exit">Leave room</button></div></div>`)
  }
  $('#roster').innerHTML = state.players
    .map(
      (p, i) =>
        `<p style="color:${color(i)}">${i + 1}. ${escape(p.name)} ${i === state.me ? '(you)' : ''}</p>`,
    )
    .join('')
}
modal.oncancel = (event) => {
  if ($('#lobby')) event.preventDefault()
}

function reset() {
  delete sessionStorage.seat
  history.replaceState(null, '', location.pathname)
  location.reload()
}

// Serialize requests so an old poll cannot overwrite the result of a command.
let pending = Promise.resolve()
function send(action, data = {}) {
  pending = pending.then(async () => {
    busy = true
    try {
      const response = await fetch('/api/' + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...seat, ...data }),
        signal: AbortSignal.timeout(7000),
      })
      const result = await response.json()
      if (!response.ok) {
        if (action === 'poll' || action === 'leave') {
          forget()
          delete sessionStorage.seat
          seat = null
          show(
            '<h2>Room closed</h2><p>' +
              escape(result.error) +
              '</p><div class="stack"><button data-action="reset">Main menu</button></div>',
          )
        } else notify(result.error)
        return
      }
      if (action === 'leave') {
        forget()
        return reset()
      }
      seat = { code: result.code, token: result.token }
      sessionStorage.seat = JSON.stringify(seat)
      if (result.tick === duration) forget()
      else if (!state) localStorage.recent = sessionStorage.seat
      const previous = state
      state = result
      receivedAt = performance.now()
      if (state.tick === undefined) return waiting()
      if (!islands) enter()
      if (action === 'launch') {
        to = null
        amount = null
        chime(660)
      }
      if (action === 'chat') $('#message input').value = ''
      render(previous)
    } catch (error) {
      console.error(error)
      notify('Connection interrupted. Try again.')
    } finally {
      busy = false
    }
  })
}
function enter() {
  modal.close()
  $('#home').hidden = $('#airship').hidden = true
  $('#game').hidden = false
  document.body.classList.add('playing')
  sky($('#sky'), true)
  islands = chart(state.players.length)
  from = state.me
  $('#mode').textContent =
    state.players.filter((p) => !p.bot).length === 1 ? 'Practice' : 'Room ' + state.code
  mountMap(islands, state)
  $('#message select').innerHTML =
    '<option value="-1">Everyone</option>' +
    state.players
      .map((p, i) => (p.bot || i === state.me ? '' : `<option value="${i}">${escape(p.name)}</option>`))
      .join('')
  $('[data-action="chat"]').hidden = state.players.filter((p) => !p.bot).length === 1
}
function select(id) {
  if (state.tick === duration) return
  if (id === from) to = null
  else if (
    from != null &&
    islands[from].links.includes(id) &&
    to !== id &&
    !(islands[id].type === 'Port' && id !== state.me)
  )
    to = id
  else if (state.board[id].owner === state.me) {
    from = id
    to = null
  } else {
    notify('Choose a linked island. Rival ports are protected.')
    return
  }
  amount = null
  render()
}
function move() {
  if (!islands || !seat) return
  const elapsed = Math.min(duration * state.ms, state.elapsed + performance.now() - receivedAt)
  const left = duration * state.ms - elapsed
  const next = (Math.floor(state.tick / bell) + 1) * bell * state.ms - elapsed
  $('#clock').textContent =
    left <= 0
      ? 'Final bell'
      : time(left) + ' · Bell ' + (1 + Math.floor(state.tick / bell)) + ' in ' + time(next)
  drawFlights(islands, state, elapsed)
}

function orders() {
  const panel = $('#orders')
  if (state.tick === duration) {
    const best = Math.max(...state.players.map((p) => p.score))
    const names = state.players.filter((p) => p.score === best).map((p) => escape(p.name))
    panel.innerHTML =
      '<h3>' +
      (names.length > 1 ? 'Shared victory' : 'Victory') +
      '</h3><p>' +
      names.join(', ') +
      ' · ' +
      best +
      ' ★</p><button class="gold" data-action="reset">Main menu</button>'
    return
  }
  if (state.board[from]?.owner !== state.me) {
    from = state.me
    to = null
  }
  const base = state.board[from],
    origin = islands[from]
  if (to == null) {
    panel.innerHTML = `<h3>${origin.name} · ${base.crew} crew</h3>
      <p>+1 crew per ${time(origin.growth * state.ms)} · ${state.connected.includes(from) ? 'Connected' : 'Cut off'}</p>
      <p>Pick a destination along a gold route. Connect lights to your port to score at each bell.</p>`
    return
  }
  const target = state.board[to]
  const max = base.crew - 1
  const gift = target.owner >= 0 && target.owner !== state.me
  const key = [from, to, target.owner, max > 0, state.tick + travel <= duration].join('-')
  if ($('#launch')?.dataset.key !== key) {
    amount = Math.min(max, amount || Math.ceil(max / 2))
    panel.innerHTML = `<h3>${origin.name} → ${islands[to].name}</h3>
      <p id="target"></p>
      ${target.owner === state.me ? '<button class="small" data-action="source">Send from this island</button>' : ''}
      <form id="launch" data-key="${key}">
      <label><span id="count"></span><input type="range" id="crew" min="1" max="${max}" value="${amount}"></label>
      ${gift ? '<label class="row"><input type="checkbox" id="gift">Gift to current owner</label>' : ''}
      <div class="row"><button class="small" type="button" data-action="cancel">Cancel</button>
      <button class="gold small" ${max < 1 || state.tick + travel > duration ? 'disabled' : ''}>Send</button></div>
      </form>`
    $('#crew').oninput = (event) => {
      amount = Number(event.target.value)
      orders()
    }
    $('#launch').onsubmit = (event) => {
      event.preventDefault()
      send('launch', { from, to, crew: amount, gift: !!$('#gift')?.checked })
    }
  }
  $('#target').textContent =
    (state.players[target.owner]?.name ?? 'Neutral') +
    ' · ' +
    target.crew +
    ' crew · ' +
    time(travel * state.ms) +
    ' flight'
  $('#crew').max = max
  $('#count').textContent =
    state.tick + travel > duration
      ? 'Final flights underway'
      : max < 1
        ? 'Waiting for crew'
        : amount + ' of ' + base.crew + ' crew'
}

function render(previous) {
  const points = state.connected.reduce((sum, i) => sum + islands[i].points, 0)
  $('#scores').innerHTML = state.players
    .map(
      (p, i) =>
        `<div style="color:${color(i)}"><b>${i + 1}. ${escape(p.name)}${state.me === i ? ' (you)' : ''}</b><strong>${state.me === i ? '+' + points + ' · ' : ''}${p.score} ★</strong></div>`,
    )
    .join('')
  orders()
  drawMap(islands, state, from, to)
  move()
  if (previous?.tick != null && Math.floor(state.tick / bell) > Math.floor(previous.tick / bell))
    chime(880)
  if (tab !== 'chat' && previous?.messages && previous.messages.length < state.messages.length)
    $('[data-action="chat"]').textContent = 'Chat •'
  for (const t of ['chat', 'news']) $('[data-action="' + t + '"]').classList.toggle('cream', t === tab)
  $('#message').hidden = tab !== 'chat'
  const name = (i) => escape(state.players[i].name)
  const messages = [...state.messages]
    .reverse()
    .map(
      (m) =>
        `<p><b style="color:${color(m.from)}">${name(m.from)}${m.to === -1 ? '' : ' → ' + name(m.to)}</b> ${escape(m.text)}</p>`,
    )
  const events = state.news.map((n) => '<p>' + escape(n.text) + '</p>')
  const incoming = state.flights
    .filter((f) => f.sender === state.me || state.board[f.to].owner === state.me)
    .map(
      (f) => `<p>${f.crew} → ${islands[f.to].name} · ${time(f.arrival * state.ms - state.elapsed)}</p>`,
    )
  $('#feed').innerHTML =
    tab === 'chat'
      ? messages.join('') || 'No messages yet.'
      : incoming.join('') + events.join('') || 'The skies are clear.'
}
$('#message').onsubmit = (event) => {
  event.preventDefault()
  send('chat', { text: $('#message input').value, to: Number($('#message select').value) })
}

const actions = {
  resume: () => {
    seat = recent
    send('poll')
  },
  help: () => show(help),
  close: () => modal.close(),
  reset,
  center: () => {
    from = state.me
    select(from)
    center(from)
  },
  start: () => send('start', { bots: $('#bots').checked }),
  invite: async () => {
    const link = location.origin + '/#' + state.code
    try {
      await navigator.clipboard.writeText(link)
      notify('Invite link copied')
    } catch {
      window.prompt('Copy this invite link', link)
    }
  },
  exit: () => {
    if (!islands) return send('leave')
    show(
      `<h2>Leave match?</h2><p>The clock will keep running. Resume your last room here from this browser.</p><div class="row stack">${cancel}<button class="gold" data-action="reset">Leave</button></div>`,
    )
  },
  source: () => select(to),
  cancel: () => select(from),
  news: () => {
    tab = 'news'
    render()
  },
  chat: () => {
    tab = 'chat'
    $('[data-action="chat"]').textContent = 'Chat'
    render()
  },
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('button')
  if (!button || button.id === 'sound') return
  chime()
  if (button.dataset.id) return select(Number(button.dataset.id))
  const action = button.dataset.action
  if (['host', 'join', 'practice'].includes(action)) setup(action)
  else actions[action]?.()
})
if (seat) send('poll')
else if (/^#[0-9a-f]{6}$/i.test(location.hash)) {
  if (recent && recent.code === location.hash.slice(1).toUpperCase()) actions.resume()
  else setup('join')
}
setInterval(() => {
  if (seat && !busy && state?.tick !== duration) send('poll')
}, 1000)
setInterval(move, 200)
