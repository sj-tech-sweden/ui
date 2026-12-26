import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const open = async (page, theme = 'light') => {
  await page.goto(`/?theme=${theme}`)
  await page.evaluate(() => document.fonts.ready)
  const editor = page.locator('.ec-label-editor')
  await editor.locator('.ec-label-editor__stage').scrollIntoViewIfNeeded()
  return { editor, box: (name) => editor.locator('.ec-label-editor__stage').getByRole('button', { name, exact: true }), field: (name) => editor.getByRole('textbox', { name, exact: true }) }
}

async function drag(page, from, dx, dy) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + dx / 2, from.y + dy / 2, { steps: 3 })
  await page.mouse.move(from.x + dx, from.y + dy, { steps: 3 })
}
const sizeIn = (part) => part.locator('.q-select', { hasText: 'Label size' })
const middle = ({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 })

test('something is moved, lines up with the rest, is resized, and it can be undone', async ({ page }) => {
  const { editor, box, field } = await open(page)
  const before = await box('{Name}').boundingBox()
  const scale = before.width / 36 // it is 36 mm wide
  await drag(page, middle(before), 0, 3 * scale)
  await page.mouse.up()
  await expect(field('From top')).toHaveValue('7')
  await expect(field('From left')).toHaveValue('3')

  // Nearly in line with the QR code, whose upper edge is at 4 mm
  await drag(page, middle(await box('{Name}').boundingBox()), 0, -3.2 * scale)
  await expect(editor.locator('.ec-label-editor__guide--y')).toBeVisible()
  await page.mouse.up()
  await expect(field('From top')).toHaveValue('4')
  await expect(editor.locator('.ec-label-editor__guide')).toHaveCount(0)

  await drag(page, middle(await editor.locator('.ec-label-editor__handle--se').boundingBox()), -6 * scale, 2 * scale)
  await page.mouse.up()
  await expect(field('Width')).toHaveValue('30')
  await expect(field('Height')).toHaveValue('7')
  await editor.getByRole('button', { name: 'Undo change' }).click()
  await expect(field('Width')).toHaveValue('36')
})

test('nothing lies on top of something else when there is little height', async ({ page }) => {
  const { editor } = await open(page)
  await editor.evaluate((element) => { element.style.cssText = 'height: 500px; width: 380px' })
  const boxes = await editor.locator('.ec-label-editor__main > *').evaluateAll((all) => all.map((each) => each.getBoundingClientRect().toJSON()).sort((a, b) => a.top - b.top))
  expect(boxes).toHaveLength(3)
  boxes.slice(1).forEach((each, index) => expect(each.top).toBeGreaterThanOrEqual(boxes[index].bottom - 1))
  const middle = editor.locator('.ec-label-editor__middle')
  expect(await middle.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(1)
})

test('a finger chooses first and moves then', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'needs a touch screen')
  const { box, field } = await open(page)
  await box('{Name}').tap()
  await expect(field('From top')).toHaveValue('4')
  const start = middle(await box('{Name}').boundingBox())
  const scale = (await box('{Name}').boundingBox()).width / 36
  const client = await page.context().newCDPSession(page)
  const touch = (type, y) => client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: start.x, y }] })
  await touch('touchStart', start.y)
  for (const part of [0.25, 0.5, 0.75, 1]) await touch('touchMove', start.y + part * 6 * scale)
  await touch('touchEnd')
  // 6 mm further down, or in line with the text that is there
  await expect(field('From top')).toHaveValue(/^(9\.5|10)$/)
})

test('several things are chosen with the mouse, and moved together', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs a mouse')
  const { editor, box, field } = await open(page)
  const [name, tag] = [await box('{Name}').boundingBox(), await box('{Asset tag} · {Place}').boundingBox()]
  const scale = name.width / 36
  // Around both, from below and beside them
  await drag(page, { x: name.x - 2 * scale, y: tag.y + tag.height + 0.7 * scale }, 5 * scale, -8 * scale)
  await expect(editor.locator('.ec-label-editor__band')).toBeVisible()
  await page.mouse.up()
  await expect(editor.locator('.ec-label-editor__band')).toHaveCount(0)
  await expect(editor.getByText('2 chosen')).toBeVisible()
  await drag(page, middle(await box('{Name}').boundingBox()), 0, -3 * scale)
  await page.mouse.up()
  await expect(editor.getByText('2 chosen')).toBeVisible()
  // One press on one of them chooses only that
  await box('{Asset tag} · {Place}').click()
  const top = Number(await field('From top').inputValue())
  expect(top).toBeLessThan(8)
  await box('{Name}').click()
  await expect(field('From top')).toHaveValue(String(top - 5.5))
  await box('{Asset tag} · {Place}').click({ modifiers: ['Shift'] })
  await expect(editor.getByText('2 chosen')).toBeVisible()
  await editor.getByRole('button', { name: 'Undo change' }).click()
  await box('{Name}').click()
  await expect(field('From top')).toHaveValue('4')
})

test('what is in a frame can be pressed', async ({ page }) => {
  const { editor, box, field } = await open(page)
  await editor.getByRole('button', { name: 'Box', exact: true }).click()
  for (const [name, value] of [['From left', '1'], ['From top', '1'], ['Width', '60'], ['Height', '27']]) {
    await field(name).fill(value)
    await field(name).press('Enter')
  }
  await box('{Name}').click()
  await expect(box('{Name}')).toHaveAttribute('aria-pressed', 'true')
  const frame = await box('Box').boundingBox()
  await page.mouse.click(frame.x + 3, frame.y + frame.height / 2)
  await expect(box('Box')).toHaveAttribute('aria-pressed', 'true')
})

