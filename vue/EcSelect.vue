<template>
  <q-select
    ref="field"
    :model-value="chosen"
    :options="shown"
    :loading="loading"
    dense
    outlined
    hide-bottom-space
    use-input
    autocomplete="off"
    :input-debounce="remote ? 300 : 0"
    :multiple="multiple"
    :use-chips="multiple"
    :fill-input="!multiple"
    :hide-selected="!multiple"
    v-bind="$attrs"
    @update:model-value="pick"
    @filter="filter"
    @keydown="(event) => event.key === 'Enter' && enter(event)"
  >
    <!-- As q-select has them, but the button says what it removes. -->
    <template
      v-if="multiple"
      #selected-item="{ opt, removeAtIndex, index, tabindex }"
    >
      <q-chip
        dense
        :removable="!still && !opt.disable"
        :remove-aria-label="`${$q.lang.label.remove}: ${opt.label}`"
        :tabindex="tabindex"
        @remove="removeAtIndex(index)"
      >
        <span class="ellipsis">{{ opt.label }}</span>
      </q-chip>
    </template>
    <template #option="{ itemProps, opt }">
      <q-item v-bind="itemProps">
        <q-item-section
          v-if="opt.icon"
          avatar
        >
          <q-icon :name="opt.icon" />
        </q-item-section>
        <q-item-section>
          <q-item-label>{{ opt.label }}</q-item-label>
          <q-item-label
            v-if="opt.caption"
            caption
            class="ec-select__caption"
          >
            {{ opt.caption }}
          </q-item-label>
        </q-item-section>
        <q-item-section
          v-if="opt.chips?.length"
          side
          class="ec-select__chips"
        >
          <ec-status-chip
            v-for="chip in opt.chips"
            :key="chip.label"
            v-bind="chip"
          />
        </q-item-section>
      </q-item>
    </template>
    <template #no-option>
      <q-item v-if="!canAdd">
        <q-item-section
          class="ec-select__none"
          role="alert"
        >
          {{ emptyLabel }}
        </q-item-section>
      </q-item>
      <div
        v-else
        role="status"
      >
        <q-item
          clickable
          class="ec-select__new"
          @click="add(typed)"
        >
          <q-item-section>{{ newLabel(typed) }}</q-item-section>
        </q-item>
      </div>
    </template>
    <template
      v-if="canAdd"
      #after-options
    >
      <div role="status">
        <q-item
          clickable
          class="ec-select__new"
          @click="add(typed)"
        >
          <q-item-section>{{ newLabel(typed) }}</q-item-section>
        </q-item>
      </div>
    </template>
    <template
      v-for="name in passed"
      :key="name"
      #[name]
    >
      <slot :name="name" />
    </template>
  </q-select>
</template>

<script setup>
// Choose from a list by typing a part of the name. With `newLabel` the list also offers what was typed, if it
// is not there yet: with `allowNew` that text becomes the value, and without it the app gets `create`, to make a
// new customer or venue and then select it. All other q-select props pass through.
import { computed, ref, useAttrs, useSlots, watch } from 'vue'
import { QChip, QIcon, QItem, QItemLabel, QItemSection, QSelect } from 'quasar'
import EcStatusChip from './EcStatusChip.vue'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  // The value of the chosen option, or a list of them with `multiple`
  modelValue: { type: [String, Number, Boolean, Array], default: null },
  // Texts, or { label, value, caption, icon, chips, disable }. The caption is searched too, and can have more than one
  // line (\n). `chips` are status labels at the end of the row: [{ label, tone, icon }], as for EcStatusChip.
  options: { type: Array, default: () => [] },
  multiple: Boolean,
  // What the list says when nothing fits
  emptyLabel: { type: String, required: true },
  // (text) => 'Create "text"'
  newLabel: { type: Function, default: undefined },
  allowNew: Boolean,
  // The app searches: listen for `search`, and give new `options`. The first ones must have the chosen value.
  remote: Boolean,
  loading: Boolean,
})
const emit = defineEmits(['update:modelValue', 'create', 'search'])

const slots = useSlots()
const attrs = useAttrs()
const still = computed(() => ['readonly', 'disable'].some((name) => attrs[name] === '' || attrs[name]))
const passed = ['prepend', 'append', 'before', 'after'].filter((name) => slots[name])

const field = ref(null)
const typed = ref('')
// Upper case and accents make no difference: "malmo" finds "Malmö".
const plain = (text) => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()
const asOption = (option) => (option !== null && typeof option === 'object' ? option : { label: String(option), value: option })

const all = computed(() => props.options.map(asOption))
// q-select gets whole options. With only a value it would lose the name when the search hides that option.
// An app that searches (`remote`) can leave the chosen one out of the next list, so its name is remembered.
const seen = new Map()
watch(all, (options) => options.forEach((option) => seen.set(option.value, option)), { immediate: true, flush: 'sync' })
const known = (value) => all.value.find((option) => option.value === value) ?? seen.get(value) ?? asOption(value)
const chosen = computed(() => {
  if (props.multiple) return (props.modelValue ?? []).map(known)
  return props.modelValue === null || props.modelValue === undefined || props.modelValue === '' ? null : known(props.modelValue)
})
const shown = computed(() => {
  if (props.remote || !typed.value) return all.value
  const words = plain(typed.value).split(/\s+/)
  return all.value.filter((option) => {
    const text = plain(`${option.label} ${option.caption ?? ''}`)
    return words.every((word) => text.includes(word))
  })
})
const canAdd = computed(() => {
  const names = [...all.value, ...(props.allowNew ? [chosen.value ?? []].flat() : [])]
  return Boolean(props.newLabel && typed.value) && !names.some((option) => same(option.label, typed.value))
})

function pick(options) {
  emit('update:modelValue', props.multiple ? (options ?? []).map((option) => option.value) : options?.value ?? null)
}
function filter(text, update) {
  update(() => {
    typed.value = text.trim()
    if (props.remote) emit('search', typed.value)
  })
}

// Enter, when no option is marked. A marked one is chosen by Quasar. Tab only leaves the field. q-select
// can tell about one key press twice, from the input and from around it.
function enter(event) {
  if (event.defaultPrevented || !props.newLabel || !event.target.value.trim() || field.value.getOptionIndex() !== -1) return
  event.preventDefault()
  typed.value = event.target.value.trim()
  if (canAdd.value) return add(typed.value)
  pickSame()
  close()
}
// The text is already in the list, perhaps with other capitals.
function pickSame() {
  const option = all.value.find((one) => same(one.label, typed.value))
  if (option && !option.disable) choose(option.value)
}
function choose(value) {
  if (!props.multiple) emit('update:modelValue', value)
  else if (!(props.modelValue ?? []).includes(value)) emit('update:modelValue', [...(props.modelValue ?? []), value])
}
function add(text) {
  if (props.allowNew) choose(text)
  else emit('create', text)
  close()
}
function close() {
  typed.value = ''
  field.value.updateInputValue('', true)
  field.value.hidePopup()
}
</script>
