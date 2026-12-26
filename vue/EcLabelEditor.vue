<template>
  <div
    class="ec-label-editor"
    :class="{ 'ec-label-editor--view': readonly }"
    @keydown="keys"
  >
    <div class="ec-label-editor__bar">
      <slot name="start" />
      <ec-undo-redo
        v-if="!readonly"
        :can-undo="past.length > 0"
        :can-redo="future.length > 0"
        :labels="{ undo: labels.undo, redo: labels.redo }"
        @undo="undo"
        @redo="redo"
      />
      <q-space />
      <q-btn
        v-if="!readonly && readyMade.length"
        outline
        color="primary"
        icon="dashboard"
        :label="labels.readyMade"
        @click="choosing = true"
      />
      <slot name="actions" />
    </div>

    <div class="ec-label-editor__main">
      <div
        v-if="!readonly"
        class="ec-label-editor__side ec-label-editor__side--add"
      >
        <h3 class="ec-label-editor__heading">
          {{ part ? labels.addToRepeat : labels.add }}
        </h3>
        <div class="ec-label-editor__kinds">
          <q-btn
            v-for="{ kind, icon } in kinds"
            :key="kind"
            outline
            stack
            no-caps
            color="primary"
            :icon="icon"
            :label="labels.kinds[kind]"
            @click="add({ kind })"
          />
        </div>
        <template
          v-for="group in groups"
          :key="group.title"
        >
          <h3 class="ec-label-editor__heading">
            {{ group.title }}
          </h3>
          <ec-label-fields
            :fields="group.fields"
            :value="group.value"
            :labels="labels"
            @pick="(field) => add({ kind: 'text', text: `{${field.key}}` }, group.part)"
          />
        </template>
      </div>

      <div class="ec-label-editor__middle">
        <div
          ref="stage"
          class="ec-label-editor__stage"
          tabindex="0"
          role="group"
          :aria-label="labels.stage"
          @pointerdown="chosen = $event.target.closest('.ec-label-editor__box, .ec-label-editor__handle') ? chosen : null"
        >
          <div class="ec-label-editor__sheet">
            <div class="ec-label-editor__measure">
              <span>{{ measure }}</span>
              <template v-if="pages.length > 1">
                <q-btn
                  flat
                  round
                  dense
                  size="sm"
                  icon="chevron_left"
                  :aria-label="labels.previousLabel"
                  :disable="pageIndex <= 0"
                  @click="shownPage = pageIndex - 1"
                />
                <span>{{ pageIndex + 1 }} / {{ pages.length }}</span>
                <q-btn
                  flat
                  round
                  dense
                  size="sm"
                  icon="chevron_right"
                  :aria-label="labels.nextLabel"
                  :disable="pageIndex >= pages.length - 1"
                  @click="shownPage = pageIndex + 1"
                />
              </template>
            </div>
            <div
              class="ec-label-editor__label"
              :style="{ width: `${page.widthMm * scale}px`, height: `${page.heightMm * scale}px` }"
            >
              <!-- label-printing escapes every value in it. -->
              <div
                class="ec-label-editor__image"
                aria-hidden="true"
                v-html="image"
              />
              <template v-if="!readonly">
                <div
                  v-if="margin.x || margin.y"
                  class="ec-label-editor__margin"
                  :style="{ inset: `${margin.y * scale}px ${margin.x * scale}px` }"
                />
                <div
                  v-for="(at, axis) in guides"
                  :key="axis"
                  class="ec-label-editor__guide"
                  :class="`ec-label-editor__guide--${axis}`"
                  :style="{ [axis === 'x' ? 'left' : 'top']: `${at * scale}px` }"
                />
                <div
                  v-for="box in boxes"
                  :key="box.key"
                  class="ec-label-editor__box"
                  :class="{ 'is-chosen': box.id === chosen && box.first, 'is-same': box.id === chosen && !box.first, 'is-empty': box.empty, 'is-on-top': box.id === chosen && box.first && box.kind !== 'repeat' }"
                  :style="place(box)"
                  :role="box.first ? 'button' : undefined"
                  :tabindex="box.first ? 0 : undefined"
                  :aria-hidden="box.first ? undefined : 'true'"
                  :aria-label="box.first ? box.name : undefined"
                  :aria-pressed="box.first ? (box.id === chosen ? 'true' : 'false') : undefined"
                  @pointerdown="grab($event, box)"
                  @click="chosen = box.id"
                  @focus="chosen = box.id"
                  @keydown.enter.prevent="chosen = box.id"
                >
                  <span
                    v-if="box.empty"
                    class="ec-label-editor__empty"
                  >{{ box.name }}</span>
                </div>
                <template v-if="chosenBox">
                  <div
                    v-for="corner in ['nw', 'ne', 'sw', 'se']"
                    :key="corner"
                    class="ec-label-editor__handle"
                    :class="`ec-label-editor__handle--${corner}`"
                    :style="handle(corner)"
                    @pointerdown="grab($event, chosenBox, corner)"
                  />
                </template>
              </template>
            </div>
          </div>
        </div>
        <div class="ec-label-editor__foot">
          <q-btn
            flat
            round
            dense
            icon="remove"
            :aria-label="labels.zoomOut"
            :disable="zoom <= 0.5"
            @click="zoom = Math.max(0.5, zoom / 1.25)"
          />
          <q-btn
            flat
            dense
            :label="`${Math.round(zoom * 100)}\u00a0%`"
            :title="labels.zoomFit"
            @click="zoom = 1"
          />
          <q-btn
            flat
            round
            dense
            icon="add"
            :aria-label="labels.zoomIn"
            :disable="zoom >= 4"
            @click="zoom = Math.min(4, zoom * 1.25)"
          />
          <template v-if="items.length">
            <q-separator
              vertical
              inset
            />
            <q-btn
              flat
              round
              dense
              icon="chevron_left"
              :aria-label="labels.previousItem"
              :disable="shownItem <= 0"
              @click="shownItem -= 1"
            />
            <span
              class="ec-label-editor__item"
              aria-live="polite"
            >{{ itemName(item) }}</span>
            <q-btn
              flat
              round
              dense
              icon="chevron_right"
              :aria-label="labels.nextItem"
              :disable="shownItem >= items.length - 1"
              @click="shownItem += 1"
            />
          </template>
        </div>
        <div
          v-if="problems.length"
          class="ec-label-editor__problems"
        >
          <button
            v-for="problem in problems"
            :key="`${problem.id} ${problem.code}`"
            type="button"
            @click="look(problem)"
          >
            <q-icon
              name="warning"
              size="xs"
            />
            <span><b>{{ problem.name }}</b> {{ labels.problems[problem.code] }}{{ problem.items.length && items.length > 1 ? ` (${problem.items.length} / ${items.length})` : '' }}</span>
          </button>
        </div>
      </div>

      <div
        v-if="!readonly"
        class="ec-label-editor__side"
      >
        <template v-if="element">
          <ec-label-element
            :key="element.id"
            :element="element"
            :fields="fieldsFor(parent)"
            :value="fieldValue"
            :logos="logos"
            :repeats="repeats"
            :labels="labels"
            @change="(patch) => update(element.id, patch)"
            @typing="(patch) => update(element.id, patch, `text ${element.id}`)"
            @turn="update(element.id, turned(element))"
            @copy="copy"
            @remove="remove"
          />
          <template v-if="part">
            <h3 class="ec-label-editor__heading">
              {{ labels.inRepeat }}
            </h3>
            <div class="ec-label-editor__list">
              <button
                v-for="child in part.elements"
                :key="child.id"
                type="button"
                class="ec-label-editor__field"
                :aria-current="child.id === chosen ? 'true' : undefined"
                @click="chosen = child.id"
              >
                <span>{{ nameOf(child, part) }}</span>
                <span class="ec-label-editor__value">{{ labels.kinds[child.kind] }}</span>
              </button>
              <button
                v-if="parent"
                type="button"
                class="ec-label-editor__field"
                @click="chosen = part.id"
              >
                <span>{{ labels.kinds.repeat }}</span>
                <q-icon name="arrow_upward" />
              </button>
            </div>
          </template>
        </template>
        <div
          v-else
          class="ec-label-editor__form"
        >
          <h3 class="ec-label-editor__heading">
            {{ labels.label }}
          </h3>
          <q-select
            :model-value="sizeKey"
            :options="sizeOptions"
            emit-value
            map-options
            dense
            outlined
            hide-bottom-space
            options-dense
            :label="labels.labelSize"
            @update:model-value="chooseSize"
          >
            <template #option="{ itemProps, opt }">
              <q-item v-bind="itemProps">
                <q-item-section>{{ opt.label }}</q-item-section>
                <q-item-section
                  side
                  class="ec-label-editor__value"
                >
                  {{ opt.caption }}
                </q-item-section>
              </q-item>
            </template>
          </q-select>
          <div class="ec-label-editor__fields">
            <ec-number-field
              v-for="side in ['width', 'height']"
              :key="side"
              :model-value="design[`${side}Mm`]"
              :label="design.grow === side ? labels.atLeast : labels[side]"
              :labels="labels.number"
              suffix="mm"
              :min="5"
              :max="1000"
              :step="1"
              :decimals="1"
              @update:model-value="(value) => resize({ [`${side}Mm`]: value })"
            />
          </div>
          <div class="ec-label-editor__actions">
            <q-btn
              outline
              dense
              padding="xs sm"
              color="primary"
              icon="screen_rotation"
              :label="labels.turnLabel"
              @click="turnLabel"
            />
          </div>
          <q-checkbox
            v-if="design.elements.length"
            v-model="fitting"
            dense
            :label="labels.fitContent"
          />
          <p class="ec-label-editor__help">
            {{ labels.help }}
          </p>
        </div>
      </div>
    </div>

    <ec-dialog
      v-model="choosing"
      :title="labels.readyMade"
      :subtitle="labels.readyMadeHelp"
      :close-label="labels.close"
      size="lg"
    >
      <div class="ec-label-editor__ready-size">
        <q-select
          v-model="readySize"
          :options="readySizes"
          emit-value
          map-options
          dense
          outlined
          hide-bottom-space
          options-dense
          :label="labels.labelSize"
        >
          <template #option="{ itemProps, opt }">
            <q-item v-bind="itemProps">
              <q-item-section>{{ opt.label }}</q-item-section>
              <q-item-section
                side
                class="ec-label-editor__value"
              >
                {{ opt.caption }}
              </q-item-section>
            </q-item>
          </template>
        </q-select>
        <q-btn
          v-if="readySize !== 'own'"
          outline
          color="primary"
          icon="screen_rotation"
          :label="labels.turnLabel"
          @click="readyUpright = !readyUpright"
        />
      </div>
      <template
        v-for="[group, shownIn] in readyShown"
        :key="group"
      >
        <h3
          v-if="group"
          class="ec-label-editor__heading"
        >
          {{ group }}
        </h3>
        <div class="ec-label-editor__ready">
          <button
            v-for="(ready, index) in shownIn"
            :key="index"
            type="button"
            @click="take(ready)"
          >
            <ec-label-preview
              :design="ready.design"
              :item="item"
              :content="content"
              :label="ready.label"
            />
            <b>{{ ready.label }}</b>
            <span
              v-if="ready.caption"
              class="ec-label-editor__value"
            >{{ ready.caption }}</span>
            <span
              v-if="ready.tight"
              class="ec-label-editor__tight"
            >
              <q-icon name="warning" />
              {{ labels.tight }}
            </span>
          </button>
        </div>
      </template>
    </ec-dialog>
  </div>
