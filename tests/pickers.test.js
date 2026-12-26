import { mount } from '@vue/test-utils'
import { QFile, Quasar } from 'quasar'
import { expect, it, vi } from 'vitest'
import EcDateField from '../vue/EcDateField.vue'
import EcDateRange from '../vue/EcDateRange.vue'
import EcFileField from '../vue/EcFileField.vue'
import EcSelect from '../vue/EcSelect.vue'
import { field } from './helpers.js'

// jsdom has no scrolling.
Element.prototype.scrollTo ??= () => {}
const wait = (ms = 60) => new Promise((done) => setTimeout(done, ms))
const venues = [{ label: 'Malmö Arena', value: 1, caption: 'Hyllie' }, { label: 'Konserthuset', value: 2, caption: 'Stockholm' }]
const rows = () => [...document.querySelectorAll('.q-menu .q-item')]
async function search(initial, props, text) {
  const select = field(EcSelect, initial, { emptyLabel: 'Nothing fits', options: venues, ...props })
  select.input.element.focus()
  await select.type(text)
  await wait()
  return select
}
const enter = async ({ input }) => {
  await input.trigger('keydown', { key: 'Enter', keyCode: 13 })
  await wait()
}

it('EcSelect finds an option by a part of its name or caption, and sends its value', async () => {
  const { sent, input } = await search(null, {}, 'malmo')
  expect(rows().map((row) => row.textContent)).toEqual(['Malmö ArenaHyllie'])
  rows()[0].click()
  await wait()
  expect(sent).toEqual([1])
  expect(input.element.value).toBe('Malmö Arena')
})

it('EcSelect says when nothing fits, and searches every word', async () => {
  await search(null, {}, 'arena stockholm')
  expect(rows().map((row) => row.textContent)).toEqual(['Nothing fits'])
})

it('EcSelect shows status labels, and does not search them', async () => {
  const options = [{ ...venues[0], chips: [{ label: 'Open', tone: 'success' }, { label: 'Far away', tone: 'warning' }] }, venues[1]]
  const { type } = await search(null, { options }, 'arena')
  expect([...rows()[0].querySelectorAll('.ec-chip')].map((chip) => [chip.textContent, chip.className])).toEqual([
    ['Open', 'ec-chip ec-chip--success'], ['Far away', 'ec-chip ec-chip--warning'],
  ])
  await type('far away')
  await wait()
  expect(rows().map((row) => row.textContent)).toEqual(['Nothing fits'])
})

it('EcSelect asks the app to create what is missing', async () => {
  const onCreate = vi.fn()
  const { sent } = await search(null, { newLabel: (text) => `Create ${text}`, onCreate }, ' Arenan ')
  expect(rows().map((row) => row.textContent)).toEqual(['Create Arenan'])
  rows()[0].click()
  expect(onCreate.mock.calls).toEqual([['Arenan']])
  expect(sent).toEqual([])
})

it('EcSelect creates once with Enter', async () => {
  const onCreate = vi.fn()
  await enter(await search(null, { newLabel: (text) => `Create ${text}`, onCreate }, 'Arenan'))
  expect(onCreate.mock.calls).toEqual([['Arenan']])
})

it('EcSelect takes a new text with Enter, but not twice', async () => {
  const props = { newLabel: (text) => `Add ${text}`, allowNew: true, multiple: true, options: ['Audio', 'Light'] }
  const select = await search(['Audio'], props, 'Smoke')
  await enter(select)
  expect(select.sent).toEqual([['Audio', 'Smoke']])
  await select.type('smoke')
  await wait()
  await enter(select)
  expect(select.sent).toHaveLength(1)
  await select.type('LIGHT')
  await wait()
  await enter(select)
  expect(select.value.value).toEqual(['Audio', 'Smoke', 'Light'])
})

it('EcSelect with remote leaves the search to the app', async () => {
  const onSearch = vi.fn()
  await search(null, { remote: true, onSearch }, 'abc')
  await wait(350)
  expect(onSearch).toHaveBeenLastCalledWith('abc')
  expect(rows()).toHaveLength(2)
})

it('EcSelect keeps the name of the chosen one when a new list leaves it out', async () => {
  const props = { emptyLabel: 'Nothing fits', remote: true, modelValue: 1 }
  const select = mount(EcSelect, { props: { ...props, options: venues }, global: { plugins: [[Quasar, {}]] } })
  await select.setProps({ options: [venues[1]] })
  expect(select.get('input').element.value).toBe('Malmö Arena')
})

it('EcDateRange keeps the end from being before the start', async () => {
  const range = mount(EcDateRange, {
    props: { from: '2026-12-24', to: '2026-12-27', labels: { from: 'From', to: 'To', pick: 'Pick', invalid: 'Not a date', invalidTo: 'Before the start' } },
    global: { plugins: [[Quasar, {}]] },
  })
  const [from, to] = range.findAllComponents(EcDateField)
  expect(range.text()).toMatch(/From.*To/s)
  await to.get('input').setValue('2026-12-01')
  await to.get('input').trigger('change')
  expect(range.emitted('update:to')).toBeUndefined()
  expect(range.text()).toContain('Before the start')
  await from.get('input').setValue('2026-12-30')
  expect(range.emitted('update:from')).toEqual([['2026-12-30']])
  expect(range.emitted('update:to')).toEqual([['2026-12-30']])
})

it('EcFileField takes a file, and says why it refuses one', async () => {
  const page = mount(EcFileField, {
    props: { labels: { type: 'Wrong kind', size: 'Too big' }, maxSize: 4 },
    attrs: { label: 'Picture', accept: 'image/*', multiple: true },
    global: { plugins: [[Quasar, {}]] },
  })
  const add = async (...files) => {
    page.getComponent(QFile).vm.addFiles(files)
    await wait()
  }
  const good = new File(['abc'], 'a.png', { type: 'image/png' })
  await add(new File(['abc'], 'a.txt', { type: 'text/plain' }))
  expect(page.text()).toContain('Wrong kind')
  await add(good, new File(['abcdef'], 'b.png', { type: 'image/png' }))
  expect(page.text()).toContain('Too big')
  expect(page.emitted('update:modelValue').at(-1)[0]).toHaveLength(1)
  await add(good)
  expect(page.text()).not.toMatch(/Too big|Wrong kind/)
})

it('EcDateField has a button in the calendar that removes the date, unless it is required', async () => {
  const labels = { pick: 'Pick', invalid: 'Not a date', done: 'Done', clear: 'Remove the date' }
  const open = async (props) => {
    const date = field(EcDateField, '2026-01-31', { labels, ...props })
    await date.page.get('button[aria-label="Pick"]').trigger('click')
    await wait()
    return date
  }
  const button = () => [...document.querySelectorAll('.ec-date-field__popup .q-btn')].find((one) => one.textContent === 'Remove the date')
  const { sent, input } = await open()
  button().click()
  await wait()
  expect(sent).toEqual([''])
  expect(input.element.value).toBe('')
  document.body.innerHTML = ''
  await open({ required: true })
  expect(document.querySelector('.ec-date-field__popup')).not.toBeNull()
  expect(button()).toBeUndefined()
})
