import { useFormChild } from 'quasar'
import { getCurrentInstance, inject, onBeforeUnmount, provide } from 'vue'

const dialogFields = Symbol('fields in an EcDialog')

/**
 * For a dialog: collects the fields in it. Gives a function that lets every field look at what is typed. When
 * one is wrong it shows its message, the first one gets the focus, and the answer is false.
 */
export function useFieldsInDialog() {
  const fields = new Set()
  provide(dialogFields, fields)
  return () => {
    const wrong = [...fields].filter(({ check }) => !check())
    wrong[0]?.focus()
    return !wrong.length
  }
}

/**
 * Lets a q-form around a field know what the field itself finds wrong. Without it the form would save the
 * value from before the mistake. An EcDialog that is not a form gets to know it too. Call it in `setup`.
 * - `check`: looks at what is typed, shows a message when it is wrong, and gives true when it is right
 * - `reset`: takes the message away, together with the text that it is about
 * - `field`: a ref to the q-input, which gets the focus when the form stops
 */
export function useFormCheck({ check, reset, field }) {
  const focus = () => field.value?.focus()
  getCurrentInstance().proxy.focus = focus
  useFormChild({ validate: check, resetValidation: reset })

  const fields = inject(dialogFields, null)
  const own = { check, focus }
  fields?.add(own)
  onBeforeUnmount(() => fields?.delete(own))
}
