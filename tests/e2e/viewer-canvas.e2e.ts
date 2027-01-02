import { test, expect, type Locator, type Page } from '@playwright/test'

const palette = {
  background: '#e9eef4',
  foreground: '#202b38',
  card: '#f9fbfd',
  border: '#aebdcd',
  mutedForeground: '#536273',
  cobalt: '#087cbd',
  branch: '#a66b21',
}
/** Two nodes, the first one in a group, joined by one edge with the given ID. */
function grouped(edgeId: string) {
  return JSON.stringify({
    format: 'aesthc-diagram',
    schemaVersion: 1,
    id: 'canvas-fixture',
    revision: 0,
    locale: 'en',
    spec: {
      type: 'graph',
      caption: 'Canvas fixture',
      legend: { main: 'Main', branch: 'Branch' },
      nodes: [
        { id: 'a', label: 'Inside', description: '' },
        { id: 'b', label: 'Outside', description: '' },
      ],
      edges: [{ id: edgeId, from: 'a', to: 'b' }],
    },
    scene: {
      mode: 'manual',
      nodes: {
        a: { x: 40, y: 120, width: 160, height: 60, locked: false },
        b: { x: 480, y: 120, width: 160, height: 60, locked: false },
      },
      routes: {},
      groups: [{ id: 'g', label: 'Group', kind: 'visual', nodeIds: ['a'], locked: false }],
      zOrder: ['a', 'b'],
    },
    presentation: {
      theme: { mode: 'light', light: palette, dark: palette },
      grid: { visible: true, snap: true, size: 16 },
      padding: 32,
      legend: 'visible',
      edgeStyle: 'orthogonal',
      textScale: 1,
    },
    metadata: { nodes: { a: { roles: ['service'], tags: [] } }, edges: {}, visuals: {} },
    views: [],
    story: [],
    extensions: {},
  })
}
async function open(page: Page, source = grouped('link')) {
  await page.goto('/viewer.html')
  await page.setInputFiles('input[type="file"]', {
    name: 'fixture.json',
    mimeType: 'application/json',
    buffer: Buffer.from(source),
  })
  await page.getByRole('heading', { name: 'Canvas fixture', exact: true }).waitFor()
}

test('a relation ID with markup characters stays text when its group collapses', async ({
  page,
}) => {
  const id = '</text></svg><b data-injected="true">&"\'</b>'
  await open(page, grouped(id))
  await page.getByLabel('Collapse group').selectOption({ label: 'Group' })
  const proxy = page.locator('.adl-viewer-proxy')
  await expect(proxy).toHaveCount(1)
  await expect(proxy).toHaveAttribute('data-proxy-edge-id', id)
  await expect(proxy.locator('text')).toHaveText(id)
  await expect(page.locator('[data-injected]')).toHaveCount(0)
})

test('dragging moves the diagram exactly as far as the pointer at any zoom', async ({ page }) => {
  await open(page)
  const node = page.locator('.adl-viewer-stage [data-node-id="b"] [data-node-surface]')
  for (const zoomIn of [0, 3]) {
    for (let click = 0; click < zoomIn; click++)
      await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
    const canvas = page.locator('.adl-viewer-canvas')
    await canvas.scrollIntoViewIfNeeded()
    const host = (await canvas.boundingBox())!
    const before = (await node.boundingBox())!
    // Away from the centre, over the diagram, and in many small steps.
    const x = host.x + host.width * 0.75
    const y = host.y + host.height * 0.3
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - 60, y + 40, { steps: 12 })
    await page.mouse.up()
    // A move without a button pressed never pans.
    await page.mouse.move(x, y, { steps: 3 })
    const after = (await node.boundingBox())!
    expect(after.x - before.x).toBeCloseTo(-60, 0)
    expect(after.y - before.y).toBeCloseTo(40, 0)
  }
})

