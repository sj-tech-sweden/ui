<template>
  <q-input
    ref="field"
    :model-value="text"
    dense
    outlined
    hide-bottom-space
    autocomplete="off"
    :placeholder="time ? 'YYYY-MM-DD HH:mm' : 'YYYY-MM-DD'"
    v-bind="$attrs"
    :inputmode="touch ? 'none' : 'numeric'"
    :mask="time ? '####-##-## ##:##' : '####-##-##'"
    :disable="disable"
    :required="required"
    :error="wrong || error"
    :error-message="wrong ? labels.invalid : errorMessage"
    @update:model-value="type"
    @blur="check"
    @change="check"
    @click="touch && open()"
  >
    <template #append>
      <q-btn
        flat
        dense
        round
        icon="event"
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
            <q-date
              flat
              :model-value="date || null"
              mask="YYYY-MM-DD"
              today-btn
              no-unset
              :options="options"
              @update:model-value="pickDate"
            />
            <q-time
              v-if="time"
              flat
              :model-value="clock || null"
              mask="HH:mm"
              format24h
              @update:model-value="pickTime"
            />
          </div>
          <div
            v-if="time || canClear"
            class="ec-date-field__actions"
          >
            <q-btn
              v-if="canClear"
              v-close-popup
              flat
              :label="labels.clear || $q.lang.label.clear"
              @click="clear"
            />
            <q-btn
              v-if="time"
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
// A date field, with a time when `time` is set. The date is typed or picked in a calendar. On a phone
// the whole field opens the calendar. The value is what the user sees, without a time zone:
// 'YYYY-MM-DD', or 'YYYY-MM-DDTHH:mm' with `time`, and '' when it is empty. A date without a time is
// midnight, and midnight is shown as only the date. The calendar has a button that removes the date, unless
// the field is `required`. A q-form around it is not sent while the text is not a date. All other q-input
// props pass through.
import { computed, ref, watch } from 'vue'
import { ClosePopup as vClosePopup, QBtn, QDate, QInput, QPopupProxy, QTime, useQuasar } from 'quasar'
import { useFormCheck } from './formCheck.js'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  modelValue: { type: String, default: '' },
  time: Boolean,
  // { pick, invalid, done, clear }: the calendar button, "Not a date", the button that closes the calendar (with
  // `time`), and the one that removes the date. Without `clear` it has the word of Quasar's language.
  labels: { type: Object, required: true },
  // Which days can be chosen: a function or a list with 'YYYY/MM/DD', as for q-date
  options: { type: [Array, Function], default: undefined },
  disable: Boolean,
  // The date can't be removed in the calendar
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

// The parts of a value or a typed text, or null when it is not a whole date. The mask puts a space
// after a date before the time is typed.
function split(value) {
  const match = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::.*)?)?$/.exec((value ?? '').trim())
  if (!match) return null
  const [, year, month, day, hour = '00', minute = '00'] = match
  const real = new Date(Date.UTC(year, month - 1, day))
  if (real.getUTCMonth() !== month - 1 || real.getUTCDate() !== Number(day) || hour > 23 || minute > 59) return null
  return { date: `${year}-${month}-${day}`, clock: hour + minute === '0000' ? '' : `${hour}:${minute}` }
}
const show = (value) => {
  const parts = split(value)
  return parts ? [parts.date, props.time && parts.clock].filter(Boolean).join(' ') : ''
}
const allowed = (date) => {
  const day = date.replaceAll('-', '/')
  return !props.options || (Array.isArray(props.options) ? props.options.includes(day) : props.options(day))
}

const text = ref(show(props.modelValue))
const date = computed(() => split(props.modelValue)?.date ?? '')
const clock = computed(() => split(props.modelValue)?.clock ?? '')

watch(() => props.modelValue, (value) => {
  // Leave what is being typed when it already stands for this value.
  if (value && toValue(text.value) === value) return
  text.value = show(value)
  wrong.value = false
})

function toValue(typed) {
  const parts = split(typed)
  if (!parts) return null
  return props.time ? `${parts.date}T${parts.clock || '00:00'}` : parts.date
}
function send(value) {
  if (value !== (props.modelValue ?? '')) emit('update:modelValue', value)
}

function type(typed) {
  text.value = typed ?? ''
  wrong.value = false
  const value = text.value ? toValue(text.value) : ''
  if (value === '' || (value && allowed(value.slice(0, 10)))) send(value)
}
function check() {
  const value = toValue(text.value)
  wrong.value = Boolean(text.value) && !(value && allowed(value.slice(0, 10)))
}

const canClear = computed(() => Boolean(text.value) && !props.required)
function clear() {
  text.value = ''
  wrong.value = false
  send('')
}

useFormCheck({
  field,
  check() {
    check()
    return !wrong.value || props.disable
  },
  reset() {
    if (wrong.value) text.value = show(props.modelValue)
    wrong.value = false
  },
})

function open() {
  if (!props.disable) popup.value = true
}
function pickDate(day) {
  if (!day) return
  choose(day, clock.value)
  if (!props.time) popup.value = false
}
function pickTime(time) {
  // The clock can be used first: then the day is today.
  if (time) choose(date.value || today(), time)
}
function choose(day, time) {
  const value = props.time ? `${day}T${time || '00:00'}` : day
  text.value = show(value)
  wrong.value = false
  send(value)
}
function today() {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-')
}
</script>
