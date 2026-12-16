# Local parity checks

Run from this directory with Node 20+ and the matching Vite build. The December 14
production reference is `handoff/current-production-2026-12-14` at `436121f`.
Use LF line endings for the Vite build so its route generator recognizes the
HTML templates. Run its `npm run check` before comparing. Use matching messaging
settings in both builds. The QR test requires a verified local build. For Next,
set `$env:NEXT_PUBLIC_LIVE_WIDE_MESSAGING = 'verified'` only in the test build shell.
The QR test intercepts requests locally and does not send a message.
For a software-rendered Chromium comparison set `$env:SOFTWARE_RENDERING = '1'`
for both captures. Keep the same browser flags on both sides.

```powershell
npm ci
npx playwright install chromium webkit
npm run serve:ref
```

Keep the server running. In another terminal in this directory, run the following.

```powershell
npm run capture:ref
$env:CAPTURE_DIR = 'repeat'
npm run capture:ref
Remove-Item Env:CAPTURE_DIR
npm run compare -- ref repeat
```

With the production Next server already running, use `npm run capture:new` and `npm run compare`.
The defaults are `REF=http://localhost:4100` and `NEW=http://localhost:3000`. Set `PORT`
for the reference listener and `DIST` or `npm run serve:ref -- <dist>` for another build
with the same site layout and a sibling vercel.json.

Each full run produces 168 PNG/JSON pairs per browser in `out/<target>/<browser>`.
Use successful, complete runs from the same machine. A failed or filtered run can leave old files.
The comparator exits nonzero for differences or missing files. See `out/report.md` and its diff links.
It compares exact rendered pixels including antialiasing, plus all trace fields. Final URLs
omit the local origin so the two ports compare equally.

The route matrix uses fresh storage. Dark OS preference alone can still render a light page.
The JS clock is paused during loading. React's immediate callbacks run as microtasks so
they finish before the next clock step. Each animation is stamped when held, using the
canonical clock step set before advancing timers; seeking never assigns its birth at a
later sample. CSS mutations/start events and WAAPI creation all hold new animations.
The initial clock advances in steps of at most 90 ms to let wallpaper decodes
finish between boot polls. After two seconds, the booking and chat timelines use
steps of at most 10 ms and wait for native intersection notifications when a reply
group mounts. This keeps browser work from spilling into a later clock sample.
Recapture both builds after changing the clock steps.
Traces include the sought elapsed time. Sampling can miss effects that begin and end
between ticks. Chromium disables threaded animation and partial rasterization.
Identical phases, computed styles and layout can still produce Chromium raster
differences; zero-tolerance comparison reports these rather than filtering them.
Every still follows font and image readiness. The QR flow alone uses the
production hostname with all browser requests routed to the target server locally.
A Windows desktop user agent avoids the site's automatic SMS launch on Apple devices.
The directory flow opens the row with Enter. Desktop returns via Show sidebar because opening a conversation replaces
the current history entry. Mobile uses the in-app Back button.
