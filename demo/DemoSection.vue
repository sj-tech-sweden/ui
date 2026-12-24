<template>
  <q-card
    flat
    class="ec-card q-mb-md"
  >
    <q-card-section>
      <h2 class="ec-card-title q-ma-none q-mb-md">
        {{ title }}
      </h2>
      <slot />
    </q-card-section>
  </q-card>
</template>

<script setup>
import { QCard, QCardSection } from 'quasar'

defineProps({ title: { type: String, required: true } })
</script>
