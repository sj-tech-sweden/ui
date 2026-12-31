<template>
  <q-layout
    v-if="login"
    view="hHh lpR fFf"
  >
    <q-page-container>
      <ec-auth-page
        title="My app"
        subtitle="EcAuthPage: log in to go on"
        :logo="logo"
      >
        <q-input
          v-model="name"
          dense
          outlined
          label="User name"
          class="q-mb-md"
        />
        <q-btn
          unelevated
          color="primary"
          class="full-width"
          label="Back to the demo"
          @click="login = false"
        />
      </ec-auth-page>
    </q-page-container>
  </q-layout>

  <q-layout
    v-else
    view="hHh lpR fFf"
  >
    <ec-header
      title="My app"
      :logo="logo"
      menu-label="Menu"
      skip-label="Go to the content"
      @menu="$q.screen.lt.md ? menu = !menu : mini = !mini"
    >
      <ec-theme-switch
        v-model="theme"
        label="Theme"
        :labels="{ light: 'Light', dark: 'Dark', auto: 'Follow device' }"
      />
    </ec-header>

    <q-drawer
      v-model="menu"
      bordered
      :mini="mini"
      :width="260"
    >
      <ec-side-menu
        v-model:expanded="expanded"
        :items="pages"
        :path="path"
        :mini="mini"
        title="Pages"
        @navigate="path = $event.to"
      />
    </q-drawer>

    <q-page-container>
      <q-page class="demo-page">
        <ec-page-header
          title="All components"
          subtitle="Every shared component. Change the theme at the top."
        >
          <q-btn
            flat
            color="primary"
            label="Show the login card"
            @click="login = true"
          />
        </ec-page-header>

        <demo-section title="Buttons">
          <div class="demo-line">
            <q-btn
              unelevated
              color="primary"
              label="Main action"
            />
            <q-btn
              outline
              color="primary"
              icon="download"
              label="Other action"
            />
            <q-btn
              flat
              color="primary"
              label="Quiet action"
            />
            <q-btn
              unelevated
              color="negative"
              label="Delete"
            />
            <q-btn
              unelevated
              color="warning"
              label="Yellow"
            />
            <q-badge
              color="orange"
              label="3"
            />
          </div>
        </demo-section>

        <demo-section title="Quasar's own parts, with base.css">
          <q-tabs
            v-model="tab"
            mobile-arrows
            align="left"
            aria-label="Tabs"
            class="q-mb-md"
          >
            <q-tab
              v-for="one in ['Stage plot', 'Sound', 'Lights', 'Video', 'Rigging and power', 'Devices', 'Ready for show']"
              :key="one"
              :name="one"
              :label="one"
            />
          </q-tabs>
          <q-table
            flat
            dense
            title="Table"
            :rows="venues"
            :columns="[{ name: 'label', label: 'Venue', field: 'label', align: 'left', sortable: true }, { name: 'caption', label: 'Place', field: 'caption', align: 'left' }]"
            row-key="value"
          />
          <q-list
            separator
            class="q-mt-md"
          >
            <q-item>
              <q-item-section>A row in a list</q-item-section>
              <q-item-section side>
                14:30
              </q-item-section>
            </q-item>
          </q-list>
          <div class="demo-line q-mt-md">
            <q-input
              v-model="name"
              dense
              outlined
              label="A field"
              hint="With a hint"
            />
            <q-btn label="A menu">
              <q-menu>
                <q-list
                  separator
                  role="group"
                >
                  <q-item clickable>
                    <q-item-section>Copy</q-item-section>
                  </q-item>
                  <q-item clickable>
                    <q-item-section>Delete</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
            <div class="bg-amber-1 q-pa-sm">
              A pale background
            </div>
            <span
              v-for="shade in ['ec-text-muted', 'text-grey', 'text-grey-5', 'text-grey-6', 'text-grey-7', 'text-grey-8']"
              :key="shade"
              :class="shade"
            >{{ shade }}</span>
            <div class="bg-grey-9 text-white q-pa-sm">
              Always dark, <span class="text-grey-6">with less important text</span>
            </div>
            <div class="bg-primary text-white q-pa-sm">
              Green, <span class="ec-text-muted">with less important text</span>
            </div>
          </div>
        </demo-section>

        <demo-section title="EcTable">
          <ec-filters
            label="Filters"
            :active="name ? 1 : 0"
          >
            <q-input
              v-model="name"
              dense
              outlined
              clearable
              label="Name contains"
            />
          </ec-filters>
          <ec-table
            flat
            :rows="gear"
            :columns="gearColumns"
            row-key="id"
            selection="multiple"
            :selected="[]"
            :pagination="{ rowsPerPage: 0 }"
            hide-bottom
            storage-key="demo-gear"
            :cards="600"
            :labels="{ columns: 'Columns', sort: 'Sort', hint: 'Shown columns', reset: 'Start over', resize: (column) => `Width of ${column}` }"
          />
        </demo-section>

        <demo-section title="EcScan">
          <ec-scan
            :labels="scanLabels"
            :read-text="async () => ['SN 1234', 'Made in Sweden']"
            @captured="scanned = $event"
          />
          <p v-if="scanned">
            Got {{ scanned }}
          </p>
          <q-btn
            class="q-mt-md"
            label="Open EcScanDialog"
            @click="scan = true"
          />
          <ec-scan-dialog
            v-model="scan"
            title="Scan the serial number"
            :labels="scanLabels"
            @captured="scanned = $event"
          />
        </demo-section>

        <demo-section title="EcPasswordField, EcCopyField and EcUndoRedo">
          <div class="demo-stack">
            <ec-password-field
              v-model="password"
              label="Password"
              autocomplete="off"
              :labels="{ show: 'Show the password', hide: 'Hide the password' }"
            />
            <ec-copy-field
              label="Link to share"
              value="https://example.com/share/1"
              :labels="{ copy: 'Copy the link', copied: 'Copied', failed: 'Copy it by hand' }"
            />
            <ec-undo-redo
              can-undo
              undo-tip="Undo: moved the stage"
              :labels="{ undo: 'Undo', redo: 'Redo', history: 'History' }"
            />
          </div>
        </demo-section>

        <demo-section title="EcMetricCard">
          <div class="demo-grid">
            <ec-metric-card
              label="Jobs this week"
              :value="12"
              icon="work"
            />
            <ec-metric-card
              label="Overdue"
              :value="3"
              tone="danger"
              icon="schedule"
              caption="Can be pressed"
              clickable
            />
            <ec-metric-card
              label="To be paid"
              value="48 200 kr"
              tone="warning"
              caption="5 invoices"
            />
            <ec-metric-card
              label="Returned"
              value="98%"
              tone="success"
            />
          </div>
        </demo-section>

        <demo-section title="EcStatusChip">
          <div class="demo-line">
            <ec-status-chip
              v-for="tone in tones"
              :key="tone"
              :tone="tone"
              :label="tone"
            />
            <ec-status-chip
              tone="success"
              icon="check"
              label="with an icon"
            />
          </div>
        </demo-section>

        <demo-section title="EcBanner">
          <div class="demo-stack">
            <ec-banner
              tone="danger"
              text="The job could not be saved."
            >
              <template #action>
                <q-btn
                  flat
                  dense
                  label="Try again"
                />
              </template>
            </ec-banner>
            <ec-banner
              tone="warning"
              text="You are offline. Changes are sent later."
            />
            <ec-banner
              tone="success"
              text="All devices are back."
            />
            <ec-banner
              tone="info"
              text="A new version is ready."
            />
          </div>
        </demo-section>

        <demo-section title="EcLabelEditor">
          <ec-label-editor
            v-model="label.design"
            class="demo-label"
            v-bind="label.props"
          >
            <template #actions>
              <q-btn
                color="primary"
                icon="save"
                label="Save label"
              />
            </template>
          </ec-label-editor>
          <p class="q-mt-md">
            EcLabelPreview
          </p>
          <ec-label-preview
            class="demo-label-preview"
            :design="label.design"
            :item="label.props.items[1]"
            :content="label.props.content"
            label="The label of the second device"
          />
        </demo-section>

        <demo-section title="EcNumberField, EcDateField">
          <div class="demo-grid">
            <ec-number-field
              v-model="amount"
              label="Amount"
              :min="0"
              :labels="numberLabels"
              hint="Try 120+30"
            />
            <ec-number-field
              v-model="length"
              label="Length in cm"
              :units="{ m: 100, cm: 1 }"
              :labels="numberLabels"
              hint="Try 2m+35"
            />
            <ec-date-field
              v-model="day"
              label="Date"
              clearable
              :labels="dateLabels"
            />
            <ec-date-field
              v-model="moment"
              time
              required
              label="Date and time"
              :labels="dateLabels"
            />
            <ec-time-field
              v-model="clock"
              label="Time"
              :labels="{ pick: 'Open the clock', invalid: 'Not a time', done: 'OK' }"
            />
          </div>
        </demo-section>

        <demo-section title="EcSelect, EcDateRange, EcFileField">
          <div class="demo-grid">
            <ec-select
              v-model="venue"
              label="Venue"
              clearable
              empty-label="No venue fits"
              :options="venues"
              :new-label="(text) => `Create “${text}”`"
              @create="createVenue"
            />
            <ec-select
              v-model="tags"
              label="Tags"
              multiple
              allow-new
              empty-label="No tag fits"
              :options="['Audio', 'Light', 'Video', 'Rigging']"
              :new-label="(text) => `Add “${text}”`"
            />
            <ec-select
              v-model="computer"
              label="Computer"
              clearable
              empty-label="No computer fits"
              :options="computers"
            />
            <ec-date-range
              v-model:from="from"
              v-model:to="to"
              :labels="{ ...dateLabels, from: 'From', to: 'To', invalidTo: 'Before the start' }"
            />
            <ec-file-field
              v-model="file"
              label="Picture"
              icon="image"
              accept="image/*"
              :max-size="1000000"
              :labels="{ type: 'This is not a picture', size: 'At most 1 MB' }"
            />
          </div>
        </demo-section>

        <demo-section title="EcDialog, EcConfirmDialog">
          <div class="demo-line">
            <q-btn
              v-for="size in ['sm', 'md', 'lg']"
              :key="size"
              flat
              color="primary"
              :label="`Dialog ${size}`"
              @click="dialogSize = size; dialog = true"
            />
            <q-btn
              flat
              color="negative"
              label="Ask before deleting"
              @click="ask"
            />
            <q-btn
              flat
              color="primary"
              label="Ask for a number"
              @click="prompt"
            />
            <span v-if="found !== null">Found {{ found }}</span>
          </div>
          <q-btn
            label="Dialog with numbers"
            @click="numbers = true"
          />
          <ec-dialog
            v-model="numbers"
            title="New purchase order"
            close-label="Close"
          >
            <template #title>
              <q-btn
                flat
                dense
                icon="refresh"
                label="Refresh rates"
              />
              <q-btn
                flat
                dense
                icon="edit"
                label="Edit rates"
              />
            </template>
            <ec-number-field
              v-model="amount"
              label="Quantity"
              :labels="numberLabels"
            />
            <template #actions>
              <q-btn
                v-close-popup
                flat
                label="Cancel"
              />
              <q-btn
                v-close-popup
                unelevated
                color="primary"
                label="Save"
              />
            </template>
          </ec-dialog>
          <ec-dialog
            v-model="dialog"
            form
            :size="dialogSize"
            icon="work"
            title="Edit job"
            subtitle="J-0001, Summer gala"
            close-label="Close"
            @submit="dialog = false"
          >
            <div class="demo-stack">
              <q-input
                v-for="part in ['Title', 'Customer', 'Venue', 'Contact', 'Phone', 'Reference', 'Notes', 'Driver', 'Vehicle', 'Loading dock', 'Door code']"
                :key="part"
                dense
                outlined
                :label="part"
                :model-value="part"
              />
            </div>
            <template #actions>
              <q-btn
                v-close-popup
                flat
                label="Cancel"
              />
              <q-btn
                unelevated
                type="submit"
                color="primary"
                label="Save"
              />
            </template>
          </ec-dialog>
        </demo-section>

        <demo-section title="EcSidePanel">
          <div class="demo-line">
            <q-btn
              v-for="one in ['right', 'left', 'bottom']"
              :key="one"
              flat
              color="primary"
              :label="`Panel ${one}`"
              @click="side = one; beside = false; panel = true"
            />
            <q-btn
              flat
              color="primary"
              label="Panel beside the page"
              @click="side = 'right'; beside = true; panel = true"
            />
          </div>
          <ec-side-panel
            v-model="panel"
            :side="side"
            :beside="beside"
            title="History"
            subtitle="Every change to this job"
            close-label="Close"
          >
            <q-list separator>
              <q-item
                v-for="n in side === 'bottom' ? 3 : 20"
                :key="n"
              >
                <q-item-section>Change {{ n }}</q-item-section>
                <q-item-section side>
                  <q-btn
                    flat
                    dense
                    color="primary"
                    label="Undo"
                  />
                </q-item-section>
              </q-item>
            </q-list>
            <template #actions>
              <q-btn
                v-close-popup
                unelevated
                color="primary"
                label="Undo the last one"
              />
            </template>
          </ec-side-panel>
        </demo-section>

        <demo-section title="EcColorField, EcColorPicker">
          <div class="demo-grid">
            <ec-color-field
              v-model="color"
              label="Colour"
              clearable
              :presets="presets"
              :labels="{ pick: 'Pick a colour', invalid: 'Not a colour' }"
            />
            <ec-color-picker
              v-model="color"
              :presets="presets"
              clear-label="No colour"
            />
          </div>
        </demo-section>

        <demo-section title="EcAsyncBtn">
          <div class="demo-line">
            <ec-async-btn
              unelevated
              color="primary"
              label="Save"
              :action="save"
            />
            <span>Saved {{ saved }} times</span>
          </div>
        </demo-section>

        <demo-section title="EcEmptyState">
          <div class="demo-grid">
            <ec-empty-state
              icon="inventory_2"
              title="No products yet"
              text="Add the first one to start your inventory."
            >
              <q-btn
                unelevated
                color="primary"
                label="Add product"
              />
            </ec-empty-state>
            <ec-empty-state
              dense
              text="dense: no scans yet"
            />
          </div>
        </demo-section>

        <demo-section title="ec-card--inset">
          <q-card
            flat
            class="ec-card ec-card--inset q-pa-md"
          >
            A card inside another card
          </q-card>
        </demo-section>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup>