</template>

<script setup>
// Makes a label: text with fields, codes, logos, lines and a part that is repeated, on a label of any size. It shows the
// label as @sj-tech-sweden/label-printing prints it, which the app must install. The value is a design of that package.
// An older design is made into one in mm when it is opened, and the app gets it with the first change.
// The app has the fields, the texts, the ready-made designs, the saving and the printing.
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, toRaw, watch } from 'vue'
import { QBtn, QCheckbox, QIcon, QItem, QItemSection, QSelect, QSeparator, QSpace } from 'quasar'
import { checkItems, checkLabels, convertDesign, createElement, fitDesign, labelPages, labelRolls, pageSvg, unprintableMm } from '@sj-tech-sweden/label-printing'
import EcDialog from './EcDialog.vue'
import EcLabelElement from './EcLabelElement.vue'
import EcLabelFields from './EcLabelFields.vue'
import EcLabelPreview from './EcLabelPreview.vue'
import EcNumberField from './EcNumberField.vue'
import EcUndoRedo from './EcUndoRedo.vue'
import { find, GRID, mapElements, moved, resized, tidy, turned, withNames } from './labelDesign.js'

const props = defineProps({
  modelValue: { type: Object, required: true },
  // [{ key, label, group, code }]: what a text can show. Those with the same `group`, such as the product of a device, are
  // behind that name. `code` is for the one to put in a new barcode or QR code.
  fields: { type: Array, required: true },
  // The heading above them, such as "Fields of a device"
  fieldsTitle: { type: String, required: true },
  // [{ key, label, fields, fieldsTitle }]: what a part can be repeated for, and the fields of each. None: no repeated parts.
  repeats: { type: Array, default: () => [] },
  // [{ key, label }]. None: no logos.
  logos: { type: Array, default: () => [] },
  // What the label can be tried with. Give at least an example.
  items: { type: Array, required: true },
  itemName: { type: Function, default: (item) => String(item?.name ?? '') },
  // { value, logo, items }, as for printDesign
  content: { type: Object, required: true },
  // [{ widthMm, heightMm, name }] with a heightMm of 0 for a continuous roll
  sizes: { type: Array, default: () => labelRolls() },
  // [{ label, caption, group, design }]: those with the same `group` are shown under it, such as the ones that users saved.
  readyMade: { type: Array, default: () => [] },
  // Only look, zoom and step through the items
  readonly: Boolean,
  // See the README
  labels: { type: Object, required: true },
})
const emit = defineEmits(['update:modelValue'])

