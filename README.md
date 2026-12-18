# conversations.now

Next.js (App Router) build of conversations.now and Live Wide. It is a port of the original Vite site that is pixel- and animation-identical to it, which `parity/` verifies.

```sh
npm ci
npm run dev      # http://localhost:3000
npm run build && npm start
npm run lint
```

## Layout
- `app/[[...path]]/page.tsx` generates the supported routes from the client table and platform pages and gives each its cold-load metadata. Any other path is a real 404.
- `app/layout.tsx` holds the persistent app shell and a pre-paint script that chooses the navy booking canvas (`/`), the white platform canvas or the selected client’s canvas.
- `app/globals.css` holds the theme tokens, keyframes and hover/focus rules.
- `site/controller.ts` is the single state owner. Feature modules in `site/*/` take the owner and own their own timers and observers. Components receive typed props from those modules.
- `site/routes.ts` handles address-bar routing. In-app navigation uses the History API directly, so panels open without remounting the app or restarting animations.
- `site/clients.ts` is the single registry for every client's identity, assets, capabilities (`companionPages`, `handoff`, `messagingEnabled`, `widget`), and route integrations (aliases, external CTA shortcuts, backend proxies).
- `site/widgetAdapter.ts` and `widget/` derive each opt-in client's embeddable widget (`/<client>/widget.js`, `/<client>/widget`, `/<client>/t`, `/<client>/widget-flow.json`) from `site/clients.ts` and the client's shared content JSON.
- `public/platform.json` holds the platform’s own pages, categories and featured IDs. Each client's own JSON supplies its entry, icons and optional mobile copy overrides.
- `next.config.ts` derives redirects, backend proxy rewrites and cache/embed headers from `site/clients.ts`.

## Add a standard client

1. Add `public/<id>/content.json` and `public/<id>/assets/`. Follow the `entry`, `icons` and optional `mobileCopy` structure in `public/live-wide/content-livewide.json`. Match `entry.id` to the slug, choose an existing category, and provide the icon identified by `entry.iconKey`. Paths starting with `assets/` resolve relative to that JSON file. Use new filenames when replacing immutable assets.
2. Add one row to `clients` in `site/clients.ts`. Use absolute site paths for the content file and images. Keep published IDs stable for bookmarks and saved conversations. Unfeatured entries appear automatically. Edit the platform file only to feature an entry or define a new category.
3. Run `npm run build`. Its prebuild check validates client pages, assets, deck references and routes. Verify the directory, `/<id>`, and its About, Terms, Privacy, Contact and Messages pages. Check sharing and closing a direct link. Rebuild for each new slug since Next generates the routes at build time.

### Client content

Each standard client supplies four complete documents in `entry.companion.drafts`. The keys are `about`, `terms`, `privacy` and `support` (served at `/contact` under the client slug). Use the client’s own wording. The shared article renderer handles the layout, Back button and navigation links. For example, a privacy document can contain just one paragraph.

```json
{ "title": "Studio privacy", "intro": ["We use your email to send your studio reservation."] }
```

Optional `meta` rows use `label`, `value` and optional `href`. Each optional `sections` item has a heading `h` and paragraphs `p`. No template variables or prescribed policy sections are needed. The check verifies structure and placeholders, not legal accuracy.

For text-only conversations omit `flow.cards`, `flow.preloadCard` and branch `card` fields. To use a carousel, define a named deck in `flow.cards` and reference its key in a branch’s `card`. Set `flow.preloadCard` to a deck key to load that deck before the branch is selected. External booking URLs are configured on each client's `handoff` entry in `site/clients.ts`.

## Embeddable widget (per-client opt-in)
Clients that set `widget: { enabled: true, ... }` in `site/clients.ts` automatically expose:
- `/<id>/widget.js` — ~9.5 KB Shadow DOM floating launcher + mobile drag drawer (`<script async src="https://www.conversations.now/<id>/widget.js"></script>`).
- `/<id>/widget` — lightweight iframe runner (lazily mounted on click).
- `/<id>/t` — client-scoped phone QR trampoline and in-app browser handoff page.
- `/<id>/widget-flow.json` — Valibot-validated flow JSON derived directly from `public/<id>/content*.json` and gated by `messagingEnabled`.

Clients without `widget.enabled` (such as `conversations-now`) return 404 on widget routes.

## Visual parity
`parity/` compares this app with the original site screenshot-by-screenshot and by animation trace. It covers all routes at 390, 820 and 1440 widths, light and dark, with and without reduced motion, in Chromium and WebKit, plus the main interactions. See `parity/README.md`. Run it after any UI change that is meant to look the same.

## Launch & messaging flags
- `NEXT_PUBLIC_ENABLED_CLIENTS` *(optional CSV, e.g. `live-wide,acme`)*: controls which registered clients are built and shown on the site, directory, and widget. When unset, all registered clients are enabled. The homepage client (`conversations-now`) always stays enabled. Unknown slugs fail the build.
- `NEXT_PUBLIC_VERIFIED_CLIENTS` *(optional CSV, e.g. `live-wide,acme`)*: controls which clients can launch real SMS and live `SMSTO:` QR codes (defaults to demo mode when unset). Unknown slugs fail the build. For backwards compatibility, `NEXT_PUBLIC_LIVE_WIDE_MESSAGING=verified` also enables Live Wide. Set in Vercel for Production before switching over. The Vite site's `VITE_LIVE_WIDE_MESSAGING` is not read. To enable SMS for a client, also set `entry.messaging.destination` (E.164) and `entry.messaging.verified: true` in its content file. Fictional 555-01xx numbers are always rejected. Both the full site and embeddable widget honor this gate. Check iOS/Android prefill and the desktop QR code on real devices before launch.
