// Run with a production server: node parity/check-transitions.mjs [baseURL]
import { chromium, webkit, expect } from '@playwright/test'

const baseURL = process.argv[2] || 'http://localhost:3000'
const desktop = { width: 1024, height: 800 }
const mobile = { width: 600, height: 800 }

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ baseURL, viewport: desktop })
    const button = name => page.getByRole('button', { name, exact: true })
    await page.goto('/live-wide')
    await expect(page.locator('[data-vt-replies] button').first()).toHaveCSS('opacity', '1', { timeout: 20000 })
    const widths = () => page.locator('[data-vt-fit]').evaluateAll(nodes => nodes.map(el => el.offsetWidth))
    const narrow = await widths()
    await page.keyboard.press('Control+\\')
    await expect(button('Show sidebar')).toBeVisible()
    await expect(page.locator('aside')).toHaveCSS('visibility', 'hidden')
    const wide = await widths()
    expect(wide.some((w, i) => w > narrow[i] + 40)).toBe(true)
    // A subsequent render at the same viewport should have nothing left to refit.
    await page.evaluate(() => window.dispatchEvent(new Event('resize')))
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    expect(await widths()).toEqual(wide)
    await button('Show sidebar').click()
    await expect.poll(widths).toEqual(narrow)

    const composer = page.locator('[data-vt-plus] button').last()
    const arrow = composer.locator('span[aria-hidden="true"]')
    await page.mouse.move(0, 0)
    const idle = await arrow.evaluate(el => getComputedStyle(el).backgroundColor)
    await composer.focus()
    await expect(arrow).toHaveCSS('color', 'rgb(255, 255, 255)')
    await composer.hover()
    await page.mouse.move(0, 0)
    await expect(composer).toBeFocused()
    await expect(arrow).toHaveCSS('background-color', idle)

    await page.goto('/directory')
    await button('Show: All conversations').click()
    await page.setViewportSize(mobile)
    await expect(page.locator('main')).toHaveCount(0)
    await page.getByRole('menuitemradio', { name: 'Saved' }).click()
    await expect(button('Show: Saved')).toBeVisible()
    await button('More').click()
    await page.setViewportSize(desktop)
    await expect(page.locator('main')).toBeAttached()
    await page.keyboard.press('Escape')
    await expect(button('More')).toBeFocused()
    await button('More').click()
    await page.setViewportSize(mobile)
    await expect(page.locator('main')).toHaveCount(0)
    await page.getByRole('menuitem', { name: 'About' }).click()
    await expect(page).toHaveURL(/\/about$/)
    console.log('PASS', engine.name(), 'sidebar refit, composer focus, responsive menus')
  } finally {
    await browser.close()
  }
}
