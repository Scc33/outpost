import { test, expect, type Page } from '@playwright/test'

async function practice(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Solo practice' }).click()
  await page.getByLabel('Duration').fill('60')
  await page.getByText('Start practice').click()
  await expect(page.locator('.base')).toHaveCount(13)
}

test('drag previews an order, Escape cancels, and confirmation launches once', async ({ page }) => {
  await practice(page)
  const port = page.locator('[data-base="0"]')
  const light = page.locator('[data-base="4"]')
  await port.dragTo(light)
  await expect(page.getByText('You · 6')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.flight')).toHaveCount(0)
  await expect(page.locator('.origin')).toBeVisible()
  await light.click()
  await page.getByRole('button', { name: '25%' }).click()
  await expect(page.getByText('Neutral · 2', { exact: true })).toBeVisible()
  await page.getByLabel('Increase crew').click()
  await page.getByRole('button', { name: 'Send 8 crew' }).click()
  await expect(page.locator('.flight')).toHaveCount(1)
  await expect(page.locator('.crew')).toHaveText('22')
  await page.reload()
  await expect(page.locator('.flight')).toHaveCount(1)
})

test('zoom anchors the cursor, panning moves the map, and fit resets it', async ({ page }) => {
  await practice(page)
  const port = page.locator('[data-base="0"]')
  async function portBox() {
    const bounds = await port.boundingBox()
    if (!bounds) throw new Error('Expected a visible port')
    return bounds
  }
  const box = await portBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.wheel(0, -100)
  await expect
    .poll(async () => page.locator('.world').evaluate((el) => el.clientWidth))
    .toBeGreaterThan(1000)
  expect(Math.abs((await portBox()).x - box.x)).toBeLessThan(2)
  await page.mouse.move(440, 320)
  await page.mouse.down()
  await page.mouse.move(530, 360, { steps: 6 })
  await page.mouse.up()
  await expect.poll(async () => (await portBox()).x).toBeGreaterThan(box.x + 30)
  await page.keyboard.press('f')
  await expect.poll(async () => (await portBox()).x).toBeCloseTo(box.x, 0)
})

test('join by invitation, start a custom match and send a direct message', async ({ page, browser }) => {
  const friend = await browser.newPage()
  try {
    await page.goto('/')
    await page.getByText('Host game').click()
    await page.getByLabel('Captain name').fill('Mira')
    await page.getByLabel('Duration').fill('37')
    await page.getByText('Create room').click()
    const code = await page.locator('.code').innerText()
    await friend.goto(page.url() + '#' + code)
    await expect(friend.getByLabel('Room code')).toHaveValue(code)
    await friend.getByLabel('Captain name').fill('Sam')
    await friend.getByText('Join room').click()
    await page.getByText('Start game').click()
    await expect(friend.locator('.clock')).toContainText(/3[67]:/)
    await page.getByText('Chat').click()
    await page.getByLabel('Recipient').selectOption('1')
    await page.getByPlaceholder('Message').fill('Hold the mill')
    await page.getByLabel('Send message').click()
    await friend.getByText('Chat', { exact: false }).click()
    await expect(friend.locator('.chat')).toContainText('Hold the mill')
  } finally {
    await friend.close()
  }
})

test('phone controls allow tap selection and dispatch from the route list', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  try {
    await practice(page)
    await page.locator('[data-base="8"]').tap()
    await expect(page.locator('.dispatch h2')).toHaveText('Mill 1')
    await page.locator('.dispatch .link').first().tap()
    await page.locator('.destinations button').first().tap()
    await page.getByRole('button', { name: 'Send 15 crew' }).tap()
    await expect(page.locator('.flight')).toHaveCount(1)
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390)
  } finally {
    await page.close()
  }
})

test('a distant island opens a route with an explicit first order', async ({ page }) => {
  await practice(page)
  await page.locator('[data-base="12"]').click()
  await expect(page.locator('.planner')).toContainText('Crew hidden')
  await expect(page.locator('.routes .focus')).toHaveCount(2)
  await page.getByText('Preview first flight').click()
  await expect(page.locator('.dispatch h2')).toHaveText('Mill 1')
  await expect(page.locator('.flight')).toHaveCount(0)
})
