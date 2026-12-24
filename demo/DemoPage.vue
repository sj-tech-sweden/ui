<template>
  <ec-auth-page
    v-if="login"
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

  <q-layout
    v-else
    view="hHh lpR fFf"
  >
    <ec-header
      title="My app"
      :logo="logo"
      menu-label="Menu"
    >
      <ec-theme-switch
        v-model="theme"
        label="Theme"
        :labels="{ light: 'Light', dark: 'Dark', auto: 'Follow device' }"
      />
    </ec-header>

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
              label="Date and time"
              :labels="dateLabels"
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
import { ref, watch } from 'vue'
import { QBtn, QCard, QInput, QLayout, QPage, QPageContainer, useQuasar } from 'quasar'
import logo from '../assets/logo-mark.svg'
import EcAsyncBtn from '../vue/EcAsyncBtn.vue'
import EcAuthPage from '../vue/EcAuthPage.vue'
import EcBanner from '../vue/EcBanner.vue'
import EcDateField from '../vue/EcDateField.vue'
import EcEmptyState from '../vue/EcEmptyState.vue'
import EcHeader from '../vue/EcHeader.vue'
import EcMetricCard from '../vue/EcMetricCard.vue'
import EcNumberField from '../vue/EcNumberField.vue'
import EcPageHeader from '../vue/EcPageHeader.vue'
import EcStatusChip from '../vue/EcStatusChip.vue'
import EcThemeSwitch from '../vue/EcThemeSwitch.vue'
import { tones } from '../vue/tones.js'
import DemoSection from './DemoSection.vue'

const $q = useQuasar()
const theme = ref($q.dark.mode === 'auto' ? 'auto' : $q.dark.isActive ? 'dark' : 'light')
watch(theme, (mode) => $q.dark.set(mode === 'auto' ? 'auto' : mode === 'dark'))

const login = ref(false)
const name = ref('')
const amount = ref(100)
const length = ref(235)
const day = ref('2026-12-24')
const moment = ref('2026-12-24T18:30')
const numberLabels = { help: 'You can type a sum here', invalid: 'Not a number', range: ({ min }) => `At least ${min}` }
const dateLabels = { pick: 'Open the calendar', invalid: 'Not a date', done: 'OK' }

const saved = ref(0)
async function save() {
  await new Promise((done) => setTimeout(done, 1000))
  saved.value += 1
}
</script>

<style>
body { background: var(--ec-bg); color: var(--ec-text); }
.demo-page { max-width: 1000px; margin: 0 auto; padding: var(--ec-space-md); }
.demo-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--ec-space-md); }
.demo-line { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ec-space-sm); }
.demo-stack { display: grid; gap: var(--ec-space-sm); }
</style>
