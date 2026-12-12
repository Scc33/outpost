import console from 'node:console'
import process from 'node:process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const limit = 250
const ignored = new Set(['.git', 'node_modules', 'data', 'dist', 'playwright-report', 'test-results'])

function check(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory() && !ignored.has(entry.name)) check(path)
    if (!entry.isFile() || !/\.(?:[cm]?[jt]sx?|css|html)$/.test(entry.name)) continue
    const source = readFileSync(path, 'utf8')
    const lines = source.split(/\r?\n/).length - Number(source.endsWith('\n'))
    if (lines > limit) {
      console.error(`${path} has ${lines} lines (maximum ${limit}). Split it by responsibility.`)
      process.exitCode = 1
    }
  }
}

check('.')
