#!/usr/bin/env node
// Screenshot every screen of a web app on desktop and mobile. Needs Node 22+ and Chrome or Chromium.
//
//   node shots.mjs --base http://localhost:3000 --out DIR / /orders /settings
//   node shots.mjs --base http://localhost:3000 --out DIR --list screens.json
//
// screens.json: ["/", {"name": "orders-new-modal", "path": "/orders", "js": "document.querySelector('#new').click()"}]
//   "js" runs after the page loads (await allowed): open a modal, switch a tab, trigger an error.
//   "anon": true opens the screen signed out, when --login or --profile is used.
// --login FILE  sign in first, then capture every screen in that session. Example:
//   { "path": "/login", "steps": [
//       { "fill": "#email", "file": "/tmp/x/email" }, { "fill": "#password", "env": "TEST_PASSWORD" },
//       { "click": "text=Sign in" }, { "fill": "#code", "waitFile": "/tmp/x/code" }, { "click": "text=Verify" } ],
//     "done": "/dashboard" }
//   "fill" takes its value from a file, an environment variable, or a file that will appear later (one-time code,
//   waits 10 min). Never write a secret here. "click" takes a selector or text=LABEL. "done" is optional: a path or
//   selector that proves the login worked.
// --profile DIR keep the session in DIR and reuse it next time. It holds live credentials: keep it out of
//               the repository and delete it when done. Use a visible folder inside the home folder.
// --init FILE   script run before every page loads (test session in localStorage, mocked fetch)
// --dark        emulate the dark color scheme
// --wait MS     extra wait after load and after "js" (default 600)
// --jobs N      tabs open at once (default 3)
// --chrome PATH browser to use (or the CHROME_PATH variable)
//
// Per screen and size: NAME.SIZE.png is the real viewport. If the page is longer, NAME.SIZE.full-N.png
// are slices from top to bottom. report.json has everything printed here.
import { spawn } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const SIZES = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
}
const SLICE = { desktop: 1400, mobile: 1300 }
const MAX_HEIGHT = 20000
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'

const opt = { wait: '600', jobs: '3' }, paths = []
const argv = process.argv.slice(2)
while (argv.length) {
  const a = argv.shift()
  if (a === '--dark') opt.dark = true
  else if (a.startsWith('--')) opt[a.slice(2)] = argv.shift()
  else paths.push(a)
}
const screens = [...paths, ...(opt.list ? JSON.parse(readFileSync(opt.list, 'utf8')) : [])]
  .map(s => (typeof s === 'string' ? { path: s } : s))
if (!opt.base || !opt.out || !screens.length) {
  console.error('Usage: node shots.mjs --base URL --out DIR [--list FILE] [--init FILE] [--dark] [PATH...]')
  process.exit(2)
}
const used = new Set()
for (const s of screens) {
  const base = (s.name || s.path).replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'home'
  let n = base
  for (let i = 2; used.has(n); i++) n = `${base}-${i}`
  used.add(s.name = n)
}

const chrome = [opt.chrome, process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/snap/bin/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(p => p && existsSync(p))
if (!chrome) { console.error('No Chrome or Chromium found. Pass --chrome PATH.'); process.exit(2) }

const out = resolve(opt.out)
mkdirSync(out, { recursive: true })
// In the home folder and not hidden: Chromium installed as a snap can't write elsewhere.
const keep = Boolean(opt.profile)
const profile = keep ? resolve(opt.profile) : mkdtempSync(join(homedir(), 'unslop-chrome-'))
mkdirSync(profile, { recursive: true, mode: 0o700 })
if (keep) chmodSync(profile, 0o700)
// Chrome drops session cookies and sessionStorage when it closes, so they are kept here.
const sessionFile = join(profile, 'unslop-session.json')
const login = opt.login && JSON.parse(readFileSync(opt.login, 'utf8'))
let session = existsSync(sessionFile) ? JSON.parse(readFileSync(sessionFile, 'utf8')) : null
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
  '--hide-scrollbars', '--disable-gpu', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] })
const exited = new Promise(r => proc.once('exit', r))

