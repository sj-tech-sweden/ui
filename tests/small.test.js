import { flushPromises, mount } from '@vue/test-utils'
import { Quasar, Screen } from 'quasar'
import { expect, it, vi } from 'vitest'
import EcCopyField from '../vue/EcCopyField.vue'
import EcFilters from '../vue/EcFilters.vue'
import EcPasswordField from '../vue/EcPasswordField.vue'
import EcUndoRedo from '../vue/EcUndoRedo.vue'

const show = (component, options) => mount(component, { global: { plugins: [[Quasar, {}]] }, attachTo: document.body, ...options })

it('EcPasswordField hides what is typed until the button is pressed', async () => {
  const field = show(EcPasswordField, { props: { labels: { show: 'Show', hide: 'Hide' } }, attrs: { modelValue: 'secret', autocomplete: 'current-password' } })
  const input = field.get('input')
  expect(input.attributes()).toMatchObject({ type: 'password', autocomplete: 'current-password' })
  await field.get('[aria-label="Show"]').trigger('click')
  expect(input.attributes('type')).toBe('text')
  await field.get('[aria-label="Hide"]').trigger('click')
  expect(input.attributes('type')).toBe('password')
})

it('EcCopyField copies, and says so or that it failed', async () => {
  const writeText = vi.fn(async () => {})
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  document.execCommand = () => false
  const labels = { copy: 'Copy', copied: 'Copied', failed: 'Copy it by hand' }
  const field = show(EcCopyField, { props: { value: 'https://example.com/a', labels } })
  await field.get('button').trigger('click')
  await flushPromises()
  expect(writeText).toHaveBeenCalledWith('https://example.com/a')
  expect(field.text()).toContain('Copied')
  expect(field.emitted('copied')).toHaveLength(1)
  await field.setProps({ value: 'https://example.com/b' })
  expect(field.text()).not.toContain('Copied')
  writeText.mockRejectedValue(new Error('not allowed'))
  await field.get('button').trigger('click')
  await flushPromises()
  expect(field.text()).toContain('Copy it by hand')
  await field.setProps({ value: '' })
  expect(field.get('button').attributes('disabled')).toBeDefined()
  delete navigator.clipboard
})

it('EcUndoRedo offers what can be done', async () => {
  const buttons = show(EcUndoRedo, { props: { canUndo: true, labels: { undo: 'Undo', redo: 'Redo' } } })
  expect(buttons.findAll('button')).toHaveLength(2)
  expect(buttons.get('[aria-label="Redo"]').attributes('disabled')).toBeDefined()
  await buttons.get('[aria-label="Undo"]').trigger('click')
  expect(buttons.emitted('undo')).toHaveLength(1)
  await buttons.setProps({ busy: true, labels: { undo: 'Undo', redo: 'Redo', history: 'History' } })
  expect(buttons.get('[aria-label="Undo"]').attributes('disabled')).toBeDefined()
  await buttons.get('[aria-label="History"]').trigger('click')
  expect(buttons.emitted('history')).toHaveLength(1)
})

it('EcFilters keeps the fields behind a button on a phone only', async () => {
  const page = show(EcFilters, { props: { label: 'Filters', active: 2 }, slots: { default: () => 'fields' } })
  expect(page.find('button').exists()).toBe(false)
  expect(page.get('div > div').isVisible()).toBe(true)
  Screen.lt.sm = true
  await flushPromises()
  const button = page.get('button')
  const fields = page.get(`#${button.attributes('aria-controls')}`)
  expect(button.text()).toContain('Filters (2)')
  expect([button.attributes('aria-expanded'), fields.isVisible()]).toEqual(['false', false])
  await button.trigger('click')
  expect([button.attributes('aria-expanded'), fields.isVisible()]).toEqual(['true', true])
  Screen.lt.sm = false
})