// ── The design and its history ──
const design = shallowRef(convertDesign(props.modelValue))
const past = shallowRef([])
const future = shallowRef([])
const chosen = ref(null)
let sent = null
// What is being typed is one step to undo.
let typing = ''

watch(() => props.modelValue, (value) => {
  if (toRaw(value) === sent || JSON.stringify(value) === JSON.stringify(sent)) return
  design.value = convertDesign(value)
  past.value = []
  future.value = []
  chosen.value = null
  typing = ''
})
watch(chosen, () => { typing = '' })

function send(next) {
  design.value = next
  sent = next
  emit('update:modelValue', next)
}
function change(next, key = '') {
  if (!key || key !== typing) past.value = [...past.value.slice(-99), design.value]
  typing = key
  future.value = []
  send(next)
}
function step(from, to) {
  if (!from.value.length) return
  to.value = [...to.value, design.value]
  const next = from.value.at(-1)
  from.value = from.value.slice(0, -1)
  typing = ''
  send(next)
  if (!element.value) chosen.value = null
}
const undo = () => step(past, future)
const redo = () => step(future, past)

const update = (id, patch, key) => change(patched(design.value, id, patch), key)
const patched = (from, id, patch) => mapElements(from, (each) => (each.id === id ? { ...each, ...patch } : each))

