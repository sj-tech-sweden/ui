<template>
  <div class="ec-undo-redo">
    <q-btn
      v-for="{ name, on, tip } in buttons"
      :key="name"
      flat
      round
      dense
      :icon="name"
      :disable="!on"
      :aria-label="labels[name]"
      :data-testid="testPrefix ? `${testPrefix}-${name === 'history' ? 'open' : name}` : undefined"
      @click="emit(name)"
    >
      <q-tooltip>{{ tip || labels[name] }}</q-tooltip>
    </q-btn>
  </div>
</template>

<script setup>
// Undo, redo and, with a label for it, a button that opens the history.
import { QBtn, QTooltip } from 'quasar'
import { computed } from 'vue'

const props = defineProps({
  canUndo: Boolean,
  canRedo: Boolean,
  // Something is being undone right now
  busy: Boolean,
  // What the next press changes, such as "Undo: moved the stage"
  undoTip: { type: String, default: '' },
  redoTip: { type: String, default: '' },
  // { undo, redo, history }
  labels: { type: Object, required: true },
  testPrefix: { type: String, default: '' },
})
const emit = defineEmits(['undo', 'redo', 'history'])

const buttons = computed(() => [
  { name: 'undo', on: props.canUndo && !props.busy, tip: props.undoTip },
  { name: 'redo', on: props.canRedo && !props.busy, tip: props.redoTip },
  { name: 'history', on: true },
].filter(({ name }) => props.labels[name]))
</script>
