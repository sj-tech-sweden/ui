import { mount } from '@vue/test-utils'
import { QForm, Quasar } from 'quasar'
import { expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import EcColorField from '../vue/EcColorField.vue'
import EcDateField from '../vue/EcDateField.vue'
import EcNumberField from '../vue/EcNumberField.vue'

const wait = () => new Promise((done) => setTimeout(done, 30))

function form(component, initial, props) {
  const value = ref(initial)
  const onSubmit = vi.fn()
  const page = mount({
    render: () => h(QForm, { ref: 'form', onSubmit: () => onSubmit(value.value) }, () => h(component, { ...props, modelValue: value.value, 'onUpdate:modelValue': (next) => { value.value = next } })),
  }, { global: { plugins: [[Quasar, {}]] }, attachTo: document.body })
  const input = page.get('input')
  return {
    page,
    input,
    onSubmit,
    form: () => page.vm.$refs.form,
    async send(text) {
      input.element.value = text
      await input.trigger('input')
      // Not left first, as when the form is sent from code.
      await page.get('form').trigger('submit')
      await wait()
    },
  }
}

const cases = [
  ['EcNumberField', EcNumberField, 5, { max: 100, labels: { invalid: 'Wrong', range: () => 'Wrong' } }, '500', '60', 60],
  ['EcDateField', EcDateField, '2026-01-31', { labels: { invalid: 'Wrong' } }, '2026-06-31', '2026-06-30', '2026-06-30'],
  ['EcColorField', EcColorField, '#112233', { labels: { invalid: 'Wrong' } }, 'zzz', '#abc', '#aabbcc'],
]

it.each(cases)('a form with %s is not sent while the field is wrong', async (_, component, initial, props, bad, good, value) => {
  const { page, input, onSubmit, send } = form(component, initial, props)
  await send(bad)
  expect(onSubmit).not.toHaveBeenCalled()
  expect(page.text()).toContain('Wrong')
  expect(document.activeElement).toBe(input.element)
  await send(good)
  expect(onSubmit.mock.calls).toEqual([[value]])
})

it.each(cases)('%s gets its value back when the form is reset, and no longer stops it', async (_, component, initial, props, bad) => {
  const { page, input, onSubmit, form: current, send } = form(component, initial, props)
  await send(bad)
  current().resetValidation()
  await nextTick()
  expect(input.element.value).toBe(String(initial))
  expect(page.find('.q-field--error').exists()).toBe(false)
  await page.get('form').trigger('submit')
  await wait()
  expect(onSubmit.mock.calls).toEqual([[initial]])
})

it.each(cases)('a form is sent when its wrong %s is turned off', async (_, component, initial, props, bad) => {
  const { onSubmit, send } = form(component, initial, { ...props, disable: true })
  await send(bad)
  expect(onSubmit).toHaveBeenCalledOnce()
})
