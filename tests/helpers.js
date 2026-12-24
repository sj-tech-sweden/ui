import { mount } from '@vue/test-utils'
import { Quasar } from 'quasar'
import { afterEach } from 'vitest'
import { h, nextTick, ref } from 'vue'

afterEach(() => { document.body.innerHTML = '' })

/** Mounts a component with a value that follows v-model, as it does in an app. */
export function field(component, initial, props = {}) {
  const value = ref(initial)
  const sent = []
  const page = mount(
    { render: () => h(component, { ...props, modelValue: value.value, 'onUpdate:modelValue': (next) => { sent.push(next); value.value = next } }) },
    { global: { plugins: [[Quasar, {}]] }, attachTo: document.body },
  )
  const input = page.get('input')
  return {
    page,
    value,
    sent,
    input,
    // setValue would also send `change`, which means that the field is left.
    type: (text) => {
      input.element.value = text
      return input.trigger('input')
    },
    // A browser tells about the change first. Quasar tells about the blur a moment later.
    leave: async () => {
      input.element.focus()
      input.element.dispatchEvent(new Event('change', { bubbles: true }))
      input.element.blur()
      await new Promise((done) => setTimeout(done, 20))
      await nextTick()
    },
  }
}
