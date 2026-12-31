<template>
  <q-btn
    flat
    dense
    round
    :icon="themeIcons[modelValue]"
    :aria-label="label"
    :title="label"
  >
    <q-menu>
      <!-- A plain list can't hold buttons, for a screen reader. -->
      <q-list
        role="group"
        :aria-label="label"
      >
        <ec-theme-options
          :model-value="modelValue"
          :labels="labels"
          @update:model-value="(mode) => emit('update:modelValue', mode)"
        />
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup>
// A header button to choose light, dark or automatic. The app saves the choice and applies it.
import { QBtn, QList, QMenu } from 'quasar'
import EcThemeOptions from './EcThemeOptions.vue'
import { themeIcons } from './themeIcons.js'

defineProps({
  // 'light', 'dark' or 'auto' (follows the device)
  modelValue: { type: String, required: true },
  // { light, dark, auto }
  labels: { type: Object, required: true },
  // What the button is for
  label: { type: String, required: true },
})
const emit = defineEmits(['update:modelValue'])
</script>
