import { mount } from '@vue/test-utils'
import { QColor, Quasar } from 'quasar'
import { expect, it } from 'vitest'
import EcColorField from '../vue/EcColorField.vue'
import EcColorPicker from '../vue/EcColorPicker.vue'
import { toHex } from '../vue/hex.js'
import { field } from './helpers.js'

const labels = { pick: 'Pick a colour', invalid: 'Not a colour' }

it('toHex reads short and long colours', () => {
  expect(['#ABC', 'aabbcc', ' #A1B2C3 '].map(toHex)).toEqual(['#aabbcc', '#aabbcc', '#a1b2c3'])
  expect(['', null, 'red', '#12', '#12345', '#1234567'].map(toHex)).toEqual([null, null, null, null, null, null])
})

it('EcColorPicker sends a preset, a finished colour or nothing', async () => {
  const picker = mount(EcColorPicker, { props: { modelValue: '#FF0000', presets: ['#f00', '#00ff00'], clearLabel: 'No colour' }, global: { plugins: [[Quasar, {}]] } })
  const [red, green] = picker.findAll('.ec-color-picker__preset')
  expect([red, green].map((one) => one.attributes('aria-pressed'))).toEqual(['true', 'false'])
  await green.trigger('click')
  const color = picker.getComponent(QColor)
  color.vm.$emit('update:modelValue', '#0000fe')
  expect(picker.emitted('update:modelValue')).toEqual([['#00ff00']])
  color.vm.$emit('change', '#0000FF')
  await picker.findAll('button').find((one) => one.text().includes('No colour')).trigger('click')
  expect(picker.emitted('update:modelValue')).toEqual([['#00ff00'], ['#0000ff'], [null]])
})

it('EcColorPicker keeps a colour when it is closed in the middle of a drag', () => {
  const sent = []
  const picker = mount(EcColorPicker, { props: { modelValue: '#ff0000', 'onUpdate:modelValue': (hex) => sent.push(hex) }, global: { plugins: [[Quasar, {}]] } })
  const color = picker.getComponent(QColor)
  color.vm.$emit('update:modelValue', '#0000ff')
  color.vm.$emit('change', '#0000ff')
  color.vm.$emit('update:modelValue', '#00ff00')
  picker.unmount()
  expect(sent).toEqual(['#0000ff', '#00ff00'])
})

it('EcColorField sends whole colours, and a short one when the field is left', async () => {
  const { type, leave, sent, input } = field(EcColorField, '#112233', { labels, clearable: true })
  await type('#abc')
  expect(sent).toEqual([])
  await type('#abcdef')
  await type('#0f0')
  await leave()
  expect(sent).toEqual(['#abcdef', '#00ff00'])
  expect(input.element.value).toBe('#00ff00')
  await type('')
  expect(sent.at(-1)).toBeNull()
})

it('EcColorField says when it is not a colour, and keeps the value', async () => {
  const { type, leave, sent, page } = field(EcColorField, '#112233', { labels })
  await type('green')
  await leave()
  expect(page.text()).toContain('Not a colour')
  expect(sent).toEqual([])
})

it('EcColorField gets its colour back when it is left empty, unless it is clearable', async () => {
  const { type, leave, sent, input } = field(EcColorField, '#112233', { labels })
  await type('')
  await leave()
  expect(sent).toEqual([])
  expect(input.element.value).toBe('#112233')
})
