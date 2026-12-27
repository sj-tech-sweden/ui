import { mount } from '@vue/test-utils'
import { createDesign, normalizeElement } from '@sj-tech-sweden/label-printing'
import { Quasar } from 'quasar'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import { labelDemo } from '../demo/label.js'
import EcLabelEditor from '../vue/EcLabelEditor.vue'
import EcLabelPreview from '../vue/EcLabelPreview.vue'
import { linedUp, moved, resized, turned, withKeys, withNames } from '../vue/labelDesign.js'

// jsdom can't measure text. label-printing makes a guess then.
beforeAll(() => { HTMLCanvasElement.prototype.getContext = () => null })
afterEach(() => { document.body.innerHTML = '' })

const fields = [{ key: 'name', label: 'Product' }, { key: 'a', label: 'Name' }, { key: 'b', label: 'name' }]

describe('names of fields', () => {
  it('are shown instead of the keys, and understood without capitals', () => {
    expect(withNames('No {name} {gone}', fields)).toBe('No {Product} {gone}')
    expect(withKeys('No {product} {gone}', fields)).toBe('No {name} {gone}')
  })

  it('are not used when two fields share one', () => {
    expect(withNames('{a}', fields)).toBe('{a}')
    expect(withKeys('{b}', fields)).toBe('{b}')
  })
})

describe('moving and resizing', () => {
  const box = { x: 5, y: 5, w: 10, h: 4 }
  const room = { w: 62, h: 29 }

  it('stays on the grid and on the label', () => {
    expect(moved(box, 1.3, -20, { room })).toMatchObject({ x: 6.5, y: 0 })
    expect(moved(box, 100, 100, { room })).toMatchObject({ x: 52, y: 25 })
    expect(moved(box, 100, 0, { room: { w: Infinity, h: 29 } }).x).toBe(105)
  })

  it('lines up with what is near, by its edges or its middle', () => {
    const near = moved(box, 20.6, 0, { room, targets: { x: [31], y: [] }, reach: 0.7 })
    expect(near).toMatchObject({ x: 26, guides: { x: 31 } })
    expect(moved(box, 18, 0, { room, targets: { x: [31], y: [] }, reach: 0.7 }).guides).toEqual({})
  })

  it('keeps the other corner where it is, and a QR code square', () => {
    expect(resized(box, 'nw', 2, 1, { room })).toMatchObject({ x: 7, y: 6, w: 8, h: 3 })
    expect(resized(box, 'se', -30, 100, { room })).toMatchObject({ x: 5, y: 5, w: 1, h: 24 })
    const square = { x: 40, y: 5, w: 10, h: 10 }
    expect(resized(square, 'se', 30, 2, { room, square: true })).toMatchObject({ x: 40, y: 5, w: 22, h: 22 })
    expect(resized(square, 'nw', -2, 0, { room, square: true })).toMatchObject({ x: 38, y: 3, w: 12, h: 12 })
  })

  it('lines up a side that is pulled, and leaves the others alone', () => {
    const targets = { x: [31], y: [] }
    expect(resized(box, 'se', 15.8, 0, { room, targets, reach: 0.7 })).toEqual({ x: 5, y: 5, w: 26, h: 4, guides: { x: 31 } })
    expect(resized({ ...box, y: 5.3 }, 'ne', 3, 0, { room })).toMatchObject({ y: 5.3, h: 4 })
  })

  it('lines up, and spreads with the same space between', () => {
    const three = [{ id: 'a', x: 0, y: 5, w: 10, h: 4 }, { id: 'b', x: 30, y: 7, w: 20, h: 4 }, { id: 'c', x: 12, y: 1, w: 4, h: 2 }]
    expect(linedUp(three, 'y', 'start')).toEqual({ a: { y: 1 }, b: { y: 1 }, c: { y: 1 } })
    expect(linedUp(three, 'x', 'end')).toEqual({ a: { x: 40 }, b: { x: 30 }, c: { x: 46 } })
    expect(linedUp(three, 'x', 'spread')).toEqual({ a: { x: 0 }, c: { x: 18 }, b: { x: 30 } })
  })

  it('turns around the middle', () => {
    expect(turned({ kind: 'text', x: 5, y: 10, w: 10, h: 4, rotate: 270 })).toEqual({ x: 8, y: 7, w: 4, h: 10, rotate: 0 })
    expect(turned({ kind: 'line', x: 5, y: 10, w: 10, h: 4 })).not.toHaveProperty('rotate')
  })
})

