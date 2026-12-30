import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const open = async (page, theme = 'light') => {
  await page.goto(`/?theme=${theme}`)
  await expect(page.getByRole('heading', { name: 'All components' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

// What axe finds, short enough to read in a log
const faults = async (page, without = []) => (await new AxeBuilder({ page }).disableRules(without).analyze()).violations
  .flatMap((fault) => fault.nodes.map((node) => `${fault.id}: ${node.html.slice(0, 160)}`))

for (const theme of ['light', 'dark']) {
  test(`the page can be read and every part has a name, ${theme}`, async ({ page }) => {
    await open(page, theme)
    expect(await faults(page)).toEqual([])
  })

  test(`a dialog can be read and every part has a name, ${theme}`, async ({ page }) => {
    await open(page, theme)
    await page.getByRole('button', { name: 'Dialog md' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.waitForTimeout(400) // until it has faded in
    expect(await faults(page)).toEqual([])
  })
}

test('nothing is loaded from the internet, and there are no errors', async ({ page, baseURL }) => {
  const others = []
  const errors = []
  page.on('request', (request) => { if (!/^(data|blob):/.test(request.url()) && !request.url().startsWith(baseURL)) others.push(request.url()) })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) errors.push(message.text()) })
  await open(page)
  expect(others).toEqual([])
  expect(errors).toEqual([])
})

test('the bundled fonts are used', async ({ page }) => {
  await open(page)
  const loaded = await page.evaluate(() => [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family.replaceAll('"', '')))
  expect(loaded).toContain('Source Sans 3')
  expect(loaded).toContain('Raleway')
})

test('the page is not wider than the screen', async ({ page }) => {
  await open(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('on a phone the buttons of a page header with a subtitle go below it, so the subtitle has the whole width', async ({ page, isMobile }) => {
  await open(page)
  const header = page.locator('.ec-page-header').first()
  const text = await header.locator('.ec-page-header__text').boundingBox()
  const actions = await header.locator('.ec-page-header__actions').boundingBox()
  if (isMobile) {
    expect(actions.y).toBeGreaterThanOrEqual(text.y + text.height)
    expect(text.width).toBeGreaterThan((await header.boundingBox()).width - 1)
  } else {
    expect(actions.x).toBeGreaterThanOrEqual(text.x + text.width)
  }
})

test('the rows of a table are cards on a phone only', async ({ page, isMobile }) => {
  await open(page)
  await expect(page.locator('.ec-table__card')).toHaveCount(isMobile ? 30 : 0)
  if (!isMobile) return
  await expect(page.locator('.ec-table__card').first()).toContainText('Speaker 30')
  await page.getByRole('button', { name: 'Sort' }).click()
  await page.getByRole('menu').or(page.locator('.q-menu')).getByText('Name', { exact: true }).click()
  await expect(page.locator('.ec-table__card').first()).toContainText('Speaker 1')
})

test('a date can be removed in the calendar', async ({ page }) => {
  await open(page)
  const field = page.getByLabel('Date', { exact: true })
  await expect(field).toHaveValue('2026-12-24')
  await page.getByRole('button', { name: 'Open the calendar' }).first().click()
  await page.getByRole('button', { name: 'Clear' }).last().click()
  await expect(field).toHaveValue('')
})

test('the column names stay in view when the page is scrolled past them', async ({ page, isMobile }) => {
  test.skip(isMobile, 'cards have no column names')
  await open(page)
  await page.locator('.ec-table tbody tr').nth(15).evaluate((row) => row.scrollIntoView({ block: 'center' }))
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('th')].some((cell) => {
    const { left, top, width, height } = cell.getBoundingClientRect()
    return cell.textContent.includes('Place') && top >= 0 && top < 200 && cell.contains(document.elementFromPoint(left + width / 3, top + height / 2))
  }))).toBe(true)
})

test('a dialog has room for its title beside buttons, and stays open while a number is wrong', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Dialog with numbers' }).click()
  const dialog = page.getByRole('dialog')
  const title = dialog.getByRole('heading', { name: 'New purchase order' })
  await expect(title).toBeVisible()
  await page.waitForTimeout(400) // until it has faded in
  expect((await title.boundingBox()).width).toBeGreaterThan(150)
  await dialog.getByLabel('Quantity').fill('5oo')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog.getByLabel('Quantity')).toBeFocused()
  await dialog.getByLabel('Quantity').fill('500')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
})

for (const theme of ['light', 'dark']) {
  test(`a side panel fills the height, scrolls, and can be read, ${theme}`, async ({ page, isMobile }) => {
    await open(page, theme)
    await page.getByRole('button', { name: 'Panel right' }).click()
    const card = page.locator('.ec-side-panel .ec-dialog')
    await expect(card).toBeVisible()
    await page.waitForTimeout(400) // until it has moved in
    const screen = page.viewportSize()
    const box = await card.boundingBox()
    expect(box).toEqual({ x: isMobile ? 0 : screen.width - 420, y: 0, width: isMobile ? screen.width : 420, height: screen.height })
    await expect(page.getByRole('button', { name: 'Undo the last one' })).toBeInViewport()
    expect(await faults(page)).toEqual([])
    await page.getByRole('button', { name: 'Close' }).click()
    await expect(card).toBeHidden()
  })

  test(`a list with status labels can be read, ${theme}`, async ({ page }) => {
    await open(page, theme)
    await page.getByLabel('Computer', { exact: true }).click({ force: true }) // on a phone the box around it takes the tap
    const row = page.getByRole('option', { name: 'Light desk' })
    await expect(row).toContainText('Old version')
    await page.waitForTimeout(400) // until it has faded in
    // Quasar's own: the list stands outside the parts of the page, and on a phone it is a dialog without a name.
    expect(await faults(page, ['region', 'aria-dialog-name'])).toEqual([])
  })
}

test('a panel from below is as high as its content', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Panel bottom' }).click()
  const card = page.locator('.ec-side-panel .ec-dialog')
  await expect(card).toBeVisible()
  await page.waitForTimeout(400)
  const { y, height } = await card.boundingBox()
  expect(Math.round(y + height)).toBe(page.viewportSize().height)
  expect(height).toBeLessThan(page.viewportSize().height * 0.8)
  // With more in it, some of the page stays in view, and the content scrolls.
  await card.locator('.q-item').first().evaluate((row) => { for (let i = 0; i < 30; i++) row.after(row.cloneNode(true)) })
  expect((await card.boundingBox()).height).toBeCloseTo(page.viewportSize().height * 0.8, 0)
  await expect(page.getByRole('button', { name: 'Undo the last one' })).toBeInViewport()
})

test('the page beside a panel can be used, and Esc and a click there leave the panel open', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the panel covers the page')
  await open(page)
  await page.getByRole('button', { name: 'Panel beside the page' }).click()
  const panel = page.locator('.ec-side-panel .ec-dialog')
  await expect(panel).toBeVisible()
  await page.getByLabel('Name contains').fill('Speaker')
  await page.keyboard.press('Escape')
  await expect(panel).toBeVisible()
})

test('a time is picked on the clock', async ({ page }) => {
  await open(page)
  const field = page.getByLabel('Time', { exact: true })
  await page.getByRole('button', { name: 'Open the clock' }).click()
  await page.locator('.q-time__clock-position').filter({ hasText: /^14$/ }).click()
  await page.locator('.q-time__clock-position').filter({ hasText: /^45$/ }).click()
  await page.getByRole('button', { name: 'OK' }).click()
  await expect(field).toHaveValue('14:45')
})
