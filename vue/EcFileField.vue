<template>
  <q-file
    :model-value="modelValue"
    dense
    outlined
    clearable
    hide-bottom-space
    :max-file-size="maxSize"
    v-bind="$attrs"
    :error="Boolean(problem) || error"
    :error-message="problem || errorMessage"
    @update:model-value="pick"
    @rejected="refuse"
  >
    <template #prepend>
      <q-icon :name="icon" />
    </template>
    <template
      v-if="$slots.append"
      #append
    >
      <slot name="append" />
    </template>
    <template
      v-if="$slots.after"
      #after
    >
      <slot name="after" />
    </template>
  </q-file>
</template>

<script setup>
// Choose a file, or drop one on the field. A file of the wrong kind or size is refused with a message. All other
// q-file props, such as `accept` and `multiple`, pass through.
import { nextTick, ref } from 'vue'
import { QFile, QIcon } from 'quasar'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  // A File, or a list of them with `multiple`
  modelValue: { type: [Object, Array], default: null },
  // { type, size }: "Wrong kind of file" and "The file is too big"
  labels: { type: Object, required: true },
  icon: { type: String, default: 'attach_file' },
  // The most bytes that one file can have
  maxSize: { type: Number, default: undefined },
  // A problem that the app found
  error: Boolean,
  errorMessage: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue'])
const problem = ref('')

function pick(files) {
  problem.value = ''
  emit('update:modelValue', files)
}
async function refuse(files) {
  // Some of the files can be right. Those are picked after this, so the message has to wait.
  await nextTick()
  problem.value = files.some((file) => file.failedPropValidation === 'max-file-size') ? props.labels.size : props.labels.type
}
</script>