// ── What is chosen ──
const element = computed(() => find(design.value, chosen.value).element)
const parent = computed(() => find(design.value, chosen.value).parent)
// The repeated part that is chosen, or that holds what is chosen
const part = computed(() => parent.value ?? (element.value?.kind === 'repeat' ? element.value : null))

const repeatOf = (repeat) => props.repeats.find((each) => each.key === repeat?.source)
// A repeated part can also show what belongs to the whole label.
const fieldsFor = (repeat) => {
  const own = repeatOf(repeat)?.fields ?? []
  return [...own, ...props.fields.filter((field) => !own.some((each) => each.key === field.key))]
}
const nameOf = (each, repeat) => {
  if ('text' in each && each.text) return withNames(each.text, fieldsFor(repeat))
  if (each.kind === 'logo') return props.logos.find((logo) => logo.key === each.source)?.label ?? props.labels.kinds.logo
  if (each.kind === 'repeat') return repeatOf(each)?.label ? `${props.labels.kinds.repeat}: ${repeatOf(each).label}` : props.labels.kinds.repeat
  return props.labels.kinds[each.kind]
}

// ── What is shown ──
const shownItem = ref(0)
watch(() => props.items.length, (count) => { shownItem.value = Math.min(shownItem.value, Math.max(0, count - 1)) })
const item = computed(() => props.items[shownItem.value] ?? null)
// While something is dragged, only the picture follows.
const drag = shallowRef(null)
const shown = computed(() => (drag.value ? patched(design.value, drag.value.id, drag.value.patch) : design.value))
const pages = computed(() => labelPages(shown.value, item.value, props.content))
// What doesn't fit goes on more labels. They can be looked at, and what is on them is changed on the first.
const shownPage = ref(0)
const pageIndex = computed(() => Math.min(shownPage.value, pages.value.length - 1))
const page = computed(() => pages.value[pageIndex.value])
watch([item, chosen], () => { shownPage.value = 0 })
const image = computed(() => pageSvg(page.value, { width: '100%', height: '100%', skipBad: true }))
const margin = computed(() => unprintableMm(shown.value))
const mm = (value) => `${tidy(value)}`
const measure = computed(() => {
  const { grow } = shown.value
  const size = `${mm(page.value.widthMm)} × ${mm(page.value.heightMm)} mm`
  return [grow && props.labels.anyLength, size, pages.value.length > 1 && props.labels.severalLabels(pages.value.length)].filter(Boolean).join(' · ')
})
// The label that is shown is checked at once. All the others take longer, so they wait until nothing changes for a moment.
const others = shallowRef([])
let checking = null
watch([design, () => props.items], () => {
  clearTimeout(checking)
  checking = setTimeout(() => { others.value = checkItems(design.value, props.items, props.content) }, 300)
}, { immediate: true })
onBeforeUnmount(() => clearTimeout(checking))
const problems = computed(() => {
  const same = (one) => (other) => one.id === other.id && one.code === other.code
  const here = checkLabels(pages.value, margin.value)
  return [
    ...here.map((problem) => ({ ...problem, items: others.value.find(same(problem))?.items ?? [] })),
    ...others.value.filter((problem) => !problem.items.includes(shownItem.value) && !here.some(same(problem))),
  ].flatMap((problem) => {
    const { element: each, parent: inside } = find(shown.value, problem.id)
    return each ? [{ ...problem, name: nameOf(each, inside) }] : []
  })
})
/** Goes to what a problem is about, on a label that has it. */
function look({ id, items: at }) {
  chosen.value = id
  if (at.length && !at.includes(shownItem.value)) [shownItem.value] = at
}

