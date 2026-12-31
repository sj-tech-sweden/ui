<template>
  <div class="ec-color-picker">
    <div
      v-if="presets.length"
      class="ec-color-picker__presets"
    >
      <button
        v-for="{ value, label } in named"
        :key="value"
        type="button"
        class="ec-color-picker__preset"
        :style="{ background: value }"
        :aria-label="label"
        :title="label"
        :aria-pressed="toHex(value) === current"
        @click="emit('update:modelValue', toHex(value))"
      />
    </div>
    <q-color
      :model-value="draft ?? current ?? '#ffffff'"
      format-model="hex"
      default-view="spectrum"
      flat
      no-header
      no-footer
      @update:model-value="(color) => { draft = color }"
      @change="pick"
    />
    <q-btn
      v-if="clearLabel"
      flat
      dense
      class="full-width"
      icon="format_color_reset"
      :label="clearLabel"
      :disable="!current"
      @click="emit('update:modelValue', null)"
    />
  </div>
</template>

<script setup>
// Pick a colour: ready-made ones, or any colour. The value is '#rrggbb' in lowercase, or null. It is sent
// when the user lets go, not for every step on the way.
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { QBtn, QColor } from 'quasar'
import { toHex } from './hex.js'

const props = defineProps({
  modelValue: { type: String, default: null },
  // Ready-made colours. Which ones there are is up to the app. { value: '#e53935', label: 'Red' } gives one a name, for
  // those who can't see it or tell it from another.
  presets: { type: Array, default: () => [] },
  // Shows a button that takes the colour away
  clearLabel: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])

const named = computed(() => props.presets.map((preset) => (typeof preset === 'string' ? { value: preset, label: preset } : preset)))
const current = computed(() => toHex(props.modelValue))
// What is shown while the user drags
const draft = ref(null)
let settled = null
watch(current, () => { draft.value = settled = null })

function pick(color) {
  const hex = toHex(color)
  settled = draft.value
  if (hex && hex !== current.value) emit('update:modelValue', hex)
}
// The menu can close in the middle of a drag, and then the user never lets go.
onBeforeUnmount(() => draft.value !== settled && pick(draft.value))
</script>
