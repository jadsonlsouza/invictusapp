#!/usr/bin/env node
/**
 * HTTP-only route benchmark with synthetic Supabase data and fixed API latency.
 * No real credentials, accounts, or database are used. Builds run in an isolated
 * temporary snapshot, never in the working tree's .next directory.
 *
 * node scripts/navigation-benchmark.mjs --ref HEAD --label before
 * node scripts/navigation-benchmark.mjs --label after --expect-loading
 * Optional: --latency 40 --runs 3 --app-port 4311 --api-port 4312 --keep
 * Timings describe server HTTP responses, not browser click-to-paint performance.
 */
import { createServer } from 'node:http'
import { createHmac } from 'node:crypto'
import { cp, mkdtemp, rm, symlink } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { performance } from 'node:perf_hooks'
import { setTimeout as delay } from 'node:timers/promises'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const option = (name, fallback) => {
  const index = args.indexOf(name)
  return index === -1 ? fallback : args[index + 1]
}
const latencyMs = Number(option('--latency', '40'))
const runs = Number(option('--runs', '3'))
const appPort = Number(option('--app-port', '4311'))
const apiPort = Number(option('--api-port', '4312'))
const ref = option('--ref', null)
const label = option('--label', ref || 'working-tree')
const expectLoading = args.includes('--expect-loading')
if (![latencyMs, runs, appPort, apiPort].every(Number.isFinite) || latencyMs < 0 || runs < 1) {
  throw new Error('Invalid numeric benchmark options')
}

