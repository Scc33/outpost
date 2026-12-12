// No disk store, so a test run cannot touch the host's saved matches.
import { server } from '../server.js'
server().listen(4175, '127.0.0.1')