const itemsOf = (repeat) => props.content.items?.(repeat, item.value) ?? []
const boxes = computed(() => (pageIndex.value ? [] : shown.value.elements).flatMap((each) => {
  const drawn = page.value.parts.filter((one) => one.id === each.id)
  // What comes after a repeated part on a label that grows is moved.
  const at = each.kind !== 'repeat' && drawn.length ? drawn[0] : each
  const box = boxOf(each, at.x, at.y, null, !drawn.length)
  if (each.kind !== 'repeat') return [box]
  const down = each.direction === 'down'
  const [axis, side, all] = down ? ['y', 'h', 'heightMm'] : ['x', 'w', 'widthMm']
  const fits = Math.floor((page.value[all] - each[axis]) / each[side] + 0.001)
  const count = Math.max(1, Math.min(itemsOf(each).length, fits))
  const inside = Array.from({ length: count }, (_, index) => {
    const from = { x: each.x, y: each.y }
    from[axis] += index * each[side]
    const has = (child) => page.value.parts.some((one) => one.id === child.id && one.index === index)
    return [
      ...(index ? [{ ...boxOf(each, from.x, from.y), key: `${each.id} ${index}`, first: false }] : []),
      ...each.elements.map((child) => ({ ...boxOf(child, from.x + child.x, from.y + child.y, each, index === 0 && !has(child)), key: `${child.id} ${index}`, first: index === 0 })),
    ]
  })
  return [{ ...box, empty: !each.elements.length }, ...inside.flat()]
}))
const boxOf = (each, x, y, repeat, empty = false) => ({ key: each.id, id: each.id, kind: each.kind, x, y, w: each.w, h: each.h, name: nameOf(each, repeat), first: true, empty })
const chosenBox = computed(() => boxes.value.find((box) => box.id === chosen.value && box.first))