// Shows every shared component with made-up content. It is not part of the npm package.
import { reactive, ref, watch } from 'vue'
import { ClosePopup as vClosePopup, QBadge, QBtn, QCard, QDrawer, QInput, QItem, QItemSection, QLayout, QList, QMenu, QPage, QPageContainer, QTab, QTable, QTabs, useQuasar } from 'quasar'
import logo from '../assets/logo-mark.svg'
import EcAsyncBtn from '../vue/EcAsyncBtn.vue'
import EcAuthPage from '../vue/EcAuthPage.vue'
import EcBanner from '../vue/EcBanner.vue'
import EcColorField from '../vue/EcColorField.vue'
import EcColorPicker from '../vue/EcColorPicker.vue'
import EcConfirmDialog from '../vue/EcConfirmDialog.vue'
import EcCopyField from '../vue/EcCopyField.vue'
import EcDateField from '../vue/EcDateField.vue'
import EcDateRange from '../vue/EcDateRange.vue'
import EcDialog from '../vue/EcDialog.vue'
import EcEmptyState from '../vue/EcEmptyState.vue'
import EcFileField from '../vue/EcFileField.vue'
import EcFilters from '../vue/EcFilters.vue'
import EcHeader from '../vue/EcHeader.vue'
import EcLabelEditor from '../vue/EcLabelEditor.vue'
import EcLabelPreview from '../vue/EcLabelPreview.vue'
import EcMetricCard from '../vue/EcMetricCard.vue'
import EcNumberField from '../vue/EcNumberField.vue'
import EcPageHeader from '../vue/EcPageHeader.vue'
import EcPasswordField from '../vue/EcPasswordField.vue'
import EcPromptDialog from '../vue/EcPromptDialog.vue'
import EcScan from '../vue/EcScan.vue'
import EcScanDialog from '../vue/EcScanDialog.vue'
import EcSelect from '../vue/EcSelect.vue'
import EcSideMenu from '../vue/EcSideMenu.vue'
import EcSidePanel from '../vue/EcSidePanel.vue'
import EcStatusChip from '../vue/EcStatusChip.vue'
import EcTable from '../vue/EcTable.vue'
import EcThemeSwitch from '../vue/EcThemeSwitch.vue'
import EcTimeField from '../vue/EcTimeField.vue'
import EcUndoRedo from '../vue/EcUndoRedo.vue'
import { tones } from '../vue/tones.js'
import DemoSection from './DemoSection.vue'
import { labelDemo } from './label.js'

