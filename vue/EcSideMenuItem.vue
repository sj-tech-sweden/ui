<template>
  <q-item
    v-ripple
    clickable
    :to="item.to"
    :active="active"
    :aria-label="mini ? item.label : undefined"
    :aria-current="active ? 'page' : undefined"
    v-bind="item.attrs"
  >
    <q-item-section avatar>
      <q-icon :name="item.icon" />
    </q-item-section>
    <q-tooltip
      v-if="mini"
      anchor="center right"
      self="center left"
      :offset="[8, 0]"
    >
      {{ item.label }}
    </q-tooltip>
    <q-item-section v-else>
      {{ item.label }}
    </q-item-section>
  </q-item>
</template>

<script setup>
// One row of EcSideMenu.
import { QIcon, QItem, QItemSection, QTooltip, Ripple as vRipple } from 'quasar'

defineProps({
  item: { type: Object, required: true },
  active: { type: Boolean, default: false },
  mini: { type: Boolean, default: false },
})
</script>
