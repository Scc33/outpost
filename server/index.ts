import { server } from './http.js'
import { storage } from './storage.js'

const port = Number(process.env['PORT'] || 3000)
const host = process.env['HOST'] || '127.0.0.1'
server(new URL('../web/', import.meta.url), storage(process.env['DATA_DIR'] || 'data')).listen(
  port,
  host,
  () => console.log('Outpost on http://' + host + ':' + port),
)
