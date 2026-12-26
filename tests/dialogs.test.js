import { mount } from '@vue/test-utils'
import { Dialog, QBtn, Quasar } from 'quasar'
import { afterEach, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import EcConfirmDialog from '../vue/EcConfirmDialog.vue'
import EcDialog from '../vue/EcDialog.vue'
import EcNumberField from '../vue/EcNumberField.vue'
import EcPromptDialog from '../vue/EcPromptDialog.vue'
import EcSidePanel from '../vue/EcSidePanel.vue'

const plugins = [[Quasar, { plugins: { Dialog } }]]
const wait = (ms = 0) => new Promise((done) => setTimeout(done, ms))
const find = (selector) => document.querySelector(`.q-dialog ${selector}`)
const button = (label) => [...document.querySelectorAll('.q-dialog button')].find((one) => one.textContent.includes(label) || one.getAttribute('aria-label') === label)
let page
afterEach(() => {
  page?.unmount()
  document.body.innerHTML = ''
})

function open(props, slots, component = EcDialog) {
  const shown = ref(true)
  page = mount({ render: () => h(component, { ...props, modelValue: shown.value, 'onUpdate:modelValue': (next) => { shown.value = next } }, slots) }, { global: { plugins } })
  return shown
}

it('EcDialog shows its parts and closes with the button', async () => {
  const shown = open({ title: 'Edit job', subtitle: 'J-1', closeLabel: 'Close', size: 'lg' }, { default: () => 'fields', actions: () => 'buttons' })
  await wait()
  expect(find('.ec-dialog--lg').textContent).toMatch(/Edit job.*J-1.*fields.*buttons/s)
  expect(document.querySelector('.q-dialog').getAttribute('aria-label')).toBe('Edit job')
  expect(find('form')).toBeNull()
  button('Close').click()
  await wait(50)
  expect(shown.value).toBe(false)
})

it('EcDialog as a form gives submit', async () => {
  const onSubmit = vi.fn()
  open({ title: 'New job', form: true, onSubmit }, { actions: () => h('button', { type: 'submit' }, 'Save') })
  await wait()
  button('Save').click()
  await wait(20)
  expect(onSubmit).toHaveBeenCalledOnce()
})

it('EcDialog keeps its main button and Enter from working while a field in it is wrong', async () => {
  const save = vi.fn()
  const cancel = vi.fn()
  const enter = vi.fn()
  const shown = ref(true)
  open({ title: 'Order' }, {
    default: () => shown.value && h(EcNumberField, { modelValue: 5, labels: { invalid: 'Not a number' }, onKeyup: enter }),
    actions: () => [h(QBtn, { flat: true, label: 'Cancel', onClick: cancel }), h(QBtn, { color: 'primary', unelevated: true, label: 'Save', onClick: save })],
  })
  await wait()
  const input = find('input')
  const type = async (text) => {
    input.value = text
    input.dispatchEvent(new Event('input'))
    await nextTick()
  }
  await type('5oo')
  button('Save').click()
  input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }))
  await nextTick()
  expect([save.mock.calls.length, enter.mock.calls.length]).toEqual([0, 0])
  expect(find('.ec-dialog').textContent).toContain('Not a number')
  button('Cancel').click()
  expect(cancel).toHaveBeenCalledOnce()
  await type('500')
  button('Save').click()
  expect(save).toHaveBeenCalledOnce()
  // A wrong field that is no longer there doesn't count
  await type('5oo')
  shown.value = false
  await nextTick()
  button('Save').click()
  expect(save).toHaveBeenCalledTimes(2)
})

const texts = { title: 'Delete?', message: 'This is final', okLabel: 'Delete', cancelLabel: 'Keep' }
async function ask(props) {
  const problem = vi.fn()
  page = mount({ render: () => null }, { global: { plugins, config: { errorHandler: problem } } })
  const ok = vi.fn()
  const cancel = vi.fn()
  Dialog.create({ component: EcConfirmDialog, componentProps: { ...texts, ...props } }).onOk(ok).onCancel(cancel)
  await wait(20)
  return { ok, cancel, problem }
}

it('EcSidePanel is a dialog at a side, with the same parts', async () => {
  const onSubmit = vi.fn()
  const shown = open({ title: 'History', subtitle: 'J-1', closeLabel: 'Close', form: true, onSubmit, 'data-testid': 'history' }, { default: () => 'changes', actions: () => h('button', { type: 'submit' }, 'Save') }, EcSidePanel)
  await wait()
  const panel = document.querySelector('.ec-side-panel')
  expect(panel.dataset.testid).toBe('history')
  expect(panel.getAttribute('aria-modal')).toBe('true')
  expect(find('.q-dialog__inner--right .ec-dialog--sm').textContent).toMatch(/History.*J-1.*changes.*Save/s)
  button('Save').click()
  await wait(20)
  expect(onSubmit).toHaveBeenCalledOnce()
  button('Close').click()
  await wait(50)
  expect(shown.value).toBe(false)
})