test('a picture from the computer becomes a part of the design', async ({ page }) => {
  const { editor, box, field } = await open(page)
  const input = editor.locator('input[type="file"]')
  await editor.getByRole('button', { name: 'Picture', exact: true }).click()
  await input.setInputFiles({ name: 'note.png', mimeType: 'image/png', buffer: Buffer.from('no picture') })
  await expect(editor.getByRole('alert')).toHaveText('That file can’t be used as a picture.')
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><path d="M0 40L40 0l40 40z"/></svg>'
  await editor.getByRole('button', { name: 'Picture', exact: true }).click()
  await expect(editor.getByRole('alert')).toHaveCount(0)
  await input.setInputFiles({ name: 'hill.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg) })
  await expect(box('Picture')).toBeVisible()
  await expect(field('Width')).toHaveValue('20')
  await expect(field('Height')).toHaveValue('10')
  await expect(editor.locator('.ec-label-editor__image image')).toHaveAttribute('href', /^data:image\/(webp|png);base64,/)
})

test('another roll and a size of your own', async ({ page }) => {
  const { editor, field } = await open(page)
  await sizeIn(editor).click()
  await page.getByRole('option', { name: '29 mm, any length' }).click()
  await expect(editor.locator('.ec-label-editor__measure')).toHaveText(/^any length · 70 × 29 mm$/)
  await field('Height').fill('50')
  await field('Height').press('Enter')
  await expect(editor.locator('.ec-label-editor__measure')).toContainText('× 50 mm')
})

test('a ready-made design is put on another size of label', async ({ page }) => {
  const { editor } = await open(page)
  await editor.getByRole('button', { name: 'Ready-made' }).click()
  const dialog = page.getByRole('dialog')
  await sizeIn(dialog).click()
  await page.getByRole('option', { name: /^100 × 62 mm/ }).click()
  await dialog.getByRole('button', { name: 'Turn the label' }).click()
  await dialog.getByRole('button', { name: /Property of/ }).click()
  await expect(editor.locator('.ec-label-editor__measure')).toHaveText('62 × 100 mm')
  await expect(editor.locator('.ec-label-editor__problems')).toHaveCount(0)
})

test('a long label is scrolled, not made too small to read', async ({ page }) => {
  const { editor, box } = await open(page)
  await editor.getByRole('button', { name: 'Ready-made' }).click()
  await sizeIn(page.getByRole('dialog')).click()
  await page.getByRole('option', { name: 'As each one is made' }).click()
  await page.getByRole('button', { name: /Port strip/ }).click()
  await editor.getByRole('button', { name: 'Next', exact: true }).click()
  const stage = editor.locator('.ec-label-editor__stage')
  expect(await stage.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true)
  expect((await box('{Socket}').boundingBox()).width).toBeGreaterThan(60)
  // What is chosen in one socket is changed in all of them.
  await box('{Socket}').click()
  await expect(editor.locator('.is-same')).toHaveCount(5)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

for (const theme of ['light', 'dark']) {
  test(`the editor and its ready-made designs can be read, ${theme}`, async ({ page }) => {
    const { editor, box } = await open(page, theme)
    const faults = async () => (await new AxeBuilder({ page }).analyze()).violations.flatMap((fault) => fault.nodes.map((node) => `${fault.id}: ${node.html.slice(0, 160)}`))
    await box('{Name}').click()
    await expect(editor.locator('.is-chosen')).toBeVisible()
    expect(await faults()).toEqual([])
    await editor.getByRole('button', { name: 'Ready-made' }).click()
    await page.waitForTimeout(400) // until it has faded in
    expect(await faults()).toEqual([])
  })
}

test('a field of the product is put in a text, from the menu beside it', async ({ page }) => {
  const { editor, box } = await open(page)
  await box('{Name}').click()
  await editor.getByRole('button', { name: 'Insert a field' }).click()
  const menu = page.locator('.ec-label-editor__menu')
  await menu.getByRole('button', { name: 'Product' }).click()
  await menu.getByRole('button', { name: /^Manufacturer/ }).click()
  await expect(menu).toBeHidden()
  await expect(editor.getByRole('textbox', { name: 'Shows' })).toHaveValue(/\{Product: Manufacturer\}/)
})

test('all ready-made designs can be reached with a finger on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a mouse has a wheel')
  const { editor } = await open(page)
  await editor.getByRole('button', { name: 'Ready-made' }).tap()
  const designs = page.locator('.ec-label-editor__ready button')
  await expect(designs.first()).toBeInViewport()
  await page.waitForTimeout(400) // until it has faded in
  await expect(designs.last()).not.toBeInViewport()
  const [first, second] = [await designs.nth(0).boundingBox(), await designs.nth(1).boundingBox()]
  expect(second.y).toBe(first.y) // two beside each other
  const finger = await page.context().newCDPSession(page)
  const touch = (type, y) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: first.x + 40, y }] : [] })
  for (let swipe = 0; swipe < 8; swipe += 1) {
    await touch('touchStart', 600)
    for (let y = 570; y >= 200; y -= 30) await touch('touchMove', y)
    await touch('touchEnd')
    await page.waitForTimeout(100)
  }
  await expect(designs.last()).toBeInViewport()
})
