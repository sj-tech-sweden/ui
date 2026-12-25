<template>
  <q-list
    padding
    role="navigation"
    :aria-label="title || undefined"
    class="ec-side-menu"
  >
    <q-item-label
      v-if="title && !mini"
      header
      class="ec-side-menu__title"
    >
      {{ title }}
    </q-item-label>
    <template
      v-for="entry in entries"
      :key="entry.key ?? entry.to"
    >
      <q-expansion-item
        v-if="entry.children"
        dense
        :label="entry.label"
        :icon="entry.icon"
        :model-value="!!expanded[entry.key]"
        :header-class="{ 'ec-side-menu__group--here': !expanded[entry.key] && entry.children.some(isActive) }"
        @update:model-value="emit('update:expanded', { ...expanded, [entry.key]: $event })"
      >
        <ec-side-menu-item
          v-for="child in entry.children"
          :key="child.to"
          :item="child"
          :active="isActive(child)"
          class="ec-side-menu__child"
          @click="emit('navigate', child)"
        />
      </q-expansion-item>
      <ec-side-menu-item
        v-else
        :item="entry"
        :active="isActive(entry)"
        :mini="mini"
        @click="emit('navigate', entry)"
      />
      <q-separator
        v-if="entry.separator && !mini"
        class="ec-side-menu__separator"
      />
    </template>
  </q-list>
</template>

<script setup>
// The pages of an app, for a q-drawer. An item is { to, label, icon } and can have `separator`
// (a line below it) and `attrs` (such as a test id). A group is { key, label, icon, children }. With
// `mini` only the icons show, and the pages in groups stand on their own.
import { QExpansionItem, QItemLabel, QList, QSeparator } from 'quasar'
import { computed } from 'vue'
import EcSideMenuItem from './EcSideMenuItem.vue'

const props = defineProps({
  items: { type: Array, required: true },
  // The path that is open, such as `$route.path`.
  path: { type: String, default: '' },
  title: { type: String, default: '' },
  mini: { type: Boolean, default: false },
  // Which groups are open, by their key. Keep it if they should be open next time.
  expanded: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['update:expanded', 'navigate'])

const entries = computed(() => (props.mini ? props.items.flatMap((item) => item.children ?? item) : props.items))

// A page below an item counts too, such as one job under Jobs. Every path is below "/".
function isActive({ to }) {
  return props.path === to || (to !== '/' && props.path.startsWith(`${to}/`))
}
</script>
