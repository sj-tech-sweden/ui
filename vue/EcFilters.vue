<template>
  <div class="ec-filters">
    <q-btn
      v-if="phone"
      outline
      color="primary"
      icon="filter_list"
      :label="active ? `${label} (${active})` : label"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="id"
      class="ec-filters__toggle"
      @click="open = !open"
    />
    <div
      v-show="!phone || open"
      :id="id"
    >
      <slot />
    </div>
  </div>
</template>

<script setup>
// Fields that narrow a list. On a phone they are behind a button, so that the list itself is in view.
import { QBtn, useQuasar } from 'quasar'
import { computed, ref, useId } from 'vue'

defineProps({
  // The text on the button, such as "Filters"
  label: { type: String, required: true },
  // How many filters are in use. The button shows it.
  active: { type: Number, default: 0 },
})

const $q = useQuasar()
const phone = computed(() => $q.screen.lt.sm)
const open = ref(false)
const id = `ec-filters-${useId()}`
</script>
