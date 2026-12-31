<template>
  <div
    ref="root"
    :class="{ 'ec-table': !plain }"
    :style="plain ? undefined : tableWidth"
  >
    <div
      v-if="canChoose || canSort || $slots.toolbar"
      class="ec-table__tools"
    >
      <slot name="toolbar" />
      <q-btn
        v-if="canSort"
        flat
        dense
        icon="sort"
        :label="labels.sort"
        :data-testid="testId('sort')"
      >
        <q-menu>
          <q-list
            dense
            role="group"
            :aria-label="labels.sort"
          >
            <q-item
              v-for="column in visible.filter((one) => one.sortable)"
              :key="column.name"
              v-close-popup
              clickable
              :active="!!sortedAs(column)"
              :aria-current="sortedAs(column) ? 'true' : undefined"
              :data-testid="testId(`sort-${column.name}`)"
              @click="table.sort(column.name)"
            >
              <q-item-section>{{ nameOf(column) }}</q-item-section>
              <q-item-section
                v-if="sortedAs(column)"
                side
              >
                <q-icon
                  :name="sortedAs(column) === 'descending' ? 'arrow_downward' : 'arrow_upward'"
                  size="xs"
                />
              </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
      <q-btn
        v-if="canChoose"
        flat
        dense
        icon="view_column"
        :label="labels.columns"
        :data-testid="testId('columns')"
      >
        <q-menu>
          <q-list
            dense
            role="group"
            :aria-label="labels.columns"
            class="ec-table__chooser"
          >
            <q-item-label
              v-if="labels.hint"
              header
            >
              {{ labels.hint }}
            </q-item-label>
            <q-checkbox
              v-for="column in choices"
              :key="column.name"
              :model-value="isVisible(column, layout)"
              :disable="column.required"
              :label="nameOf(column)"
              dense
              :data-testid="testId(`col-toggle-${column.name}`)"
              @update:model-value="(on) => show(column.name, on)"
            />
            <q-separator />
            <q-item
              v-close-popup
              clickable
              :data-testid="testId('columns-reset')"
              @click="reset"
            >
              <q-item-section avatar>
                <q-icon name="restart_alt" />
              </q-item-section>
              <q-item-section>{{ labels.reset }}</q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </div>
    <q-table
      v-if="plain"
      ref="table"
      v-bind="$attrs"
      :grid="grid || asCards"
      :columns="grid ? columns : visible"
    >
      <!-- One row as a card. Each cell is what the app shows in the table, so nothing is written twice. -->
      <template
        v-if="asCards"
        #item="scope"
      >
        <div class="ec-table__card-place">
          <div
            class="ec-card ec-table__card"
            :class="{ 'ec-table__card--link': $attrs.onRowClick }"
            :data-testid="testId('card')"
            @click="(event) => $attrs.onRowClick?.(event, scope.row, scope.pageIndex)"
          >
            <q-checkbox
              v-if="selecting"
              v-model="scope.selected"
              dense
              class="ec-table__card-select"
              :aria-label="selectLabel(scope.cols)"
              @click.stop
            />
            <template
              v-for="column in scope.cols.filter((one) => one.card !== false)"
              :key="column.name"
            >
              <div
                v-if="$slots[cellSlot(column)] || !isEmpty(column.value)"
                class="ec-table__card-cell"
                :class="{ 'ec-table__card-title': column.name === titleName, 'ec-table__card-actions': column.name === 'actions' }"
              >
                <span
                  v-if="column.label && column.name !== titleName && column.name !== 'actions'"
                  class="ec-table__card-label"
                >{{ column.label }}</span>
                <slot
                  v-if="$slots[cellSlot(column)]"
                  :name="cellSlot(column)"
                  v-bind="scope"
                  :col="column"
                  :value="column.value"
                />
                <span v-else>{{ column.value }}</span>
              </div>
            </template>
            <div
              v-if="$slots['card-end']"
              class="ec-table__card-end"
              @click.stop
            >
              <slot
                name="card-end"
                v-bind="scope"
              />
            </div>
          </div>
        </div>
      </template>
      <template
        v-for="name in passedSlots"
        #[name]="scope"
      >
        <slot
          :name="name"
          v-bind="scope || {}"
        />
      </template>
    </q-table>
    <q-table
      v-else
      ref="table"
      v-bind="$attrs"
      :columns="shown"
    >
      <template #header-cell="scope">
        <q-th
          :props="scope"
          class="ec-table__th"
        >
          {{ scope.col.label }}
          <span
            v-if="!scope.col.label"
            class="ec-table__unseen"
          >{{ nameOf(scope.col) }}</span>
          <ec-column-handle
            v-if="scope.col.resizable"
            :width="widths[scope.col.name]"
            :label="labels.resize(nameOf(scope.col))"
            :data-testid="testId(`col-resize-${scope.col.name}`)"
            @resize="(width, done) => resize(scope.col, width, done)"
          />
        </q-th>
      </template>
      <template
        v-for="name in passedSlots"
        #[name]="scope"
      >
        <slot
          :name="name"
          v-bind="scope || {}"
        />
      </template>
    </q-table>

    <!-- A copy of the column names, under the app header while the table's own have scrolled away. It is
         in <body>, where nothing around the table can cut it off. It is for the eye and the mouse: the keyboard and
         a screen reader use the table's own. -->
    <Teleport to="body">
      <div
        v-if="floating"
        class="ec-table__floating"
        aria-hidden="true"
        :style="floating.style"
        :data-testid="testId('floating-header')"
      >
        <table
          class="q-table"
          :style="[tableWidth, { marginLeft: `${-floating.scrolled}px` }]"
        >
          <thead>
            <tr>
              <th
                v-if="selecting"
                class="q-table--col-auto-width"
              />
              <th
                v-for="column in shown"
                :key="column.name"
                :class="[`text-${column.align}`, 'ec-table__th', floating.classes[column.name]]"
                :style="column.headerStyle"
                @click="sort(column)"
              >
                {{ column.label }}
                <q-icon
                  v-if="column.sortable"
                  name="arrow_upward"
                  class="q-table__sort-icon"
                  :class="`q-table__sort-icon--${column.align}`"
                />
                <ec-column-handle
                  v-if="column.resizable"
                  copy
                  :width="widths[column.name]"
                  :label="labels.resize(nameOf(column))"
                  :data-testid="testId(`fcol-resize-${column.name}`)"
                  @resize="(width, done) => resize(column, width, done)"
                />
              </th>
            </tr>
          </thead>
        </table>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
