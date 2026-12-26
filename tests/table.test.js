import { mount } from '@vue/test-utils'
import { QTd, Quasar, Screen } from 'quasar'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { computeWidths, emptyLayout, isVisible, loadLayout, saveLayout, withDefaults } from '../vue/columns.js'
import EcTable from '../vue/EcTable.vue'

const make = (...columns) => columns.map(withDefaults)

beforeEach(() => {
  localStorage.clear()
  window.innerWidth = 1200
})
let page
afterEach(() => page?.unmount())

it('columns share the space, and none gets less than its minimum', () => {
  const columns = make({ name: 'no', grow: 0, width: 60 }, { name: 'name', grow: 3, min: 150 }, { name: 'type', min: 100 })
  expect(computeWidths(columns, {}, 660)).toEqual({ no: 60, name: 450, type: 150 })
  expect(computeWidths(columns, {}, 400)).toEqual({ no: 60, name: 240, type: 100 })
  expect(computeWidths(columns, {}, 0)).toEqual({ no: 60, name: 150, type: 100 })
  expect(computeWidths(columns, { name: 200, no: 5 }, 560)).toEqual({ no: 80, name: 200, type: 280 })
  expect(computeWidths(columns, { name: 'wide' }, 660).name).toBe(450)
})

it('a layout is kept, and a column that is new since then shows as for a new user', () => {
  const [name, notes, added, hidden, actions] = make({ name: 'name' }, { name: 'notes' }, { name: 'added' }, { name: 'hidden', defaultVisible: false }, { name: 'actions' })
  saveLayout('key', { known: ['name', 'notes', 'actions'], visible: ['name'], widths: { name: 90 } })
  const layout = loadLayout('key')
  expect([name, notes, added, hidden, actions].map((column) => isVisible(column, layout))).toEqual([true, false, true, false, true])
  expect(layout.widths).toEqual({ name: 90 })
  for (const broken of ['{', '{"v":9,"known":["name"]}', 'null']) {
    localStorage.setItem('key', broken)
    expect(loadLayout('key')).toEqual(emptyLayout())
  }
})

const labels = { columns: 'Columns', hint: 'Choose', reset: 'Reset', actions: 'Buttons', resize: (name) => `Width of ${name}` }
const columns = [
  { name: 'name', label: 'Name', field: 'name', align: 'left', sortable: true, required: true },
  { name: 'notes', label: 'Notes', field: 'notes', align: 'left' },
  { name: 'actions', field: 'id' },
]
const rows = [{ id: 1, name: 'B', notes: 'x' }, { id: 2, name: 'A', notes: 'y' }]
function show(props) {
  page = mount(EcTable, { props: { columns, rows, rowKey: 'id', storageKey: 'table', labels, testPrefix: 'gear', ...props }, global: { plugins: [[Quasar, {}]] }, attachTo: document.body })
  return page
}
const heads = () => page.findAll('thead th').map((cell) => cell.text().replace('arrow_upward', '').trim())
const saved = () => JSON.parse(localStorage.getItem('table'))
const outside = (id) => document.querySelector(`[data-testid="gear-${id}"]`)
const width = (name) => Number(page.get(`[data-testid="gear-col-resize-${name}"]`).attributes('aria-valuenow'))

it('EcTable hides a column, remembers it and can start over', async () => {
  show()
  expect(heads()).toEqual(['Name', 'Notes', 'Buttons'])
  await page.get('[data-testid="gear-columns"]').trigger('click')
  await nextTick()
  expect(document.querySelector('.q-menu').textContent).toMatch(/Name.*Notes.*Buttons/s)
  outside('col-toggle-notes').click()
  await nextTick()
  expect(heads()).toEqual(['Name', 'Buttons'])
  expect(saved().visible).toEqual(['name', 'actions'])
  outside('columns-reset').click()
  await nextTick()
  expect(heads()).toEqual(['Name', 'Notes', 'Buttons'])
  expect(localStorage.getItem('table')).toBeNull()
})

it('EcTable changes a width with the pointer and the keys, without sorting', async () => {
  show()
  const handle = page.get('[data-testid="gear-col-resize-name"]')
  expect(handle.attributes('aria-label')).toBe('Width of Name')
  expect(page.find('[data-testid="gear-col-resize-actions"]').exists()).toBe(false)
  const before = width('name')
  const pointer = (type, clientX) => handle.element.dispatchEvent(Object.assign(new MouseEvent(type, { clientX, bubbles: true }), { pointerId: 1 }))
  pointer('pointerdown', 100)
  pointer('pointermove', 140)
  await nextTick()
  expect(width('name')).toBe(before + 40)
  expect(localStorage.getItem('table')).toBeNull()
  pointer('pointerup', 160)
  await nextTick()
  expect(saved().widths.name).toBe(before + 60)
  await handle.trigger('keydown', { key: 'ArrowLeft', shiftKey: true })
  expect(width('name')).toBe(before + 20)
  await handle.trigger('keyup', { key: 'Enter' })
  await handle.trigger('click')
  expect(page.get('tbody td').text()).toBe('B')
  await handle.trigger('dblclick')
  expect(saved().widths).toEqual({})
})

