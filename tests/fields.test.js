import { nextTick } from 'vue'
import { expect, it, vi } from 'vitest'
import EcDateField from '../vue/EcDateField.vue'
import EcNumberField from '../vue/EcNumberField.vue'
import EcTimeField from '../vue/EcTimeField.vue'
import { field } from './helpers.js'

const labels = { help: 'Takes a sum', invalid: 'Not a number', range: ({ min, max }) => `Between ${min} and ${max}` }
const number = (initial, props) => field(EcNumberField, initial, { labels, ...props })
const dateLabels = { pick: 'Open the calendar', invalid: 'Not a date', done: 'OK' }
const date = (initial, props) => field(EcDateField, initial, { labels: dateLabels, ...props })

it('EcNumberField sends the result once when the field is left', async () => {
  const onCommit = vi.fn()
  const { type, leave, input, sent, page } = number(100, { onCommit })
  await type('120+30')
  expect(page.text()).toContain('= 150')
  expect(sent).toEqual([])
  await leave()
  expect(sent).toEqual([150])
  expect(onCommit.mock.calls).toEqual([[150]])
  expect(input.element.value).toBe('150')
  await leave()
  expect(sent).toEqual([150])
})

it('EcNumberField goes on from the value, also after Enter, and rounds', async () => {
  const { type, leave, input, sent } = number(100, { integer: true })
  await type('+25/2')
  await input.trigger('keydown', { key: 'Enter' })
  await leave()
  expect(sent).toEqual([113])
})

it('EcNumberField keeps the value and says what is wrong', async () => {
  const { type, leave, page, sent } = number(5, { min: 1, max: 20 })
  await type('12+')
  await leave()
  expect(page.text()).toContain('Not a number')
  await type('10*3')
  await leave()
  expect(page.text()).toContain('Between 1 and 20')
  expect(sent).toEqual([])
})

it('EcNumberField clears only when it may be empty', async () => {
  const plain = number(5)
  await plain.type('')
  await plain.leave()
  expect([plain.sent, plain.input.element.value]).toEqual([[], '5'])
  const nullable = number(5, { nullable: true })
  await nullable.type('')
  await nullable.leave()
  expect(nullable.sent).toEqual([null])
})

it('EcNumberField with live sends plain numbers while typing, and leaves the text alone', async () => {
  const { type, input, value } = number(2, { live: true, max: 20 })
  for (const text of ['1', '1.', '1.0', '1.05']) await type(text)
  expect([value.value, input.element.value]).toEqual([1.05, '1.05'])
})

it('EcNumberField with live leaves no half number behind when the text is wrong or a sum', async () => {
  const { type, leave, value, page } = number(2, { live: true, max: 20 })
  await type('5')
  await type('50')
  expect(value.value).toBe(2)
  await leave()
  expect(page.text()).toContain('Between -Infinity and 20')
  for (const text of ['1', '12', '12+']) await type(text)
  expect(value.value).toBe(2)
  await type('12+5')
  await leave()
  expect(value.value).toBe(17)
})

it('EcNumberField goes up and down with the arrow keys', async () => {
  const { input, leave, sent } = number(1.8, { step: 0.1, max: 2 })
  const press = (key) => input.trigger('keydown', { key })
  for (let i = 0; i < 4; i++) await press('ArrowUp')
  expect(input.element.value).toBe('2')
  await press('ArrowDown')
  await leave()
  expect(sent).toEqual([1.9])
  const locked = number(5, { readonly: true, live: true })
  await locked.input.trigger('keydown', { key: 'ArrowUp' })
  expect(locked.sent).toEqual([])
})

it('EcNumberField shows a value that comes from elsewhere, and drops what was typed for the old one', async () => {
  const { type, leave, value, input, sent } = number(5)
  await type('12')
  value.value = 7
  await nextTick()
  expect(input.element.value).toBe('7')
  await leave()
  expect(sent).toEqual([])
})

it('EcNumberField can look like a table cell', () => {
  const { page } = number(5, { borderless: true })
  expect(page.find('.q-field--borderless').exists()).toBe(true)
  expect(page.find('.q-field--outlined').exists()).toBe(false)
})

it('EcNumberField passes other props on, and shows a problem from the app', () => {
  const { page, input } = number(5, { label: 'Amount', hint: 'In stock: 5', placeholder: 'x', error: true, errorMessage: 'Too many' })
  expect(page.text()).toMatch(/Amount.*Too many/s)
  expect(input.attributes('placeholder')).toBe('x')
  expect(number(5, { hint: 'In stock: 5' }).page.text()).toContain('In stock: 5')
})

