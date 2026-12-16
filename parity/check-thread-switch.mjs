// Run with the Next server on :3000: node parity/check-thread-switch.mjs [baseURL]
// Then checks booking actions: Cal.com with campaign tags only, Share-only menu, inert bubbles.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.argv[2] || 'http://localhost:3000'
const browser = await chromium.launch()
async function run(viewport) {
  const context = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  await page.addInitScript(() => { delete Navigator.prototype.share })
  const cal = []
  await page.route('https://cal.com/**', r => { cal.push(r.request().url()); return r.abort('aborted') })
  const errors = []
  page.on('pageerror', e => errors.push(e.stack))
  const desktop = viewport.width >= 900
  const chat = () => page.locator('[data-vt-replies]').locator('xpath=ancestor::*[contains(@style,"overflow")][1]')
  const text = () => chat().evaluate(el => el.innerText)
  const settled = () => page.locator('[data-vt-replies] button').first().waitFor({ state: 'visible', timeout: 20000 })
    .then(() => page.waitForFunction(() => getComputedStyle(document.querySelector('[data-vt-replies] button')).opacity === '1'))
  const typing = () => page.getByLabel(/is typing/).count()
  async function open(id) {
    if (desktop && !(await page.locator(`[data-vt-row="${id}"]`).isVisible())) await page.getByRole('button', { name: 'Show sidebar' }).click()
    else if (!desktop && !(await page.locator(`[data-vt-row="${id}"]`).isVisible())) await page.getByRole('button', { name: 'Back to All conversations' }).click()
    await page.locator(`[data-vt-row="${id}"]`).click()
  }

  await page.goto(base + '/directory?utm_source=fixture&ref=private')
  const button = name => page.getByRole('button', { name, exact: true })
  await button('Grid view').click()
  await page.reload()
  await page.locator('[data-vt-row="live-wide"]').waitFor()
  assert.equal(await button('Grid view').getAttribute('aria-pressed'), 'true')
  await button('List view').click()
  const filters = button('Show: All conversations')
  await filters.press('Enter')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.locator('[role="menuitemradio"]:focus').innerText(), 'Saved')
  await page.keyboard.press('Escape')
  assert.ok(await filters.evaluate(el => document.activeElement === el))

  await open('live-wide'); await settled()
  await button('More actions').click()
  await page.getByRole('menuitem', { name: 'Save conversation' }).click()
  await page.getByRole('menuitem', { name: 'Remove from saved' }).waitFor()
  await page.keyboard.press('Escape')
  await page.locator('[data-vt-replies] button').first().click(); await page.waitForTimeout(400); await settled()
  const nextCard = button('Next card')
  await nextCard.press('ArrowRight')
  await page.getByLabel(/^Card 2 of /).waitFor()
  await button('Previous card').press('Enter')
  await page.getByLabel(/^Card 1 of /).waitFor()
  const liveText = await text()
  await chat().evaluate(el => { el.scrollTop = Math.max(0, el.scrollHeight - el.clientHeight - 60) }); await page.waitForTimeout(800)
  const liveScroll = await chat().evaluate(el => el.scrollTop)
  assert.ok(liveScroll > 0, 'chat is scrollable')

  await open('conversations-now')
  await settled().catch(async e => { await page.screenshot({ path: 'parity/out/switch-fail.png' }); console.log(errors, page.url(), await page.locator('[data-vt-row]').evaluateAll(r => r.map(x => x.dataset.vtRow + ':' + x.offsetParent))); throw e })
  assert.match(await text(), /welcome\sto\sconversations\.now/i)
  assert.doesNotMatch(await text(), /Live\sWide\sby\sDr/, 'no Live Wide rows in the booking thread')
  // Leave mid-reply. The reply must finish on return instead of replaying or hanging.
  await page.locator('[data-vt-replies] button').first().click(); await page.waitForTimeout(200)

  await open('live-wide'); await page.waitForTimeout(150)
  assert.equal(await text(), liveText, 'Live Wide transcript kept, opener not replayed')
  assert.equal(await typing(), 0)
  assert.equal(await chat().evaluate(el => el.scrollTop), liveScroll, 'scroll restored')
  assert.equal(await page.locator('[data-vt-replies] button').first().evaluate(b => getComputedStyle(b).opacity), '1', 'choices restored without entrance')

  await open('conversations-now'); await page.waitForTimeout(150)
  assert.equal(await typing(), 0)
  assert.match(await text(), /People\stext\sa\snumber/, 'interrupted booking reply completed on return')

  const expected = 'https://cal.com/om-mistry-wri7fg/conversations.now?utm_source=fixture'
  const book = async (locator, label) => {
    const before = cal.length
    await locator.click(); await page.waitForTimeout(700)
    assert.deepEqual(cal.slice(before), [expected], label + ' opens Cal.com with campaign tags only')
  }
  await book(page.locator('[data-vt-cta]'), 'header')
  await book(page.getByRole('button', { name: 'Ask anything', exact: true }), 'composer')
  await book(page.locator('[data-vt-replies] button', { hasText: 'Book a call' }), 'final reply')
  const before = cal.length
  await page.locator('[data-vt-fit]').first().click(); await page.waitForTimeout(700)
  assert.equal(cal.length, before, 'booking bubbles are inert')
  assert.equal(await page.getByRole('dialog').count(), 0)
  assert.equal(await page.locator('[data-vt-cta]').getAttribute('aria-label'), 'Book a call with conversations.now')

  await page.getByRole('button', { name: 'More actions' }).first().click()
  assert.deepEqual(await page.getByRole('menuitem').allInnerTexts(), ['Share'])
  await page.getByRole('menuitem', { name: 'Share' }).click(); await page.waitForTimeout(200)
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), new URL(base).origin + '/')
  assert.deepEqual(errors, [])
  console.log('PASS ' + viewport.width + 'px: switching keeps transcripts, scroll and choices; booking actions go to Cal.com; Share only.')
  await context.close()
}
try {
  await run({ width: 1440, height: 900 })
  await run({ width: 390, height: 844 })
} finally {
  await browser.close()
}
