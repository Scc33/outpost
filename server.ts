import { createServer } from 'node:http'
import { lobby, CommandError, type Store } from './lobby.js'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

import { storage } from './storage.js'

const assets = new Map<string, { type: string; body: Buffer }>()
for (const file of ['index.html', 'style.css', 'app.js', 'map.js', 'art.js', 'rules.js']) {
  const type = { html: 'text/html', css: 'text/css', js: 'text/javascript' }[file.split('.').pop()!]!
  assets.set('/' + file, {
    type,
    body: readFileSync(
      new URL((file === 'rules.js' ? './shared/' : './public/') + file, import.meta.url),
    ),
  })
}

function check(ok: unknown, message: string) {
  if (!ok) throw new CommandError(message)
}
export function server(store?: Store) {
  const dispatch = lobby(store)
  return createServer(async (req, res) => {
    const path = (req.url ?? '').split('?')[0]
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
      const invalid = err instanceof CommandError || err instanceof SyntaxError
      if (!invalid) console.error(err)
      res.writeHead(invalid ? 400 : 500)
      res.end(
        JSON.stringify({
          error:
            err instanceof CommandError
              ? err.message
              : invalid
                ? 'Invalid request.'
                : 'Could not save the command. Please retry.',
        }),
      )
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
