import { test, expect, type Page } from '@playwright/test'

const nodeNamed = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function centerOf(page: Page, name: string) {
  await page.getByRole('group', { name: /^Editable diagram/ }).scrollIntoViewIfNeeded()
  const box = (await nodeNamed(page, name).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
/** A real pointer press: it fails when another element receives the event. */
async function expectSelectable(page: Page, name: string) {
  const point = await centerOf(page, name)
  await page.mouse.click(point.x, point.y)
  await expect(nodeNamed(page, name)).toHaveAttribute('aria-pressed', 'true')
}

test('other nodes stay clickable after Escape cancels a drag', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Keyboard and mouse gesture')
  await page.goto('/studio.html')
  const x = await nodeNamed(page, 'Order API').getAttribute('x')
  const start = await centerOf(page, 'Order API')
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + 40, start.y + 30, { steps: 4 })
  await page.keyboard.press('Escape')
  await page.mouse.move(start.x + 60, start.y + 40, { steps: 2 })
  await page.mouse.up()
  expect(await nodeNamed(page, 'Order API').getAttribute('x')).toBe(x)
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled()
  await expectSelectable(page, 'Web client')
})

test('other nodes stay clickable after a pinch interrupts a drag', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'CDP touch injection')
  await page.goto('/studio.html')
  const start = await centerOf(page, 'Order API')
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints } as never)
  const first = { x: start.x, y: start.y, id: 1 }
  await touch('touchStart', [first])
  await touch('touchMove', [{ ...first, x: start.x + 12 }])
  const second = { x: start.x + 60, y: start.y + 60, id: 2 }
  await touch('touchStart', [{ ...first, x: start.x + 12 }, second])
  await touch('touchMove', [
    { ...first, x: start.x + 8 },
    { ...second, x: start.x + 66 },
  ])
  await touch('touchEnd', [])
  await cdp.detach()
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled()
  await expectSelectable(page, 'Web client')
})
