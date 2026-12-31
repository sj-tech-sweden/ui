<template>
  <span
    class="ec-table__handle"
    v-bind="copy ? {} : { role: 'separator', 'aria-orientation': 'vertical', 'aria-label': label, 'aria-valuenow': width, tabindex: 0 }"
    @pointerdown.stop.prevent="drag"
    @click.stop
    @dblclick.stop.prevent="emit('resize', null, true)"
    @keyup.stop
    @keydown.left.stop.prevent="step($event, -1)"
    @keydown.right.stop.prevent="step($event, 1)"
  />
</template>

<script setup>
// The edge of a column in EcTable: drag it, use the arrow keys, or press it twice for the automatic
// width. `resize` gives the width, and if the user is done.
const props = defineProps({
  width: { type: Number, required: true },
  label: { type: String, required: true },
  // In the copy of the column names, which only a mouse uses
  copy: Boolean,
})
const emit = defineEmits(['resize'])

const step = ({ shiftKey }, way) => emit('resize', props.width + way * (shiftKey ? 40 : 10), true)

function drag({ currentTarget: handle, pointerId, clientX: start }) {
  const before = props.width
  const move = ({ clientX }) => emit('resize', before + clientX - start, false)
  const end = ({ clientX }) => {
    handle.removeEventListener('pointermove', move)
    handle.removeEventListener('pointerup', end)
    handle.removeEventListener('pointercancel', end)
    if (props.width !== before) emit('resize', before + clientX - start, true)
  }
  handle.setPointerCapture?.(pointerId)
  handle.focus()
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', end)
  handle.addEventListener('pointercancel', end)
}
</script>
