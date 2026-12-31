<template>
  <div class="ec-scan">
    <q-btn-toggle
      v-if="modes.length > 1"
      :model-value="mode"
      spread
      unelevated
      no-caps
      class="ec-scan__modes"
      toggle-color="primary"
      :options="modes"
      @update:model-value="choose"
    />
    <q-input
      ref="field"
      v-model="typed"
      outlined
      dense
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      :label="labels.input"
      :hint="labels.hint"
      :aria-description="labels.hint"
      @keydown.enter.prevent="give(typed)"
    >
      <template #append>
        <q-btn
          flat
          dense
          round
          icon="check"
          color="primary"
          :disable="!typed.trim()"
          :aria-label="labels.apply"
          @click="give(typed)"
        />
      </template>
    </q-input>

    <div
      v-show="filming"
      class="ec-scan__camera"
    >
      <video
        ref="video"
        muted
        playsinline
      />
    </div>
    <!-- Always there, so that a screen reader says what changes in it. -->
    <div role="status">
      <div
        v-if="filming"
        class="ec-scan__help"
      >
        {{ mode === 'text' ? labels.aimText : labels.aim }}
      </div>
      <div
        v-if="listening"
        class="ec-scan__nfc"
      >
        <q-icon
          name="nfc"
          size="40px"
        />
        {{ labels.tap }}
      </div>
    </div>
    <q-btn
      v-if="filming && mode === 'text'"
      unelevated
      color="primary"
      icon="document_scanner"
      :label="labels.read"
      :loading="reading"
      @click="readPicture"
    />
    <q-list
      v-if="found.length"
      ref="results"
      role="group"
      :aria-label="labels.text"
      bordered
      separator
      class="rounded-borders"
    >
      <q-item
        v-for="text in found"
        :key="text"
        clickable
        @click="give(text)"
      >
        <q-item-section>{{ text }}</q-item-section>
      </q-item>
    </q-list>
    <q-btn
      v-if="mode !== 'type' && !filming && !listening && !starting"
      outline
      color="primary"
      icon="refresh"
      :label="labels.again"
      @click="start"
    />
    <ec-banner
      v-if="error"
      tone="danger"
      :text="labels[error]"
    />
  </div>
</template>

<script setup>
// Takes in a code: typed, from a scanner that types, with the camera, from an NFC tag or, when the app
// can read text in a picture, from the text on a label. Only what the device can do is offered. After
// each code the camera and the NFC reader stop, so that the same code isn't read twice.
import { QBtn, QBtnToggle, QIcon, QInput, QItem, QItemSection, QList } from 'quasar'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import EcBanner from './EcBanner.vue'

const formats = ['qr_code', 'data_matrix', 'code_128', 'code_39', 'ean_13', 'ean_8', 'upc_a', 'upc_e']

const props = defineProps({
  // { type, camera, nfc, text } on the buttons, { input, hint, apply } on the field,
  // { aim, tap, again } for the camera and NFC, { aimText, read } for text, and the messages
  // { cameraFailed, nfcFailed, nfcEmpty, textFailed, textNone }
  labels: { type: Object, required: true },
  // Turn it off while the scanner is out of sight. The camera then stops.
  active: { type: Boolean, default: true },
  // What the field holds at the start
  initial: { type: String, default: '' },
  // Reads text in a picture: gets a canvas, gives a list of texts (or a promise of one)
  readText: { type: Function, default: undefined },
})
const emit = defineEmits(['captured'])

const field = ref(null)
const video = ref(null)
const results = ref(null)
const mode = ref('type')
const typed = ref(props.initial)
const filming = ref(false)
const listening = ref(false)
const starting = ref(false)
const reading = ref(false)
const found = ref([])
const error = ref('')

const hasCamera = !!globalThis.navigator?.mediaDevices?.getUserMedia
const modes = computed(() => [
  ['type', 'keyboard', true],
  ['camera', 'photo_camera', hasCamera && 'BarcodeDetector' in globalThis],
  ['nfc', 'nfc', 'NDEFReader' in globalThis],
  ['text', 'document_scanner', hasCamera && !!props.readText],
].filter(([, , works]) => works).map(([value, icon]) => ({ value, icon, label: props.labels[value] })))

// Everything that is running ends when this is aborted. Work that was waiting sees it too.
let run = new AbortController()

function stop() {
  run.abort()
  filming.value = false
  listening.value = false
  starting.value = false
  reading.value = false
  found.value = []
}

function give(text) {
  const code = text.trim()
  if (!code) return
  stop()
  typed.value = ''
  error.value = ''
  emit('captured', code)
}

function choose(next) {
  mode.value = next
  start()
}

async function start() {
  stop()
  error.value = ''
  if (!props.active) return
  if (mode.value === 'type') {
    await nextTick()
    field.value?.focus()
    return
  }
  run = new AbortController()
  const { signal } = run
  starting.value = true
  try {
    await (mode.value === 'nfc' ? listen(signal) : film(signal))
  } catch {
    if (signal.aborted) return
    stop()
    error.value = mode.value === 'nfc' ? 'nfcFailed' : 'cameraFailed'
  }
  if (!signal.aborted) starting.value = false
}

async function film(signal) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } })
  const release = () => stream.getTracks().forEach((track) => track.stop())
  // The camera may be allowed first after the scanner was closed.
  if (signal.aborted) return release()
  signal.addEventListener('abort', release)
  video.value.srcObject = stream
  filming.value = true
  await video.value.play()
  if (mode.value === 'camera') await lookForCodes(signal)
}

async function lookForCodes(signal) {
  // A format that the device doesn't know makes the detector fail.
  const known = await BarcodeDetector.getSupportedFormats?.().catch(() => formats) ?? formats
  const detector = new BarcodeDetector({ formats: formats.filter((format) => known.includes(format)) })
  const look = async () => {
    const codes = await detector.detect(video.value).catch(() => [])
    if (signal.aborted) return
    const code = codes.map(({ rawValue }) => rawValue.trim()).find(Boolean)
    if (code) give(code)
    else setTimeout(() => signal.aborted || look(), 120)
  }
  look()
}

async function readPicture() {
  const { signal } = run
  reading.value = true
  error.value = ''
  found.value = []
  try {
    const picture = document.createElement('canvas')
    picture.width = video.value.videoWidth
    picture.height = video.value.videoHeight
    picture.getContext('2d').drawImage(video.value, 0, 0)
    const texts = await props.readText(picture)
    if (signal.aborted) return
    found.value = [...new Set(texts)]
    if (!found.value.length) error.value = 'textNone'
    else nextTick(() => results.value?.$el.querySelector('.q-item').focus())
  } catch {
    if (!signal.aborted) error.value = 'textFailed'
  }
  if (!signal.aborted) reading.value = false
}

async function listen(signal) {
  const reader = new NDEFReader()
  reader.onreadingerror = () => { error.value = 'nfcFailed' }
  reader.onreading = ({ message }) => {
    if (signal.aborted) return
    const text = message.records.map(textOf).find(Boolean)
    if (text) give(text)
    else error.value = 'nfcEmpty'
  }
  await reader.scan({ signal })
  if (!signal.aborted) listening.value = true
}

function textOf({ data, encoding }) {
  try {
    return data ? new TextDecoder(encoding || 'utf-8').decode(data).trim() : ''
  } catch {
    return ''
  }
}

watch(() => props.active, start)
onMounted(start)
onBeforeUnmount(stop)
</script>
