<template>
  <q-header
    elevated
    class="ec-header"
  >
    <q-toolbar>
      <q-btn
        v-if="menuLabel"
        flat
        dense
        round
        icon="menu"
        :aria-label="menuLabel"
        @click="emit('menu')"
      />
      <q-toolbar-title class="ec-header__title">
        <img
          v-if="logo"
          :src="logo"
          alt=""
          class="ec-header__logo"
        >
        <span class="ellipsis">{{ title }}</span>
        <slot name="title" />
      </q-toolbar-title>
      <div class="ec-header__actions">
        <slot />
      </div>
    </q-toolbar>
    <slot name="below" />
  </q-header>
</template>

<script setup>
// The bar at the top of an app. Buttons go in the default slot, a badge after the name in `title`,
// and a full-width banner in `below`.
import { QBtn, QHeader, QToolbar, QToolbarTitle } from 'quasar'

defineProps({
  title: { type: String, required: true },
  logo: { type: String, default: '' },
  // Text for screen readers. Without it there is no menu button.
  menuLabel: { type: String, default: '' },
})
const emit = defineEmits(['menu'])
</script>
