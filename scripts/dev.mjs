// Starts the Express API and the Vite client in one terminal without
// depending on a shell or a process manager.
import { spawn } from 'node:child_process'
import path from 'node:path'

const root = process.cwd()
const node = process.execPath

const server = spawn(node, ['--watch', '--no-warnings', 'server/index.js'], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
})

const vite = spawn(node, [path.join('node_modules', 'vite', 'bin', 'vite.js')], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
})

let shuttingDown = false
function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  console.log(`\n[dev] ${signal} received — stopping API and client.`)
  server.kill('SIGINT')
  vite.kill('SIGINT')
  setTimeout(() => process.exit(0), 900)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

server.on('exit', (code) => {
  if (!shuttingDown && code !== 0) {
    console.error(`[dev] API exited with code ${code}.`)
    shutdown('API exit')
  }
})

vite.on('exit', (code) => {
  if (!shuttingDown && code !== 0) {
    console.error(`[dev] Vite exited with code ${code}.`)
    shutdown('Vite exit')
  }
})
