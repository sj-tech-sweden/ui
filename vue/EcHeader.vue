<template>
  <q-header
    elevated
    class="ec-header"
  >
    <q-btn
      v-if="skipLabel"
      outline
      color="primary"
      class="ec-header__skip"
      :label="skipLabel"
      @click="skip"
    />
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
  // Such as "Go to the content". Gives those who use a keyboard a way past the buttons and the menu. It is seen when
  // the tab key gets there.
  skipLabel: { type: String, default: '' },
})
const emit = defineEmits(['menu'])

function skip() {
  const main = document.querySelector('main') // q-page is one
  if (!main) return
  main.tabIndex = -1
  main.focus()
}
</script>