const sleep = ms => new Promise(r => setTimeout(r, ms))
let ws, seq = 0
const pending = new Map(), listeners = new Set()
const send = (method, params = {}, sessionId) => new Promise((ok, fail) => {
  const id = ++seq
  const timer = setTimeout(() => { pending.delete(id); fail(new Error(`${method} timed out`)) }, 45000)
  pending.set(id, { ok, fail, timer })
  ws.send(JSON.stringify({ id, method, params, sessionId }))
})

async function connect() {
  const url = await new Promise((ok, fail) => {
    let log = ''
    const timer = setTimeout(() => fail(new Error(`Chrome did not start:\n${log}`)), 30000)
    proc.once('error', fail)
    proc.once('exit', c => fail(new Error(`Chrome exited (${c}):\n${log}`)))
    proc.stderr.on('data', d => {
      log += d
      const m = log.match(/DevTools listening on (ws:\S+)/)
      if (m) { clearTimeout(timer); ok(m[1]) }
    })
  })
  ws = new WebSocket(url)
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = () => fail(new Error('Could not connect to Chrome')) })
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data), p = pending.get(m.id)
    if (!p) return listeners.forEach(f => f(m))
    pending.delete(m.id); clearTimeout(p.timer)
    m.error ? p.fail(new Error(m.error.message)) : p.ok(m.result)
  }
}

// Runs in the page: scroll through it so lazy and scroll-triggered content loads.
const WARM = `(async () => {
  const s = [document.scrollingElement, ...document.querySelectorAll('*')].filter(e => e && e.scrollHeight > e.clientHeight + 50
    && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY)) && e.clientWidth > innerWidth / 2)
  for (const e of s) {
    for (let y = 0; y < Math.min(e.scrollHeight, ${MAX_HEIGHT}); y += innerHeight * 0.8) { e.scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 80)) }
    e.scrollTo({ top: 0, behavior: 'instant' })
  }
})()`
// Runs in the page: page height, content hidden in an inner scroll area, sideways overflow.
const MEASURE = `(() => {
  const r = document.scrollingElement, w = document.documentElement.clientWidth
  const inner = Math.max(0, ...[...document.querySelectorAll('*')].filter(e => e !== r && e !== document.body && e.clientWidth > innerWidth / 2
    && e.clientHeight > innerHeight / 3 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map(e => e.scrollHeight - e.clientHeight))
  const wide = r.scrollWidth - w
  const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/).slice(0, 3).join('.') : '')
  const who = wide > 1 ? [...document.body.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > w + 1).slice(0, 3).map(name) : []
  return { height: r.scrollHeight, inner, wide, who, url: location.pathname + location.search, text: document.body.innerText.trim().length }
})()`

const trim = p => p.split('?')[0].replace(/\/$/, '')

async function openTab(size, signedIn) {
  const browserContextId = signedIn ? undefined : (await send('Target.createBrowserContext')).browserContextId
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const cdp = (m, p) => send(m, p, sessionId)
  const problems = []
  let active = 0, last = Date.now(), loaded = false
  const docs = []
  const on = m => {
    if (m.sessionId !== sessionId) return
    const p = m.params
    if (m.method === 'Network.requestWillBeSent') { active++; last = Date.now() }
    if (m.method === 'Network.loadingFinished' || m.method === 'Network.loadingFailed') { active--; last = Date.now() }
    if (m.method === 'Network.responseReceived' && p.type === 'Document') docs.push([p.frameId, p.response.status])
    if (m.method === 'Page.loadEventFired') loaded = true
    if (m.method === 'Page.javascriptDialogOpening') cdp('Page.handleJavaScriptDialog', { accept: false }).catch(() => {})
    if (m.method === 'Runtime.exceptionThrown') problems.push('page error: ' + (p.exceptionDetails.exception?.description || p.exceptionDetails.text).split('\n')[0])
  }
  listeners.add(on)
  const run = async js => {
    const r = await cdp('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).split('\n')[0])
    return r.result.value
  }
  // Idle: nothing requested for 500 ms. Open streams never finish, so give up after 10 s.
  const settle = async () => {
    const end = Date.now() + 10000
    while (Date.now() < end && !(active <= 0 && Date.now() - last > 500)) await sleep(100)
    await sleep(Number(opt.wait))
  }
  const metrics = SIZES[size]
  await Promise.all(['Page', 'Runtime', 'Network'].map(d => cdp(`${d}.enable`)))
  await cdp('Emulation.setDeviceMetricsOverride', metrics)
  if (metrics.mobile) {
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true })
    await cdp('Emulation.setUserAgentOverride', { userAgent: IPHONE })
  }
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: opt.dark ? 'dark' : 'light' }] })
  if (signedIn && session?.storage) await cdp('Page.addScriptToEvaluateOnNewDocument', { source:
    `if (location.origin === ${JSON.stringify(session.origin)}) for (const [k, v] of Object.entries(${JSON.stringify(session.storage)})) if (sessionStorage.getItem(k) === null) sessionStorage.setItem(k, v)` })
  if (opt.init) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync(opt.init, 'utf8') })
  const go = async path => {
    const target = new URL(path, opt.base)
    loaded = false
    const nav = await cdp('Page.navigate', { url: target.href })
    if (nav.errorText) throw new Error(nav.errorText)
    for (const end = Date.now() + 30000; !loaded && Date.now() < end;) await sleep(50)
    if (!loaded) problems.push('load event never fired')
    await settle()
    const status = docs.filter(([f]) => f === nav.frameId).at(-1)?.[1]
    if (status >= 400) problems.push(`HTTP ${status}`)
    return target
  }
  const close = async () => {
    listeners.delete(on)
    await (browserContextId ? send('Target.disposeBrowserContext', { browserContextId }) : send('Target.closeTarget', { targetId })).catch(() => {})
  }
  return { cdp, run, settle, go, close, problems, metrics }
}

