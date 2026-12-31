// Whether everyone can use the components: with a keyboard, a screen reader, a finger, large text or a narrow screen (WCAG 2.2 AA).
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const open = async (page, theme = 'light') => {
  await page.goto(`/?theme=${theme}`)
  await expect(page.getByRole('heading', { name: 'All components' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}
const button = (page, name) => page.getByRole('button', { name, exact: true }).first()
const field = (page, name) => page.getByLabel(name, { exact: true })
const list = (page, name) => field(page, name).click({ force: true }) // on a phone the box around it takes the tap
const settled = (page) => page.waitForTimeout(400) // until it has faded in

// Quasar's own: a list that is open on a phone is a dialog without a name, and one without options has none to point to.
const LIST = ['aria-dialog-name', 'aria-required-attr']

// The scanner on the page takes the focus.
const fromTheTop = (page) => page.locator('#app').evaluate((app) => { app.tabIndex = -1; app.focus() })

/** What axe finds in all of the page, or only in `part`, short enough to read in a log. */
async function faults(page, { part, without = [] } = {}) {
  const axe = new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true }, ...Object.fromEntries(without.map((rule) => [rule, { enabled: false }])) } })
    .exclude('.ec-label-editor__box') // as large as it is on the label, and it can be moved and resized with fields
  if (part) axe.include(part)
  return (await axe.analyze()).violations.flatMap((fault) => fault.nodes.map((node) => `${fault.id}: ${node.html.slice(0, 160)}`))
}

