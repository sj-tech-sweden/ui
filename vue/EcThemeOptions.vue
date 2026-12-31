<template>
  <q-item
    v-for="mode in modes"
    :key="mode"
    v-close-popup
    clickable
    :active="modelValue === mode"
    active-class="text-primary"
    :aria-current="modelValue === mode ? 'true' : undefined"
    @click="emit('update:modelValue', mode)"
  >
    <q-item-section avatar>
      <q-icon :name="themeIcons[mode]" />
    </q-item-section>
    <q-item-section>{{ labels[mode] }}</q-item-section>
    <q-item-section side>
      <q-icon
        v-if="modelValue === mode"
        name="check"
        color="primary"
      />
    </q-item-section>
  </q-item>
</template>

<script setup>
// Light, dark and automatic as menu items, for a menu that also holds other things.
import { ClosePopup as vClosePopup, QIcon, QItem, QItemSection } from 'quasar'
import { themeIcons } from './themeIcons.js'

defineProps({
  // 'light', 'dark' or 'auto' (follows the device)
  modelValue: { type: String, required: true },
  // { light, dark, auto }
  labels: { type: Object, required: true },
})
const emit = defineEmits(['update:modelValue'])
const modes = Object.keys(themeIcons)
</script>
