import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const [left = 'ref', right = 'new'] = process.argv.slice(2)
const cases = new Set()
for (const dir of [left, right]) {
  if (!existsSync('out/' + dir)) continue
  for (const path of readdirSync('out/' + dir, { recursive: true })) {
    if (/\.(json|png)$/.test(path)) cases.add(path.replaceAll('\\', '/').replace(/\.\w+$/, ''))
  }
}

// These are two existing trees. pngjs + pixelmatch can compare them strictly
// and emit diff images offline without a test runner or snapshot update mode.
function pixels(a, b, key) {
  if (a.equals(b)) return
  const x = PNG.sync.read(a), y = PNG.sync.read(b)
  const { width, height } = x
  if (width !== y.width || height !== y.height)
    return width + '×' + height + ' vs ' + y.width + '×' + y.height
  const diff = new PNG({ width, height })
  const n = pixelmatch(x.data, y.data, diff.data, width, height, { threshold: 0, includeAA: true })
  if (!n) return
  const path = 'diff/' + key + '.png'
  mkdirSync('out/' + path.slice(0, path.lastIndexOf('/')), { recursive: true })
  writeFileSync('out/' + path, PNG.sync.write(diff))
  return '[' + n + ' pixels](' + path + ')'
}

const rows = []
for (const key of [...cases].sort()) {
  const changes = []
  for (const ext of ['png', 'json']) {
    const paths = [left, right].map(dir => 'out/' + dir + '/' + key + '.' + ext)
    if (paths.some(p => !existsSync(p))) {
      changes.push(...paths.filter(p => !existsSync(p)).map(p => 'missing ' + p))
      continue
    }
    const [a, b] = paths.map(p => readFileSync(p))
    if (ext === 'png') changes.push(pixels(a, b, key))
    else {
      const x = JSON.parse(a), y = JSON.parse(b)
      const fields = Object.keys({ ...x, ...y }).filter(k => !isDeepStrictEqual(x[k], y[k]))
      if (fields.length) changes.push('trace (' + fields.join(', ') + ')')
    }
  }
  const reason = changes.filter(Boolean).join(', ')
  if (reason) rows.push('- ' + key + ' — ' + reason)
}

const summary = cases.size ? rows.length + ' differing cases out of ' + cases.size : 'No captures found'
mkdirSync('out', { recursive: true })
writeFileSync('out/report.md', ['# ' + left + ' vs ' + right, '', summary, '', ...rows, ''].join('\n'))
console.log(summary + ' — out/report.md')
if (rows.length || !cases.size) process.exitCode = 1