// ── Its size on the screen ──
const stage = ref(null)
const room = ref({ width: 600, height: 400 })
const zoom = ref(1)
let observer
onMounted(() => {
  if (typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(([{ contentRect: { width, height } }]) => { if (width && height) room.value = { width, height } })
  observer.observe(stage.value)
})
onBeforeUnmount(() => observer?.disconnect())
// A long label is not made so small that it can't be read: it is scrolled instead. Dragging doesn't change the scale.
const fullSize = computed(() => {
  const [page] = labelPages(design.value, item.value, props.content)
  const [width, height] = [(room.value.width - 48) / page.widthMm, (room.value.height - 72) / page.heightMm]
  const { grow } = design.value
  const across = grow === 'width' ? height : grow === 'height' ? width : 0
  return Math.max(1, Math.min(14, Math.max(Math.min(width, height), Math.min(across, 6))))
})
const scale = computed(() => fullSize.value * zoom.value)

// Something small gets a larger box to press on.
const place = ({ x, y, w, h }) => {
  const least = (length) => Math.max(0, 10 - length * scale.value) / 2
  const [more, higher] = [least(w), least(h)]
  return { left: `${x * scale.value - more}px`, top: `${y * scale.value - higher}px`, width: `${w * scale.value + 2 * more}px`, height: `${h * scale.value + 2 * higher}px` }
}
const handle = (corner) => {
  const { x, y, w, h } = chosenBox.value
  return { left: `${(corner.includes('w') ? x : x + w) * scale.value}px`, top: `${(corner.includes('n') ? y : y + h) * scale.value}px` }
}

// ── Moving and resizing ──
const guides = computed(() => drag.value?.guides ?? {})
const roomFor = (repeat) => ({
  w: repeat ? repeat.w : design.value.grow === 'width' ? Infinity : design.value.widthMm,
  h: repeat ? repeat.h : design.value.grow === 'height' ? Infinity : design.value.heightMm,
})

/** The edges and middles of everything else, to line up with. A side that is pulled only lines up with edges. */
function targetsFor({ element: each, parent: repeat }, middles) {
  const space = roomFor(repeat)
  const edge = repeat ? { x: 0, y: 0 } : margin.value
  const targets = { x: [edge.x], y: [edge.y] }
  if (Number.isFinite(space.w)) targets.x.push(space.w / 2, space.w - edge.x)
  if (Number.isFinite(space.h)) targets.y.push(space.h / 2, space.h - edge.y)
  for (const other of (repeat ?? design.value).elements) {
    if (other.id === each.id) continue
    targets.x.push(other.x, other.x + other.w)
    targets.y.push(other.y, other.y + other.h)
    if (!middles) continue
    targets.x.push(other.x + other.w / 2)
    targets.y.push(other.y + other.h / 2)
  }
  return targets
}

let release = null
function grab(event, box, corner = '') {
  if (event.button || release) return
  // A finger on something that isn't chosen may be about to scroll.
  if (event.pointerType === 'touch' && !corner && chosen.value !== box.id) return
  event.preventDefault()
  chosen.value = box.id
  if (!corner) event.currentTarget.focus({ preventScroll: true })
  const found = find(design.value, box.id)
  const from = found.element
  const offset = { x: box.x - from.x, y: box.y - from.y }
  const targets = targetsFor(found, !corner)
  const start = { x: event.clientX, y: event.clientY, scale: scale.value }
  let started = false
  const follow = ({ guides: near, ...patch }) => {
    drag.value = { id: from.id, patch, guides: Object.fromEntries(Object.entries(near).map(([axis, at]) => [axis, at + offset[axis]])) }
  }

  const move = (now) => {
    if (now.pointerId !== event.pointerId) return
    const [dx, dy] = [now.clientX - start.x, now.clientY - start.y]
    if (!started && Math.hypot(dx, dy) < 3) return
    started = true
    const by = [dx / start.scale, dy / start.scale]
    const space = roomFor(found.parent)
    const reach = now.altKey ? 0 : 5 / start.scale
    if (corner) {
      const options = { room: space, targets, reach, square: from.kind === 'qrcode', least: from.kind === 'line' ? 0.3 : 1 }
      follow(resized(from, corner, ...by, options))
    } else follow(moved(from, ...by, { room: space, targets, reach }))
  }
  const done = (now) => {
    if (now.pointerId !== undefined && now.pointerId !== event.pointerId) return
    release()
    const last = drag.value
    drag.value = null
    if (last && now.type === 'pointerup' && Object.keys(last.patch).some((key) => last.patch[key] !== from[key])) update(last.id, last.patch)
  }
  const listeners = { pointermove: move, pointerup: done, pointercancel: done }
  for (const [name, listener] of Object.entries(listeners)) window.addEventListener(name, listener)
  release = () => {
    for (const [name, listener] of Object.entries(listeners)) window.removeEventListener(name, listener)
    release = null
  }
}
onBeforeUnmount(() => release?.())

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
function keys(event) {
  if (props.readonly || event.defaultPrevented || event.target.closest('input, textarea, [role="combobox"], .q-dialog')) return
  const command = event.ctrlKey || event.metaKey
  const key = event.key.toLowerCase()
  const onStage = stage.value.contains(event.target)
  if (command && key === 'z') event.shiftKey ? redo() : undo()
  else if (command && key === 'y') redo()
  else if (!element.value || !onStage) return
  else if (command && key === 'd') copy()
  else if (!command && ['delete', 'backspace'].includes(key)) remove()
  else if (key === 'escape') chosen.value = null
  else if (!command && ARROWS[event.key]) {
    const by = event.shiftKey ? 5 : GRID
    const space = roomFor(parent.value)
    const [dx, dy] = ARROWS[event.key]
    const { x, y, w, h, id } = element.value
    const at = (from, way, most) => (way ? tidy(Math.min(Math.max(0, from + way * by), Math.max(0, most))) : from)
    update(id, { x: at(x, dx, space.w - w), y: at(y, dy, space.h - h) }, `arrows ${id}`)
  } else return
  event.preventDefault()
}

// ── Adding and removing ──
const kinds = computed(() => [
  { kind: 'text', icon: 'title' },
  { kind: 'qrcode', icon: 'qr_code_2' },
  { kind: 'barcode', icon: 'view_week' },
  { kind: 'logo', icon: 'image', on: props.logos.length },
  { kind: 'line', icon: 'horizontal_rule' },
  { kind: 'repeat', icon: 'view_column', on: props.repeats.length && !part.value },
].filter(({ on = true }) => on))

const groups = computed(() => {
  const value = (field, of, whole) => String(props.content.value({ kind: 'text', source: field.key }, of, whole) ?? '')
  const all = []
  const repeat = repeatOf(part.value)
  if (repeat) {
    const [first] = itemsOf(part.value)
    all.push({ title: repeat.fieldsTitle ?? repeat.label, fields: repeat.fields, part: part.value, value: (field) => (first === undefined ? '' : value(field, first, item.value)) })
  }
  all.push({ title: props.fieldsTitle, fields: props.fields, part: null, value: (field) => value(field, item.value) })
  return all
})

/** What a field shows, where the chosen element is */
const fieldValue = (field) => groups.value.find(({ fields }) => fields.includes(field))?.value(field) ?? ''

/** Puts something new in the middle, in the repeated part when that is chosen. */
function add(partial, into = part.value) {
  const repeat = partial.kind === 'repeat' ? null : into
  const fields = fieldsFor(repeat)
  const code = fields.find((field) => field.code) ?? fields[0]
  const first = {
    text: { text: props.labels.newText },
    barcode: { text: code ? `{${code.key}}` : '' },
    qrcode: { text: code ? `{${code.key}}` : '' },
    logo: { source: props.logos[0]?.key },
    repeat: { source: props.repeats[0]?.key },
  }[partial.kind]
  const next = createElement({ ...first, ...partial })
  const edge = repeat ? { x: 1, y: 1 } : { x: Math.max(1, margin.value.x), y: Math.max(1, margin.value.y) }
  const space = repeat ? { w: repeat.w, h: repeat.h } : { w: page.value.widthMm, h: page.value.heightMm }
  if (next.kind === 'repeat') {
    next.h = tidy(space.h - 2 * edge.y)
    const field = props.repeats[0].fields[0]
    if (field) next.elements = [createElement({ kind: 'text', text: `{${field.key}}`, x: 1, y: 1, w: next.w - 2, h: Math.min(8, next.h - 2), align: 'center' })]
  }
  next.w = tidy(Math.max(1, Math.min(next.w, space.w - 2 * edge.x)))
  next.h = tidy(next.kind === 'line' ? next.h : Math.max(1, Math.min(next.h, space.h - 2 * edge.y)))
  if (next.kind === 'qrcode') next.w = next.h = Math.min(next.w, next.h)
  const others = (repeat ?? design.value).elements
  next.x = tidy(Math.max(0, (space.w - next.w) / 2))
  next.y = tidy(Math.max(0, (space.h - next.h) / 2))
  // Not right on top of the one before it
  while (others.some((other) => other.x === next.x && other.y === next.y) && next.x + next.w + 1 <= space.w && next.y + next.h + 1 <= space.h) {
    next.x = tidy(next.x + 1)
    next.y = tidy(next.y + 1)
  }
  insert(next, repeat)
}
function insert(next, repeat) {
  change(repeat ? patched(design.value, repeat.id, { elements: [...repeat.elements, next] }) : { ...design.value, elements: [...design.value.elements, next] })
  chosen.value = next.id
}
function copy() {
  const { id: _, elements, ...rest } = element.value
  insert(createElement({ ...rest, x: tidy(rest.x + 1), y: tidy(rest.y + 1), ...(elements && { elements: elements.map(({ id: __, ...child }) => child) }) }), parent.value)
}
function remove() {
  const id = chosen.value
  chosen.value = parent.value?.id ?? null
  change(mapElements(design.value, (each) => (each.id === id ? null : each)))
}

// ── The size of the label ──
const keyOf = (width, height) => (height ? `${Math.max(width, height)}x${Math.min(width, height)}` : `roll ${width}`)
const nameOfSize = (width, height) => (height ? `${mm(width)} × ${mm(height)} mm` : `${mm(width)} mm, ${props.labels.anyLength}`)
const sizeOf = ({ widthMm, heightMm, grow }) => (grow ? [grow === 'width' ? heightMm : widthMm, 0] : [widthMm, heightMm])
const sizeName = (of) => nameOfSize(...sizeOf(convertDesign(of)))
const sizeKey = computed(() => keyOf(...sizeOf(design.value)))
const sizeOptions = computed(() => {
  const options = props.sizes.map(({ widthMm, heightMm, name = '' }) => ({
    value: keyOf(widthMm, heightMm),
    label: nameOfSize(...(heightMm ? [Math.max(widthMm, heightMm), Math.min(widthMm, heightMm)] : [widthMm, 0])),
    caption: /DK-\w+/.exec(name)?.[0] ?? (/^\d/.test(name) ? '' : name),
    widthMm,
    heightMm,
  }))
  if (options.some((option) => option.value === sizeKey.value)) return options
  return [{ value: sizeKey.value, label: sizeName(design.value) }, ...options]
})
/** What a size in the list is for a design: `{ widthMm, heightMm, grow }`. */
function measures(size, upright, length = 20) {
  if (!size.heightMm) return upright ? { widthMm: size.widthMm, heightMm: length, grow: 'height' } : { widthMm: length, heightMm: size.widthMm, grow: 'width' }
  const [long, short] = [Math.max(size.widthMm, size.heightMm), Math.min(size.widthMm, size.heightMm)]
  return { grow: '', widthMm: upright ? short : long, heightMm: upright ? long : short }
}
const isUpright = ({ widthMm, heightMm, grow }) => (grow ? grow === 'height' : heightMm > widthMm)
/** The design on another size, with everything on it made to fit. A design that grows is as long as it is for this item. */
const fitted = (from, size) => fitDesign(from, size, from.grow ? labelPages(from, item.value, props.content)[0][`${from.grow}Mm`] : undefined)

// Whether what is on the label follows its size
const fitting = ref(true)
// Several sizes after each other all start from the same design, so that nothing is lost on the way.
let before = { from: null, to: null }
function resize(patch) {
  const { widthMm, heightMm, grow } = { ...design.value, ...patch }
  const size = { widthMm, heightMm, grow }
  const same = grow && grow === design.value.grow && (grow === 'width' ? heightMm === design.value.heightMm : widthMm === design.value.widthMm)
  if (!fitting.value || same) return change({ ...design.value, ...size })
  const from = design.value === before.to ? before.from : design.value
  change(fitted(from, size))
  before = { from, to: design.value }
}
function chooseSize(key) {
  const size = sizeOptions.value.find((option) => option.value === key)
  const { grow } = design.value
  if (size?.widthMm) resize(measures(size, isUpright(design.value), grow ? design.value[`${grow}Mm`] : undefined))
}
function turnLabel() {
  const { widthMm, heightMm, grow } = design.value
  resize({ widthMm: heightMm, heightMm: widthMm, grow: grow && (grow === 'width' ? 'height' : 'width') })
}

// ── Ready-made designs ──
const choosing = ref(false)
// 'own', or one of the sizes. It starts as the size of the label.
const readySize = ref('own')
const readyUpright = ref(false)
watch(choosing, (open) => {
  if (!open) return
  readySize.value = sizeKey.value
  readyUpright.value = isUpright(design.value)
})
const readySizes = computed(() => {
  const [width, height] = sizeOf(design.value)
  const known = sizeOptions.value.map((option) => (option.widthMm ? option : { ...option, widthMm: width, heightMm: height }))
  return [{ value: 'own', label: props.labels.ownSize }, ...known]
})
// The problems that come from the size of the label, and not from a value
const CROWDED = ['small-code', 'close-code', 'text-cut', 'outside']
const readyShown = computed(() => {
  if (!choosing.value) return []
  const size = readySizes.value.find((option) => option.value === readySize.value)
  const groups = new Map()
  for (const { label, caption, group = '', design: made } of props.readyMade) {
    const own = convertDesign(made)
    const next = size?.widthMm ? fitted(own, measures(size, readyUpright.value)) : own
    const tight = checkLabels(labelPages(next, item.value, props.content), unprintableMm(next)).some(({ code }) => CROWDED.includes(code))
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push({ label, caption: caption || (size?.widthMm ? '' : sizeName(next)), design: next, tight })
  }
  return [...groups]
})
function take(ready) {
  chosen.value = null
  change(ready.design)
  choosing.value = false
}
</script>
