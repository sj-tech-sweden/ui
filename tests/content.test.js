import { mount } from '@vue/test-utils'
import { Quasar } from 'quasar'
import { expect, it, vi } from 'vitest'
import EcAsyncBtn from '../vue/EcAsyncBtn.vue'
import EcBanner from '../vue/EcBanner.vue'
import EcEmptyState from '../vue/EcEmptyState.vue'
import EcMetricCard from '../vue/EcMetricCard.vue'
import EcStatusChip from '../vue/EcStatusChip.vue'

const show = (component, props, slots) => mount(component, { props, slots, global: { plugins: [[Quasar, {}]] } })

it('EcEmptyState shows only what it is given', () => {
  const full = show(EcEmptyState, { icon: 'work', title: 'No jobs', text: 'Add one' }, { default: 'button' })
  expect(full.text()).toMatch(/work.*No jobs.*Add one.*button/s)
  const small = show(EcEmptyState, { text: 'Nothing', dense: true })
  expect(small.element.children).toHaveLength(1)
  expect(small.classes()).toContain('ec-empty-state--dense')
})

it('EcBanner has the look and the role of its tone', () => {
  const error = show(EcBanner, { tone: 'danger', text: 'It failed' }, { action: 'retry' })
  expect(error.classes()).toContain('ec-banner--danger')
  expect(error.attributes('role')).toBe('alert')
  expect(error.text()).toMatch(/error.*It failed.*retry/s)
  const info = show(EcBanner, { noIcon: true }, { default: 'Hello' })
  expect(info.attributes('role')).toBe('status')
  expect(info.text()).toBe('Hello')
})

it('EcStatusChip shows a label in a tone', () => {
  const chip = show(EcStatusChip, { label: 'Returned', tone: 'success' })
  expect(chip.text()).toBe('Returned')
  expect(chip.classes()).toContain('ec-chip--success')
  expect(show(EcStatusChip, { label: 'Draft' }).classes()).toContain('ec-chip--neutral')
})

it('EcMetricCard is a button only when it can be pressed', async () => {
  const card = show(EcMetricCard, { label: 'Jobs', value: 0, caption: 'today', tone: 'danger' })
  expect(card.element.tagName).toBe('DIV')
  expect(card.text()).toMatch(/Jobs.*0.*today/s)
  const onClick = vi.fn()
  const button = show(EcMetricCard, { label: 'Jobs', value: 3, clickable: true, onClick })
  expect(button.element.tagName).toBe('BUTTON')
  await button.trigger('click')
  expect(onClick).toHaveBeenCalledOnce()
})

it('EcAsyncBtn runs its action once until it is done, also when it fails', async () => {
  let fail
  const action = vi.fn(() => new Promise((_, reject) => { fail = reject }))
  const problem = vi.fn()
  const button = mount(EcAsyncBtn, { props: { action }, attrs: { label: 'Save' }, global: { plugins: [[Quasar, {}]], config: { errorHandler: problem } } })
  expect(button.text()).toBe('Save')
  await button.trigger('click')
  await button.trigger('click')
  expect(action).toHaveBeenCalledOnce()
  fail(new Error('no answer'))
  await new Promise((done) => setTimeout(done))
  expect(problem).toHaveBeenCalledOnce()
  await button.trigger('click')
  expect(action).toHaveBeenCalledTimes(2)
})
