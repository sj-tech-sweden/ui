<template>
  <div
    class="ec-label-preview"
    role="img"
    :aria-label="label"
    v-html="image"
  />
</template>

<script setup>
// A label as it is printed, as large as there is room for. label-printing escapes every value in the image.
import { computed } from 'vue'
import { convertDesign, labelPages, pageSvg } from '@sj-tech-sweden/label-printing'

const props = defineProps({
  // A design of @sj-tech-sweden/label-printing
  design: { type: Object, required: true },
  // What the label is for, and `content` as for printDesign
  item: { type: null, default: null },
  content: { type: Object, required: true },
  // What it shows, for someone who can't see it
  label: { type: String, required: true },
})

const image = computed(() => {
  const [page] = labelPages(convertDesign(props.design), props.item, props.content)
  return pageSvg(page, { width: '100%', height: '100%', skipBad: true, asPrinted: true })
})
</script>