// Everything that opens on top of the page. Quasar puts it at the end of <body>.
const POPUPS = '[id^="q-portal"]'
const popups = {
  'the choice of theme': (page) => button(page, 'Theme').click(),
  'a menu': (page) => button(page, 'A menu').click(),
  'the choice of columns': (page) => button(page, 'Columns').click(),
  'a calendar': (page) => button(page, 'Open the calendar').click(),
  'a calendar with a clock': (page) => page.getByRole('button', { name: 'Open the calendar' }).nth(1).click(),
  'a clock': (page) => button(page, 'Open the clock').click(),
  'a colour picker': (page) => button(page, 'Pick a colour').click(),
  'a list to choose from': [(page) => list(page, 'Venue'), LIST],
  'a list where several can be chosen': [(page) => list(page, 'Tags'), LIST],
  'a list where nothing fits': [async (page) => { await list(page, 'Computer'); await page.keyboard.type('zzz') }, LIST],
  'a list that offers something new': [async (page) => { await list(page, 'Tags'); await page.keyboard.type('i') }, LIST],
  'a question': (page) => button(page, 'Ask before deleting').click(),
  'a question with a field': (page) => button(page, 'Ask for a number').click(),
  'a scan window': (page) => button(page, 'Open EcScanDialog').click(),
  'a panel from below': (page) => button(page, 'Panel bottom').click(),
}
for (const theme of ['light', 'dark']) {
  for (const [name, what] of Object.entries(popups)) {
    const [show, without] = [what].flat(1)
    test(`${name} can be read, and every part has a name and room for a finger, ${theme}`, async ({ page, isMobile }) => {
      test.skip(isMobile && theme === 'dark', 'the colours are the same on a computer')
      await open(page, theme)
      await show(page)
      await expect(page.locator(`${POPUPS} *`).first()).toBeAttached()
      await settled(page)
      expect(await faults(page, { part: POPUPS, without })).toEqual([])
    })
  }

  test(`everything on the page has room for a finger, and fields that are wrong can be read, ${theme}`, async ({ page }) => {
    await open(page, theme)
    for (const name of ['Amount', 'Colour', 'Time']) await field(page, name).fill('xx')
    await field(page, 'Date').fill('2026-99')
    await field(page, 'Date').blur()
    await expect(page.getByText('Not a date')).toBeVisible()
    expect(await faults(page)).toEqual([])
  })

  test(`the login card can be read, ${theme}`, async ({ page }) => {
    await open(page, theme)
    await button(page, 'Show the login card').click()
    await expect(page.getByRole('heading', { name: 'My app' })).toBeVisible()
    expect(await faults(page)).toEqual([])
  })

  test(`the text of a button can be read with the mouse and the focus on it, ${theme}`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone has no mouse')
    await open(page, theme)
    for (const [name, text] of [['Main action', 255], ['Delete', 255], ['Yellow', 24]]) {
      await button(page, name).focus()
      await button(page, name).hover()
      await settled(page)
      // axe does not see what Quasar puts over the button, so this looks at the picture, near a corner.
      const { width, height, x, y } = await button(page, name).boundingBox()
      const picture = await page.screenshot({ clip: { x: x + 6, y: y + height / 2, width: Math.min(4, width), height: 4 } })
      const ratio = await page.evaluate(async ([data, light]) => {
        const image = new Image()
        image.src = `data:image/png;base64,${data}`
        await image.decode()
        const canvas = new OffscreenCanvas(1, 1).getContext('2d')
        canvas.drawImage(image, 0, 0)
        const luminance = (color) => [...color].slice(0, 3).map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
          .reduce((sum, c, index) => sum + c * [0.2126, 0.7152, 0.0722][index], 0)
        const [low, high] = [luminance(canvas.getImageData(0, 0, 1, 1).data), luminance([light, light, light])].sort((a, b) => a - b)
        return (high + 0.05) / (low + 0.05)
      }, [picture.toString('base64'), text])
      expect(ratio, name).toBeGreaterThanOrEqual(4.5)
    }
  })

  test(`the tab key shows clearly where it is, ${theme}`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone has no tab key')
    await open(page, theme)
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important }' }) // the line of a field grows slowly
    await fromTheTop(page)
    // One row is enough.
    await page.evaluate(() => document.querySelectorAll('.ec-table tbody tr + tr').forEach((row) => row.remove()))
    const unclear = []
    const seen = new Set()
    for (let i = 0; i < 200; i += 1) {
      await page.keyboard.press('Tab')
      const stop = await page.evaluate(async () => {
        await new Promise((done) => requestAnimationFrame(done))
        const at = document.activeElement
        if (!at || at === document.body) return null
        at.dataset.stop ??= String(document.querySelectorAll('[data-stop]').length)
        const parts = (color) => (color.match(/[\d.]+/g) ?? []).map(Number)
        const luminance = ([r, g, b]) => [r, g, b].map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
          .reduce((sum, c, index) => sum + c * [0.2126, 0.7152, 0.0722][index], 0)
        // What the ring is drawn on. The page itself has a gradient, which is close to its cards.
        let back = [...(document.body.classList.contains('body--dark') ? [12, 17, 20] : [255, 255, 255])]
        for (let box = at.parentElement; box; box = box.parentElement) {
          const [r, g, b, a = 1] = parts(getComputedStyle(box).backgroundColor)
          if (a === 1) { back = [r, g, b]; break }
        }
        const control = at.closest('.q-field__control')
        const inField = control && at.matches('input, textarea, .q-field__native') && !control.closest('.q-field--borderless')
        const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(at.matches('.q-select__focus-target') ? control : at)
        const line = inField ? getComputedStyle(control, '::after') : null
        const color = inField ? line.borderTopColor : outlineColor
        const width = parseFloat(inField ? line.borderTopWidth : outlineStyle === 'none' ? 0 : outlineWidth)
        const [low, high] = [luminance(parts(color)), luminance(back)].sort((a, b) => a - b)
        return { id: at.dataset.stop, width, contrast: (high + 0.05) / (low + 0.05), html: at.outerHTML.slice(0, 160) }
      })
      if (!stop || seen.has(stop.id)) break
      seen.add(stop.id)
      if (stop.width < 2 || stop.contrast < 3) unclear.push(`${stop.width} px, contrast ${stop.contrast.toFixed(1)}: ${stop.html}`)
    }
    expect(unclear).toEqual([])
    expect(seen.size).toBeGreaterThan(80)
  })
}

