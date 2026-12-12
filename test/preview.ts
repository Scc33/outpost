// No disk store, so a test run cannot touch the host's saved matches.
import { server } from '../server/http.js'
server(new URL('../dist/web/', import.meta.url)).listen(4175, '127.0.0.1')
