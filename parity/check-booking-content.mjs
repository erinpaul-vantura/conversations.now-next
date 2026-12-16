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
  vm.runInNewContext(code, { exports, require: n => deps[n] ?? {}, window: { innerWidth: 1200 }, fetch: globalThis.fetch, Set })
  return exports
}
let missing = null
globalThis.fetch = async path => path === missing ? { ok: false } : { ok: true, json: async () => JSON.parse(readFileSync('public' + path, 'utf8')) }
const content = mod('site/content.ts')
const flow = mod('site/conversation/flow.ts')
const signal = new AbortController().signal

const plain = await content.loadContent(signal)
assert.deepEqual([...plain.entries.map(e => e.id)], ['live-wide'], 'default load is unchanged')

const data = await content.loadContent(signal, true)
assert.deepEqual([...data.entries.map(e => e.id)], ['conversations-now', 'live-wide'])
assert.deepEqual([...data.featured], ['conversations-now', 'live-wide'])
assert.equal(data.entries[1].flow.opener.length, plain.entries[0].flow.opener.length, 'Live Wide keeps its flow')
const entry = data.entries[0]
for (const src of [entry.wallpaper.src, data.icons[entry.iconKey].src, data.icons['live-wide']?.src].filter(Boolean)) {
  assert.ok(src.startsWith('/'), src)
  assert.ok(existsSync('public' + src), 'missing asset ' + src)
}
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

missing = '/booking-chat/content-conversations.json'
const fallback = await content.loadContent(signal, true)
assert.deepEqual([...fallback.entries.map(e => e.id)], ['live-wide'], 'Live Wide survives a missing booking file')

console.log('PASS booking content: ' + cases + ' flow paths, assets resolve, Live Wide unchanged and survives booking failure.')
