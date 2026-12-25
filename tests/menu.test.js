import { mount } from '@vue/test-utils'
import { Quasar } from 'quasar'
import { expect, it } from 'vitest'
import EcSideMenu from '../vue/EcSideMenu.vue'

const items = [
  { to: '/', label: 'Home', icon: 'home', separator: true },
  { to: '/jobs', label: 'Jobs', icon: 'event', attrs: { 'data-testid': 'nav-jobs' } },
  { key: 'stock', label: 'Stock', icon: 'box', children: [{ to: '/scan', label: 'Scan', icon: 'qr' }] },
]
const show = (props) => mount(EcSideMenu, { props: { items, ...props }, global: { plugins: [[Quasar, {}]] } })
const active = (menu) => menu.findAll('[aria-current="page"]').map((item) => item.text())

it('EcSideMenu marks the page that is open, also on a page below it', () => {
  expect(active(show({ path: '/jobs/12' }))).toEqual([expect.stringContaining('Jobs')])
  expect(active(show({ path: '/' }))).toEqual([expect.stringContaining('Home')])
  expect(active(show({ path: '/jobsheet' }))).toEqual([])
})

it('EcSideMenu marks a closed group that holds the open page', () => {
  const marked = (expanded) => show({ path: '/scan', expanded }).find('.ec-side-menu__group--here').exists()
  expect(marked({})).toBe(true)
  expect(marked({ stock: true })).toBe(false)
})

it('EcSideMenu tells which page was chosen and which groups are open', async () => {
  const menu = show({ title: 'Pages', expanded: { other: true } })
  expect(menu.text()).toContain('Pages')
  await menu.get('[data-testid="nav-jobs"]').trigger('click')
  expect(menu.emitted('navigate')[0][0].to).toBe('/jobs')
  await menu.get('.q-expansion-item .q-item').trigger('click')
  expect(menu.emitted('update:expanded')[0]).toEqual([{ other: true, stock: true }])
})

it('EcSideMenu shows every page as an icon with a name when it is folded', () => {
  const menu = show({ mini: true, title: 'Pages', path: '/scan' })
  expect(menu.findAll('.q-item').map((item) => item.attributes('aria-label'))).toEqual(['Home', 'Jobs', 'Scan'])
  expect(menu.text()).not.toContain('Pages')
  expect(menu.get('[aria-current="page"]').attributes('aria-label')).toBe('Scan')
})

it('EcSideMenu is a landmark with the title as its name', () => {
  const menu = mount(EcSideMenu, { props: { items: [], title: 'Pages' }, global: { plugins: [[Quasar, {}]] } })
  expect(menu.attributes('role')).toBe('navigation')
  expect(menu.attributes('aria-label')).toBe('Pages')
})