function editor(design, props = {}) {
  const value = ref(design)
  const page = mount(
    { render: () => h(EcLabelEditor, { ...labelDemo, ...props, modelValue: value.value, 'onUpdate:modelValue': (next) => { value.value = next } }) },
    { global: { plugins: [[Quasar, {}]] }, attachTo: document.body },
  )
  const button = (name) => page.findAll('button').find((each) => (each.attributes('aria-label') ?? each.text()).includes(name))
  return { value, page, button, box: (name) => page.find(`.ec-label-editor__box[aria-label="${name}"]`), shows: () => page.get('.ec-label-editor__form textarea') }
}
const empty = () => createDesign({ widthMm: 62, heightMm: 29 })

describe('EcLabelEditor', () => {
  it('adds a field, changes its text, and undoes the typing in one step', async () => {
    const { value, page, button, shows } = editor(empty())
    await button('Asset tag').trigger('click')
    expect(value.value.elements).toMatchObject([{ kind: 'text', text: '{tag}' }])
    expect(page.get('.ec-label-editor__image').html()).toContain('LGT-0042')
    expect(shows().element.value).toBe('{Asset tag}')
    await shows().setValue('{Asset tag} · {pla')
    await shows().setValue('{Asset tag} · {place}')
    expect(value.value.elements[0].text).toBe('{tag} · {place}')
    expect(page.get('.ec-label-editor__image').html()).toContain('LGT-0042 · Shelf B3')
    await button('Undo').trigger('click')
    expect(value.value.elements[0].text).toBe('{tag}')
    await button('Undo').trigger('click')
    expect(value.value.elements).toEqual([])
    await button('Redo').trigger('click')
    expect(value.value.elements).toHaveLength(1)
  })

  it('keeps the fields of the product behind its name, and finds them with a search', async () => {
    const { value, page, button, shows } = editor(empty())
    const names = () => page.findAll('.ec-label-editor__side--add .ec-label-editor__field').map((each) => each.find('span').text())
    expect(names()).toEqual(['Name', 'Asset tag', 'Place', 'Serial number', 'Product', 'Location', 'Company'])
    const group = page.findAll('.ec-label-editor__side--add [aria-expanded]')[0]
    await group.trigger('click')
    expect(group.attributes('aria-expanded')).toBe('true')
    expect(names()).toEqual(['Name', 'Asset tag', 'Place', 'Serial number', 'Product', 'Manufacturer', 'Category', 'Location', 'Company'])
    await button('Manufacturer').trigger('click')
    expect(value.value.elements[0].text).toBe('{manufacturer}')
    expect(shows().element.value).toBe('{Product: Manufacturer}')
    await shows().setValue('{product: category}')
    expect(value.value.elements[0].text).toBe('{category}')
    await page.get('.ec-label-editor__side--add input').setValue('path')
    expect(names()).toEqual(['Location: Whole path'])
  })

  it('checks the labels of all items, and shows one that has the problem', async () => {
    vi.useFakeTimers()
    try {
      const design = createDesign({ elements: [{ kind: 'barcode', text: '{code}', x: 3, y: 3, w: 56, h: 11 }] })
      const items = [{ name: 'One', code: 'A' }, { name: 'Two', code: '' }, { name: 'Three', code: '' }]
      const { page } = editor(design, { items, fields: [{ key: 'code', label: 'Code' }] })
      expect(page.find('.ec-label-editor__problems').exists()).toBe(false)
      vi.advanceTimersByTime(400)
      await nextTick()
      expect(page.get('.ec-label-editor__problems').text()).toContain('is left out, because it has no value. (2 / 3)')
      await page.get('.ec-label-editor__problems button').trigger('click')
      expect(page.get('.ec-label-editor__item').text()).toBe('Two')
      expect(page.findAll('.ec-label-editor__problems button')).toHaveLength(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('has line breaks and a place in its height for a text', async () => {
    const { value, button, shows } = editor(empty())
    await button('Asset tag').trigger('click')
    await shows().setValue('{Asset tag}\n{Place}')
    expect(value.value.elements[0].text).toBe('{tag}\n{place}')
    await button('At the bottom').trigger('click')
    expect(value.value.elements[0].valign).toBe('bottom')
  })

  it('shows the next label when not everything fits on one', async () => {
    const design = createDesign({ widthMm: 50, elements: [{ kind: 'repeat', source: 'sockets', w: 25, elements: [{ kind: 'text', text: '{number}', w: 20 }] }] })
    const { page, button } = editor(design)
    const shown = () => page.findAll('.ec-label-editor__image text').map((each) => each.text())
    expect(shown()).toEqual(['1', '2'])
    await button('Next label').trigger('click')
    expect(shown()).toEqual(['3'])
    expect(page.find('.ec-label-editor__box').exists()).toBe(false)
    expect(button('Next label').attributes('disabled')).toBeDefined()
  })

  it('says when there is no field with that name', async () => {
    const { page, button, shows } = editor(empty())
    await button('Name').trigger('click')
    await shows().setValue('{Nam}')
    expect(page.text()).toContain('There is no field named: Nam')
  })

  it('moves, copies and removes with the keyboard, but not while someone types', async () => {
    const { value, button, box, shows } = editor(empty())
    await button('Name').trigger('click')
    const { x } = value.value.elements[0]
    await box('{Name}').trigger('keydown', { key: 'ArrowRight' })
    await box('{Name}').trigger('keydown', { key: 'ArrowLeft', shiftKey: true })
    expect(value.value.elements[0].x).toBe(x - 4.5)
    await box('{Name}').trigger('keydown', { key: 'd', ctrlKey: true })
    expect(value.value.elements).toHaveLength(2)
    expect(value.value.elements[1].id).not.toBe(value.value.elements[0].id)
    await shows().trigger('keydown', { key: 'Delete' })
    expect(value.value.elements).toHaveLength(2)
    await box('{Name}').trigger('keydown', { key: 'Delete' })
    expect(value.value.elements).toHaveLength(1)
  })

  it('moves, lines up, copies and removes several at once', async () => {
    const elements = ['a', 'b', 'c'].map((id, index) => ({ id, kind: 'text', text: id, x: 5 + index, y: 5 + index * 6, w: 20, h: 5 }))
    const { value, page, button, box } = editor(createDesign({ widthMm: 62, heightMm: 29, elements }))
    const at = () => value.value.elements.map(({ x, y }) => [x, y])
    await box('a').trigger('click')
    await box('c').trigger('click', { shiftKey: true })
    expect(page.findAll('.is-chosen')).toHaveLength(2)
    expect(page.text()).toContain('2 chosen')
    await box('c').trigger('keydown', { key: 'ArrowRight' })
    expect(at()).toEqual([[5.5, 5], [6, 11], [7.5, 17]])
    await button('Line up to the left').trigger('click')
    expect(at()).toEqual([[5.5, 5], [6, 11], [5.5, 17]])
    await box('c').trigger('keydown', { key: 'd', ctrlKey: true })
    expect(at()).toHaveLength(5)
    expect(page.findAll('.is-chosen')).toHaveLength(2)
    await button('Remove').trigger('click')
    expect(value.value.elements.map(({ id }) => id)).toEqual(['a', 'b', 'c'])

    // With the button, for who has no shift key
    await button('Choose several').trigger('click')
    for (const id of ['a', 'b', 'c', 'b']) await box(id).trigger('click')
    expect(page.findAll('.is-chosen').map((each) => each.attributes('aria-label'))).toEqual(['a', 'c'])
    await button('Choose several').trigger('click')
    expect(page.findAll('.is-chosen')).toHaveLength(0)
    await box('a').trigger('keydown', { key: 'a', ctrlKey: true })
    await box('a').trigger('keydown', { key: 'Delete' })
    expect(value.value.elements).toEqual([])
    await button('Undo change').trigger('click')
    expect(value.value.elements).toHaveLength(3)
  })

  it('keeps what is in a repeated part apart from what is outside it', async () => {
    const { page, box } = editor(labelDemo.readyMade.find(({ label }) => label === 'Port strip').design)
    await box('{Socket}').trigger('click')
    await box('{Channel}').trigger('click', { shiftKey: true })
    expect(page.findAll('.is-chosen')).toHaveLength(2)
    await box('{Asset tag}').trigger('click', { shiftKey: true })
    expect(page.findAll('.is-chosen').map((each) => each.attributes('aria-label'))).toEqual(['{Asset tag}'])
  })

  it('puts a box behind the rest, and makes a text white on black', async () => {
    const { value, page, button, box } = editor(createDesign({ elements: [{ id: 'a', kind: 'text', text: 'Name', x: 10, y: 9, w: 20, h: 6 }] }))
    await button('Box').trigger('click')
    expect(value.value.elements.map(({ kind }) => kind)).toEqual(['box', 'text'])
    await page.findAll('.q-toggle').find((each) => each.text() === 'All black').trigger('click')
    expect(value.value.elements[0].fill).toBe(true)
    expect(page.find('.ec-label-editor__problems').text()).toContain('black on black')
    await box('Name').trigger('click')
    await button('White on black').trigger('click')
    expect(value.value.elements[1].invert).toBe(true)
    expect(page.find('.ec-label-editor__problems').exists()).toBe(false)
  })

  it('puts new things in the repeated part when that is chosen', async () => {
    const { value, page, button, box } = editor(empty())
    await button('Repeat').trigger('click')
    expect(value.value.elements[0]).toMatchObject({ kind: 'repeat', source: 'sockets', elements: [{ text: '{number}' }] })
    expect(page.text()).toContain('Fields of a socket')
    await button('Channel').trigger('click')
    expect(value.value.elements[0].elements.map((child) => child.text)).toEqual(['{number}', '{channel}'])
    expect(page.get('.ec-label-editor__image').html()).toContain('Snare top')
    await box('{Channel}').trigger('keydown', { key: 'Delete' })
    expect(value.value.elements[0].elements).toHaveLength(1)
    // what holds it is chosen then
    expect(box('Repeat: Socket').attributes('aria-pressed')).toBe('true')
  })

  it('takes a ready-made design, and steps through the items', async () => {
    const { value, page, button } = editor(createDesign({ widthMm: 25, heightMm: 29, grow: 'width' }))
    await button('Ready-made').trigger('click')
    await nextTick()
    const strip = [...document.querySelectorAll('.ec-label-editor__ready button')].find((each) => each.textContent.includes('Port strip'))
    strip.click()
    await nextTick()
    expect(value.value.grow).toBe('width')
    expect(page.get('.ec-label-editor__measure').text()).toBe('any length · 71 × 29 mm')
    await button('Next').trigger('click')
    expect(page.get('.ec-label-editor__measure').text()).toBe('any length · 131 × 29 mm')
    expect(page.text()).toContain('Stage box 16 in, 8 out')
  })

  it('shows the designs that users saved under their own heading', async () => {
    const saved = ['A', 'A'].map((label) => ({ label, group: 'Saved', design: empty() }))
    const { button } = editor(empty(), { readyMade: [...saved, ...labelDemo.readyMade] })
    await button('Ready-made').trigger('click')
    await nextTick()
    const lists = [...document.querySelectorAll('.ec-label-editor__ready')]
    expect(lists.map((list) => list.children.length)).toEqual([2, labelDemo.readyMade.length])
    expect(lists[0].previousElementSibling.textContent.trim()).toBe('Saved')
  })

  it('says which ready-made designs are too crowded, but not because a value is missing', async () => {
    const made = (text, w) => createDesign({ widthMm: 62, heightMm: 29, elements: [{ kind: 'text', text, x: 5, y: 5, w, h: 4 }] })
    const readyMade = [{ label: 'Cut', design: made('A long text that has no room at all', 3) }, { label: 'No value', design: made('{gone}', 30) }]
    readyMade.push({ label: 'No code', design: createDesign({ widthMm: 62, heightMm: 29, elements: [{ kind: 'qrcode', text: '{gone}', x: 5, y: 5, w: 18, h: 18 }] }) })
    const { button } = editor(empty(), { readyMade })
    await button('Ready-made').trigger('click')
    await nextTick()
    const tight = [...document.querySelectorAll('.ec-label-editor__ready button')].map((each) => !!each.querySelector('.ec-label-editor__tight'))
    expect(tight).toEqual([true, false, false])
  })

  it('takes a ready-made design in the size of the label', async () => {
    const { value, button } = editor(createDesign({ widthMm: 62, heightMm: 100 }))
    await button('Ready-made').trigger('click')
    await nextTick()
    const ready = [...document.querySelectorAll('.ec-label-editor__ready button')]
    expect(ready).toHaveLength(labelDemo.readyMade.length)
    ready[0].click()
    await nextTick()
    expect(value.value).toMatchObject({ widthMm: 62, heightMm: 100, elements: [{ text: '{name}' }, { text: '{tag} · {place}' }, {}, { kind: 'qrcode' }] })
    expect(Math.max(...value.value.elements.map((each) => each.y + each.h))).toBeGreaterThan(70)
  })

  it('fits what is on the label to another size, and back again', async () => {
    const [{ design }] = labelDemo.readyMade
    const { value, page, button } = editor(design)
    await button('Turn the label').trigger('click')
    expect(value.value).toMatchObject({ widthMm: 29, heightMm: 62 })
    const under = [...value.value.elements].sort((a, b) => a.y - b.y)
    expect(under.every((each) => each.x + each.w <= 29)).toBe(true)
    await button('Turn the label').trigger('click')
    expect(value.value).toEqual(design)
    await page.get('.q-checkbox').trigger('click')
    await button('Turn the label').trigger('click')
    expect(value.value).toEqual({ ...design, widthMm: 29, heightMm: 62 })
  })

  it('turns the label, also one that grows', async () => {
    const { value, button } = editor(createDesign({ widthMm: 25, heightMm: 62, grow: 'width' }))
    await button('Turn the label').trigger('click')
    expect(value.value).toMatchObject({ widthMm: 62, heightMm: 25, grow: 'height' })
  })

  it('warns about what will not come out well', async () => {
    const { page } = editor(createDesign({ elements: [{ id: 'a', kind: 'barcode', text: 'Åäö', x: 5, y: 5 }, { id: 'b', kind: 'qrcode', text: '{tag}', x: 55, y: 5 }] }))
    const problems = page.findAll('.ec-label-editor__problems button')
    expect(problems.map((each) => each.text())).toEqual([expect.stringContaining('barcode can’t hold'), expect.stringContaining('outside')])
    await problems[1].trigger('click')
    expect(page.find('.is-chosen').attributes('aria-label')).toBe('{Asset tag}')
  })

  it('opens an older design in mm, and sends nothing until it is changed', async () => {
    const old = { canvas: { width: 620, height: 290 }, widthMm: 62, heightMm: 29, elements: [normalizeElement({ kind: 'field', source: 'name', x: 100, w: 300, fontSize: 40 })] }
    const { value, page, button } = editor(old)
    expect(page.get('.ec-label-editor__image').html()).toContain('Moving light')
    expect(value.value.version).toBeUndefined()
    await button('Place').trigger('click')
    expect(value.value).toMatchObject({ version: 2, elements: [{ text: '{name}' }, { text: '{place}' }] })
  })

  it('starts over when the app gives another design', async () => {
    const { value, button } = editor(empty())
    await button('Name').trigger('click')
    value.value = labelDemo.readyMade[1].design
    await nextTick()
    expect(button('Undo').attributes('disabled')).toBeDefined()
    expect(value.value.elements).toHaveLength(2)
  })

  it('can only be looked at when it is read-only', async () => {
    const { page, button } = editor(labelDemo.readyMade[0].design, { readonly: true })
    expect(page.find('.ec-label-editor__box').exists()).toBe(false)
    expect(button('Undo')).toBeUndefined()
    expect(button('Next')).toBeDefined()
  })
})

it('EcLabelPreview shows a label', () => {
  const [ready] = labelDemo.readyMade
  const page = mount(EcLabelPreview, { props: { design: ready.design, item: labelDemo.items[0], content: labelDemo.content, label: 'Example' } })
  expect(page.attributes()).toMatchObject({ role: 'img', 'aria-label': 'Example' })
  expect(page.html()).toContain('LGT-0042 · Shelf B3')
})
