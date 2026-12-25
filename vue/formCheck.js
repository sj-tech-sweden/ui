import { useFormChild } from 'quasar'
import { getCurrentInstance } from 'vue'

/**
 * Lets a q-form around a field know what the field itself finds wrong. Without it the form would save the
 * value from before the mistake. Call it in `setup`.
 * - `check`: looks at what is typed, shows a message when it is wrong, and gives true when it is right
 * - `reset`: takes the message away, together with the text that it is about
 * - `field`: a ref to the q-input, which gets the focus when the form stops
 */
export function useFormCheck({ check, reset, field }) {
  getCurrentInstance().proxy.focus = () => field.value?.focus()
  useFormChild({ validate: check, resetValidation: reset })
}
