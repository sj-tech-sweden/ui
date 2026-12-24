<template>
  <span
    class="ec-chip"
    :class="`ec-chip--${tone}`"
  >
    <q-icon
      v-if="icon"
      :name="icon"
      size="14px"
    />
    <slot>{{ label }}</slot>
  </span>
</template>

<script setup>
// The state of one thing, such as a job or a device. The app decides which tone a state has.
import { QIcon } from 'quasar'
import { tones } from './tones.js'

defineProps({
  label: { type: String, default: '' },
  // 'success', 'warning', 'danger', 'info' or 'neutral'
  tone: { type: String, default: 'neutral', validator: (tone) => tones.includes(tone) },
  icon: { type: String, default: '' },
})
</script>
