import { test, expect } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import config from './playwright.config.mjs'

const routes = ['/', '/directory', '/live-wide', '/live-wide/messages', '/live-wide/about', '/live-wide/terms',
  '/live-wide/privacy', '/live-wide/contact', '/about', '/terms', '/privacy', '/contact']
const sizes = [{ width: 390, height: 844 }, { width: 820, height: 1180 }, { width: 1440, height: 900 }]

function init() {
  let seed = 42
  Math.random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32
  // React prefers setImmediate over MessageChannel. Keep its work in the
  // same clock tick instead of racing the browser's real message queue.
  window.setImmediate = callback => queueMicrotask(callback)

  // Native decodes and intersection notifications don't run on Playwright's
  // clock. Let each finish in the step that scheduled it, before advancing
  // the app's boot and reply timers. Don't force any element to be visible.
  const decoding = new Set()
  const decode = HTMLImageElement.prototype.decode
  HTMLImageElement.prototype.decode = function () {
    const pending = decode.call(this)
    decoding.add(pending)
    const done = () => decoding.delete(pending)
    pending.then(done, done)
    return pending
  }
  const observed = new WeakMap()
  window.settleFrame = async () => {
    await Promise.allSettled([...decoding])
    const replies = [...document.querySelectorAll('[data-vt-replies]')].filter(el =>
      observed.get(el) !== el.dataset.vtReplies)
    if (!replies.length) return
    await new Promise(resolve => {
      const observer = new IntersectionObserver(() => {
        observer.disconnect()
        resolve()
      })
      for (const el of replies) {
        observed.set(el, el.dataset.vtReplies)
        observer.observe(el)
      }
    })
  }

  // Playwright's clock controls JS timers, but CSS/WAAPI still use real time.
  // Assign creation to the current canonical clock step, even between samples.
  window.animationTime = 0
  const starts = new WeakMap()
  function hold(a) {
    if (a.playState !== 'running' || starts.has(a)) return
    starts.set(a, window.animationTime)
    a.pause()
    a.currentTime = 0
  }
  function freeze() {
    for (const a of document.getAnimations()) hold(a)
  }
  new MutationObserver(freeze).observe(document, { subtree: true, childList: true, attributes: true })
  document.addEventListener('animationstart', freeze, true)
  document.addEventListener('transitionrun', freeze, true)
  const animate = Element.prototype.animate
  Element.prototype.animate = function (...args) {
    const a = animate.apply(this, args)
    hold(a)
    return a
  }
  window.sample = ms => {
    freeze()
    const records = []
    for (const a of document.getAnimations()) {
      if (!starts.has(a)) continue
      const time = ms - starts.get(a)
      const effect = a.effect
      if (time >= effect.getComputedTiming().endTime) {
        if (a.playState !== 'finished') a.finish()
        continue
      }
      a.currentTime = time
      const { duration, delay, easing, fill, iterations } = effect.getTiming()
      const path = []
      for (let el = effect.target; el && el.id !== 'app' && el !== document.body; el = el.parentElement) {
        const label = el.getAttribute('aria-label')
        if (label) { path.unshift(el.localName + '[aria-label=' + JSON.stringify(label) + ']'); break }
        path.unshift(el.localName + ':nth-child(' + (1 + [...el.parentElement.children].indexOf(el)) + ')')
      }
      records.push({ target: path.join(' > '), name: a.animationName || a.transitionProperty || 'WAAPI',
        time, keyframes: effect.getKeyframes(), duration, delay, easing, fill,
        iterations: iterations === Infinity ? 'Infinity' : iterations })
    }
    return records
  }
}

async function ready(page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].filter(img => img.currentSrc || img.src).map(img => img.decode()))
  })
}

async function capture(page, route, production = false) {
  const { project, title, config } = test.info()
  const target = title.split(' ')[0].slice(1)
  const dir = 'out/' + (process.env.CAPTURE_DIR || target) + '/' + project.name
  await mkdir(dir, { recursive: true })
  const base = config.metadata[target]
  page.on('pageerror', error => console.error(title, error.message))
  page.on('console', msg => { if (msg.type() === 'error') console.error(title, msg.text()) })
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
  await page.addInitScript(init)
  // Only this flow needs the production hostname to enable the verified QR.
  // Fulfil every request locally. Never follow an upstream redirect or SMS link.
  const origin = production ? 'https://www.conversations.now' : base
  if (production) await page.route('**/*', async r => {
    const url = new URL(r.request().url())
    if (url.origin !== origin) return r.abort()
    const response = await r.fetch({ url: base + url.pathname + url.search, maxRedirects: 0 })
    await r.fulfill({ response })
  })
  const response = await page.goto(origin + route)
  expect(response.ok()).toBeTruthy()
  // Network idle can precede content hydration, especially on busy WebKit.
  const content = route === '/' ? book(page) : route === '/directory' ? row(page) : route.endsWith('/messages') ? page.getByRole('dialog')
    : route === '/live-wide' ? pill(page) : page.getByRole('heading', { level: 1 }).last()
  await content.waitFor({ state: 'attached' })
  await page.waitForLoadState('networkidle')
  await ready(page)
  let ms = 0
  const samples = []
  async function tick(delta) {
    // A reply group can mount between samples. Use a sub-frame step that
    // divides both the 250 ms sample interval and the 300 ms reveal delay.
    const playback = (title.endsWith(' chat') || title.endsWith(' booking')) && ms >= 2000
    // Boot polls decoded wallpapers every 90 ms. Flush the first decode
    // before the next poll, even when the first sample is at 250 ms.
    const step = playback ? 10 : ms === 0 ? 90 : delta
    const end = ms + delta
    while (ms < end) {
      const next = Math.min(ms + step, end)
      await page.evaluate(t => { window.animationTime = t }, next)
      await page.clock.runFor(next - ms)
      await page.evaluate(() => window.settleFrame())
      ms = next
    }
    const animations = await page.evaluate(t => window.sample(t), ms)
    samples.push({ ms, animations })
  }
  async function sampleFor(duration) {
    const start = ms
    // Sample on either side of the boot removal and first typing change.
    for (const t of [0, 250, 500, 750, 1000, 1100, 1500, 1750, 2000]) {
      if (t < duration) await tick(start + t - ms)
    }
    await tick(start + duration - ms)
  }
  await sampleFor(2000)
  return async (step = '', advance = 0) => {
    if (advance) await sampleFor(advance)
    await ready(page)
    await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.ready.then(() => null))))
    const trace = await page.evaluate(ms => ({
      title: document.title, url: location.pathname + location.search + location.hash,
      head: [...document.head.querySelectorAll('link[rel="canonical"], link[rel*="icon"], meta[property^="og:"], meta[name="theme-color"]')] // href compares the resolved path: the old site wrote it relative to <base>.
        .map(el => JSON.stringify(Object.fromEntries([...el.attributes].map(a => [a.name, a.name === "href" ? el.href.replace(location.origin, "") : a.value]).sort()))).sort(),
      ms, animations: window.sample(ms),
    }), ms)
    const file = dir + '/' + title.split(' ')[1] + step
    await page.screenshot({ path: file + '.png', fullPage: true })
    await writeFile(file + '.json', JSON.stringify({ ...trace, samples }, null, 2))
  }
}