const $q = useQuasar()
const theme = ref($q.dark.mode === 'auto' ? 'auto' : $q.dark.isActive ? 'dark' : 'light')
watch(theme, (mode) => $q.dark.set(mode === 'auto' ? 'auto' : mode === 'dark'))

const login = ref(false)
const menu = ref(!$q.screen.lt.md)
const mini = ref(false)
const path = ref('/jobs/1')
const expanded = ref({ stock: true })
const pages = [
  { to: '/', label: 'Home', icon: 'home', separator: true },
  { to: '/jobs', label: 'Jobs', icon: 'event_note' },
  { key: 'stock', label: 'Stock', icon: 'inventory_2', children: [
    { to: '/products', label: 'Products', icon: 'category' },
    { to: '/scan', label: 'Scan', icon: 'qr_code_scanner' },
  ] },
  { to: '/settings', label: 'Settings', icon: 'tune' },
]
const password = ref('secret')
const scan = ref(false)
const scanned = ref('')
const scanLabels = {
  type: 'Type', camera: 'Camera', nfc: 'NFC', text: 'Text', input: 'Code', hint: 'Type it, or use a scanner', apply: 'Use the code', close: 'Close',
  aim: 'Point the camera at the code', aimText: 'Point the camera at the text', tap: 'Hold the tag to the device', again: 'Scan again', read: 'Read the text',
  cameraFailed: 'The camera could not start.', nfcFailed: 'The tag could not be read.', nfcEmpty: 'The tag has no text.', textFailed: 'The text could not be read.', textNone: 'No text was found.',
}
const gear = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, name: `Speaker ${30 - i}`, place: 'Malmö', notes: '' }))
const gearColumns = [
  { name: 'id', label: 'No', field: 'id', align: 'left', sortable: true, required: true, grow: 0, width: 70 },
  { name: 'name', label: 'Name', field: 'name', align: 'left', sortable: true, required: true, grow: 3, min: 150, cardTitle: true },
  { name: 'place', label: 'Place', field: 'place', align: 'left' },
  { name: 'notes', label: 'Notes', field: 'notes', align: 'left', defaultVisible: false },
]
const name = ref('')
const amount = ref(100)
const length = ref(235)
const day = ref('2026-12-24')
const moment = ref('2026-12-24T18:30')
const clock = ref('09:30')
const numberLabels = { help: 'You can type a sum here', invalid: 'Not a number', range: ({ min }) => `At least ${min}` }
const dateLabels = { pick: 'Open the calendar', invalid: 'Not a date', done: 'OK' }