// A q-table where the user chooses the columns and their widths. The column names stay in view when the
// page scrolls past them. On a phone it is a plain q-table with the chosen columns, and with `grid` one with
// cards, which show what the app puts in them. Everything that q-table takes, its slots too, goes on to it.
// With `cards` a phone shows a card for each row, made from the same cells as the table: the first column, or
// the one with `cardTitle`, is the title and `actions` stand at the bottom. The `card-end` slot puts more
// below them. Where there is room, the cards stand side by side. A table with a `body` slot stays a table.
// See columns.js for what a column can have.
import { ClosePopup as vClosePopup, QBtn, QCheckbox, QIcon, QItem, QItemLabel, QItemSection, QList, QMenu, QSeparator, QTable, QTh, useQuasar } from 'quasar'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, useSlots, watch } from 'vue'
import { clampWidth, computeWidths, emptyLayout, isVisible, loadLayout, saveLayout, withDefaults } from './columns.js'
import EcColumnHandle from './EcColumnHandle.vue'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  columns: { type: Array, required: true },
  // Where the browser keeps the choice. Make it different for each table, and for each user.
  storageKey: { type: String, required: true },
  // { columns, hint, reset, sort, resize: (name) => text }, and { actions } for a column without a label.
  // Without `columns` there is no button for choosing columns, and without `sort` none for sorting cards.
  labels: { type: Object, required: true },
  // Rows become cards on a screen that is narrower than this, in pixels: 600 for a phone. 0 is never.
  cards: { type: Number, default: 0 },
  // Gives the parts a data-testid that starts with this
  testPrefix: { type: String, default: '' },
})
const attrs = useAttrs()
const slots = useSlots()
const $q = useQuasar()

const grid = computed(() => attrs.grid === '' || !!attrs.grid)
const asCards = computed(() => !grid.value && $q.screen.width < props.cards && !slots.body && !slots.item)
const plain = computed(() => $q.screen.lt.sm || grid.value || asCards.value)
const canChoose = computed(() => !!props.labels.columns && !grid.value && choices.value.some((column) => !column.required))
const canSort = computed(() => asCards.value && !!props.labels.sort && visible.value.some((column) => column.sortable))
const cellSlot = (column) => (slots[`body-cell-${column.name}`] ? `body-cell-${column.name}` : 'body-cell')
const isEmpty = (value) => value === null || value === undefined || value === ''
const passedSlots = computed(() => Object.keys(slots).filter((name) => !['header-cell', 'toolbar', 'card-end'].includes(name)))
const testId = (part) => (props.testPrefix ? `${props.testPrefix}-${part}` : undefined)
const nameOf = (column) => column.chooserLabel || column.label || props.labels[column.name] || column.name

// ── What the user chose ──
const layout = ref(loadLayout(props.storageKey))
watch(() => props.storageKey, (key) => { layout.value = loadLayout(key) })
const all = computed(() => props.columns.map(withDefaults))
// A column that is never on a card can't be chosen there.
const choices = computed(() => all.value.filter((column) => !asCards.value || column.card !== false))
const visible = computed(() => all.value.filter((column) => isVisible(column, layout.value)))
const titleName = computed(() =>
  (visible.value.find((column) => column.cardTitle) ?? visible.value.find((column) => column.card !== false && column.name !== 'actions'))?.name)

