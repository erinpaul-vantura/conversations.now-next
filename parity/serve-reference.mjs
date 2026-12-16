import { createServer } from 'node:http'
import { readFileSync, createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { resolve, sep, extname } from 'node:path'

const root = resolve(process.argv[2] || process.env.DIST || '../../conversations.now-website/dist')
const rules = JSON.parse(readFileSync(resolve(root, '../vercel.json'), 'utf8'))
const port = Number(process.env.PORT || 4100)
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.css': 'text/css', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png' }

createServer(async (req, res) => {
  const end = status => res.writeHead(status).end()
  try {
    const { pathname, search, searchParams } = new URL(req.url, 'http://localhost')
    const path = decodeURIComponent(pathname)
    if (/[\\:\0]/.test(path) || path.startsWith('//')) return end(404)
    if (rules.trailingSlash === false && path !== '/' && path.endsWith('/'))
      return res.writeHead(308, { location: pathname.replace(/\/+$/, '') + search }).end()
    const match = ({ source, has = [] }) => {
      const prefix = source.split('/:path*')[0]
      return (path === prefix || (source !== prefix && path.startsWith(prefix + '/'))) &&
        has.every(({ type, key, value }) => type === 'query' && searchParams.get(key) === value)
    }
    const redirect = rules.redirects.find(match)
    if (redirect) return res.writeHead(redirect.permanent ? 308 : 307,
      { location: redirect.destination + search }).end()
    const dest = rules.rewrites.find(match)?.destination || path
    if (!dest.startsWith('/')) return end(502)
    // The handoff serves its booking home from dist/index.html without a rewrite.
    const file = resolve(root, '.' + (dest === '/' ? '/index.html' : dest))
    if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) return end(404)
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream')
    createReadStream(file).on('error', () => res.destroy()).pipe(res)
  } catch { end(404) }
}).listen(port, 'localhost', () => console.log('Serving ' + root + ' on http://localhost:' + port))
