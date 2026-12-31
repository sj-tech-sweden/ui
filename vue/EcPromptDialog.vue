<template>
  <q-dialog
    ref="dialogRef"
    :persistent="busy"
    :aria-label="title"
    :aria-describedby="message ? messageId : undefined"
    @hide="onDialogHide"
  >
    <q-card class="ec-dialog ec-dialog--sm">
      <form
        ref="form"
        class="ec-dialog__content"
        novalidate
        @input="typed = $event.target.value"
        @submit.prevent="confirm"
      >
        <div class="ec-dialog__head">
          <h2 class="ec-dialog__title">
            {{ title }}
          </h2>
        </div>
        <div class="ec-dialog__body">
          <div
            v-if="message"
            :id="messageId"
            class="ec-dialog__message"
          >
            {{ message }}
          </div>
          <div class="ec-dialog__field">
            <q-option-group
              v-if="options"
              v-model="value"
              :type="multiple ? 'checkbox' : 'radio'"
              :options="options"
              :disable="busy"
              :aria-label="label || title"
            />
            <component
              :is="fields[type]"
              v-else
              v-model="value"
              autofocus
              dense
              outlined
              :label="label"
              :disable="busy"
              :error="!!problem && touched"
              :error-message="problem"
              v-bind="own"
              @blur="touched = true"
            />
          </div>
        </div>
        <div class="ec-dialog__actions">
          <q-btn
            flat
            :label="cancelLabel"
            :disable="busy"
            @click="onDialogCancel"
          />
          <q-btn
            unelevated
            type="submit"
            :color="danger ? 'negative' : 'primary'"
            :label="okLabel"
            :disable="!valid"
            :loading="busy"
          />
        </div>
      </form>
    </q-card>
  </q-dialog>
</template>

<script setup>
// A question that is answered with a value. Open it from code, with Quasar's Dialog plugin:
//   $q.dialog({ component: EcPromptDialog, componentProps: { title, label, okLabel, cancelLabel } }).onOk((value) => …)
import { QBtn, QCard, QDialog, QInput, QOptionGroup, useDialogPluginComponent } from 'quasar'
import { computed, nextTick, ref, useId } from 'vue'
import EcNumberField from './EcNumberField.vue'
import EcPasswordField from './EcPasswordField.vue'

const fields = { text: QInput, password: EcPasswordField, number: EcNumberField }

const props = defineProps({
  title: { type: String, required: true },
  message: { type: String, default: '' },
  // Of the field
  label: { type: String, default: '' },
  okLabel: { type: String, required: true },
  cancelLabel: { type: String, required: true },
  type: { type: String, default: 'text', validator: (type) => ['text', 'password', 'number'].includes(type) },
  // A choice instead of a field: [{ label, value }]. With `multiple` the answer is a list.
  options: { type: Array, default: undefined },
  multiple: Boolean,
  initial: { type: [String, Number, Array, Boolean], default: undefined },
  // The answer may be left empty
  optional: Boolean,
  // Gives a message about what is wrong with a value, or nothing
  check: { type: Function, default: undefined },
  // More for the field, such as { labels, min, max, integer } for a number or { labels } for a password
  field: { type: Object, default: () => ({}) },
  danger: Boolean,
  // Optional work to do with the value before the dialog closes. If it fails the dialog stays open, and
  // the error goes on to the app.
  action: { type: Function, default: undefined },
})
defineEmits([...useDialogPluginComponent.emits])
const { dialogRef, onDialogHide, onDialogOK, onDialogCancel } = useDialogPluginComponent()

const value = ref(props.initial ?? (props.multiple ? [] : props.type === 'number' || props.options ? null : ''))
const touched = ref(false)
const form = ref(null)
// What stands in the field. For a number it can still be a sum, or something that is refused.
const typed = ref(String(props.initial ?? ''))
const busy = ref(false)
const messageId = `ec-message-${useId()}` // read out together with the title
const own = computed(() => (props.type === 'number' ? { live: true, nullable: true, ...props.field } : props.field))

const empty = computed(() => value.value === null || value.value === undefined || value.value.length === 0
  || (typeof value.value === 'string' && !value.value.trim()))
const problem = computed(() => (empty.value ? '' : props.check?.(value.value) || ''))
const answered = computed(() => (props.type === 'number' && !props.options ? !!typed.value.trim() : !empty.value))
const valid = computed(() => (props.optional || answered.value) && !problem.value)

async function confirm() {
  touched.value = true
  // A number field works out its sum, or refuses it, when it is left.
  await nextTick()
  if (busy.value) return
  if (!valid.value || (!props.optional && empty.value) || form.value.querySelector('.q-field--error')) {
    // Enter has moved the focus to the button. What is typed next belongs in the field.
    form.value.querySelector('.ec-dialog__field input')?.focus()
    return
  }
  busy.value = true
  try {
    await props.action?.(value.value)
    onDialogOK(value.value)
  } finally {
    busy.value = false
  }
}
</script>
