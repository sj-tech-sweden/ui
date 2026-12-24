<template>
  <q-banner
    dense
    class="ec-banner"
    :class="`ec-banner--${tone}`"
    :role="tone === 'danger' ? 'alert' : 'status'"
  >
    <template
      v-if="icon"
      #avatar
    >
      <q-icon
        :name="icon"
        size="sm"
      />
    </template>
    <slot>{{ text }}</slot>
    <template
      v-if="$slots.action"
      #action
    >
      <slot name="action" />
    </template>
  </q-banner>
</template>

<script setup>
// A message in the page: an error, a warning, something that worked, or information. Buttons go in
// `action`. A screen reader reads an error at once, and the others when it is done talking.
import { computed } from 'vue'
import { QBanner, QIcon } from 'quasar'

const props = defineProps({
  // 'success', 'warning', 'danger' or 'info'
  tone: { type: String, default: 'info', validator: (tone) => tone in icons },
  text: { type: String, default: '' },
  noIcon: Boolean,
})
const icon = computed(() => (props.noIcon ? '' : icons[props.tone]))
</script>

<script>
const icons = { success: 'check_circle', warning: 'warning', danger: 'error', info: 'info' }
</script>
