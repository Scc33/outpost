import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { lobby, CommandError, type Store } from './lobby.js'
import { readFileSync, readdirSync } from 'node:fs'

function staticFiles(root: URL) {
  const assets = new Map<string, { type: string; body: Buffer }>()
  const types: Record<string, string> = {
    html: 'text/html',
    css: 'text/css',
    js: 'text/javascript',
    woff2: 'font/woff2',
  }
  for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    const type = types[file.split('.').pop() ?? '']
    if (type)
      assets.set('/' + file.replaceAll('\\', '/'), { type, body: readFileSync(new URL(file, root)) })
  }
  return assets
}

function check(ok: unknown, message: string) {
  if (!ok) throw new CommandError(message)
}
export function server(root: URL, store?: Store) {
  const assets = staticFiles(root)
  const dispatch = lobby(store)
  return createServer((req, res) => {
    void handle(req, res).catch((error: unknown) => {
      console.error(error)
      res.destroy()
    })
  })

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const [path = ''] = (req.url ?? '').split('?')
    const asset = assets.get(path === '/' ? '/index.html' : path)
    if (asset && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': asset.type })
      res.end(asset.body)
      return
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
        if (typeof chunk !== 'string') throw new CommandError('Invalid request.')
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
  }
}
