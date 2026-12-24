import { mount } from '@vue/test-utils'
import { Dialog, Quasar } from 'quasar'
import { afterEach, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import EcConfirmDialog from '../vue/EcConfirmDialog.vue'
import EcDialog from '../vue/EcDialog.vue'

const plugins = [[Quasar, { plugins: { Dialog } }]]
const wait = (ms = 0) => new Promise((done) => setTimeout(done, ms))
const find = (selector) => document.querySelector(`.q-dialog ${selector}`)
const button = (label) => [...document.querySelectorAll('.q-dialog button')].find((one) => one.textContent.includes(label) || one.getAttribute('aria-label') === label)
let page
afterEach(() => {
  page?.unmount()
  document.body.innerHTML = ''
})

function open(props, slots) {
  const shown = ref(true)
  page = mount({ render: () => h(EcDialog, { ...props, modelValue: shown.value, 'onUpdate:modelValue': (next) => { shown.value = next } }, slots) }, { global: { plugins } })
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