const button = (page, name) => page.getByRole('button', { name })
const row = page => button(page, /^Live Wide Brain/)
const pill = page => button(page, 'Open Live Wide in Messages')
const book = page => button(page, 'Book a call with conversations.now')

for (const [target, baseURL] of Object.entries(config.metadata)) test.describe(target, () => {
  test.use({ baseURL })
  for (const viewport of sizes) for (const colorScheme of ['light', 'dark'])
    for (const reducedMotion of ['reduce', 'no-preference']) test.describe(() => {
      test.use({ viewport, colorScheme, contextOptions: { reducedMotion } })
      for (const route of routes) {
        const key = [route.slice(1).replace('/', '-') || 'home', viewport.width, colorScheme, reducedMotion].join('_')
        test('@' + target + ' ' + key, async ({ page }) => {
          const snap = await capture(page, route)
          expect(await page.evaluate(([color, motion]) =>
            matchMedia("(prefers-color-scheme: " + color + ")").matches &&
            matchMedia("(prefers-reduced-motion: " + motion + ")").matches, [colorScheme, reducedMotion])).toBe(true)
          await snap()
        })
      }
    })

  test.use({ viewport: sizes[2], colorScheme: 'light', contextOptions: { reducedMotion: 'no-preference' } })
  for (const viewport of [sizes[0], sizes[2]]) test.describe(() => {
    test.use({ viewport })
    test('@' + target + ' directory-' + viewport.width, async ({ page }) => {
      const snap = await capture(page, '/directory')
      await snap('-start')
      await row(page).press('Enter')
      await page.waitForURL('**/live-wide')
      await snap('-open', 1500)
      // Desktop replaces the entry and hides the directory. Mobile pushes it.
      await button(page, viewport.width === 390 ? 'Back to All conversations' : 'Show sidebar').click()
      if (viewport.width === 390) await row(page).waitFor()
      await snap('-back', 1000)
      await expect(row(page)).toBeVisible()
    })
  })

  test('@' + target + ' booking', async ({ page }) => {
    const snap = await capture(page, '/')
    await snap('-2000')
    for (let t = 3000; t <= 7000; t += 1000) await snap('-' + t, 1000)
    await expect(page.getByRole('group', { name: 'Suggested replies' })).toBeVisible()
  })

  test('@' + target + ' chat', async ({ page }) => {
    const snap = await capture(page, '/live-wide')
    await snap('-2000')
    for (let t = 3000; t <= 7000; t += 1000) await snap('-' + t, 1000)
    await expect(page.getByRole('group', { name: 'Suggested replies' })).toBeVisible()
  })

  test.describe(() => {
    // The site attempts an sms: navigation on Mac/iOS/Android.
    test.use({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/605.1.15 Safari/605.1.15' })
    test('@' + target + ' handoff', async ({ page }) => {
      const snap = await capture(page, '/live-wide', true)
      await button(page, 'Ask Live Wide anything. Opens Messages').press('Enter')
      await snap('-qr', 1000)
      await expect(page.getByRole('dialog')).toHaveCSS('opacity', '1')
      await expect(page.getByRole('link', { name: /^QR code/ })).toBeVisible()
      await page.keyboard.press('Escape')
      await snap('-closed', 1000)
      await expect(page.getByRole('dialog')).toBeHidden()
    })
  })

  test('@' + target + ' states', async ({ page }) => {
    const snap = await capture(page, '/live-wide')
    for (const [name, el] of [['row', row(page)], ['pill', pill(page)]]) {
      await el.hover()
      await snap('-' + name + '-hover', 500)
      await page.mouse.move(0, 0)
      await el.focus()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Shift+Tab')
      await expect(el).toBeFocused()
      await snap('-' + name + '-focus', 500)
    }
  })
})
