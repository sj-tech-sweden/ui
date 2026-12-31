<template>
  <q-input
    ref="field"
    :model-value="text"
    dense
    outlined
    hide-bottom-space
    autocomplete="off"
    spellcheck="false"
    maxlength="7"
    v-bind="$attrs"
    :clearable="clearable"
    :disable="disable"
    :error="wrong || error"
    :error-message="wrong ? labels.invalid : errorMessage"
    @update:model-value="type"
    @blur="check"
    @change="check"
  >
    <template #prepend>
      <span
        class="ec-color-field__swatch"
        :style="{ background: toHex(text) ?? 'transparent' }"
      />
    </template>
    <template #append>
      <q-btn
        flat
        dense
        round
        icon="colorize"
        :disable="disable"
        :aria-label="labels.pick"
      >
        <q-popup-proxy
          role="dialog"
          :aria-label="labels.pick"
        >
          <ec-color-picker
            :model-value="toHex(text)"
            :presets="presets"
            @update:model-value="pick"
          />
        </q-popup-proxy>
      </q-btn>
    </template>
  </q-input>
</template>

<script setup>
// A colour that is typed (#rgb or #rrggbb) or picked. The value is '#rrggbb' in lowercase, or null when it is
// emptied. Only a `clearable` field can be emptied: another one gets its colour back when it is left.
// A q-form around it is not sent while the text is not a colour.
// All other q-input props pass through.
import { ref, watch } from 'vue'
import { QBtn, QInput, QPopupProxy } from 'quasar'
import EcColorPicker from './EcColorPicker.vue'
import { useFormCheck } from './formCheck.js'
import { toHex } from './hex.js'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  modelValue: { type: String, default: null },
  // { pick, invalid }: the button that opens the picker, and "Not a colour"
  labels: { type: Object, required: true },
  presets: { type: Array, default: () => [] },
  clearable: Boolean,
  disable: Boolean,
  // A problem that the app found
  error: Boolean,
  errorMessage: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue'])

const field = ref(null)
const text = ref(props.modelValue ?? '')
const wrong = ref(false)

watch(() => props.modelValue, (value) => {
  // Leave what is being typed when it already stands for this colour.
  if (value && toHex(text.value) === toHex(value)) return
  text.value = value ?? ''
  wrong.value = false
})

function send(value) {
  if (value !== toHex(props.modelValue)) emit('update:modelValue', value)
}
function type(typed) {
  text.value = typed ?? ''
  wrong.value = false
  // Three digits can be the start of six, so they wait until the field is left.
  const hex = toHex(text.value)
  if (!text.value.trim()) props.clearable && send(null)
  else if (hex && text.value.trim().replace('#', '').length === 6) send(hex)
}
function check() {
  if (!text.value.trim() && !props.clearable) text.value = props.modelValue ?? ''
  const hex = toHex(text.value)
  wrong.value = Boolean(text.value.trim()) && !hex
  if (hex) pick(hex)
}
function pick(hex) {
  text.value = hex
  wrong.value = false
  send(hex)
}

useFormCheck({
  field,
  check() {
    check()
    return !wrong.value || props.disable
  },
  reset() {
    if (wrong.value) text.value = props.modelValue ?? ''
    wrong.value = false
  },
})
</script>
