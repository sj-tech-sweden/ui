<template>
  <q-page
    class="ec-auth-page flex flex-center"
    :class="{ 'ec-auth-page--image': image }"
    :style="image ? { '--ec-auth-image': `url('${image}')` } : undefined"
  >
    <q-card class="ec-auth-card">
      <div class="ec-auth-card__head">
        <img
          v-if="logo"
          :src="logo"
          :alt="title ? '' : logoAlt"
          class="ec-auth-card__logo"
        >
        <h1
          v-if="title"
          class="ec-page-title"
        >
          {{ title }}
        </h1>
        <div
          v-if="subtitle || $slots.subtitle"
          class="ec-auth-card__subtitle"
        >
          <slot name="subtitle">
            {{ subtitle }}
          </slot>
        </div>
      </div>
      <slot />
    </q-card>
  </q-page>
</template>

<script setup>
// A page with one card in the middle: login, first setup, invitations and new passwords.
// The form goes in the default slot.
import { QCard, QPage } from 'quasar'

defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  logo: { type: String, default: '' },
  // Needed when there is a logo and no title
  logoAlt: { type: String, default: '' },
  // Address of a photo behind the card
  image: { type: String, default: '' },
})
</script>
