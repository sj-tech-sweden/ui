<template>
  <q-input
    ref="field"
    :model-value="text"
    dense
    :outlined="!plain"
    hide-bottom-space
    inputmode="decimal"
    autocomplete="off"
    :hint="preview || hint || undefined"
    :aria-description="[preview || hint, labels.help].filter(Boolean).join('. ') || undefined"
    v-bind="$attrs"
    :error="Boolean(problem) || error"
    :error-message="problem || errorMessage"
    @update:model-value="type"
    @blur="commit"
    @change="commit"
    @keydown.enter="commit"
    @keydown.up="nudge($event, 1)"
    @keydown.down="nudge($event, -1)"
  >
    <slot />
    <template
      v-if="$slots.append || !narrow"
      #append
    >
      <slot name="append" />
      <q-icon
        v-if="!narrow"
        name="calculate"
        size="xs"
        class="ec-field-icon"
      >
        <q-tooltip
          v-if="labels.help"
          max-width="260px"
        >
          {{ labels.help }}
        </q-tooltip>
      </q-icon>
    </template>
  </q-input>
</template>

<script setup>
// A number field that also takes a sum: type 120+30 or (300-45)/2 and leave the field, or press Enter,
// to get the result. +50 adds 50 to what was there, and the arrow keys go up and down by `step`. A text that
// is not a number, or is out of range, stays in the field with a message, and the value is what it was before.
// A q-form around it is not sent then.
// All other q-input props pass through.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, watch } from 'vue'
import { QIcon, QInput, QTooltip } from 'quasar'
import { calculate, isCalculation } from './calculate.js'
import { useFormCheck } from './formCheck.js'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  modelValue: { type: [Number, String], default: null },
  // { help, invalid, range }: that it takes a sum, "Not a number", and ({ min, max }) => "Between … and …".
  // min or max is infinite when there is no limit on that side.
  labels: { type: Object, required: true },
  min: { type: Number, default: -Infinity },
  max: { type: Number, default: Infinity },
  // How far an arrow key goes
  step: { type: Number, default: 1 },
  // Rounds the result to a whole number
  integer: Boolean,
  decimals: { type: Number, default: 3 },
  // What a number with a unit is worth: { m: 100, cm: 1 } lets a field in centimetres take 2m+35
  units: { type: Object, default: () => ({}) },
  // An empty field is a value (null). Without it the old value is put back.
  nullable: Boolean,
  // Sends a plain number on while it is typed, not only when the field is left
  live: Boolean,
  hint: { type: String, default: '' },
  // A problem that the app found
  error: Boolean,
  errorMessage: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue', 'commit'])

// The other looks of a q-input win over the outline, such as `borderless` in a table cell.
const attrs = useAttrs()
const on = (name) => attrs[name] === '' || Boolean(attrs[name])
const plain = computed(() => ['borderless', 'filled', 'standout'].some(on))

// The calculator needs room next to the number and the label.
const field = ref(null)
const narrow = ref(false)
let observer
onMounted(() => {
  if (typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(([{ contentRect }]) => { narrow.value = contentRect.width > 0 && contentRect.width < 140 })
  observer.observe(field.value.$el)
})
onBeforeUnmount(() => observer?.disconnect())

const show = (value) => String(value ?? '')
const text = ref(show(props.modelValue))
const problem = ref('')
// Leaving the field gives both `change` and `blur`. The first one counts: `blur` can come after the
// click on a save button.
let edited = false
// The value when the user started to type
let before = null
let answering = false

const work = (value) => calculate(value, { current: edited ? before : props.modelValue, units: props.units, decimals: props.integer ? 0 : props.decimals })
const inRange = (value) => value >= props.min && value <= props.max

const preview = computed(() => {
  const value = isCalculation(text.value) ? work(text.value) : null
  return value === null ? '' : `= ${value}`
})

watch(() => props.modelValue, (value) => {
  // The answer to what is being typed. Changing 1.0 to 1 would make 1.05 into 15.
  if (answering) return
  // Any other change is about something else, such as another row in the same field.
  edited = false
  text.value = show(value)
  problem.value = ''
})

function send(value) {
  if (value !== (props.modelValue ?? null)) emit('update:modelValue', value)
}

function type(value) {
  if (!edited) before = props.modelValue ?? null
  edited = true
  text.value = show(value)
  problem.value = ''
  if (!props.live) return
  if (!text.value.trim()) return answer(props.nullable ? null : before)
  // On the way to 600 there is a 60. It must not stay behind when 600 is too much.
  const number = isCalculation(text.value) ? null : work(text.value)
  answer(number !== null && inRange(number) ? number : before)
}
function answer(value) {
  answering = true
  send(value)
  nextTick(() => { answering = false })
}

function nudge(event, way) {
  if (props.step <= 0 || on('readonly') || on('disable')) return
  event.preventDefault()
  const from = text.value.trim() ? work(text.value) : 0
  if (from === null) return
  type(work(String(Math.min(props.max, Math.max(props.min, from + way * props.step)))))
}

function commit() {
  if (!edited) return
  const empty = !text.value.trim()
  const value = empty ? null : work(text.value)
  edited = false
  if (empty && !props.nullable) {
    text.value = show(before)
    return
  }
  if (!empty && value === null) {
    problem.value = props.labels.invalid
    return
  }
  if (!empty && !inRange(value)) {
    problem.value = props.labels.range?.({ min: props.min, max: props.max }) ?? props.labels.invalid
    return
  }
  text.value = show(value)
  send(value)
  emit('commit', value)
}

useFormCheck({
  field,
  check() {
    commit()
    return !problem.value || on('disable')
  },
  reset() {
    if (problem.value) text.value = show(props.modelValue)
    problem.value = ''
  },
})
</script>