const venues = ref([
  { label: 'Malmö Arena', value: 1, caption: 'Hyllie, Malmö' },
  { label: 'Konserthuset', value: 2, caption: 'Hötorget, Stockholm' },
  { label: 'Scandinavium', value: 3, caption: 'Göteborg' },
])
const venue = ref(2)
function createVenue(label) {
  venue.value = venues.value.length + 1
  venues.value.push({ label, value: venue.value })
}
const tags = ref(['Audio'])
const computers = [
  { label: 'Sound desk', value: 'a', caption: 'macOS 2.4.0\nOn: FOH, Summer gala', chips: [{ label: 'Connected', tone: 'success' }] },
  { label: 'Light desk', value: 'b', caption: 'Windows 2.1.0', chips: [{ label: 'Connected', tone: 'success' }, { label: 'Old version', tone: 'warning' }] },
  { label: 'Spare laptop', value: 'c', caption: 'Windows 2.4.0', chips: [{ label: 'Not connected', tone: 'neutral' }] },
]
const computer = ref(null)
const from = ref('2026-12-24')
const to = ref('2026-12-27')
const file = ref(null)

const label = reactive({ design: labelDemo.readyMade[0].design, props: labelDemo })

const color = ref('#3f873f')
const presets = Object.entries({ Red: '#e53935', Orange: '#fb8c00', Yellow: '#fdd835', Green: '#43a047', Blue: '#1e88e5', Purple: '#8e24aa' })
  .map(([label, value]) => ({ label, value }))

