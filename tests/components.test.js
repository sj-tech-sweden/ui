import { mount } from '@vue/test-utils'
import { QLayout, QPageContainer, Quasar } from 'quasar'
import { afterEach, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import EcAuthPage from '../vue/EcAuthPage.vue'
import EcHeader from '../vue/EcHeader.vue'
import EcPageHeader from '../vue/EcPageHeader.vue'
import EcThemeSwitch from '../vue/EcThemeSwitch.vue'

// jsdom has no layout, so there is nothing to observe.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }

// The header and the page must be inside a Quasar layout.
const show = (component, props, slots, wrap = (node) => node) => mount(
  { render: () => h(QLayout, () => wrap(h(component, props, slots))) },
  { global: { plugins: [[Quasar, {}]] }, attachTo: document.body },
)
afterEach(() => { document.body.innerHTML = '' })

it('EcHeader shows the name, the logo, the slots and a menu button', async () => {
  const page = show(EcHeader, { title: 'My app', logo: '/logo.png', menuLabel: 'Menu' },
    { default: () => 'actions', title: () => 'badge', below: () => 'banner' })
  const header = page.getComponent(EcHeader)
  expect(header.text()).toMatch(/My app.*badge.*actions.*banner/s)
  expect(header.get('img').attributes('src')).toBe('/logo.png')
  await header.get('button[aria-label="Menu"]').trigger('click')
  expect(header.emitted('menu')).toHaveLength(1)
})

it('EcHeader has no menu button without a label', () => {
  expect(show(EcHeader, { title: 'My app' }).find('button').exists()).toBe(false)
})

it('EcThemeSwitch offers the three modes and tells which one was chosen', async () => {
  const page = show(EcThemeSwitch, { modelValue: 'auto', label: 'Theme', labels: { light: 'Light', dark: 'Dark', auto: 'Follow device' } })
  await page.get('button[aria-label="Theme"]').trigger('click')
  await nextTick()
  const items = [...document.querySelectorAll('.q-menu .q-item')]
  expect(items.map((item) => item.querySelector('.q-item__section--main:not(.q-item__section--avatar)').textContent)).toEqual(['Light', 'Dark', 'Follow device'])
  expect(items.map((item) => item.classList.contains('q-item--active'))).toEqual([false, false, true])
  items[1].click()
  expect(page.getComponent(EcThemeSwitch).emitted('update:modelValue')).toEqual([['dark']])
})

it('EcAuthPage shows the card, and names the logo when there is no title', () => {
  const inPage = (node) => h(QPageContainer, () => node)
  const titled = show(EcAuthPage, { title: 'My app', subtitle: 'Log in', logo: '/logo.png', image: '/photo.jpeg' }, { default: () => 'form' }, inPage)
  expect(titled.get('h1').text()).toBe('My app')
  expect(titled.get('.ec-auth-card').text()).toMatch(/Log in.*form/s)
  expect(titled.get('img').attributes('alt')).toBe('')
  expect(titled.get('.ec-auth-page--image').attributes('style')).toContain('/photo.jpeg')
  const logoOnly = show(EcAuthPage, { logo: '/logo.png', logoAlt: 'My company' }, {}, inPage)
  expect(logoOnly.find('h1').exists()).toBe(false)
  expect(logoOnly.get('img').attributes('alt')).toBe('My company')
})

it('EcPageHeader shows a title, a subtitle, actions and a back button', async () => {
  const header = show(EcPageHeader, { title: 'Jobs', subtitle: 'All jobs', backLabel: 'Back' }, { default: () => 'actions' }).getComponent(EcPageHeader)
  expect(header.get('h1').text()).toBe('Jobs')
  expect(header.text()).toMatch(/All jobs.*actions/s)
  await header.get('button[aria-label="Back"]').trigger('click')
  expect(header.emitted('back')).toHaveLength(1)
  expect(show(EcPageHeader, { title: 'Jobs' }).find('button, .ec-page-header__actions').exists()).toBe(false)
})
