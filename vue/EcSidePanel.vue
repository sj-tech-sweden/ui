<template>
  <ec-dialog
    class="ec-side-panel"
    :model-value="modelValue"
    :position="phone && side !== 'bottom' ? 'standard' : side"
    :maximized="phone && side !== 'bottom'"
    :seamless="beside && !phone"
    :title="title"
    :size="size"
    @update:model-value="(open) => emit('update:modelValue', open)"
  >
    <template
      v-for="(_, name) in $slots"
      :key="name"
      #[name]
    >
      <slot :name="name" />
    </template>
  </ec-dialog>
</template>

<script setup>
// A panel along a side of the screen, for what belongs to the page behind it: a history, the details of what
// is chosen, a catalogue to pick from. It is as high as the screen, and on a phone it fills the screen. With
// side="bottom" it comes up from below and is only as high as its content. It has the same title, content and
// buttons as EcDialog, and all props and events of that pass through, such as `closeLabel`, `subtitle`, `fill`
// and `form`.
import { computed } from 'vue'
import { useQuasar } from 'quasar'
import EcDialog from './EcDialog.vue'

defineProps({
  modelValue: Boolean,
  title: { type: String, required: true },
  // 'right', 'left' or 'bottom'
  side: { type: String, default: 'right', validator: (side) => ['right', 'left', 'bottom'].includes(side) },
  // How wide it is, as for EcDialog
  size: { type: String, default: 'sm' },
  // The page beside it can still be used, for example to drag something to it. A click there or Esc does not close
  // the panel, so give it a `closeLabel`. On a phone the panel covers the page, also with this.
  beside: Boolean,
})
const emit = defineEmits(['update:modelValue'])

const $q = useQuasar()
const phone = computed(() => $q.screen.lt.sm)
</script>