test('a collapsed relation is labelled inside its group, clear of the outside card', async ({
  page,
}) => {
  const box = (locator: Locator) =>
    locator.evaluate((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect()
      return { left, right, top, bottom }
    })
  const stage = page.locator('.adl-viewer-stage')
  const check = async (edge: string, card: string, title: string) => {
    const proxy = page.locator(`.adl-viewer-proxy[data-proxy-edge-id="${edge}"]`)
    await expect(proxy.locator('rect')).toBeVisible()
    const label = await box(proxy.locator('rect'))
    const text = await box(proxy.locator('text'))
    const group = await box(
      stage.locator('g:has(> text)', { hasText: title }).last().locator('> rect'),
    )
    const outside = await box(stage.locator(`[data-node-id="${card}"] [data-node-surface]`))
    for (const side of ['left', 'top'] as const) {
      expect(label[side]).toBeGreaterThan(group[side])
      expect(text[side]).toBeGreaterThan(label[side] - 1)
    }
    for (const side of ['right', 'bottom'] as const) {
      expect(label[side]).toBeLessThan(group[side])
      expect(text[side]).toBeLessThan(label[side] + 1)
    }
    expect(
      label.left > outside.right ||
        label.right < outside.left ||
        label.top > outside.bottom ||
        label.bottom < outside.top,
    ).toBe(true)
    return { line: await box(proxy.locator('line')), outside }
  }
  await open(page, grouped('a-longer-relation-id'))
  await page.getByLabel('Collapse group').selectOption({ label: 'Group' })
  const { line, outside } = await check('a-longer-relation-id', 'b', 'GROUP')
  // The line ends at the card, level with it.
  expect(Math.abs(line.right - outside.left)).toBeLessThanOrEqual(1)
  expect(line.top).toBeGreaterThan(outside.top)
  expect(line.bottom).toBeLessThan(outside.bottom)
  // In the built-in example one outside card overlaps the group.
  await page.goto('/viewer.html')
  await page.getByLabel('Collapse group').selectOption({ label: 'Platform' })
  await check('request', 'client', 'PLATFORM')
  await check('notify', 'worker', 'PLATFORM')
})

test('collapsed relations follow the diagram while it is dragged', async ({ page }) => {
  await open(page)
  await page.getByLabel('Collapse group').selectOption({ label: 'Group' })
  const node = page.locator('.adl-viewer-stage [data-node-id="b"] [data-node-surface]')
  const proxy = page.locator('.adl-viewer-proxy rect')
  const distance = async () => (await node.boundingBox())!.x - (await proxy.boundingBox())!.x
  // Collapsing draws the diagram once more; measure the new elements.
  await expect(proxy).toBeVisible()
  const before = await distance()
  const canvas = page.locator('.adl-viewer-canvas')
  await canvas.scrollIntoViewIfNeeded()
  const host = (await canvas.boundingBox())!
  await page.mouse.move(host.x + 80, host.y + 60)
  await page.mouse.down()
  await page.mouse.move(host.x + 130, host.y + 90, { steps: 5 })
  await page.mouse.up()
  expect(await distance()).toBeCloseTo(before, 0)
})

test('dragging moves the drawn elements instead of drawing them again', async ({ page }) => {
  await open(page)
  await page.getByLabel('Collapse group').selectOption({ label: 'Group' })
  await expect(page.locator('.adl-viewer-proxy rect')).toBeVisible()
  const canvas = page.locator('.adl-viewer-canvas')
  await canvas.scrollIntoViewIfNeeded()
  const drawings = ['.adl-viewer-stage', '.adl-viewer-overlay', '.adl-viewer-minimap-svg']
  for (const drawing of drawings) await expect(page.locator(`${drawing} > svg`)).toHaveCount(1)
  await page.evaluate((selectors) => {
    for (const selector of selectors)
      document.querySelector(`${selector} > svg`)!.setAttribute('data-original', 'true')
  }, drawings)
  const host = (await canvas.boundingBox())!
  const stage = page.locator('.adl-viewer-stage')
  const before = await stage.evaluate((element) => element.style.transform)
  await page.mouse.move(host.x + 80, host.y + 60)
  await page.mouse.down()
  await page.mouse.move(host.x + 130, host.y + 90, { steps: 5 })
  await page.mouse.up()
  expect(await stage.evaluate((element) => element.style.transform)).not.toBe(before)
  for (const drawing of drawings)
    await expect(page.locator(`${drawing} > svg`)).toHaveAttribute('data-original', 'true')
})