test.describe('with a keyboard', () => {
  test.skip(({ isMobile }) => isMobile, 'a phone has none')

  for (const name of ['Dialog md', 'Ask before deleting', 'Ask for a number', 'Open EcScanDialog', 'Panel right']) {
    test(`“${name}” keeps the focus inside, closes with Esc, and gives the focus back`, async ({ page }) => {
      await open(page)
      await button(page, name).focus()
      await page.keyboard.press('Enter')
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      await settled(page)
      // <body> comes in between when the browser starts over at the top.
      for (let i = 0; i < 20; i += 1) {
        expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('[role="dialog"]'))).toBe(true)
        await page.keyboard.press('Tab')
      }
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(button(page, name)).toBeFocused()
    })
  }

  test('the first stop goes past the menu to the content', async ({ page }) => {
    await open(page)
    await fromTheTop(page)
    await page.keyboard.press('Tab')
    const skip = button(page, 'Go to the content')
    await expect(skip).toBeFocused()
    expect((await skip.boundingBox()).width).toBeGreaterThan(100)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(button(page, 'Show the login card')).toBeFocused()
  })

  test('the theme, the columns, the sorting and a column width are changed', async ({ page }) => {
    await open(page)
    await button(page, 'Theme').focus()
    await page.keyboard.press('Enter')
    await expect(button(page, 'Light')).toHaveAttribute('aria-current', 'true')
    await settled(page)
    await button(page, 'Dark').press('Enter')
    await expect(page.locator('body')).toHaveClass(/body--dark/)
    await expect(button(page, 'Theme')).toBeFocused()

    await button(page, 'Columns').press('Enter')
    await page.getByRole('checkbox', { name: 'Notes' }).press('Space')
    await page.keyboard.press('Escape')
    const table = page.locator('.ec-table')
    await expect(table.getByRole('columnheader', { name: 'Notes' })).toBeVisible()

    const name = table.getByRole('columnheader', { name: 'Name' })
    await name.press('Enter')
    await expect(name).toHaveAttribute('aria-sort', 'ascending')
    const edge = table.getByRole('separator', { name: 'Width of Name' })
    const before = Number(await edge.getAttribute('aria-valuenow'))
    await edge.press('ArrowRight')
    await expect(edge).toHaveAttribute('aria-valuenow', String(before + 10))
  })

  test('something is chosen from a list, and something new is added', async ({ page }) => {
    await open(page)
    await field(page, 'Venue').fill('scand')
    await expect(page.getByRole('option')).toHaveCount(1)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(field(page, 'Venue')).toHaveValue('Scandinavium')
    await field(page, 'Tags').fill('Smoke')
    await expect(page.getByRole('status').filter({ hasText: 'Add “Smoke”' })).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(button(page, 'Remove: Smoke')).toBeAttached()
  })
})

test('a question is read out together with its title, and a number field tells what it takes', async ({ page }) => {
  await open(page)
  await expect(field(page, 'Amount')).toHaveAccessibleDescription('Try 120+30. You can type a sum here')
  await button(page, 'Ask before deleting').click()
  await expect(page.getByRole('dialog', { name: 'Delete the job?' })).toHaveAccessibleDescription(/This cannot be undone/)
})

test('the cards on a phone say which one is chosen, and the menu how they are sorted', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a table is sorted at its column names')
  await open(page)
  await expect(page.getByRole('checkbox', { name: 'Select row: Speaker 30' })).toBeVisible()
  await button(page, 'Sort').click()
  await button(page, 'Name').click()
  await expect(page.locator('.q-menu')).toBeHidden()
  await button(page, 'Sort').click()
  await expect(button(page, 'Name')).toHaveAttribute('aria-current', 'true')
  await settled(page)
  expect(await faults(page, { part: POPUPS })).toEqual([])
})

// 320 px is a computer screen of 1280 px at 400 %.
for (const [name, css] of Object.entries({
  'on a narrow screen': '',
  'with text of twice the size': 'html { font-size: 200% }',
  'with more space in the text': '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }',
})) {
  test(`nothing goes outside the screen ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await open(page)
    if (css) await page.addStyleTag({ content: css })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    // The text of a button is all there.
    expect(await page.evaluate(() => [...document.querySelectorAll('main .q-btn')].filter((one) => one.clientWidth && one.scrollWidth > one.clientWidth + 1)
      .map((one) => one.innerText))).toEqual([])
  })
}
