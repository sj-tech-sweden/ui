import { readdirSync, readFileSync } from 'node:fs'
import { flushPromises, mount } from '@vue/test-utils'
import { QForm, QLayout, Quasar } from 'quasar'
import { afterEach, expect, it, vi } from 'vitest'
import { h } from 'vue'
import EcColorPicker from '../vue/EcColorPicker.vue'
import EcHeader from '../vue/EcHeader.vue'
import EcScan from '../vue/EcScan.vue'
import EcSelect from '../vue/EcSelect.vue'

vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })

let page
const show = (component, props) => {
  page = mount({ render: () => h(QLayout, () => h('main', [h(QForm, () => h(component, props))])) }, { global: { plugins: [[Quasar, {}]] }, attachTo: document.body })
  return page
}
afterEach(() => page?.unmount())

// The browser checks look at the demo page, so what isn't there is never checked.
it('every component is on the demo page', () => {
  const read = (file) => readFileSync(file, 'utf8')
  const files = readdirSync('vue').filter((file) => file.endsWith('.vue'))
  const reached = new Set()
  const follow = (source) => {
    for (const [, file] of source.matchAll(/import \w+ from '(?:\.\.\/vue|\.)\/(\w+\.vue)'/g)) {
      if (reached.has(file) || !files.includes(file)) continue
      reached.add(file)
      follow(read(`vue/${file}`))
    }
  }
  follow(read('demo/DemoPage.vue'))
  expect(files.filter((file) => !reached.has(file))).toEqual([])
})

it('EcHeader has a way past the menu when it has a text for it', async () => {
  show(EcHeader, { title: 'My app', skipLabel: 'Go to the content' })
  await page.get('.ec-header__skip').trigger('click')
  expect(document.activeElement).toBe(document.querySelector('main'))
})

it('EcColorPicker reads out the name of a colour, or its value when it has none', async () => {
  const picked = []
  show(EcColorPicker, { modelValue: '#ff0000', presets: [{ value: '#F00', label: 'Red' }, '#00ff00'], 'onUpdate:modelValue': (color) => picked.push(color) })
  const colors = page.findAll('.ec-color-picker__preset')
  expect(colors.map((one) => [one.attributes('aria-label'), one.attributes('aria-pressed')])).toEqual([['Red', 'true'], ['#00ff00', 'false']])
  await colors[0].trigger('click')
  expect(picked).toEqual(['#ff0000'])
})

it('EcSelect names what a button removes, and has none when it can’t be changed', async () => {
  const sent = []
  const props = { label: 'Tags', multiple: true, emptyLabel: 'None', options: [{ label: 'Audio', value: 1 }, { label: 'Light', value: 2 }], modelValue: [1, 2], 'onUpdate:modelValue': (value) => sent.push(value) }
  show(EcSelect, props)
  expect(page.findAll('.q-chip').map((chip) => chip.text())).toEqual([expect.stringContaining('Audio'), expect.stringContaining('Light')])
  await page.get('[aria-label="Remove: Audio"]').trigger('click')
  expect(sent).toEqual([[2]])
  for (const still of ['readonly', 'disable']) {
    page.unmount()
    show(EcSelect, { ...props, [still]: true })
    expect(page.find('.q-chip').exists()).toBe(true)
    expect(page.find('[aria-label^="Remove"]').exists()).toBe(false)
  }
})

it('EcScan moves the focus to the texts that it found', async () => {
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => ({ getTracks: () => [] }) } })
  HTMLMediaElement.prototype.play = async () => {}
  HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {} })
  show(EcScan, { labels: { type: 'Type', text: 'Text', read: 'Read', aimText: 'Point at the text' }, readText: async () => ['SN 1', 'SN 2'] })
  const press = async (name) => {
    await page.findAll('button').find((one) => one.text().includes(name)).trigger('click')
    await flushPromises()
  }
  await press('Text')
  expect(page.get('[role="status"]').text()).toBe('Point at the text')
  await press('Read')
  expect(document.activeElement.textContent).toContain('SN 1')
  delete navigator.mediaDevices
})
