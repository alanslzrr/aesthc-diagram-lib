import { join } from 'node:path'
import { test as base, expect, type Page } from '@playwright/test'
import { build } from 'tsup'

// A page with no CSS variables of its own: only the built package and its stylesheet.
const test = base.extend<object, { bundle: string }>({
  bundle: [
    async ({}, use, worker) => {
      const outDir = join(worker.project.outputDir, `diagram-component-${worker.workerIndex}`)
      await build({
        config: false,
        silent: true,
        entry: { page: 'tests/fixtures/diagram-page.tsx' },
        outDir,
        format: ['iife'],
        platform: 'browser',
        noExternal: [/.*/],
        define: { 'process.env.NODE_ENV': '"production"' },
      })
      await use(join(outDir, 'page.global.js'))
    },
    { scope: 'worker' },
  ],
})

async function open(page: Page, bundle: string, query = '', html = '') {
  const root = '<div id="root"></div>'
  await page.route('http://diagram.test/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html lang="en" ${html}><title>Diagram</title><body>${root}</body></html>`,
    }),
  )
  await page.goto(`http://diagram.test/?${query}`)
  await page.addStyleTag({ path: 'dist/styles.css' })
  await page.addScriptTag({ path: bundle })
  await page.locator('[data-node-id="a"]').waitFor()
}
const label = (page: Page) =>
  page
    .locator('[data-node-id="a"] [data-node-label]')
    .evaluate((node) => getComputedStyle(node).fill)
const background = (page: Page) =>
  page.locator('.adl-diagram').evaluate((node) => getComputedStyle(node).backgroundColor)
const edge = (page: Page) =>
  page
    .locator('.adl-diagram linearGradient stop')
    .nth(3)
    .evaluate((node) => getComputedStyle(node).stopColor)

const LIGHT = {
  label: 'rgb(10, 10, 10)',
  background: 'rgb(255, 255, 255)',
  edge: 'rgb(0, 112, 243)',
}
const DARK = { label: 'rgb(237, 237, 237)', background: 'rgb(0, 0, 0)', edge: 'rgb(50, 145, 255)' }

for (const [name, query, html, colors] of [
  ['light without any setup', '', '', LIGHT],
  ['dark from the attribute of the page', '', 'data-theme="dark"', DARK],
  ['dark from the class of the page', '', 'class="dark"', DARK],
  ['dark by choice on a light page', 'theme=dark', '', DARK],
  ['light by choice on a dark page', 'theme=light', 'data-theme="dark"', LIGHT],
] as const)
  test(`colors are ${name}, tooltip and icon included`, async ({ page, bundle }) => {
    await open(page, bundle, query, html)
    expect(await label(page)).toBe(colors.label)
    expect(await background(page)).toBe(colors.background)
    expect(await edge(page)).toBe(colors.edge)
    const icon = page.locator('[data-node-id="a"]')
    await expect(icon.locator('.adl-icon-light')).toHaveCSS(
      'display',
      colors === DARK ? 'none' : 'block',
    )
    await expect(icon.locator('.adl-icon-dark')).toHaveCSS(
      'display',
      colors === DARK ? 'block' : 'none',
    )
    await page.locator('[data-node-id="a"]').focus()
    const tooltip = page.locator('[data-slot="tooltip-content"]')
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toHaveCSS('color', colors.label)
    // The page itself receives no variables.
    expect(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--foreground'),
      ),
    ).toBe('')
  })

test('the host theme uses the variables of the page', async ({ page, bundle }) => {
  await open(page, bundle, 'theme=host', 'style="--foreground: rgb(1, 2, 3)"')
  expect(await label(page)).toBe('rgb(1, 2, 3)')
})

test('the tooltip has its spacing and type without Tailwind in the page', async ({
  page,
  bundle,
}) => {
  await open(page, bundle)
  await page.locator('[data-node-id="a"]').focus()
  const tooltip = page.locator('[data-slot="tooltip-content"]')
  await expect(tooltip).toHaveCSS('padding', '14px 16px')
  await expect(tooltip).toHaveCSS('font-size', '12px')
})

test('a rule of the page replaces one color', async ({ page, bundle }) => {
  await open(page, bundle)
  await page.addStyleTag({
    content: '[data-diagram-theme] { --cobalt: #7c3aed }',
  })
  expect(await edge(page)).toBe('rgb(124, 58, 237)')
})

test('selects, highlights and dismisses without host code', async ({ page, bundle }) => {
  await open(page, bundle)
  const node = (id: string) => page.locator(`[data-node-id="${id}"]`)
  const changes = () => page.evaluate(() => (window as unknown as { changes: unknown[] }).changes)
  await node('a').focus()
  await page.keyboard.press('Enter')
  await expect(node('a')).toHaveAttribute('aria-pressed', 'true')
  await expect(node('b')).toHaveAttribute('opacity', '1')
  await expect(node('alone')).toHaveAttribute('opacity', '0.22')
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-slot="tooltip-content"]')).toHaveCount(0)
  await expect(node('a')).toHaveAttribute('aria-pressed', 'false')
  expect(await changes()).toEqual(['a', null])
})

test('a new spec without the selected node clears the highlight', async ({ page, bundle }) => {
  await open(page, bundle)
  const alone = page.locator('[data-node-id="alone"]')
  await alone.focus()
  await page.keyboard.press('Enter')
  await expect(alone).toHaveAttribute('aria-pressed', 'true')
  await page.evaluate(() => (window as unknown as { dropLast: () => void }).dropLast())
  await expect(alone).toHaveCount(0)
  await expect(page.locator('[data-node-id="a"]')).toHaveAttribute('opacity', '1')
})

test('a wide diagram scrolls inside its box, or shrinks with contain', async ({ page, bundle }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  const sizes = () =>
    page.evaluate(() => {
      const box = document.querySelector('.adl-diagram')!
      return {
        page: document.documentElement.scrollWidth - innerWidth,
        box: box.scrollWidth - box.clientWidth,
      }
    })
  await open(page, bundle, 'wide')
  const natural = await sizes()
  expect(natural.page).toBeLessThanOrEqual(0)
  expect(natural.box).toBeGreaterThan(0)
  await open(page, bundle, 'wide&fit=contain')
  expect((await sizes()).box).toBeLessThanOrEqual(0)
})
