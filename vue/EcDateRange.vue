<template>
  <div class="ec-date-range">
    <ec-date-field
      v-bind="$attrs"
      :model-value="from"
      :label="labels.from"
      :labels="labels"
      :options="(day) => allowed(day)"
      @update:model-value="setFrom"
    />
    <ec-date-field
      v-bind="$attrs"
      :model-value="to"
      :label="labels.to"
      :labels="{ ...labels, invalid: labels.invalidTo ?? labels.invalid }"
      :options="(day) => allowed(day) && (!from || day >= slashed(from))"
      @update:model-value="(value) => emit('update:to', value)"
    />
  </div>
</template>

<script setup>
// Two dates that belong together: v-model:from and v-model:to, as 'YYYY-MM-DD' or ''. The end can't be before
// the start, and moves along when the start is set after it. All other EcDateField props go to both fields.
import EcDateField from './EcDateField.vue'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  from: { type: String, default: '' },
  to: { type: String, default: '' },
  // Those of EcDateField, and { from, to, invalidTo }: the names of the fields, and "Before the start"
  labels: { type: Object, required: true },
  // Which days can be chosen: a function or a list with 'YYYY/MM/DD', as for q-date
  options: { type: [Array, Function], default: undefined },
})
const emit = defineEmits(['update:from', 'update:to'])

const slashed = (date) => date.replaceAll('-', '/')
const allowed = (day) => !props.options || (Array.isArray(props.options) ? props.options.includes(day) : props.options(day))

function setFrom(value) {
  emit('update:from', value)
  if (value && props.to && props.to < value) emit('update:to', value)
}
</script>
