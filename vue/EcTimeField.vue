<template>
  <q-input
    ref="field"
    :model-value="text"
    dense
    outlined
    hide-bottom-space
    autocomplete="off"
    placeholder="HH:mm"
    v-bind="$attrs"
    :inputmode="touch ? 'none' : undefined"
    :disable="disable"
    :required="required"
    :error="wrong || error"
    :error-message="wrong ? labels.invalid : errorMessage"
    @update:model-value="type"
    @blur="finish"
    @change="finish"
    @click="touch && open()"
  >
    <template #append>
      <q-btn
        flat
        dense
        round
        icon="schedule"
        :disable="disable"
        :aria-label="labels.pick"
        @click.stop="open"
      />
      <q-popup-proxy
        v-model="popup"
        no-parent-event
        role="dialog"
        :aria-label="labels.pick"
        :breakpoint="600"
      >
        <div class="ec-date-field__popup">
          <div class="ec-date-field__pickers">
            <q-time
              flat
              :model-value="toTime(modelValue) || null"
              mask="HH:mm"
              format24h
              @update:model-value="(time) => time && choose(time)"
            />
          </div>
          <div class="ec-date-field__actions">
            <q-btn
              v-if="text && !required"
              v-close-popup
              flat
              :label="labels.clear || $q.lang.label.clear"
              @click="choose('')"
            />
            <q-btn
              v-close-popup
              flat
              color="primary"
              :label="labels.done"
            />
          </div>
        </div>
      </q-popup-proxy>
    </template>
  </q-input>
</template>

<script setup>
// A time of day, typed or picked on a clock with 24 hours. For a date with a time, use EcDateField. The value is
// 'HH:mm', and '' when it is empty. A short way to type is enough: 9, 930 and 9.30 become 09:00, 09:30 and 09:30
// when the field is left. On a phone the whole field opens the clock, which has a button that removes the time,
// unless the field is `required`. A q-form around it is not sent while the text is not a time. All other q-input
// props pass through.
import { ref, watch } from 'vue'
import { ClosePopup as vClosePopup, QBtn, QInput, QPopupProxy, QTime, useQuasar } from 'quasar'
import { useFormCheck } from './formCheck.js'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  // Seconds, as in '08:15:00', are left out
  modelValue: { type: String, default: '' },
  // { pick, invalid, done, clear }: the clock button, "Not a time", the button that closes the clock, and the one
  // that removes the time. Without `clear` it has the word of Quasar's language.
  labels: { type: Object, required: true },
  disable: Boolean,
  // The time can't be removed with the clock
  required: Boolean,
  // A problem that the app found, such as an end before the start
  error: Boolean,
  errorMessage: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue'])

const $q = useQuasar()
const touch = $q.platform.is.mobile
const field = ref(null)
const popup = ref(false)
const wrong = ref(false)

// 'HH:mm', or '' when it is not a time
function toTime(typed) {
  const match = /^(\d{1,2})(?:[:.]?(\d\d)(?::\d\d.*)?)?$/.exec((typed ?? '').trim())
  if (!match) return ''
  const [, hour, minute = '00'] = match
  return hour > 23 || minute > 59 ? '' : `${hour.padStart(2, '0')}:${minute}`
}

const text = ref(toTime(props.modelValue))
watch(() => props.modelValue, (value) => {
  // Leave what is being typed when it already stands for this value.
  if (value && toTime(text.value) === toTime(value)) return
  text.value = toTime(value)
  wrong.value = false
})

function send(value) {
  if (value !== toTime(props.modelValue)) emit('update:modelValue', value)
}
function type(typed) {
  text.value = typed ?? ''
  wrong.value = false
  // A short time can be the start of another one, so that waits until the field is left.
  if (!text.value || (text.value.length === 5 && toTime(text.value))) send(toTime(text.value))
}
function finish() {
  const time = toTime(text.value)
  wrong.value = Boolean(text.value.trim()) && !time
  if (wrong.value) return
  text.value = time
  send(time)
}
function choose(time) {
  text.value = time
  wrong.value = false
  send(time)
}

useFormCheck({
  field,
  check() {
    finish()
    return !wrong.value || props.disable
  },
  reset() {
    if (wrong.value) text.value = toTime(props.modelValue)
    wrong.value = false
  },
})

function open() {
  if (!props.disable) popup.value = true
}
</script>
