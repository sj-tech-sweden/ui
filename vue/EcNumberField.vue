<template>
  <q-input
    :model-value="text"
    dense
    outlined
    hide-bottom-space
    inputmode="decimal"
    autocomplete="off"
    :hint="preview || hint || undefined"
    v-bind="$attrs"
    :error="Boolean(problem) || error"
    :error-message="problem || errorMessage"
    @update:model-value="type"
    @blur="commit"
    @change="commit"
    @keydown.enter="commit"
  >
    <template #append>
      <slot name="append" />
      <q-icon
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
// to get the result. +50 adds 50 to what was there. A text that is not a number stays in the field with
// a message, and the value is left alone. All other q-input props pass through.
import { computed, ref, watch } from 'vue'
import { QIcon, QInput, QTooltip } from 'quasar'
import { calculate, isCalculation } from './calculate.js'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  modelValue: { type: [Number, String], default: null },
  // { help, invalid, range }: that it takes a sum, "Not a number", and ({ min, max }) => "Between … and …"
  labels: { type: Object, required: true },
  min: { type: Number, default: -Infinity },
  max: { type: Number, default: Infinity },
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

const show = (value) => String(value ?? '')
const text = ref(show(props.modelValue))
const problem = ref('')
// Leaving the field gives both `change` and `blur`. The first one counts: `blur` can come after the
// click on a save button.
let edited = false

const work = (value) => calculate(value, { current: props.modelValue, units: props.units, decimals: props.integer ? 0 : props.decimals })
const inRange = (value) => value >= props.min && value <= props.max

const preview = computed(() => {
  const value = isCalculation(text.value) ? work(text.value) : null
  return value === null ? '' : `= ${value}`
})

watch(() => props.modelValue, (value) => {
  // What is being typed can already stand for this value. Changing 1.0 to 1 would make 1.05 into 15.
  if (value !== null && value !== '' && !isCalculation(text.value) && work(text.value) === Number(value)) return
  text.value = show(value)
  problem.value = ''
  edited = false
})

function type(value) {
  text.value = show(value)
  problem.value = ''
  edited = true
  if (!props.live || isCalculation(text.value)) return
  if (!text.value.trim()) {
    if (props.nullable) emit('update:modelValue', null)
    return
  }
  const number = work(text.value)
  if (number !== null && inRange(number)) emit('update:modelValue', number)
}

function commit() {
  if (!edited) return
  edited = false
  const empty = !text.value.trim()
  if (empty && !props.nullable) {
    text.value = show(props.modelValue)
    return
  }
  const value = empty ? null : work(text.value)
  if (!empty && value === null) {
    problem.value = props.labels.invalid
    return
  }
  if (!empty && !inRange(value)) {
    problem.value = props.labels.range?.({ min: props.min, max: props.max }) ?? props.labels.invalid
    return
  }
  text.value = show(value)
  emit('update:modelValue', value)
  emit('commit', value)
}
</script>
