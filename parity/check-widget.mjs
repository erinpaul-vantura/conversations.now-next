// Run with the Next server on :3000: node parity/check-widget.mjs [baseURL]
// Verifies cross-origin host embed, Shadow DOM launcher, iframe runner, carousel, handoff, /t scoping and 404 opt-in.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { chromium, webkit } from 'playwright';

const base = process.argv[2] || 'http://localhost:3000';

// Serve a minimal third-party host page on a separate origin (127.0.0.1 vs localhost).
const hostServer = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Host</title></head><body><h1>Third-party host</h1><script async src="${base}/live-wide/widget.js"></script></body></html>`);
});
await new Promise(resolve => hostServer.listen(0, '127.0.0.1', resolve));
const { port: hostPort } = hostServer.address();
const hostUrl = `http://127.0.0.1:${hostPort}/`;

async function verifyRoutes(page) {
  const res404Widget = await page.request.get(base + '/conversations-now/widget');
  assert.equal(res404Widget.status(), 404, 'conversations-now/widget must 404');
  const res404Js = await page.request.get(base + '/conversations-now/widget.js');
  assert.equal(res404Js.status(), 404, 'conversations-now/widget.js must 404');

  const flowRes = await page.request.get(base + '/live-wide/widget-flow.json');
  assert.equal(flowRes.status(), 200);
  const flow = await flowRes.json();
  assert.equal(flow.id, 'live-wide');
  assert.equal(flow.branches.length, 4);

  // Verify /live-wide/t works normally and rejects mismatched ?flow=
  await page.goto(base + '/live-wide/t');
  await page.locator('#h').waitFor();
  if (flow.end.type === 'text') {
    await page.waitForFunction(() => document.getElementById('h')?.textContent === 'Text Live Wide');
    const smsHref = await page.locator('a.primary').getAttribute('href');
    assert.ok(smsHref?.startsWith('sms:' + flow.end.number), 'unexpected sms href: ' + smsHref);
  } else {
    await page.waitForFunction(() => document.getElementById('h')?.textContent === 'Live Wide');
  }

  await page.goto(base + '/live-wide/t?flow=conversations-now');
  await page.waitForFunction(() => document.getElementById('h')?.textContent === 'This link is not valid');
  return flow;
}

async function runBrowser(name, launcherType) {
  const browser = await launcherType.launch();
  try {
    const setupCtx = await browser.newContext();
    const setupPage = await setupCtx.newPage();
    const flow = await verifyRoutes(setupPage);
    await setupCtx.close();

    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      const desktop = viewport.width >= 900;
      const context = await browser.newContext({
        viewport,
        reducedMotion: 'reduce',
        userAgent: desktop
          ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/605.1.15 Safari/605.1.15'
          : undefined,
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

      await page.goto(hostUrl);
      const button = page.locator('button.launcher');
      await button.waitFor({ state: 'visible' });
      // No iframe should exist before first open.
      assert.equal(await page.locator('iframe[title="Chat"]').count(), 0, 'iframe mounted before click');

      await button.click();
      const iframe = page.locator('iframe[title="Chat"]');
      await iframe.waitFor({ state: 'visible' });
      const src = await iframe.getAttribute('src');
      assert.ok(src?.startsWith(base + '/live-wide/widget?layout=' + (desktop ? 'desktop' : 'mobile')), 'bad iframe src: ' + src);

      const frame = page.frameLocator('iframe[title="Chat"]');
      const sampleBtn = frame.getByRole('button', { name: 'Show me a sample challenge' });
      await sampleBtn.waitFor({ state: 'visible', timeout: 15000 });
      await sampleBtn.click();

      // Carousel should appear with 5 cards.
      await frame.locator('.deck').waitFor({ state: 'visible', timeout: 10000 });
      assert.equal(await frame.locator('.deck .card').count(), 5);

      // Open handoff sheet.
      await frame.getByRole('button', { name: 'Get started', exact: true }).click();
      await frame.locator('#sheet').waitFor({ state: 'visible' });
      if (flow.end.type === 'text') {
        if (desktop) {
          await frame.locator('.qr svg').waitFor({ state: 'visible', timeout: 10000 });
        } else {
          await frame.getByRole('link', { name: 'Continue in Messages' }).waitFor({ state: 'visible' });
        }
      } else {
        await frame.getByRole('button', { name: 'Messages unavailable in demo' }).waitFor({ state: 'visible' });
      }

      // Back to chat, then close via iframe X button (tests MessageChannel handshake).
      await frame.locator('#back').click();
      await frame.locator('#sheet').waitFor({ state: 'hidden' });
      await frame.locator('#close').click();
      await iframe.waitFor({ state: 'hidden', timeout: 5000 });

      // Reopen preserves conversation state (carousel still present).
      await button.click();
      await iframe.waitFor({ state: 'visible' });
      assert.equal(await frame.locator('.deck .card').count(), 5);

      assert.deepEqual(errors, [], `${name} ${viewport.width}px console/page errors: ${errors.join('; ')}`);
      await context.close();
    }
    console.log(`PASS ${name} widget cross-origin embed (desktop + mobile, flow.end=${flow.end.type})`);
  } finally {
    await browser.close();
  }
}

try {
  await runBrowser('chromium', chromium);
  await runBrowser('webkit', webkit);
} finally {
  hostServer.close();
}
