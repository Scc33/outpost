import { createServer } from 'node:http'
import { randomBytes, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { advance, launch, newGame, view } from './game.js'
import { storage } from './storage.js'
import { duration } from './public/rules.js'

const assets = new Map()
for (const file of ['index.html', 'style.css', 'app.js', 'map.js', 'art.js', 'rules.js']) {
  const type = { html: 'text/html', css: 'text/css', js: 'text/javascript' }[file.split('.').pop()]
  assets.set('/' + file, { type, body: readFileSync(new URL('./public/' + file, import.meta.url)) })
}

function check(ok, message) {
  if (!ok) throw new Error(message)
}

function addCaptain(room, name) {
  check(
    typeof name === 'string' && name.trim() && name.length <= 16,
    'Enter a name up to 16 characters.',
  )
  check(!room.game, 'Game already underway.')
  check(
    !room.players.some((p) => p.name.toLowerCase() === name.trim().toLowerCase()),
    'That name is taken.',
  )
  room.players.push({ name: name.trim(), bot: false })
  const token = randomUUID()
  room.tokens.push(token)
  return token
}

function start(room, now, bots) {
  check(!room.game, 'Game already underway.')
  if (bots) {
    const count = room.players.length + 3
    for (let i = 0; room.players.length < count; i++) {
      const name = ['Piper', 'Juno', 'Atlas'][i] ?? 'Bot ' + i
      if (!room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
        room.players.push({ name, bot: true })
      }
    }
  }
  check(room.players.length >= 2, 'Invite another captain or add bots.')
  room.start = now
  room.game = newGame(room.players)
}

export function lobby(store) {
  const rooms = new Map(store?.load())
  function remove(code) {
    store?.remove(code)
    rooms.delete(code)
  }
  return (action, data, now) => {
    check(
      ['create', 'join', 'start', 'leave', 'launch', 'chat', 'poll'].includes(action),
      'Unknown action.',
    )
    for (const [key, room] of rooms) {
      const expires = room.game ? room.start + room.ms * duration : room.created
      if (now > expires + 3600000) remove(key)
    }
    let { code, token } = data
    if (action === 'create') {
      check(rooms.size < 200, 'Server full. Try again later.')
      const { minutes } = data
      check(
        Number.isSafeInteger(minutes) && minutes >= 1 && Number.isSafeInteger(minutes * 60000),
        'Choose a duration of at least one whole minute.',
      )
      do {
        code = randomBytes(3).toString('hex').toUpperCase()
      } while (rooms.has(code))
      const room = {
        code,
        created: now,
        minutes,
        ms: (minutes * 60000) / duration,
        players: [],
        tokens: [],
      }
      token = addCaptain(room, data.name)
      if (data.practice) start(room, now, true)
      rooms.set(code, room)
    }
    const room = rooms.get(code)
    check(room, 'Room not found. Check your code or host a new game.')
    if (action === 'join') token = addCaptain(room, data.name)
    const me = room.tokens.indexOf(token)
    check(me >= 0, 'Seat unavailable. Rejoin the room.')
    if (action === 'leave') {
      check(!room.game, 'The match has started.')
      room.tokens.splice(me, 1)
      room.players.splice(me, 1)
      if (!room.players.length) remove(code)
      else store?.save(room)
      return {}
    }
    if (action === 'start') {
      check(me === 0, 'Only the host can start.')
      start(room, now, data.bots)
    }
    const result = { code, token, me, minutes: room.minutes, ms: room.ms, players: room.players }
    const game = room.game
    if (!game) {
      if (action !== 'poll') store?.save(room)
      return result
    }
    const elapsed = now - room.start
    advance(game, Math.floor((elapsed * duration) / (room.minutes * 60000)))
    if (action === 'launch') {
      launch(game, me, data)
    }
    if (action === 'chat') {
      const { to, text } = data
      check(
        Number.isInteger(to) && (to === -1 || (game.players[to]?.bot === false && to !== me)),
        'Invalid recipient.',
      )
      check(typeof text === 'string' && text.trim() && text.length <= 200, 'Write up to 200 characters.')
      game.messages.push({ from: me, to, text: text.trim() })
      if (game.messages.length > 150) game.messages.shift()
    }
    if (action !== 'poll') store?.save(room)
    return { ...result, ...view(game, me), elapsed }
  }
}

export function server(store) {
  const dispatch = lobby(store)
  return createServer(async (req, res) => {
    const path = req.url.split('?')[0]
    const asset = assets.get(path === '/' ? '/index.html' : path)
    if (asset && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': asset.type + '; charset=utf-8' })
      return res.end(asset.body)
    }
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    try {
      check(
        path.startsWith('/api/') &&
          req.method === 'POST' &&
          req.headers['content-type'] === 'application/json',
        'Invalid request.',
      )
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        check(body.length < 4096, 'Request too large.')
      }
      const result = dispatch(path.slice(5), JSON.parse(body), Date.now())
      res.end(JSON.stringify(result))
    } catch (err) {
      res.writeHead(400)
      res.end(JSON.stringify({ error: err.message }))
    }
  })
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000)
  const host = process.env.HOST || '127.0.0.1'
  server(storage(process.env.DATA_DIR || 'data')).listen(port, host, () =>
    console.log('Outpost on http://' + host + ':' + port),
  )
}