test('a collapsed group draws each outside relation once, with its label', async ({ page }) => {
  const source = JSON.parse(grouped('first'))
  source.spec.edges = [
    { id: 'first', from: 'a', to: 'b', label: 'HTTPS' },
    { id: 'second', from: 'b', to: 'a', label: 'Reply' },
  ]
  await open(page, JSON.stringify(source))
  const original = page.locator('.adl-viewer-stage [data-edge-id]')
  await expect(original).toHaveCount(2)
  await page.getByLabel('Collapse group').selectOption({ label: 'Group' })
  await expect(original).toHaveCount(0)
  await expect(page.locator('.adl-viewer-stage [data-edge-label]')).toHaveCount(0)
  const [first, second] = ['first', 'second'].map((id) =>
    page.locator(`.adl-viewer-proxy[data-proxy-edge-id="${id}"]`),
  )
  await expect(first.locator('text')).toHaveText('HTTPS')
  await expect(second.locator('text')).toHaveText('Reply')
  const [upper, lower] = [
    (await first.locator('rect').boundingBox())!,
    (await second.locator('rect').boundingBox())!,
  ]
  const apart = Math.abs(upper.y - lower.y)
  expect(apart).toBeGreaterThan(upper.height)
})

test('the minimap shows the whole diagram', async ({ page }) => {
  await open(page)
  const frame = (await page.locator('.adl-viewer-minimap').boundingBox())!
  for (const id of ['a', 'b']) {
    const card = (await page
      .locator(`.adl-viewer-minimap [data-node-id="${id}"] [data-node-surface]`)
      .boundingBox())!
    expect(card.x).toBeGreaterThanOrEqual(frame.x)
    expect(card.x + card.width).toBeLessThanOrEqual(frame.x + frame.width)
    expect(card.y).toBeGreaterThanOrEqual(frame.y)
    expect(card.y + card.height).toBeLessThanOrEqual(frame.y + frame.height)
  }
})

/** Counts the pixels that differ between two versions of the drawn diagram. */
async function paintedDifference(page: Page, attribute: string) {
  return page.locator('.adl-viewer-stage svg').evaluate(async (svg, name) => {
    const paint = async (source: SVGElement) => {
      const url = URL.createObjectURL(
        new Blob([new XMLSerializer().serializeToString(source)], { type: 'image/svg+xml' }),
      )
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const context = canvas.getContext('2d')!
      context.drawImage(image, 0, 0)
      URL.revokeObjectURL(url)
      return context.getImageData(0, 0, canvas.width, canvas.height).data
    }
    const without = svg.cloneNode(true) as SVGElement
    for (const element of without.querySelectorAll(`[${name}]`)) element.removeAttribute(name)
    const [full, reduced] = [await paint(svg as SVGElement), await paint(without)]
    let changed = 0
    for (let index = 0; index < full.length; index += 4)
      if (
        [0, 1, 2].some((channel) => Math.abs(full[index + channel] - reduced[index + channel]) > 40)
      )
        changed++
    return changed
  }, attribute)
}

test('arrowheads and route highlights are painted, not only declared', async ({ page }) => {
  await open(page)
  expect(await paintedDifference(page, 'marker-end')).toBeGreaterThan(8)
  await page.getByRole('combobox', { name: 'Origin node' }).fill('Inside')
  await page.keyboard.press('Enter')
  await page.getByRole('combobox', { name: 'Destination node' }).fill('Outside')
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Show route', exact: true }).click()
  await expect(page.locator('.adl-viewer-stage [data-query-highlight="true"]')).toHaveCount(3)
  expect(await paintedDifference(page, 'data-query-highlight')).toBeGreaterThan(100)
})
