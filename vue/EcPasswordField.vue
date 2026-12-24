<template>
  <q-input
    dense
    outlined
    autocapitalize="off"
    spellcheck="false"
    v-bind="$attrs"
    :type="shown ? 'text' : 'password'"
  >
    <template #append>
      <slot name="append" />
      <q-btn
        flat
        dense
        round
        class="ec-field-icon"
        :icon="shown ? 'visibility_off' : 'visibility'"
        :aria-label="shown ? labels.hide : labels.show"
        @click="shown = !shown"
      />
    </template>
  </q-input>
</template>

<script setup>
// A q-input for a password or another secret, with a button that shows it. Set `autocomplete` to
// "current-password" or "new-password", so that password managers know what to do.
import { QBtn, QInput } from 'quasar'
import { ref } from 'vue'

defineOptions({ inheritAttrs: false })
defineProps({
  // { show, hide }, for the button
  labels: { type: Object, required: true },
})
const shown = ref(false)
</script>
