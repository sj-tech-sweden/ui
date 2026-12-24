<template>
  <ec-dialog
    :model-value="modelValue"
    :title="title"
    icon="qr_code_scanner"
    :close-label="labels.close"
    @update:model-value="(open) => emit('update:modelValue', open)"
  >
    <ec-scan
      :labels="labels"
      :initial="initial"
      :read-text="readText"
      @captured="done"
    />
  </ec-dialog>
</template>

<script setup>
// EcScan in a dialog that closes when it has a code, for a field that can be filled by scanning.
import EcDialog from './EcDialog.vue'
import EcScan from './EcScan.vue'

defineProps({
  modelValue: Boolean,
  // What is scanned, such as "Scan the serial number"
  title: { type: String, required: true },
  // The labels of EcScan, and { close }
  labels: { type: Object, required: true },
  initial: { type: String, default: '' },
  readText: { type: Function, default: undefined },
})
const emit = defineEmits(['update:modelValue', 'captured'])

function done(code) {
  emit('captured', code)
  emit('update:modelValue', false)
}
</script>
