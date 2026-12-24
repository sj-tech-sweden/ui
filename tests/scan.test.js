import { flushPromises, mount } from '@vue/test-utils'
import { Quasar } from 'quasar'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import EcScan from '../vue/EcScan.vue'
import EcScanDialog from '../vue/EcScanDialog.vue'

const names = ['type', 'camera', 'nfc', 'text', 'input', 'hint', 'apply', 'aim', 'tap', 'again', 'aimText', 'read', 'close', 'cameraFailed', 'nfcFailed', 'nfcEmpty', 'textFailed', 'textNone']
const labels = Object.fromEntries(names.map((name) => [name, `<${name}>`]))
let page
let track
let camera
let detect
let reader

beforeEach(() => {
  track = { stop: vi.fn() }
  camera = vi.fn(async () => ({ getTracks: () => [track] }))
  detect = vi.fn(async () => [])
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: camera }, configurable: true })
  HTMLMediaElement.prototype.play = vi.fn(async () => {})
  HTMLCanvasElement.prototype.getContext = () => ({ drawImage: vi.fn() })
  vi.stubGlobal('BarcodeDetector', class {
    static getSupportedFormats = async () => ['qr_code', 'pdf417']
    constructor({ formats }) { expect(formats).toEqual(['qr_code']) }
    detect = (...args) => detect(...args)
  })
  vi.stubGlobal('NDEFReader', class {
    constructor() { reader = this }
    scan = vi.fn(async () => {})
  })
})
afterEach(() => {
  page?.unmount()
  vi.unstubAllGlobals()
  delete navigator.mediaDevices
})

function show(props = {}) {
  page = mount(EcScan, { props: { labels, ...props }, global: { plugins: [[Quasar, {}]] }, attachTo: document.body })
  return page
}
const button = (label) => page.findAll('button').find((one) => one.text().includes(label) || one.attributes('aria-label') === label)
async function press(label) {
  await button(label).trigger('click')
  await flushPromises()
}
const captured = () => (page.emitted('captured') ?? []).flat()

it('EcScan takes a typed code without spaces around it, and no empty one', async () => {
  show()
  const input = page.get('input')
  await input.trigger('keydown', { key: 'Enter' })
  await input.setValue(' ABC-1 ')
  await input.trigger('keydown', { key: 'Enter' })
  expect(captured()).toEqual(['ABC-1'])
  expect(input.element.value).toBe('')
})

it('EcScan offers only what the device can do', () => {
  vi.unstubAllGlobals()
  delete navigator.mediaDevices
  show()
  expect(button('<camera>')).toBeUndefined()
  expect(button('<type>')).toBeUndefined()
})

it('EcScan reads a code with the camera, stops the camera and can go on', async () => {
  detect.mockResolvedValue([{ rawValue: 'QR-7' }])
  show()
  await press('<camera>')
  expect(captured()).toEqual(['QR-7'])
  expect(track.stop).toHaveBeenCalledOnce()
  await press('<again>')
  expect(captured()).toEqual(['QR-7', 'QR-7'])
})

it('EcScan stops the camera when it is out of sight, also when the camera starts late', async () => {
  let allow
  camera.mockImplementation(() => new Promise((done) => { allow = () => done({ getTracks: () => [track] }) }))
  show()
  await press('<camera>')
  await page.setProps({ active: false })
  allow()
  await flushPromises()
  expect(track.stop).toHaveBeenCalledOnce()
  expect(detect).not.toHaveBeenCalled()
})

it('EcScan tells when the camera is not allowed', async () => {
  camera.mockRejectedValue(new Error('denied'))
  show()
  await press('<camera>')
  expect(page.text()).toContain('<cameraFailed>')
  expect(button('<again>')).toBeDefined()
})

it('EcScan reads the first text on an NFC tag', async () => {
  show()
  await press('<nfc>')
  expect(page.text()).toContain('<tap>')
  reader.onreading({ message: { records: [] } })
  await flushPromises()
  expect(page.text()).toContain('<nfcEmpty>')
  reader.onreading({ message: { records: [{}, { data: new TextEncoder().encode('TAG-3') }] } })
  expect(captured()).toEqual(['TAG-3'])
})

it('EcScan lets the app read text, and shows what was found', async () => {
  const readText = vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce(['SN 1', 'SN 1', 'SN 2'])
  show({ readText })
  await press('<text>')
  await press('<read>')
  expect(page.text()).toContain('<textNone>')
  await press('<read>')
  expect(page.findAll('.q-item').map((item) => item.text())).toEqual(['SN 1', 'SN 2'])
  await page.findAll('.q-item')[1].trigger('click')
  expect(captured()).toEqual(['SN 2'])
})

it('EcScanDialog closes when it has a code', async () => {
  const onCaptured = vi.fn()
  const onOpen = vi.fn()
  page = mount(EcScanDialog, { props: { modelValue: true, title: 'Serial number', labels, initial: 'OLD', onCaptured, 'onUpdate:modelValue': onOpen }, global: { plugins: [[Quasar, {}]] } })
  await flushPromises()
  const input = document.querySelector('.q-dialog input')
  expect(input.value).toBe('OLD')
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
  expect(onCaptured).toHaveBeenCalledWith('OLD')
  expect(onOpen).toHaveBeenCalledWith(false)
})