it('EcTable passes slots on, and keeps the style of a column', () => {
  page = mount(EcTable, {
    props: { columns: [{ ...columns[0], style: () => 'color: red' }], rows, storageKey: 'table', labels: { resize: labels.resize } },
    slots: { 'body-cell-name': ({ row }) => `<${row.name}>`, toolbar: () => 'tools' },
    global: { plugins: [[Quasar, {}]] },
  })
  expect(page.text()).toMatch(/tools.*<B>.*<A>/s)
  expect(page.find('button').exists()).toBe(false)
})

it('EcTable shows a copy of the column names when they have scrolled away, and it sorts', async () => {
  const frames = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => { run(); return 0 })
  const boxes = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function box() {
    const [top, height] = this.tagName === 'THEAD' ? [-300, 30] : [-300, 900]
    return { top, height, bottom: top + height, left: 10, width: 500 }
  })
  show({ selection: 'multiple' })
  window.dispatchEvent(new Event('scroll'))
  await nextTick()
  const copy = outside('floating-header')
  expect(copy.style.top).toBe('0px')
  expect(copy.querySelectorAll('th')).toHaveLength(4)
  copy.querySelectorAll('th')[1].click()
  await nextTick()
  await nextTick()
  expect(page.get('tbody').text()).toMatch(/A.*B/s)
  expect(copy.querySelectorAll('th')[1].className).toContain('sorted')
  boxes.mockRestore()
  window.dispatchEvent(new Event('scroll'))
  await nextTick()
  expect(outside('floating-header')).toBeNull()
  frames.mockRestore()
})

it('EcTable with grid is a plain table', () => {
  show({ grid: true })
  expect(page.find('.ec-table').exists()).toBe(false)
  expect(page.find('.q-table--grid').exists()).toBe(true)
  expect(page.find('[data-testid="gear-columns"]').exists()).toBe(false)
})

it('EcTable shows the chosen columns and the tools on a phone too', async () => {
  Screen.lt.sm = true
  page = mount(EcTable, {
    props: { columns: [...columns, { name: 'extra', label: 'Extra', field: 'id', defaultVisible: false }], rows, storageKey: 'table', labels, testPrefix: 'gear' },
    slots: { toolbar: () => 'tools' },
    global: { plugins: [[Quasar, {}]] },
    attachTo: document.body,
  })
  await nextTick()
  expect(page.find('.ec-table').exists()).toBe(false)
  expect(page.text()).toContain('tools')
  expect(heads()).toEqual(['Name', 'Notes', ''])
  await page.get('[data-testid="gear-columns"]').trigger('click')
  await nextTick()
  outside('col-toggle-notes').click()
  await nextTick()
  expect(heads()).toEqual(['Name', ''])
  Screen.lt.sm = false
})

it('EcTable makes a card of each row on a phone, from the cells of the table', async () => {
  const width = Screen.width
  Screen.width = 400
  Screen.lt.sm = true
  const onRowClick = vi.fn()
  const onSelect = vi.fn()
  const onEdit = vi.fn()
  page = mount(EcTable, {
    props: { columns, rows: [...rows, { id: 3, name: 'C', notes: '' }], rowKey: 'id', storageKey: 'table', labels: { ...labels, sort: 'Sort' }, testPrefix: 'gear', cards: 600, onRowClick, selection: 'multiple', selected: [], 'onUpdate:selected': onSelect },
    slots: {
      'card-end': ({ row }) => `More about ${row.id}`,
      'body-cell-notes': (scope) => h(QTd, { props: scope }, () => `<${scope.value}>`),
      'body-cell-actions': ({ row }) => h('button', { class: 'edit', onClick: (event) => { event.stopPropagation(); onEdit(row.id) } }, 'Edit'),
    },
    global: { plugins: [[Quasar, {}]] },
    attachTo: document.body,
  })
  await nextTick()
  const cards = () => page.findAll('[data-testid="gear-card"]')
  expect(page.find('table').exists()).toBe(false)
  expect(cards().map((card) => card.text())).toEqual(['BNotes<x>EditMore about 1', 'ANotes<y>EditMore about 2', 'CNotes<>EditMore about 3'])
  await cards()[1].trigger('click')
  expect(onRowClick.mock.calls[0][1]).toEqual(rows[1])
  await cards()[0].get('.edit').trigger('click')
  expect(onEdit).toHaveBeenCalledWith(1)
  await cards()[0].get('.q-checkbox').trigger('click')
  expect(onSelect.mock.calls[0][0]).toEqual([rows[0]])
  expect(onRowClick).toHaveBeenCalledOnce()
  await page.get('[data-testid="gear-sort"]').trigger('click')
  await nextTick()
  outside('sort-name').click()
  await nextTick()
  expect(cards()[0].text()).toContain('A')
  await page.setProps({ columns: columns.map((column) => ({ ...column, cardTitle: column.name === 'notes' })) })
  expect(cards()[0].get('.ec-table__card-title').text()).toBe('<y>')
  expect(page.find('[data-testid="gear-columns"]').exists()).toBe(true)
  await page.setProps({ columns: columns.map((column) => ({ ...column, card: column.name !== 'notes' })) })
  expect(cards()[0].text()).toBe('AEditMore about 2')
  // No column is left to choose
  expect(page.find('[data-testid="gear-columns"]').exists()).toBe(false)
  Screen.lt.sm = false
  Screen.width = width
})