const dialog = ref(false)
const numbers = ref(false)
const tab = ref('Sound')
const panel = ref(false)
const side = ref('right')
const beside = ref(false)
const dialogSize = ref('md')
function ask() {
  $q.dialog({
    component: EcConfirmDialog,
    componentProps: { title: 'Delete the job?', message: 'J-0001, Summer gala\nThis cannot be undone.', okLabel: 'Delete', cancelLabel: 'Cancel', danger: true, action: save },
  })
}

function prompt() {
  $q.dialog({
    component: EcPromptDialog,
    componentProps: { title: 'How many were found?', message: 'There should be 12.', label: 'Number found', type: 'number', field: { labels: numberLabels, min: 0, max: 12, integer: true }, okLabel: 'Save', cancelLabel: 'Cancel' },
  }).onOk((answer) => { found.value = answer })
}
const found = ref(null)

const saved = ref(0)
async function save() {
  await new Promise((done) => setTimeout(done, 1000))
  saved.value += 1
}
</script>

<style>
@media (min-width: 1024px) { .demo-label { height: 640px; } }
.demo-label-preview { height: 160px; }
.demo-page { max-width: 1000px; margin: 0 auto; padding: var(--ec-space-md); }
.demo-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--ec-space-md); }
.demo-line { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ec-space-sm); }
.demo-stack { display: grid; gap: var(--ec-space-sm); }
</style>
