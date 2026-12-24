<template>
  <q-card
    flat
    :tag="clickable ? 'button' : 'div'"
    :type="clickable ? 'button' : undefined"
    class="ec-card ec-metric-card"
  >
    <span class="ec-metric-card__head">
      <span class="ec-metric-label">{{ label }}</span>
      <q-icon
        v-if="icon"
        :name="icon"
        size="20px"
        class="ec-metric-card__icon"
      />
    </span>
    <span
      class="ec-metric-value"
      :class="`ec-metric-value--${tone}`"
    >
      {{ value }}
    </span>
    <span
      v-if="caption"
      class="ec-metric-caption"
    >
      {{ caption }}
    </span>
    <slot />
  </q-card>
</template>

<script setup>
// One number with its name. With `clickable` the whole card is a button: listen for `click`.
import { QCard, QIcon } from 'quasar'
import { tones } from './tones.js'

defineProps({
  label: { type: String, required: true },
  // Already written the way it should be shown, such as an amount with its currency
  value: { type: [String, Number], default: '' },
  caption: { type: String, default: '' },
  icon: { type: String, default: '' },
  // The colour of the number: 'success', 'warning', 'danger', 'info' or 'neutral'
  tone: { type: String, default: 'neutral', validator: (tone) => tones.includes(tone) },
  clickable: Boolean,
})
</script>
