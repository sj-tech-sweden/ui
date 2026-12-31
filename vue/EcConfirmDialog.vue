<template>
  <q-dialog
    ref="dialogRef"
    :persistent="busy"
    :aria-label="title"
    :aria-describedby="message ? messageId : undefined"
    @hide="onDialogHide"
  >
    <q-card class="ec-dialog ec-dialog--sm">
      <div class="ec-dialog__content">
        <div class="ec-dialog__head">
          <h2 class="ec-dialog__title">
            {{ title }}
          </h2>
        </div>
        <div
          :id="messageId"
          class="ec-dialog__body ec-dialog__message"
        >
          {{ message }}
        </div>
        <div class="ec-dialog__actions">
          <q-btn
            v-if="cancelLabel"
            flat
            :autofocus="danger"
            :label="cancelLabel"
            :disable="busy"
            @click="onDialogCancel"
          />
          <q-btn
            unelevated
            :autofocus="!danger || !cancelLabel"
            :color="danger ? 'negative' : 'primary'"
            :label="okLabel"
            :loading="busy"
            @click="confirm"
          />
        </div>
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
// Asks before something is done. Open it from code, with Quasar's Dialog plugin:
//   $q.dialog({ component: EcConfirmDialog, componentProps: { title, message, okLabel, cancelLabel } }).onOk(…)
import { ref, useId } from 'vue'
import { QBtn, QCard, QDialog, useDialogPluginComponent } from 'quasar'

const props = defineProps({
  title: { type: String, required: true },
  message: { type: String, default: '' },
  okLabel: { type: String, required: true },
  // Without it there is only one button, for something to know rather than to choose
  cancelLabel: { type: String, default: '' },
  // For something that can't be undone: a red button, and Enter cancels
  danger: Boolean,
  // Optional work to do before the dialog closes. If it fails the dialog stays open, and the error goes on
  // to the app.
  action: { type: Function, default: undefined },
})
defineEmits([...useDialogPluginComponent.emits])
const { dialogRef, onDialogHide, onDialogOK, onDialogCancel } = useDialogPluginComponent()

const busy = ref(false)
const messageId = `ec-message-${useId()}` // read out together with the title

async function confirm() {
  if (busy.value) return
  busy.value = true
  try {
    onDialogOK(await props.action?.())
  } finally {
    busy.value = false
  }
}
</script>
