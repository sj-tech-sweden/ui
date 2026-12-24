<template>
  <q-input
    dense
    outlined
    hide-bottom-space
    v-bind="$attrs"
    :model-value="value"
    readonly
    :error="state === 'failed'"
    :error-message="labels.failed"
    @focus="$event.target.select?.()"
  >
    <template #append>
      <span
        role="status"
        class="ec-copy-field__done"
      >{{ state === 'copied' ? labels.copied : '' }}</span>
      <q-btn
        flat
        dense
        round
        color="primary"
        :icon="state === 'copied' ? 'check' : 'content_copy'"
        :disable="!value"
        :aria-label="labels.copy"
        @click="copy"
      />
    </template>
  </q-input>
</template>

<script setup>
// A link, a key or another text that can't be changed, with a button that copies it.
import { copyToClipboard, QBtn, QInput } from 'quasar'
import { onBeforeUnmount, ref, watch } from 'vue'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  value: { type: String, default: '' },
  // { copy } on the button, and { copied, failed } after a press
  labels: { type: Object, required: true },
})
const emit = defineEmits(['copied'])

const state = ref('')
let timer
function show(next) {
  clearTimeout(timer)
  state.value = next
}

async function copy() {
  try {
    await copyToClipboard(props.value)
  } catch {
    show('failed')
    return
  }
  show('copied')
  timer = setTimeout(() => show(''), 2500)
  emit('copied')
}

watch(() => props.value, () => show(''))
onBeforeUnmount(() => clearTimeout(timer))
</script>
