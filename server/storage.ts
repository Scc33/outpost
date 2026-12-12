import type { Room, Store } from './lobby.js'
// Save only on player commands. Replaying elapsed pulses recovers the rest.
import { mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function storage(directory: string): Store {
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const file = (code: string) => join(directory, code + '.json')
  return {
    load() {
      return readdirSync(directory)
        .filter((name) => /^[A-F0-9]{6}\.json$/.test(name))
        .map((name) => {
          const room = JSON.parse(readFileSync(join(directory, name), 'utf8')) as Room
          return [room.code, room]
        })
    },
    save(room) {
      const path = file(room.code)
      writeFileSync(path + '.tmp', JSON.stringify(room), { mode: 0o600 })
      renameSync(path + '.tmp', path)
    },
    remove(code) {
      unlinkSync(file(code))
    },
  }
}
