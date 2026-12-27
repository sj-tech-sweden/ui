<template>
  <div class="ec-label-editor__form">
    <h3 class="ec-label-editor__heading">
      {{ labels.kinds[element.kind] }}
    </h3>

    <q-input
      v-if="'text' in element"
      ref="textField"
      :model-value="text"
      dense
      outlined
      hide-bottom-space
      :type="element.kind === 'text' ? 'textarea' : 'text'"
      autogrow
      autocomplete="off"
      :label="labels.shows"
      :error="Boolean(unknown)"
      :error-message="unknown ? `${labels.unknownField}: ${unknown}` : undefined"
      @update:model-value="type"
    >
      <template #append>
        <q-btn
          flat
          round
          dense
          icon="add"
          :aria-label="labels.insertField"
        >
          <q-tooltip>{{ labels.insertField }}</q-tooltip>
          <q-menu ref="menu">
            <ec-label-fields
              class="ec-label-editor__menu"
              :fields="fields"
              :value="value"
              :labels="labels"
              @pick="insert"
            />
          </q-menu>
        </q-btn>
      </template>
    </q-input>

    <template v-if="element.kind === 'text'">
      <div class="ec-label-editor__fields">
        <ec-number-field
          :model-value="element.size"
          :label="labels.size"
          :labels="labels.number"
          suffix="mm"
          :min="1"
          :max="100"
          :step="0.5"
          :decimals="2"
          @update:model-value="(size) => emit('change', { size })"
        />
        <ec-number-field
          :model-value="element.lines"
          :label="labels.lines"
          :labels="labels.number"
          integer
          :min="1"
          :max="9"
          @update:model-value="(lines) => emit('change', { lines })"
        />
      </div>
      <div
        class="ec-label-editor__buttons"
        role="group"
        :aria-label="labels.look"
      >
        <q-btn
          v-for="{ name, icon, on, patch } in looks"
          :key="name"
          flat
          dense
          :icon="icon"
          :aria-label="labels[name]"
          :aria-pressed="on ? 'true' : 'false'"
          @click="emit('change', patch)"
        >
          <q-tooltip>{{ labels[name] }}</q-tooltip>
        </q-btn>
      </div>
      <q-toggle
        :model-value="element.fit"
        :label="labels.fit"
        @update:model-value="(fit) => emit('change', { fit })"
      />
    </template>

    <q-select
      v-if="'source' in element"
      :model-value="element.source"
      :options="element.kind === 'logo' ? logos : repeats"
      option-value="key"
      emit-value
      map-options
      dense
      outlined
      hide-bottom-space
      :label="element.kind === 'logo' ? labels.whichLogo : labels.oneForEach"
      @update:model-value="(source) => emit('change', { source })"
    />

    <template v-if="element.kind === 'picture'">
      <q-btn
        outline
        color="primary"
        icon="image"
        :label="labels.otherPicture"
        @click="emit('picture')"
      />
      <q-toggle
        :model-value="element.photo"
        :label="labels.photo"
        @update:model-value="(photo) => emit('change', { photo })"
      />
    </template>

    <template v-if="element.kind === 'box'">
      <q-toggle
        :model-value="element.fill"
        :label="labels.fill"
        @update:model-value="(fill) => emit('change', { fill })"
      />
      <div class="ec-label-editor__fields">
        <ec-number-field
          v-if="!element.fill"
          :model-value="element.stroke"
          :label="labels.stroke"
          :labels="labels.number"
          suffix="mm"
          :min="0.1"
          :max="20"
          :step="0.1"
          :decimals="2"
          @update:model-value="(stroke) => emit('change', { stroke })"
        />
        <ec-number-field
          :model-value="element.radius"
          :label="labels.radius"
          :labels="labels.number"
          suffix="mm"
          :min="0"
          :max="100"
          :step="0.5"
          :decimals="2"
          @update:model-value="(radius) => emit('change', { radius })"
        />
      </div>
    </template>

    <template v-if="element.kind === 'repeat'">
      <q-select
        :model-value="element.direction"
        :options="[{ value: 'right', label: labels.toTheRight }, { value: 'down', label: labels.downwards }]"
        emit-value
        map-options
        dense
        outlined
        hide-bottom-space
        :label="labels.direction"
        @update:model-value="(direction) => emit('change', { direction })"
      />
      <q-toggle
        :model-value="element.line"
        :label="labels.lineBetween"
        @update:model-value="(line) => emit('change', { line })"
      />
      <q-toggle
        v-if="labels.onlyUsed"
        :model-value="element.onlyUsed"
        :label="labels.onlyUsed"
        @update:model-value="(onlyUsed) => emit('change', { onlyUsed })"
      />
    </template>

    <h3 class="ec-label-editor__heading">
      {{ labels.place }}
    </h3>
    <div class="ec-label-editor__fields">
      <ec-number-field
        v-for="{ key, label, min } in places"
        :key="key"
        :model-value="element[key]"
        :label="label"
        :labels="labels.number"
        suffix="mm"
        :min="min"
        :max="1000"
        :step="0.5"
        :decimals="2"
        @update:model-value="(value) => emit('change', { [key]: value })"
      />
    </div>
    <div class="ec-label-editor__actions">
      <q-btn
        v-for="{ name, icon, color } in actions"
        :key="name"
        outline
        dense
        padding="xs sm"
        :color="color"
        :icon="icon"
        :label="labels[name]"
        @click="emit(name)"
      />
    </div>
  </div>
