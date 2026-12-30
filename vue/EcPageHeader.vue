<template>
  <div
    class="ec-page-header"
    :class="{ 'ec-page-header--lead': backLabel || $slots.before, 'ec-page-header--subtitle': subtitle }"
  >
    <q-btn
      v-if="backLabel"
      flat
      icon="arrow_back"
      :label="$q.screen.lt.sm ? undefined : backLabel"
      :aria-label="backLabel"
      :to="backTo"
      @click="emit('back')"
    />
    <slot name="before" />
    <div class="ec-page-header__text">
      <div class="ec-page-header__line">
        <h1 class="ec-page-title">
          {{ title }}
        </h1>
        <slot name="title" />
      </div>
      <div
        v-if="subtitle"
        class="ec-page-header__subtitle"
      >
        {{ subtitle }}
      </div>
    </div>
    <div
      v-if="$slots.default"
      class="ec-page-header__actions"
    >
      <slot />
    </div>
  </div>
</template>

<script setup>
// The title at the top of a page. Buttons go in the default slot, an icon in `before`, and a badge
// after the title in `title`.
import { QBtn, useQuasar } from 'quasar'

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  // Shows a back button. Give `backTo`, or listen for `back`.
  backLabel: { type: String, default: '' },
  backTo: { type: [String, Object], default: undefined },
})
const emit = defineEmits(['back'])
const $q = useQuasar()
</script>
