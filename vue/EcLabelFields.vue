<template>
  <div class="ec-label-editor__list">
    <q-input
      v-if="fields.length > 8"
      v-model="search"
      dense
      outlined
      clearable
      :label="labels.searchFields"
    >
      <template #prepend>
        <q-icon name="search" />
      </template>
    </q-input>
    <template
      v-for="{ group, name, field } in rows"
      :key="group ?? field.key"
    >
      <button
        v-if="group"
        type="button"
        class="ec-label-editor__field"
        :aria-expanded="group === open ? 'true' : 'false'"
        @click="open = group === open ? null : group"
      >
        <span>{{ group }}</span>
        <q-icon
          :name="group === open ? 'expand_less' : 'expand_more'"
          size="20px"
        />
      </button>
      <button
        v-else
        type="button"
        class="ec-label-editor__field"
        :class="{ 'ec-label-editor__field--inside': field.group && !wanted }"
        @click="emit('pick', field)"
      >
        <span>{{ name }}</span>
        <span class="ec-label-editor__value">{{ value(field) }}</span>
      </button>
    </template>
  </div>
</template>

<script setup>
// The fields to choose from in EcLabelEditor. Those of something that belongs to the item, such as the product of a
// device, are behind the name of it. A search looks in all of them.
import { QIcon, QInput } from 'quasar'
import { computed, ref } from 'vue'
import { fullName } from './labelDesign.js'

const props = defineProps({
  fields: { type: Array, required: true },
  // Gives what a field shows for the item in the editor
  value: { type: Function, required: true },
  labels: { type: Object, required: true },
})
const emit = defineEmits(['pick'])

const search = ref('')
const open = ref(null)
const wanted = computed(() => (search.value ?? '').trim().toLowerCase())
const rows = computed(() => {
  if (wanted.value) {
    return props.fields.map((field) => ({ field, name: fullName(field) })).filter(({ name }) => name.toLowerCase().includes(wanted.value))
  }
  const named = (fields) => fields.map((field) => ({ field, name: field.label }))
  const groups = [...new Set(props.fields.map(({ group }) => group).filter(Boolean))]
  return [
    ...named(props.fields.filter(({ group }) => !group)),
    ...groups.flatMap((group) => [{ group }, ...(group === open.value ? named(props.fields.filter((field) => field.group === group)) : [])]),
  ]
})
</script>
