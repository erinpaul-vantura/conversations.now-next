// Run: node parity/check-booking-content.mjs
// Loads site/content.ts with a stubbed fetch and walks every booking flow path with site/conversation/flow.ts.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import vm from 'node:vm'

const ts = createRequire(import.meta.url)('typescript')
const mod = (file, deps = {}) => {
  const exports = {}
  const code = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(code, { exports, require: n => deps[n] ?? {}, window: { innerWidth: 1200 }, fetch: globalThis.fetch, URL, process: { env: {} }, Set })
  return exports
}
let missing = null
globalThis.fetch = async path => path === missing ? { ok: false } : { ok: true, json: async () => JSON.parse(readFileSync('public' + path, 'utf8')) }
const clients = mod('site/clients.ts')
const content = mod('site/content.ts', { './clients': clients })
const flow = mod('site/conversation/flow.ts')
const { article } = mod('site/information/articleData.ts')
const signal = new AbortController().signal

function checkPage(entry, view) {
  const doc = entry.companion?.drafts?.[view]
  const label = entry.id + '/' + view
  assert.ok(doc, 'missing page ' + label)
  assert.doesNotMatch(JSON.stringify(doc), /\{\w+\}/, 'unresolved placeholder in ' + label)
  const info = article({ state: { data, cPanel: { id: entry.id, view } } })
  const paragraphs = [...info.paras, ...info.sections.flatMap(s => s.p)]
  const hasText = paragraphs.some(p => p.segs.some(seg => seg.t.trim()))
  assert.ok(hasText || info.rows.some(row => row.value.trim()), 'empty page ' + label)
}

function checkCards(entry) {
  const { cards, preloadCard, branches } = entry.flow
  const checkKey = key => assert.ok(Object.hasOwn(cards ?? {}, key), entry.id + ' references missing deck ' + key)
  if (preloadCard) checkKey(preloadCard)
  function visit(branch) {
    if (branch.card) checkKey(branch.card)
    branch.options?.forEach(visit)
  }
  branches.forEach(visit)
  for (const card of Object.values(cards ?? {})) {
    assert.ok(Number.isInteger(card.count) && card.count > 0 && Array.isArray(card.alts), 'invalid deck for ' + entry.id)
    for (let i = 1; i <= card.count; i++) {
      const src = card.pattern.replace('{n}', String(i).padStart(2, '0'))
      assert.ok(existsSync('public' + src), 'missing card ' + src)
    }
  }
}

const plain = await content.loadContent(signal)
const companions = [...clients.clients].filter(c => c.id !== clients.bookingId).map(c => c.id)
assert.deepEqual([...plain.entries.map(e => e.id)], companions)
const data = await content.loadContent(signal, true)
assert.deepEqual([...data.entries.map(e => e.id)], [clients.bookingId, ...companions])
const routes = mod('site/routes.ts', { './clients': clients })
assert.equal(new Set(routes.appRoutes).size, routes.appRoutes.length)
for (const client of clients.clients) {
  const entry = data.entries.find(e => e.id === client.id)
  assert.ok(data.categories.some(c => c.id === entry.category), 'unknown category for ' + client.id)
  assert.ok(entry.flow.opener.length && entry.flow.branches.length, 'incomplete flow for ' + client.id)
  checkCards(entry)
  const path = clients.clientPath(client.id)
  const browser = { location: { href: 'https://example.test' + path }, history: {} }
  const router = routes.createBrowserRoutes(browser)
  assert.ok(routes.appRoutes.includes(path))
  assert.equal(router.read().selId, client.id)
  for (const asset of [client.icon, client.touchIcon, client.image, ...client.preload, entry.wallpaper.src, data.icons[entry.iconKey].src]) {
    assert.ok(existsSync('public' + asset), 'missing asset ' + asset)
  }
  if (client.id === clients.bookingId) continue
  for (const view of ['about', 'terms', 'privacy', 'support', 'messages']) {
    if (view !== 'messages') checkPage(entry, view)
    const url = router.companion(client.id, view)
    assert.ok(routes.appRoutes.includes(url))
    browser.location.href = 'https://example.test' + url
    const panel = router.read()
    assert.equal(panel.selId, client.id)
    assert.equal(panel.cPanel?.view ?? (panel.handoff && 'messages'), view)
  }
}
for (const id of data.featured) assert.ok(data.entries.some(entry => entry.id === id), 'unknown featured id ' + id)
const entry = data.entries.find(e => e.id === clients.bookingId)
assert.ok(entry.wallpaper.src.startsWith('/booking-chat/assets/'))

let cases = 0
const check = path => {
  const { choices, messages } = flow.walkFlow(entry, path)
  assert.equal(choices.find(c => c.primary)?.label, 'Book a call', JSON.stringify(path))
  assert.ok(messages.every(m => typeof m.text === 'string' && m.text.length), JSON.stringify(path))
  cases++
}
check([])
let options = 0
entry.flow.branches.forEach((b, i) => {
  check([i]); check(['S' + i]) // 'S' + i is what ?start=<key> resolves to in shell/boot.ts
  ;(b.options || []).forEach((_, j) => { check([i, j]); options++ })
})
assert.deepEqual([...entry.flow.branches.map(b => b.key)], ['how', 'what', 'fit', 'cost'])
assert.equal(options, 11)

for (const client of clients.clients) {
  missing = client.content
  const fallback = await content.loadContent(signal, true)
  assert.deepEqual([...fallback.entries.map(e => e.id)], [...data.entries.filter(e => e.id !== client.id).map(e => e.id)])
}

console.log('PASS ' + cases + ' booking paths, client pages, decks, assets, routes and missing-file isolation for ' + data.entries.length + ' clients.')
