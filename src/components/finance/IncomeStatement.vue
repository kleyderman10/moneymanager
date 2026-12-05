<template>
  <v-card>
    <v-card-text class="pa-2 pa-md-4">
      <v-row dense align="center">
        <v-col cols="12" sm="6" md="4">
          <v-select
            v-model="preset"
            :items="presetOptions"
            :label="t('statement.period')"
            density="compact"
            hide-details
            @update:model-value="load"
          />
        </v-col>
        <v-col cols="12" sm="6" md="8" class="d-flex justify-sm-end">
          <v-btn
            color="primary"
            variant="tonal"
            prepend-icon="mdi-microsoft-excel"
            :loading="exporting"
            :disabled="!statement"
            @click="download"
          >
            {{ t('statement.download') }}
          </v-btn>
        </v-col>
      </v-row>

      <v-alert v-if="failed" type="warning" variant="tonal" class="mt-3" :text="t('common.loadError')" />

      <template v-if="statement">
        <v-row dense class="mt-2">
          <v-col cols="6" md="3">
            <KpiCard :label="t('dashboard.income')" :value="money(statement.totals.income)" icon="mdi-arrow-up" tone="income" />
          </v-col>
          <v-col cols="6" md="3">
            <KpiCard :label="t('dashboard.expenses')" :value="money(statement.totals.expenses)" icon="mdi-arrow-down" tone="expense" />
          </v-col>
          <v-col cols="6" md="3">
            <KpiCard :label="t('statement.profit')" :value="money(statement.totals.profit)" icon="mdi-scale-balance" tone="primary" />
          </v-col>
          <v-col cols="6" md="3">
            <KpiCard :label="t('profiles.margin')" :value="margin" icon="mdi-percent-outline" tone="primary" />
          </v-col>
        </v-row>

        <v-table density="comfortable" class="statement-table mt-4">
          <thead>
            <tr>
              <th class="text-left">{{ t('statement.concept') }}</th>
              <th class="text-right">{{ t('statement.amount') }}</th>
              <th class="text-right d-none d-sm-table-cell">{{ t('statement.share') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr class="statement-table__group"><td colspan="3">{{ t('statement.income') }}</td></tr>
            <tr v-for="line in statement.income" :key="`i-${line.name}`">
              <td>{{ line.name }}</td>
              <td class="text-right">{{ money(line.total) }}</td>
              <td class="text-right d-none d-sm-table-cell">{{ pct(line.share) }}</td>
            </tr>
            <tr v-if="!statement.income.length"><td colspan="3" class="text-medium-emphasis">{{ t('statement.empty') }}</td></tr>
            <tr class="statement-table__total">
              <td>{{ t('statement.totalIncome') }}</td>
              <td class="text-right">{{ money(statement.totals.income) }}</td>
              <td class="d-none d-sm-table-cell" />
            </tr>

            <tr class="statement-table__group"><td colspan="3">{{ t('statement.expenses') }}</td></tr>
            <tr v-for="line in statement.expenses" :key="`e-${line.name}`">
              <td>{{ line.name }}</td>
              <td class="text-right">{{ money(line.total) }}</td>
              <td class="text-right d-none d-sm-table-cell">{{ pct(line.share) }}</td>
            </tr>
            <tr v-if="!statement.expenses.length"><td colspan="3" class="text-medium-emphasis">{{ t('statement.empty') }}</td></tr>
            <tr class="statement-table__total">
              <td>{{ t('statement.totalExpenses') }}</td>
              <td class="text-right">{{ money(statement.totals.expenses) }}</td>
              <td class="d-none d-sm-table-cell" />
            </tr>

            <tr class="statement-table__profit">
              <td>{{ t('statement.profit') }}</td>
              <td class="text-right" :class="statement.totals.profit < 0 ? 'text-error' : 'text-success'">
                {{ money(statement.totals.profit) }}
              </td>
              <td class="d-none d-sm-table-cell" />
            </tr>
          </tbody>
        </v-table>

        <div class="statement-compare mt-4 text-body-2">
          <strong>{{ t('statement.vsPrevious') }}</strong>
          <span v-for="row in comparison" :key="row.key">
            {{ row.label }}:
            <b :class="row.tone">{{ row.value }}</b>
          </span>
        </div>
      </template>
      <v-skeleton-loader v-else-if="!failed" type="table" class="mt-3" />
    </v-card-text>
  </v-card>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { reportsAPI } from '@/api'
import { useLocale } from '@/composables/useLocale'
import KpiCard from '@/components/finance/KpiCard.vue'
import { todayISO } from '@/utils/dates'

const { t } = useI18n()
const { money, number } = useLocale()

const preset = ref('thisMonth')
const statement = ref(null)
const failed = ref(false)
const exporting = ref(false)

const presetOptions = computed(() => ['thisMonth', 'lastMonth', 'thisQuarter', 'thisYear']
  .map((value) => ({ value, title: t(`statement.presets.${value}`) })))

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const range = () => {
  const [y, m1] = todayISO().split('-').map(Number)
  const m = m1 - 1
  if (preset.value === 'lastMonth') return { from: ymd(new Date(y, m - 1, 1)), to: ymd(new Date(y, m, 0)) }
  if (preset.value === 'thisQuarter') {
    const q = Math.floor(m / 3) * 3
    return { from: ymd(new Date(y, q, 1)), to: ymd(new Date(y, q + 3, 0)) }
  }
  if (preset.value === 'thisYear') return { from: `${y}-01-01`, to: `${y}-12-31` }
  return { from: ymd(new Date(y, m, 1)), to: ymd(new Date(y, m + 1, 0)) }
}

const pct = (value) => (value === null || value === undefined ? '—' : `${number(value, { maximumFractionDigits: 1 })}%`)
const margin = computed(() => pct(statement.value?.totals.margin))

const delta = (value) => (value === null || value === undefined ? '—' : `${value > 0 ? '+' : ''}${number(value, { maximumFractionDigits: 1 })}%`)
const comparison = computed(() => {
  const c = statement.value?.changes || {}
  return [
    { key: 'income', label: t('dashboard.income'), value: delta(c.income), tone: c.income >= 0 ? 'text-success' : 'text-error' },
    { key: 'expenses', label: t('dashboard.expenses'), value: delta(c.expenses), tone: c.expenses <= 0 ? 'text-success' : 'text-error' },
    { key: 'profit', label: t('statement.profit'), value: delta(c.profit), tone: c.profit >= 0 ? 'text-success' : 'text-error' },
  ]
})

const load = async () => {
  failed.value = false
  statement.value = null
  try {
    statement.value = (await reportsAPI.incomeStatement(range())).data
  } catch {
    failed.value = true
  }
}

const download = async () => {
  exporting.value = true
  try {
    const { from, to } = range()
    const res = await reportsAPI.incomeStatementXlsx({ from, to })
    const url = window.URL.createObjectURL(res.data)
    const link = document.createElement('a')
    link.href = url
    link.download = `estado-de-resultados-${from}_${to}.xlsx`
    link.click()
    window.URL.revokeObjectURL(url)
  } catch {
    failed.value = true
  } finally {
    exporting.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.statement-table {
  background: transparent !important;
}

.statement-table__group td {
  padding-top: 14px !important;
  color: var(--kf-text-secondary);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.statement-table__total td {
  font-weight: 700;
  border-top: 1px solid var(--kf-border-subtle);
}

.statement-table__profit td {
  font-size: 1.05rem;
  font-weight: 800;
  border-top: 2px solid var(--kf-border);
}

.statement-compare {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  color: var(--kf-text-secondary);
}
</style>
