# conversations.now

Next.js (App Router) build of conversations.now and Live Wide. It is a port of the original Vite site that is pixel- and animation-identical to it, which `parity/` verifies.

```sh
npm ci
npm run dev      # http://localhost:3000
npm run build && npm start
npm run lint
```

## Layout
- `app/[[...path]]/page.tsx` lists the 12 supported routes and gives each its cold-load metadata. Any other path is a real 404.
- `app/layout.tsx` holds the persistent app shell and a pre-paint script that chooses the navy booking canvas (`/`), the white platform canvas or the brown Live Wide canvas.
- `app/globals.css` holds the theme tokens, keyframes and hover/focus rules.
- `site/controller.ts` is the single state owner. Feature modules in `site/*/` take the owner and own their own timers and observers. Components receive typed props from those modules.
- `site/routes.ts` handles address-bar routing. In-app navigation uses the History API directly, so panels open without remounting the app or restarting animations.
- `public/booking-chat/` holds the booking chat shown at `/` (merged in by `site/content.ts`); booking actions open Cal.com.
- `public/live-wide/content-livewide.json` holds copy, conversation flow, messaging and policies. `public/live-wide/assets/` holds the art. Use new filenames when replacing images, because assets are cached as immutable.
- `next.config.ts` holds the redirects, the Live Wide assessment backend proxy, and cache headers.

## Visual parity
`parity/` compares this app with the original site screenshot-by-screenshot and by animation trace. It covers all routes at 390, 820 and 1440 widths, light and dark, with and without reduced motion, in Chromium and WebKit, plus the main interactions. See `parity/README.md`. Run it after any UI change that is meant to look the same.

## Messaging launch
Messaging is off unless the build sets `NEXT_PUBLIC_LIVE_WIDE_MESSAGING=verified`. Set this in Vercel for Production before switching over. The Vite site's `VITE_LIVE_WIDE_MESSAGING` is not read. To enable it, set `entries[0].messaging.destination` (E.164) and `verified: true` in the content file. Fictional 555-01xx numbers are always rejected. Check iOS/Android prefill and the desktop QR code on real devices before launch.
