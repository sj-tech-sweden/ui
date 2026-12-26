<template>
  <q-dialog
    :model-value="modelValue"
    :aria-label="title"
    @update:model-value="(open) => emit('update:modelValue', open)"
  >
    <q-card
      class="ec-dialog"
      :class="[`ec-dialog--${size}`, { 'ec-dialog--fill': fill }]"
    >
      <component
        :is="form ? QForm : 'div'"
        class="ec-dialog__content"
        v-on="form ? { submit: () => emit('submit') } : {}"
        @keyup.enter.capture="stopWhenWrong"
      >
        <div class="ec-dialog__head">
          <slot name="before" />
          <q-icon
            v-if="icon"
            :name="icon"
            size="24px"
            class="ec-dialog__icon"
          />
          <div class="ec-dialog__text">
            <h2 class="ec-dialog__title">
              {{ title }}
            </h2>
            <div
              v-if="subtitle"
              class="ec-dialog__subtitle"
            >
              {{ subtitle }}
            </div>
          </div>
          <slot name="title" />
          <q-btn
            v-if="closeLabel"
            v-close-popup
            flat
            dense
            round
            icon="close"
            class="ec-dialog__close"
            :aria-label="closeLabel"
          />
        </div>
        <div class="ec-dialog__body">
          <slot />
        </div>
        <div
          v-if="$slots.actions"
          class="ec-dialog__actions"
          @click.capture="(event) => event.target.closest(mainButton) && stopWhenWrong(event)"
        >
          <slot name="actions" />
        </div>
      </component>
    </q-card>
  </q-dialog>
</template>

<script setup>
// A dialog with a title, content that scrolls, and buttons that stay in view. A picture before the title
// goes in the slot `before`. All other q-dialog props,
// such as `persistent`, pass through.
// The filled button in `actions`, and Enter, do nothing while a number, date, time or colour field in the dialog is wrong.
import { ClosePopup as vClosePopup, QBtn, QCard, QDialog, QForm, QIcon } from 'quasar'
import { useFieldsInDialog } from './formCheck.js'

const props = defineProps({
  modelValue: Boolean,
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  icon: { type: String, default: '' },
  // Shows a close button at the top
  closeLabel: { type: String, default: '' },
  // How wide it is: 'sm' (420 px), 'md' (560), 'lg' (760), 'xl' (1100) or 'full', the
  // width of the screen. Never wider than the screen.
  size: { type: String, default: 'md', validator: (size) => ['sm', 'md', 'lg', 'xl', 'full'].includes(size) },
  // As high as the screen, with content that scrolls by itself, such as a list or a canvas. The content
  // stands in a column, so give the part that takes the space `flex: 1; min-height: 0`.
  fill: Boolean,
  // Makes the dialog a form: a button with type="submit", or Enter, checks the fields and gives `submit`
  form: Boolean,
})
const emit = defineEmits(['update:modelValue', 'submit'])

// The main action. The others, such as Cancel, are flat or outlined, and work with a wrong field too.
const mainButton = '.q-btn:not(.q-btn--flat, .q-btn--outline)'
const fieldsAreRight = useFieldsInDialog()
function stopWhenWrong(event) {
  // A form checks its fields itself
  if (props.form || fieldsAreRight()) return
  event.preventDefault()
  event.stopPropagation()
}
</script>