async function signIn() {
  const tab = await openTab('desktop', true), { cdp, run } = tab
  const until = async (what, js, ms) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (await run(js).catch(() => false)) return
    throw new Error(`waited for ${what}`)
  }
  const value = async s => {
    if (s.env) { if (!process.env[s.env]) throw new Error(`variable ${s.env} is empty`); return process.env[s.env] }
    const f = s.file || s.waitFile
    if (!f) throw new Error(`"fill": "${s.fill}" needs file, env or waitFile`)
    if (s.waitFile) {
      console.log(`Waiting for the one-time code in ${f}`)
      for (const end = Date.now() + 600000; !(existsSync(f) && readFileSync(f, 'utf8').trim()); await sleep(500))
        if (Date.now() > end) throw new Error('the one-time code never arrived')
    }
    return readFileSync(f, 'utf8').replace(/\r?\n$/, '')
  }
  try {
    const at = trim(new URL(login.path, opt.base).pathname)
    await tab.go(login.path)
    if (trim(await run('location.pathname')) !== at) console.log('Already signed in')
    else {
      for (const s of login.steps) {
        const sel = s.fill || s.click
        const find = sel.startsWith('text=')
          ? `[...document.querySelectorAll('button, a, [role=button], input[type=submit]')].find(e => (e.innerText || e.value || '').trim() === ${JSON.stringify(sel.slice(5))})`
          : `document.querySelector(${JSON.stringify(sel)})`
        await until(`"${sel}" to be visible and enabled`, `(() => { const e = ${find}; return !!e && !e.disabled && e.getClientRects().length > 0 })()`, 15000)
        if (s.click) { await run(`${find}.click()`); await tab.settle(); continue }
        const text = await value(s)
        await run(`(() => { const e = ${find}; e.focus(); e.select?.() })()`)
        // Real key presses, so split code inputs move to the next box by themselves.
        for (const c of text) {
          await cdp('Input.dispatchKeyEvent', { type: 'keyDown', text: c, key: c })
          await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: c })
        }
      }
      const done = !login.done ? `location.pathname.replace(/\\/$/, '') !== ${JSON.stringify(at)}`
        : login.done.startsWith('/') ? `location.pathname.replace(/\\/$/, '') === ${JSON.stringify(trim(login.done))}`
        : `!!document.querySelector(${JSON.stringify(login.done)})`
      await until('the page after login', done, 20000)
      await tab.settle()
      console.log(`Signed in, now at ${await run('location.pathname')}`)
    }
    session = { loginPath: at, ...await run('({ origin: location.origin, storage: { ...sessionStorage } })') }
  } catch (e) {
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' })
    writeFileSync(join(out, 'login-failed.png'), Buffer.from(data, 'base64'))
    throw new Error(`LOGIN FAILED: ${e.message}. See ${join(out, 'login-failed.png')}`)
  } finally { await tab.close() }
}