// How the cards are sorted: 'ascending', 'descending' or nothing. Only q-table knows, and it tells the cards.
let cardColumns = []
const sortedAs = ({ name }) => {
  const order = cardColumns.find((column) => column.name === name)?.__ariaSort
  return order === 'none' ? undefined : order
}
function selectLabel(cols) {
  cardColumns = cols
  const title = cols.find((column) => column.name === titleName.value)?.value
  return isEmpty(title) ? $q.lang.table.selectRow : `${$q.lang.table.selectRow}: ${title}`
}

function save(change) {
  layout.value = { ...layout.value, ...change }
  saveLayout(props.storageKey, layout.value)
}

function show(name, on) {
  save({
    known: all.value.map((column) => column.name),
    visible: all.value.filter((column) => (column.name === name ? on : isVisible(column, layout.value))).map((column) => column.name),
  })
}

function reset() {
  layout.value = emptyLayout()
  saveLayout(props.storageKey, null)
}

// No width means the automatic one. While the pointer moves it is not saved yet.
function resize(column, width, done) {
  const { [column.name]: _, ...others } = layout.value.widths
  const next = { widths: width === null ? others : { ...others, [column.name]: clampWidth(column, width) } }
  if (done) save(next)
  else layout.value = { ...layout.value, ...next }
}

// ── Widths ──
const root = ref(null)
const table = ref(null)
const space = ref(0)
const selecting = computed(() => !!attrs.selection && attrs.selection !== 'none')
const checkboxWidth = computed(() => (selecting.value ? 48 : 0)) // the same as in components.css
const widths = computed(() => computeWidths(visible.value, layout.value.widths, space.value - checkboxWidth.value))
const tableWidth = computed(() => ({
  '--ec-table-width': `${Object.values(widths.value).reduce((sum, width) => sum + width, checkboxWidth.value)}px`,
}))
const joined = (...styles) => styles.filter(Boolean).join(';')
const shown = computed(() => visible.value.map((column) => {
  const width = `width:${widths.value[column.name]}px`
  const { style, headerStyle } = column
  return {
    align: 'right',
    ...column,
    style: typeof style === 'function' ? (row) => joined(style(row), width) : joined(style, width),
    headerStyle: joined(headerStyle, width),
  }
}))

// ── The copy of the column names ──
const floating = shallowRef(null)
const scroller = () => root.value?.querySelector('.q-table__middle')
let frame = 0

const inDialog = () => !!root.value.closest('.q-dialog')

function topOfView() {
  // A dialog covers the app header.
  const appHeader = inDialog() ? 0 : document.querySelector('.q-header')?.getBoundingClientRect().bottom ?? 0
  for (let box = root.value.parentElement; box && box !== document.body; box = box.parentElement) {
    if (box.scrollHeight > box.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(box).overflowY)) {
      return Math.max(appHeader, box.getBoundingClientRect().top)
    }
  }
  return Math.max(appHeader, 0)
}

function update() {
  frame = 0
  const middle = plain.value ? null : scroller()
  const head = middle?.querySelector('thead')
  if (!head) {
    floating.value = null
    return
  }
  space.value = middle.clientWidth
  const names = head.getBoundingClientRect()
  const body = middle.getBoundingClientRect()
  const top = topOfView()
  // A table in a hidden tab has no size.
  if (!body.height || names.bottom > top + 1 || body.bottom <= top) {
    floating.value = null
    return
  }
  const cells = [...head.querySelectorAll('.ec-table__th')]
  floating.value = {
    // At the end of the table it leaves together with it.
    // Quasar's dialogs have 6000. This stands after its dialog in <body>, so it is above that one only.
    style: { zIndex: inDialog() ? 6000 : undefined, top: `${Math.min(top, body.bottom - names.height)}px`, left: `${body.left}px`, width: `${middle.clientWidth}px`, height: `${names.height}px` },
    scrolled: middle.scrollLeft,
    classes: Object.fromEntries(shown.value.map(({ name }, i) => [name, cells[i]?.className])),
  }
}
const updateSoon = () => { frame ||= requestAnimationFrame(update) }

async function sort(column) {
  if (!column.sortable) return
  table.value.sort(column.name)
  await nextTick()
  updateSoon()
}

let sizes
watch(table, () => {
  sizes?.disconnect()
  const middle = scroller()
  if (middle) {
    space.value = middle.clientWidth
    sizes?.observe(middle)
  }
}, { flush: 'post' })
watch(shown, updateSoon, { flush: 'post' })

onMounted(() => {
  if (globalThis.ResizeObserver) {
    sizes = new ResizeObserver(updateSoon)
    if (scroller()) sizes.observe(scroller())
  }
  // Capture also hears the table itself and every box around it that scrolls.
  window.addEventListener('scroll', updateSoon, { passive: true, capture: true })
  window.addEventListener('resize', updateSoon, { passive: true })
  update()
})
onBeforeUnmount(() => {
  sizes?.disconnect()
  cancelAnimationFrame(frame)
  window.removeEventListener('scroll', updateSoon, { capture: true })
  window.removeEventListener('resize', updateSoon)
})
</script>