</template>

<script setup>
// The settings of what is chosen in an EcLabelEditor. Not for use on its own.
import { computed, nextTick, ref, watch } from 'vue'
import { QBtn, QInput, QMenu, QSelect, QToggle, QTooltip } from 'quasar'
import { fieldsIn } from '@sj-tech-sweden/label-printing'
import EcLabelFields from './EcLabelFields.vue'
import EcNumberField from './EcNumberField.vue'
import { withKeys, withNames } from './labelDesign.js'

const props = defineProps({
  element: { type: Object, required: true },
  // The fields that it can show
  fields: { type: Array, required: true },
  // Gives what a field shows
  value: { type: Function, required: true },
  logos: { type: Array, required: true },
  repeats: { type: Array, required: true },
  labels: { type: Object, required: true },
})
// `typing` is a change that belongs to the one before it, for undo.
const emit = defineEmits(['change', 'typing', 'picture', 'turn', 'copy', 'remove'])

// The text is kept as it was typed, also while a name is half written.
const textField = ref(null)
const menu = ref(null)
const text = ref(withNames(props.element.text, props.fields))
watch(() => [props.element.id, props.element.text], () => {
  if (withKeys(text.value, props.fields) !== props.element.text) text.value = withNames(props.element.text, props.fields)
})
const unknown = computed(() => fieldsIn(withKeys(text.value, props.fields)).find((key) => !props.fields.some((field) => field.key === key)))

function type(value) {
  // Only a text has more than one line
  text.value = props.element.kind === 'text' ? String(value ?? '') : String(value ?? '').replace(/\n/g, ' ')
  emit('typing', { text: withKeys(text.value, props.fields) })
}
async function insert(field) {
  menu.value.hide()
  const input = textField.value.nativeEl
  const at = input?.selectionStart ?? text.value.length
  const added = withNames(`{${field.key}}`, props.fields)
  type(text.value.slice(0, at) + added + text.value.slice(input?.selectionEnd ?? at))
  await nextTick()
  input?.setSelectionRange?.(at + added.length, at + added.length)
}

const looks = computed(() => [
  { name: 'bold', icon: 'format_bold', on: props.element.bold, patch: { bold: !props.element.bold } },
  ...['left', 'center', 'right'].map((align) => ({ name: align, icon: `format_align_${align}`, on: props.element.align === align, patch: { align } })),
  ...['top', 'middle', 'bottom'].map((valign) => ({ name: valign, icon: `vertical_align_${valign === 'middle' ? 'center' : valign}`, on: props.element.valign === valign, patch: { valign } })),
  { name: 'invert', icon: 'invert_colors', on: props.element.invert, patch: { invert: !props.element.invert } },
])
const places = computed(() => {
  const least = props.element.kind === 'line' ? 0.1 : 1
  const spacing = props.element.kind === 'repeat' && (props.element.direction === 'down' ? 'h' : 'w')
  return [
    { key: 'x', label: props.labels.fromLeft, min: 0 },
    { key: 'y', label: props.labels.fromTop, min: 0 },
    { key: 'w', label: spacing === 'w' ? props.labels.spacing : props.labels.width, min: least },
    { key: 'h', label: spacing === 'h' ? props.labels.spacing : props.labels.height, min: least },
  ]
})
const actions = computed(() => [
  { name: 'turn', icon: 'rotate_right', color: 'primary' },
  { name: 'copy', icon: 'content_copy', color: 'primary' },
  { name: 'remove', icon: 'delete', color: 'negative' },
].filter(({ name }) => name !== 'turn' || props.element.kind !== 'repeat'))
</script>