async function shoot(screen, size) {
  const signedIn = Boolean(session) && !screen.anon
  const { cdp, run, settle, go, close, problems, metrics } = await openTab(size, signedIn)
  const files = []
  const snap = async (file, clip) => {
    // Wait for two painted frames, or the image may show the page before it scrolled or resized.
    await run('Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), new Promise(r => setTimeout(r, 1000))]).then(() => {})')
    await sleep(150)
    const { data } = await cdp('Page.captureScreenshot', { format: 'png', ...(clip && { clip: { ...clip, scale: 1 }, captureBeyondViewport: true }) })
    writeFileSync(join(out, file), Buffer.from(data, 'base64'))
    files.push(file)
  }
  let info = {}
  try {
    const target = await go(screen.path)
    await run(WARM)
    if (screen.js) { await run(`(async () => { ${screen.js} })()`); await settle() }
    info = await run(MEASURE)
    await snap(`${screen.name}.${size}.png`)
    let height = info.height
    if (info.inner > 50) {
      await cdp('Emulation.setDeviceMetricsOverride', { ...metrics, height: Math.min(metrics.height + info.inner, MAX_HEIGHT) })
      await sleep(300)
      height = Math.max(height, (await run(MEASURE)).height)
    }
    if (height > metrics.height + 50) {
      const full = Math.min(height, MAX_HEIGHT)
      if (height > full) problems.push(`page is ${height}px tall, captured only ${full}px`)
      for (let y = 0, n = 1; y < full; y += SLICE[size], n++)
        await snap(`${screen.name}.${size}.full-${n}.png`, { x: 0, y, width: metrics.width, height: Math.min(SLICE[size], full - y) })
    }
    if (!screen.js && info.url.split('?')[0].replace(/\/$/, '') !== target.pathname.replace(/\/$/, '')) problems.push(`redirected to ${info.url}`)
    if (signedIn && trim(info.url) === session.loginPath && trim(target.pathname) !== session.loginPath) {
      files.length = 0
      throw new Error('sent to the login page, the session is missing or expired')
    }
    if (info.wide > 1) problems.push(`scrolls sideways by ${info.wide}px: ${info.who.join(', ')}`)
    if (!info.text) problems.push('no text on the page, it may not have rendered')
  } catch (e) { problems.push(`FAILED: ${e.message}`) }
  await close()
  return { screen: screen.name, path: screen.path, size, files, problems: [...new Set(problems)] }
}

let failed = 0
try {
  await connect()
  if (session?.cookies) await send('Storage.setCookies', { cookies: session.cookies })
  if (login) await signIn()
  else if (keep && !session) throw new Error(`No saved session in ${profile}. Run once with --login.`)
  const jobs = screens.flatMap(s => Object.keys(SIZES).map(size => [s, size]))
  const report = new Array(jobs.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(Number(opt.jobs), jobs.length) }, async () => {
    while (next < jobs.length) { const i = next++; report[i] = await shoot(...jobs[i]) }
  }))
  for (const r of report) {
    if (!r.files.length) failed++
    console.log(`${r.screen} [${r.size}] ${r.files.length} image(s)${r.problems.map(p => `\n  ! ${p}`).join('')}`)
  }
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2))
  console.log(`\n${screens.length} screens x ${Object.keys(SIZES).length} sizes, ${report.flatMap(r => r.files).length} images, ${failed} failed\n${out}`)
} catch (e) { console.error(e.message); failed++ } finally {
  if (keep && session && ws?.readyState === 1) {
    const { cookies } = await send('Storage.getCookies').catch(() => ({ cookies: session.cookies }))
    writeFileSync(sessionFile, JSON.stringify({ ...session, cookies }), { mode: 0o600 })
  }
  if (ws?.readyState === 1) send('Browser.close').catch(() => {})
  else proc.kill()
  await Promise.race([exited, sleep(5000).then(() => proc.kill('SIGKILL'))])
  for (let i = 0; i < 10 && !keep; i++) {
    try { rmSync(profile, { recursive: true, force: true }); break } catch { await sleep(300) }
  }
  if (!keep && existsSync(profile)) console.error(`Could not delete the temporary profile: ${profile}`)
}
process.exit(failed ? 1 : 0)