const appUrl = `http://127.0.0.1:${appPort}`
const apiUrl = `http://127.0.0.1:${apiPort}`
const userId = 'a0000000-0000-4000-8000-000000000001'
const dateAt = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10)
const user = {
  id: userId, aud: 'authenticated', role: 'authenticated',
  email: 'synthetic-patient@example.invalid',
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: { full_name: 'Synthetic Patient' },
  created_at: '2026-01-01T00:00:00Z',
}
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
const tokenPrefix = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
  sub: userId, aud: 'authenticated', role: 'authenticated', email: user.email,
  iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600,
})}`
const accessToken = `${tokenPrefix}.${createHmac('sha256', 'synthetic-local-only').update(tokenPrefix).digest('base64url')}`
const cookie = `sb-127-auth-token=base64-${encode({
  access_token: accessToken, refresh_token: 'synthetic-refresh-token', token_type: 'bearer',
  expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user,
})}`

const mealNames = ['Café da Manhã', 'Lanche da Manhã', 'Almoço', 'Lanche da Tarde', 'Jantar', 'Ceia']
const data = {
  profiles: [{ ...user, full_name: 'Synthetic Patient', role: 'patient', anamnese_completed_at: null, timezone: 'America/Sao_Paulo', week_start_day: 2 }],
  goal_versions: [{ id: 'synthetic-goal', user_id: userId, valid_from: '2026-01-01', valid_until: null, food_compliance_target_percent: 80, workout_weekly_target: 4, workout_target_duration_minutes: 60, cardio_weekly_target_minutes: 120, cardio_weekly_target_sessions: 4, water_daily_target_ml: 3000, sleep_min_minutes: 420, sleep_ideal_minutes: 480 }],
  meal_definitions: mealNames.map((name, index) => ({ id: `meal-${index}`, user_id: userId, name, display_order: index, is_active: true })),
  workout_schedule: Array.from({ length: 7 }, (_, weekday) => ({ user_id: userId, weekday, type: weekday < 5 ? 'training' : 'rest', planned_duration_minutes: 60 })),
  cardio_schedule: Array.from({ length: 7 }, (_, weekday) => ({ user_id: userId, weekday, planned: weekday < 5, planned_duration_minutes: 30 })),
  daily_logs: [], meal_logs: [], workout_logs: [], cardio_logs: [], water_logs: [], sleep_logs: [], xp_events: [],
}
for (let index = 0; index < 84; index++) {
  const id = `day-${index}`
  const date = dateAt(index)
  const common = { daily_log_id: id, user_id: userId }
  const meals = data.meal_definitions.map((meal) => ({ ...common, id: `${id}-${meal.id}`, meal_definition_id: meal.id, status: 'yes', notes: '' }))
  const workout = { ...common, id: `${id}-workout`, status: 'yes', duration_minutes: 60 }
  const cardio = { ...common, id: `${id}-cardio`, performed: true, duration_minutes: 30 }
  const water = { ...common, id: `${id}-water`, amount_ml: 2500, logged_at: `${date}T12:00:00Z` }
  const sleep = { ...common, id: `${id}-sleep`, sleep_minutes: 480, sleep_score: 8 }
  data.daily_logs.push({ id, user_id: userId, date, finalized_at: index ? `${date}T21:00:00Z` : null, daily_score: 90, daily_xp: 75, is_invictus_day: !!index, meal_logs: meals, workout_logs: [workout], cardio_logs: [cardio], water_logs: [water], sleep_logs: [sleep] })
  data.meal_logs.push(...meals)
  data.workout_logs.push(workout)
  data.cardio_logs.push(cardio)
  data.water_logs.push(water)
  data.sleep_logs.push(sleep)
  data.xp_events.push({ user_id: userId, amount: 75 })
}

let requests = []
let unexpectedRequests = []
const fixture = createServer(async (request, response) => {
  const url = new URL(request.url, apiUrl)
  const kind = url.pathname.startsWith('/auth/') ? 'auth' : 'rest'
  requests.push({ kind, path: url.pathname, query: url.search })
  await delay(latencyMs)
  response.setHeader('Content-Type', 'application/json')
  if (request.method === 'GET' && url.pathname === '/auth/v1/user' && request.headers.authorization === `Bearer ${accessToken}`) {
    response.end(JSON.stringify(user))
    return
  }
  const table = url.pathname.replace('/rest/v1/', '')
  if (request.method !== 'GET' || !Array.isArray(data[table])) {
    unexpectedRequests.push(`${request.method} ${url.pathname}`)
    response.writeHead(400)
    response.end(JSON.stringify({ message: 'Unsupported synthetic API request' }))
    return
  }
  let rows = [...data[table]]
  for (const [key, expression] of url.searchParams) {
    if (['select', 'order', 'limit', 'offset'].includes(key)) continue
    const operator = expression.slice(0, expression.indexOf('.'))
    const value = expression.slice(expression.indexOf('.') + 1)
    if (operator === 'eq') rows = rows.filter((row) => String(row[key]) === value)
    else if (operator === 'is' && value === 'null') rows = rows.filter((row) => row[key] == null)
    else if (operator === 'gte') rows = rows.filter((row) => String(row[key]) >= value)
    else if (operator === 'lte') rows = rows.filter((row) => String(row[key]) <= value)
    else if (operator === 'in') {
      const values = value.slice(1, -1).split(',').map((item) => item.replaceAll('"', ''))
      rows = rows.filter((row) => values.includes(String(row[key])))
    } else unexpectedRequests.push(`Unsupported filter ${key}=${expression}`)
  }
  for (const order of (url.searchParams.get('order') || '').split(',').reverse()) {
    const [key, direction] = order.split('.')
    if (key) rows.sort((a, b) => String(a[key]).localeCompare(String(b[key])) * (direction === 'desc' ? -1 : 1))
  }
  const offset = Number(url.searchParams.get('offset') || 0)
  rows = rows.slice(offset, url.searchParams.has('limit') ? offset + Number(url.searchParams.get('limit')) : undefined)
  response.setHeader('Content-Range', `0-${Math.max(0, rows.length - 1)}/${rows.length}`)
  response.end(JSON.stringify(request.headers.accept?.includes('application/vnd.pgrst.object+json') ? rows[0] || null : rows))
})

const childEnvironment = {
  PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR,
  NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
  NEXT_PUBLIC_SUPABASE_URL: apiUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'synthetic-publishable-key',
  SUPABASE_SERVICE_ROLE_KEY: 'synthetic-service-role-key',
  NEXT_PUBLIC_SITE_URL: appUrl,
}
const run = (command, commandArgs, cwd, extra = {}) => new Promise((resolveRun, reject) => {
  const child = spawn(command, commandArgs, { cwd, env: childEnvironment, stdio: 'inherit', ...extra })
  child.once('error', reject)
  child.once('exit', (code) => code === 0 ? resolveRun() : reject(new Error(`${command} exited with ${code}`)))
})
const listen = (server, port) => new Promise((resolveListen, reject) => {
  server.once('error', reject)
  server.listen(port, '127.0.0.1', resolveListen)
})
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
const directory = await mkdtemp(join(tmpdir(), 'invictus-navigation-benchmark-'))
let app
let serverOutput = ''
const close = async () => {
  if (app && app.exitCode == null) {
    const exited = new Promise((resolveExit) => app.once('exit', resolveExit))
    app.kill('SIGTERM')
    await Promise.race([exited, delay(5000)])
    if (app.exitCode == null) app.kill('SIGKILL')
  }
  await new Promise((resolveClose) => fixture.close(resolveClose))
  if (!args.includes('--keep')) {
    // Only remove this exact path returned by mkdtemp; never a caller path.
    if (basename(directory).startsWith('invictus-navigation-benchmark-')) await rm(directory, { recursive: true, force: true })
  }
}

try {
  console.log(`Preparing ${label}: local API latency ${latencyMs}ms, ${runs} measured samples per route.`)
  if (ref) {
    await new Promise((resolveArchive, reject) => {
      const archive = spawn('git', ['archive', '--format=tar', ref], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] })
      const unpack = spawn('tar', ['-xf', '-', '-C', directory], { stdio: ['pipe', 'inherit', 'inherit'] })
      archive.stdout.pipe(unpack.stdin)
      const codes = []
      for (const child of [archive, unpack]) {
        child.once('error', reject)
        child.once('exit', (code) => {
          codes.push(code)
          if (code) reject(new Error(`Snapshot failed: ${code}`))
          else if (codes.length === 2) resolveArchive()
        })
      }
    })
  } else {
    const excluded = new Set(['.git', '.next', 'node_modules', '.worktrees', '.vercel', '.openai', 'test-results', 'playwright-report'])
    await cp(root, directory, { recursive: true, filter: (path) => !excluded.has(basename(path)) && !basename(path).startsWith('.env') })
  }
  await symlink(join(root, 'node_modules'), join(directory, 'node_modules'), 'dir')
  await listen(fixture, apiPort)
  await run(process.execPath, [join(root, 'node_modules/next/dist/bin/next'), 'build', '--webpack'], directory)
  app = spawn(process.execPath, [join(root, 'node_modules/next/dist/bin/next'), 'start', '--hostname', '127.0.0.1', '--port', String(appPort)], { cwd: directory, env: childEnvironment, stdio: ['ignore', 'pipe', 'pipe'] })
  app.on('error', (error) => { serverOutput += String(error) })
  app.stdout.on('data', (chunk) => { serverOutput += chunk.toString() })
  app.stderr.on('data', (chunk) => { serverOutput += chunk.toString() })
  let ready = false
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const response = await fetch(`${appUrl}/login`)
      await response.text()
      if (response.ok) { ready = true; break }
    } catch { /* Local server is starting. */ }
    if (app.exitCode != null) throw new Error(`Server exited: ${serverOutput}`)
    await delay(100)
  }
  if (!ready) throw new Error(`Server did not start: ${serverOutput}`)

  const results = []
  for (const [route, expectedText] of [
    ['/paciente', 'Score do Dia'],
    ['/paciente/metas', 'Minhas Metas'],
    ['/paciente/analise', 'Painel de Análise'],
    ['/paciente/historico', 'Histórico Diário'],
  ]) {
    const samples = []
    for (let sample = 0; sample <= runs; sample++) {
      requests = []
      const started = performance.now()
      const response = await fetch(`${appUrl}${route}`, { headers: { cookie, 'user-agent': 'InvictusSyntheticBenchmark/1.0' }, redirect: 'manual' })
      let firstChunkMs = null
      let html = ''
      for await (const chunk of response.body) {
        firstChunkMs ??= performance.now() - started
        html += Buffer.from(chunk).toString()
      }
      const fullMs = performance.now() - started
      if (response.status !== 200 || !html.includes(expectedText) || /id="__next_error__"|Application error:|Internal Server Error/.test(html)) {
        throw new Error(`${route} failed: HTTP ${response.status}, expected page text ${JSON.stringify(expectedText)}. ${serverOutput.slice(-4000)}`)
      }
      const loadingShown = /role="status"|aria-busy="true"|Carregando/.test(html)
      if (expectLoading && !loadingShown) throw new Error(`${route} did not stream the expected loading UI`)
      if (sample) samples.push({ firstChunkMs, fullMs, authCalls: requests.filter((item) => item.kind === 'auth').length, queries: requests.filter((item) => item.kind === 'rest').length, loadingShown })
    }
    results.push({ route, firstChunkMs: Math.round(median(samples.map((sample) => sample.firstChunkMs))), fullMs: Math.round(median(samples.map((sample) => sample.fullMs))), authCalls: median(samples.map((sample) => sample.authCalls)), queries: median(samples.map((sample) => sample.queries)), loadingShown: samples.every((sample) => sample.loadingShown) })
  }
  if (unexpectedRequests.length) throw new Error(`Unsupported fixture calls: ${[...new Set(unexpectedRequests)].join(', ')}`)
  if (/\b(?:TypeError|ReferenceError|UnhandledPromiseRejection|uncaughtException)\b/.test(serverOutput)) throw new Error(`Server emitted an error: ${serverOutput}`)
  console.log(JSON.stringify({ label, mode: 'HTTP document streaming (not browser navigation timing)', latencyMs, runs, daysOfSyntheticData: 84, results }, null, 2))
  if (args.includes('--keep')) console.log(`Retained isolated snapshot: ${directory}`)
} finally {
  await close()
}
