<template>
  <q-btn
    v-bind="$attrs"
    :loading="busy || loading"
    @click="run"
  >
    <slot />
  </q-btn>
</template>

<script setup>
// A q-btn for an action that takes time. While `action` runs it shows a spinner and ignores more
// presses, so a double tap on a slow connection saves once. All other q-btn props pass through.
import { ref } from 'vue'
import { QBtn } from 'quasar'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  // The button is busy until the promise that this returns is settled. Errors go on to the app.
  action: { type: Function, required: true },
  // Busy for another reason, for example because the form is loading
  loading: Boolean,
})

const busy = ref(false)

async function run(event) {
  if (busy.value || props.loading) return
  busy.value = true
  try {
    await props.action(event)
  } finally {
    busy.value = false
  }
}
</script>
