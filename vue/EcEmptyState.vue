<template>
  <div
    class="ec-empty-state"
    :class="{ 'ec-empty-state--dense': dense }"
  >
    <q-icon
      v-if="icon"
      :name="icon"
      size="32px"
      class="ec-empty-state__icon"
    />
    <div
      v-if="title"
      class="ec-empty-state__title"
    >
      {{ title }}
    </div>
    <div
      v-if="text"
      class="ec-empty-state__text"
    >
      {{ text }}
    </div>
    <div
      v-if="$slots.default"
      class="ec-empty-state__actions"
    >
      <slot />
    </div>
  </div>
</template>

<script setup>
// What a list or a page shows when it has nothing in it. A button for the next step goes in the slot.
import { QIcon } from 'quasar'

defineProps({
  icon: { type: String, default: '' },
  title: { type: String, default: '' },
  text: { type: String, default: '' },
  // Less space around it, for a small card or a list
  dense: Boolean,
})
</script>