it('EcDateField sends a typed date when it is whole, and an empty one', async () => {
  const { type, input, sent } = date('')
  await type('2026-12-2')
  expect(sent).toEqual([])
  await type('2026-12-24')
  await type('')
  expect(sent).toEqual(['2026-12-24', ''])
  expect(input.element.value).toBe('')
})

it('EcDateField refuses a day that does not exist or may not be chosen', async () => {
  const { type, leave, sent, page } = date('', { options: (day) => day >= '2026/12/01' })
  for (const text of ['2026-02-30', '2026-11-30']) {
    await type(text)
    await leave()
    expect(page.text()).toContain('Not a date')
  }
  expect(sent).toEqual([])
})

it('EcDateField with time gives midnight to a date alone, and shows midnight as a date', async () => {
  const { type, input, sent, value } = date('2026-12-24T00:00', { time: true })
  expect(input.element.value.trim()).toBe('2026-12-24')
  await type('2026-12-25')
  await type('2026-12-25 18:3')
  expect(input.element.value).toBe('2026-12-25 18:3')
  await type('2026-12-25 18:30')
  expect(sent).toEqual(['2026-12-25T00:00', '2026-12-25T18:30'])
  value.value = '2027-01-02T08:15:00'
  await Promise.resolve()
  await new Promise((done) => setTimeout(done))
  expect(input.element.value).toBe('2027-01-02 08:15')
})

it('EcDateField opens a calendar, and closes it when a day is picked', async () => {
  const { page, sent } = date('2026-12-24')
  await page.get('button[aria-label="Open the calendar"]').trigger('click')
  await new Promise((done) => setTimeout(done, 50))
  const day = [...document.querySelectorAll('.q-date__calendar-item button')].find((button) => button.textContent.trim() === '28')
  day.click()
  expect(sent).toEqual(['2026-12-28'])
  await new Promise((done) => setTimeout(done, 400))
  expect(document.querySelector('.q-date')).toBeNull()
})

const time = (initial, props) => field(EcTimeField, initial, { labels: { pick: 'Open the clock', invalid: 'Not a time', done: 'OK' }, ...props })

it('EcTimeField takes a short way to type when it is left', async () => {
  const { type, leave, sent, input } = time('')
  for (const text of ['9', '930', '9.45', '1830', '08:15', '7:05:30']) {
    await type(text)
    await leave()
  }
  expect(sent).toEqual(['09:00', '09:30', '09:45', '18:30', '08:15', '07:05'])
  expect(input.element.value).toBe('07:05')
})

it('EcTimeField sends a whole time while typing, and an empty one, but not the start of one', async () => {
  const { type, sent, input } = time('08:00')
  for (const text of ['1', '18', '18:3', '18:30', '']) await type(text)
  expect(sent).toEqual(['18:30', ''])
  expect(input.element.value).toBe('')
})

it('EcTimeField keeps the value and says when it is not a time', async () => {
  const { type, leave, sent, page } = time('08:00')
  for (const text of ['24:00', '12:60', 'noon', '9:3']) {
    await type(text)
    await leave()
    expect(page.text()).toContain('Not a time')
  }
  expect(sent).toEqual([])
})

it('EcTimeField shows a value from elsewhere without its seconds, and does not send it back', async () => {
  const { leave, sent, value, input } = time('08:15:00')
  expect(input.element.value).toBe('08:15')
  await leave()
  expect(sent).toEqual([])
  value.value = '21:00'
  await nextTick()
  expect(input.element.value).toBe('21:00')
})

it('EcTimeField opens a clock where the time can be removed, unless it is required', async () => {
  const buttons = () => [...document.querySelectorAll('.ec-date-field__actions button')].map((button) => button.textContent)
  const { page, sent } = time('08:15')
  await page.get('button[aria-label="Open the clock"]').trigger('click')
  await new Promise((done) => setTimeout(done, 50))
  expect(document.querySelector('.q-time')).not.toBeNull()
  expect(buttons()).toEqual(['Clear', 'OK'])
  document.querySelector('.ec-date-field__actions button').click()
  expect(sent).toEqual([''])
  page.unmount()
  await time('08:15', { required: true }).page.get('button[aria-label="Open the clock"]').trigger('click')
  await new Promise((done) => setTimeout(done, 50))
  expect(buttons()).toEqual(['OK'])
})