it('EcSidePanel can leave the page usable', async () => {
  open({ title: 'Catalogue', beside: true, side: 'left' }, {}, EcSidePanel)
  await wait()
  expect(document.querySelector('.ec-side-panel').getAttribute('aria-modal')).toBe('false')
  expect(find('.q-dialog__backdrop')).toBeNull()
  expect(find('.q-dialog__inner--left')).not.toBeNull()
})

it('EcConfirmDialog tells which button was pressed', async () => {
  const first = await ask({ danger: true })
  expect(find('.ec-dialog').textContent).toMatch(/Delete\?.*This is final/s)
  expect(button('Delete').className).toContain('bg-negative')
  button('Delete').click()
  await wait(400)
  expect([first.ok.mock.calls.length, first.cancel.mock.calls.length]).toEqual([1, 0])
  const second = await ask()
  button('Keep').click()
  await wait(400)
  expect([second.ok.mock.calls.length, second.cancel.mock.calls.length]).toEqual([0, 1])
})

it('EcConfirmDialog waits for its action, once, and stays open when it fails', async () => {
  let settle
  const action = vi.fn(() => new Promise((resolve, reject) => { settle = { resolve, reject } }))
  const { ok, problem } = await ask({ action })
  button('Delete').click()
  button('Delete').click()
  await nextTick()
  expect(action).toHaveBeenCalledOnce()
  expect(button('Keep').disabled).toBe(true)
  settle.reject(new Error('no answer'))
  await wait(20)
  expect(problem).toHaveBeenCalledOnce()
  expect(ok).not.toHaveBeenCalled()
  expect(find('.ec-dialog')).not.toBeNull()
  button('Delete').click()
  await nextTick()
  settle.resolve('done')
  await wait(20)
  expect(ok).toHaveBeenCalledWith('done')
})

it('EcConfirmDialog has one button when there is nothing to choose', async () => {
  await ask({ cancelLabel: undefined, okLabel: 'OK' })
  expect(document.querySelectorAll('.q-dialog button')).toHaveLength(1)
})

async function prompt(props) {
  const ok = vi.fn()
  page = mount({ render: () => h('div') }, { global: { plugins } })
  Dialog.create({ component: EcPromptDialog, componentProps: { title: 'Question', okLabel: 'OK', cancelLabel: 'Cancel', ...props } }).onOk(ok)
  await wait(20)
  return ok
}
async function write(text) {
  const input = find('input')
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}
async function press() {
  find('input').dispatchEvent(new Event('change', { bubbles: true }))
  button('OK').focus()
  button('OK').click()
  await wait(400)
}

it('EcPromptDialog gives a text, and not an empty or a wrong one', async () => {
  const ok = await prompt({ type: 'password', field: { labels: { show: 'Show', hide: 'Hide' } }, check: (text) => (text.length < 4 ? 'Too short' : '') })
  expect(find('input').type).toBe('password')
  expect(button('OK').disabled).toBe(true)
  await write('  ')
  expect(button('OK').disabled).toBe(true)
  await write('abc')
  expect(button('OK').disabled).toBe(true)
  await write('abcd')
  await press()
  expect(ok).toHaveBeenCalledWith('abcd')
})

it('EcPromptDialog gives a number, also from a sum, and never one that was refused', async () => {
  const labels = { invalid: 'Not a number', range: () => 'Between 0 and 12' }
  const ok = await prompt({ type: 'number', initial: 5, field: { labels, min: 0, max: 12 } })
  await write('700')
  await press()
  expect(ok).not.toHaveBeenCalled()
  expect(find('form').textContent).toContain('Between 0 and 12')
  expect(document.activeElement).toBe(find('input'))
  await write('4+6')
  await press()
  expect(ok).toHaveBeenCalledWith(10)
})

it('EcPromptDialog gives what was chosen, and waits for its action', async () => {
  const action = vi.fn(async () => {})
  const ok = await prompt({ options: [{ label: 'One', value: 1 }, { label: 'Two', value: 2 }], action })
  expect(button('OK').disabled).toBe(true)
  document.querySelectorAll('.q-radio')[1].click()
  await nextTick()
  button('OK').click()
  await wait(400)
  expect(action).toHaveBeenCalledWith(2)
  expect(ok).toHaveBeenCalledWith(2)
})
