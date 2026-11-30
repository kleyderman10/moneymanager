<template>
  <div>
    <div class="page-intro">
      <div class="page-intro__eyebrow">{{ t('profile.yourAccount') }}</div>
      <h1 :class="isMobile ? 'text-h5' : 'text-h4'">{{ t('nav.subscription') }}</h1>
      <p class="page-intro__subtitle">{{ t('subscription.subtitle') }}</p>
    </div>

    <v-alert v-if="billingStore.error" type="error" variant="tonal" closable class="mb-5">
      {{ billingStore.error }}
    </v-alert>

    <v-row v-if="billingStore.loading && !status">
      <v-col cols="12" md="7"><v-skeleton-loader type="card, article" /></v-col>
      <v-col cols="12" md="5"><v-skeleton-loader type="card" /></v-col>
    </v-row>

    <v-row v-else-if="status">
      <v-col cols="12" md="7">
        <v-card class="subscription-card h-100">
          <v-card-text class="pa-6 pa-sm-8">
            <div class="d-flex flex-wrap align-start justify-space-between ga-4 mb-6">
              <div>
                <div class="text-overline text-primary font-weight-bold">
                  {{ t('layout.brandName') }} {{ isBusinessTier ? t('subscription.tierBusiness') : t('subscription.tierPersonal') }}
                </div>
                <div class="subscription-price">{{ formattedPrice }}<span>{{ periodSuffix }}</span></div>
              </div>
              <v-chip :color="statusColor" variant="tonal" size="large" :prepend-icon="statusIcon">
                {{ statusLabel }}
              </v-chip>
            </div>

            <KfSegmented
              v-if="hasBusinessTier"
              v-model="planTier"
              :options="tierOptions"
              block
              class="mb-4"
              @update:model-value="pickRecommended"
            />

            <v-alert v-if="isBusinessTier" type="info" variant="tonal" density="comfortable" class="mb-4">
              <div class="font-weight-bold">{{ businessHeadline }}</div>
              <div class="text-body-2 mt-1">{{ businessDescription }}</div>
            </v-alert>

            <div v-if="status.canCheckout && visiblePlans.length" class="plan-selector mb-6">
              <v-item-group v-model="selectedPlanCode" mandatory>
                <v-row dense>
                  <v-col v-for="plan in visiblePlans" :key="plan.code" cols="12" sm="4">
                    <v-item v-slot="{ isSelected, toggle }" :value="plan.code">
                      <v-card
                        :variant="isSelected ? 'tonal' : 'outlined'"
                        :color="isSelected ? 'primary' : undefined"
                        class="plan-option pa-3"
                        @click="toggle"
                      >
                        <div class="d-flex align-center justify-space-between ga-1">
                          <span class="text-caption text-medium-emphasis">{{ planLabel(plan) }}</span>
                          <v-chip v-if="plan.code === recommendedPlanCode" color="primary" size="x-small" variant="flat">
                            {{ t('subscription.recommended') }}
                          </v-chip>
                        </div>
                        <div class="text-h6 font-weight-bold">{{ planPrice(plan) }}</div>
                        <div v-if="plan.intervalCount > 1" class="text-caption text-success">
                          {{ t('subscription.savePercent') }}
                        </div>
                        <div v-if="plan.code === recommendedPlanCode" class="text-caption text-medium-emphasis">
                          {{ t('subscription.monthlyEquivalent', { price: planMonthlyPrice(plan) }) }}
                        </div>
                      </v-card>
                    </v-item>
                  </v-col>
                </v-row>
              </v-item-group>
            </div>

            <v-alert :type="statusAlertType" variant="tonal" class="mb-6">
              <div class="font-weight-bold">{{ statusHeadline }}</div>
              <div class="text-body-2 mt-1">{{ statusDescription }}</div>
            </v-alert>

            <div v-if="status.status === 'trialing'" class="mb-6">
              <div class="d-flex justify-space-between text-body-2 mb-2">
                <span>{{ t('subscription.trialPeriod') }}</span>
                <strong>{{ t('subscription.daysRemaining', { days: status.daysRemaining }) }}</strong>
              </div>
              <v-progress-linear :model-value="trialProgress" color="primary" height="10" rounded />
              <div class="text-caption text-medium-emphasis mt-2">
                {{ t('subscription.endsOn', { date: formatDate(status.trialEndsAt) }) }}
              </div>
            </div>

            <v-list density="compact" class="subscription-features pa-0 mb-6">
              <v-list-item prepend-icon="mdi-check-circle-outline" :title="t('subscription.featureUnlimited')" />
              <v-list-item prepend-icon="mdi-check-circle-outline" :title="t('subscription.featureBudgets')" />
              <v-list-item prepend-icon="mdi-check-circle-outline" :title="t('subscription.featureReports')" />
              <template v-if="isBusinessTier">
                <v-list-item prepend-icon="mdi-storefront-outline" :title="t('subscription.featureBusinessProfiles')" />
                <v-list-item prepend-icon="mdi-file-excel-outline" :title="t('subscription.featureBusinessStatement')" />
                <v-list-item prepend-icon="mdi-account-check-outline" :title="t('subscription.featureBusinessIncludesPersonal')" />
              </template>
              <v-list-item
                prepend-icon="mdi-shield-lock-outline"
                :title="useNativeIAP ? t('subscription.paymentProtectedBy', { store: storeLabel }) : t('subscription.paymentProtectedByMercadoPago')"
              />
            </v-list>

            <v-btn
              v-if="status.canCheckout"
              color="primary"
              size="large"
              block
              prepend-icon="mdi-credit-card-outline"
              :loading="billingStore.actionLoading || billingStore.checkingNativeIAP"
              @click="startCheckout"
            >
              {{ status.status === 'incomplete' ? t('subscription.continuePaymentSetup') : t('subscription.subscribeFor', { price: formattedPrice }) }}
            </v-btn>

            <v-btn
              v-if="useNativeIAP"
              variant="text"
              block
              class="mt-2"
              :loading="restoreLoading"
              @click="restorePurchases"
            >
              {{ t('subscription.restorePurchases') }}
            </v-btn>

            <v-btn
              v-if="status.canCancel"
              variant="outlined"
              color="error"
              block
              class="mt-3"
              @click="cancelDialog = true"
            >
              {{ t('subscription.cancelRenewal') }}
            </v-btn>

            <div v-if="useNativeIAP" class="text-caption text-medium-emphasis mt-4">
              <p class="mb-2">
                {{ t('subscription.nativeIapDisclosure', { plan: displayedPlan?.name, price: formattedPrice, period: periodSuffix, store: storeLabel, manageHint }) }}
              </p>
              <a v-if="isApplePlatform" href="#" class="me-3" @click.prevent="openTerms">
                {{ t('subscription.termsOfUse') }}
              </a>
              <a href="#" @click.prevent="openPrivacyPolicy">{{ t('profile.viewPrivacyPolicy') }}</a>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="5">
        <v-card :title="t('subscription.summary')" class="mb-5">
          <v-card-text>
            <div class="summary-row">
              <span>{{ t('subscription.plan') }}</span><strong>{{ displayedPlan.name }}</strong>
            </div>
            <div class="summary-row">
              <span>{{ t('subscription.price') }}</span><strong>{{ formattedPrice }}</strong>
            </div>
            <div class="summary-row">
              <span>{{ t('subscription.frequency') }}</span><strong>{{ intervalLabel(displayedPlan.intervalCount) }}</strong>
            </div>
            <div v-if="status.currentPeriodEnd" class="summary-row">
              <span>{{ status.cancelAtPeriodEnd ? t('subscription.accessUntil') : t('subscription.nextCharge') }}</span>
              <strong>{{ formatDate(status.currentPeriodEnd) }}</strong>
            </div>
            <div v-if="status.graceEndsAt" class="summary-row">
              <span>{{ t('subscription.graceEnds') }}</span><strong>{{ formatDate(status.graceEndsAt) }}</strong>
            </div>
          </v-card-text>
        </v-card>

        <v-card :title="t('subscription.justPaid')">
          <v-card-text>
            <p class="text-body-2 text-medium-emphasis mb-4">
              {{ t('subscription.confirmationAutoHint') }}
            </p>
            <v-btn
              variant="outlined"
              color="primary"
              block
              prepend-icon="mdi-refresh"
              :loading="billingStore.actionLoading"
              @click="verifyPayment"
            >
              {{ t('subscription.checkStatus') }}
            </v-btn>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="7">
        <ReferralCard />
      </v-col>

      <v-col cols="12">
        <v-card :title="t('subscription.billingHistory')">
          <v-card-text v-if="!billingStore.payments.length" class="text-center text-medium-emphasis py-8">
            {{ t('subscription.noChargesYet') }}
          </v-card-text>
          <!-- Phones: one row per charge instead of a four-column table. -->
          <v-card-text v-else-if="isMobile" class="pt-0">
            <div v-for="payment in billingStore.payments" :key="payment._id" class="kf-row">
              <span class="kf-icon-tile"><v-icon size="20">mdi-receipt-text-outline</v-icon></span>
              <div class="kf-row__body">
                <div class="kf-row__title">{{ formatCurrency(payment.amount, payment.currency) }}</div>
                <div class="kf-row__meta">{{ formatDate(payment.paidAt || payment.createdAt) }} · {{ payment.providerPaymentId || payment.providerInvoiceId }}</div>
              </div>
              <v-chip :color="paymentColor(payment.status)" size="small" variant="tonal">{{ paymentLabel(payment.status) }}</v-chip>
            </div>
          </v-card-text>
          <v-table v-else>
            <thead>
              <tr>
                <th>{{ t('transactions.date') }}</th>
                <th>{{ t('subscription.status') }}</th>
                <th>{{ t('subscription.amount') }}</th>
                <th>{{ t('subscription.reference') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="payment in billingStore.payments" :key="payment._id">
                <td>{{ formatDate(payment.paidAt || payment.createdAt) }}</td>
                <td><v-chip :color="paymentColor(payment.status)" size="small" variant="tonal">{{ paymentLabel(payment.status) }}</v-chip></td>
                <td>{{ formatCurrency(payment.amount, payment.currency) }}</td>
                <td class="text-caption">{{ payment.providerPaymentId || payment.providerInvoiceId }}</td>
              </tr>
            </tbody>
          </v-table>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="cancelDialog" max-width="480">
      <v-card :title="t('subscription.cancelRenewal')">
        <v-card-text>
          {{ t('subscription.cancelRenewalBody') }}
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="cancelDialog = false">{{ t('subscription.goBack') }}</v-btn>
          <v-btn color="error" :loading="billingStore.actionLoading" @click="confirmCancel">{{ t('subscription.confirmCancellation') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useDisplay } from 'vuetify'
import { useSubscriptionStore } from '@/stores/subscriptions'
import { useSnackbar } from '@/stores/snackbar'
import { useLocale } from '@/composables/useLocale'
import { openLegalLink, PRIVACY_POLICY_URL, TERMS_URL } from '@/utils/legalLinks'
import { storeName, storeManageHint, planPurchasable } from '@/utils/nativeIAP'
import KfSegmented from '@/components/ui/KfSegmented.vue'
import ReferralCard from '@/components/ReferralCard.vue'

const { t } = useI18n()
const { money, date } = useLocale()
const { mobile } = useDisplay()
const isMobile = computed(() => mobile.value)
const route = useRoute()
const router = useRouter()
const billingStore = useSubscriptionStore()
const snackbar = useSnackbar()
const cancelDialog = ref(false)
const restoreLoading = ref(false)
const status = computed(() => billingStore.status)
// Keyed off the platform, not `isNativeIAPAvailable()`: on a native build this must be true even
// before the purchase plugin finishes loading, so the UI never falls back to showing
// an external checkout (see stores/subscriptions.js ensureNativeIAPReady).
const useNativeIAP = computed(() => billingStore.isNativePlatform())
const storeLabel = computed(() => storeName())
const manageHint = computed(() => storeManageHint())
// Apple requires a link to the licence terms on the paywall; Google does not, and pointing
// Android users at Apple's standard EULA would be wrong.
const isApplePlatform = computed(() => storeLabel.value === 'App Store')
const selectedPlanCode = ref(null)
const selectedPlan = computed(() => billingStore.plans.find((p) => p.code === selectedPlanCode.value))

// Personal / Negocios: la pestaña Negocios solo aparece si hay algún plan de negocio que se pueda
// comprar aquí (en la app nativa, solo con producto en la tienda).
const planTier = ref('personal')
const isBusinessTier = computed(() => planTier.value === 'business')
const plansOfTier = (tier) => billingStore.plans.filter((p) => (p.tier || 'personal') === tier && planPurchasable(p))
const hasBusinessTier = computed(() => plansOfTier('business').length > 0)
const visiblePlans = computed(() => plansOfTier(planTier.value))
const tierOptions = computed(() => [
  { value: 'personal', label: t('subscription.tierPersonal') },
  { value: 'business', label: t('subscription.tierBusiness') },
])
const business = computed(() => status.value?.business || {})
const businessHeadline = computed(() => {
  if (business.value.source === 'plan') return t('subscription.businessActive')
  if (business.value.source === 'trial') return t('subscription.businessTrialRunning', { date: formatDate(business.value.trialEndsAt) })
  if (business.value.trialAvailable) return t('subscription.businessTrialOffer', { days: 14 })
  return t('subscription.businessNeeded')
})
const businessDescription = computed(() => {
  const personalActive = status.value?.status === 'active' && !status.value?.plan?.code?.startsWith('business-')
  if (personalActive) return t('subscription.businessAfterPeriod')
  return business.value.trialAvailable ? t('subscription.businessTrialHow') : t('subscription.businessIncludes')
})
const pickRecommended = () => { selectedPlanCode.value = recommendedPlanCode.value || visiblePlans.value[0]?.code || null }

const intervalLabel = (count) => ({
  1: t('subscription.monthly'),
  3: t('subscription.quarterly'),
  12: t('subscription.yearly'),
}[count] || t('subscription.everyNMonths', { count }))
const periodSuffixFor = (count) => ({
  1: t('subscription.perMonth'),
  3: t('subscription.perQuarter'),
  12: t('subscription.perYear'),
}[count] || t('subscription.perNMonths', { count }))
const planLabel = (plan) => intervalLabel(plan.intervalCount)
// El plan más largo es el de mejor valor: se recomienda y se muestra su equivalente mensual.
const recommendedPlanCode = computed(() => visiblePlans.value.reduce(
  (best, plan) => (!best || plan.intervalCount > best.intervalCount ? plan : best),
  null,
)?.code)
const planMonthlyPrice = (plan) => (useNativeIAP.value
  ? `US$${(plan.usdAmount / plan.intervalCount).toFixed(2)}`
  : formatCurrency(Math.round(plan.amount / plan.intervalCount), plan.currency))
const planPrice = (plan) => (useNativeIAP.value ? `US$${plan.usdAmount}` : formatCurrency(plan.amount, plan.currency))

// The plan whose price is on screen, so the renewal disclosure never pairs one plan's name with
// another plan's price: the one being picked during checkout, otherwise the current one.
const displayedPlan = computed(() => (status.value?.canCheckout && selectedPlan.value) || status.value?.plan)
const formattedPrice = computed(() => {
  if (status.value?.canCheckout && selectedPlan.value) return planPrice(selectedPlan.value)
  return formatCurrency(status.value?.plan?.amount || 15000, status.value?.plan?.currency || 'COP')
})
const periodSuffix = computed(() => {
  const count = status.value?.canCheckout
    ? selectedPlan.value?.intervalCount
    : status.value?.plan?.intervalCount
  return periodSuffixFor(count || 3)
})
const trialProgress = computed(() => {
  const trialDays = status.value?.trialDays ?? 45
  const remaining = status.value?.daysRemaining ?? trialDays
  if (trialDays === 0) return 100
  return Math.min(100, Math.max(0, ((trialDays - remaining) / trialDays) * 100))
})

const statusLabel = computed(() => ({
  trialing: t('subscription.statusTrialing'),
  active: t('subscription.statusActive'),
  past_due: t('subscription.statusPastDue'),
  canceled: t('subscription.statusCanceled'),
  incomplete: t('subscription.statusIncomplete'),
  expired: t('subscription.statusExpired'),
  exempt: t('subscription.statusExempt'),
}[status.value?.status] || t('subscription.statusNone')))
const statusColor = computed(() => ({
  trialing: 'info', active: 'success', past_due: 'warning', canceled: 'warning',
  incomplete: 'warning', expired: 'error', exempt: 'success',
}[status.value?.status] || 'default'))
const statusIcon = computed(() => ({
  trialing: 'mdi-clock-outline', active: 'mdi-check-decagram-outline', past_due: 'mdi-alert-outline',
  canceled: 'mdi-calendar-remove-outline', incomplete: 'mdi-credit-card-clock-outline',
  expired: 'mdi-lock-outline', exempt: 'mdi-star-outline',
}[status.value?.status] || 'mdi-information-outline'))
const statusAlertType = computed(() => ({
  active: 'success', trialing: 'info', exempt: 'success', past_due: 'warning',
  canceled: 'warning', incomplete: 'warning', expired: 'error',
}[status.value?.status] || 'info'))
const statusHeadline = computed(() => ({
  trialing: t('subscription.headlineTrialing'),
  active: t('subscription.headlineActive'),
  past_due: t('subscription.headlinePastDue'),
  canceled: t('subscription.headlineCanceled'),
  incomplete: t('subscription.headlineIncomplete'),
  expired: t('subscription.headlineExpired'),
  exempt: t('subscription.headlineExempt'),
}[status.value?.status] || t('subscription.headlineDefault')))
const statusDescription = computed(() => {
  if (status.value?.status === 'trialing') return t('subscription.descTrialing', { days: status.value.daysRemaining, brand: t('layout.brandName') })
  if (status.value?.status === 'active') return t('subscription.descActive', { price: formattedPrice.value })
  if (status.value?.status === 'past_due') return t('subscription.descPastDue')
  if (status.value?.status === 'canceled') return t('subscription.descCanceled', { date: formatDate(status.value.currentPeriodEnd) })
  if (status.value?.status === 'incomplete') return t('subscription.descIncomplete')
  if (status.value?.status === 'expired') return t('subscription.descExpired')
  return status.value?.statusReason || t('subscription.descDefault')
})

function formatCurrency(amount, currency) {
  return money(amount || 0, currency)
}

function formatDate(value) {
  if (!value) return '—'
  return date(value, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

const paymentLabel = (value) => ({
  approved: t('subscription.paymentApproved'),
  pending: t('subscription.paymentPending'),
  rejected: t('subscription.paymentRejected'),
  canceled: t('subscription.paymentCanceled'),
  refunded: t('subscription.paymentRefunded'),
  charged_back: t('subscription.paymentChargedBack'),
}[value] || value)
const paymentColor = (value) => ({
  approved: 'success', pending: 'warning', rejected: 'error', canceled: 'default',
  refunded: 'info', charged_back: 'error',
}[value] || 'default')

const startCheckout = async () => {
  const planCode = selectedPlanCode.value
  if (useNativeIAP.value) {
    const ready = billingStore.nativeIAPReady || await billingStore.ensureNativeIAPReady()
    if (!ready) {
      snackbar.error(t('subscription.appStoreConnectError'))
      return
    }
    const result = await billingStore.purchaseWithStore(planCode)
    if (!result.success) snackbar.error(result.message)
    return
  }
  const result = await billingStore.createCheckout(planCode)
  if (!result.success) snackbar.error(result.message)
}

const restorePurchases = async () => {
  restoreLoading.value = true
  const result = await billingStore.restorePurchases()
  restoreLoading.value = false
  if (!result.success) return snackbar.error(result.message)
  if (result.hasEntitlement) snackbar.success(t('subscription.restored'))
  else snackbar.info(t('subscription.noPreviousPurchases', { store: storeLabel.value }))
}

const openTerms = () => openLegalLink(TERMS_URL)
const openPrivacyPolicy = () => openLegalLink(PRIVACY_POLICY_URL)

const verifyPayment = async () => {
  const result = await billingStore.sync()
  await billingStore.fetchPayments()
  if (!result.success) return snackbar.error(result.message)
  if (result.status.status === 'active') snackbar.success(t('subscription.paymentConfirmed'))
  else snackbar.info(t('subscription.paymentStillProcessing'))
}

const confirmCancel = async () => {
  const result = await billingStore.cancel()
  cancelDialog.value = false
  if (result.success) snackbar.success(t('subscription.renewalCanceled'))
  else snackbar.error(result.message)
}

onMounted(async () => {
  if (useNativeIAP.value) billingStore.ensureNativeIAPReady()
  await billingStore.fetchStatus(true)
  await billingStore.fetchPayments()
  await billingStore.fetchPlans()
  // Quien aún no paga empieza con el plan recomendado; con un pago a medias se conserva su plan.
  if (status.value?.plan?.code?.startsWith('business-') && status.value?.status !== 'trialing') planTier.value = 'business'
  if (route.query.tier === 'business' && hasBusinessTier.value) planTier.value = 'business'
  selectedPlanCode.value = (status.value?.status === 'incomplete' && status.value?.plan?.code)
    || (status.value?.canCheckout && recommendedPlanCode.value)
    || status.value?.plan?.code
    || visiblePlans.value[0]?.code
    || null
  if (route.query.checkout === 'return') {
    await verifyPayment()
    await router.replace({ name: 'Subscription' })
  }
})
</script>

<style scoped>
.subscription-card {
  overflow: hidden;
  background: radial-gradient(circle at 100% 0, rgba(21, 154, 114, 0.1), transparent 22rem), var(--knexura-surface);
}

.subscription-price {
  color: var(--finance-ink);
  font-size: clamp(2rem, 5vw, 3rem);
  font-weight: 800;
  letter-spacing: -0.05em;
}

.subscription-price span {
  margin-left: 6px;
  color: var(--finance-muted);
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: 0;
}

.subscription-features :deep(.v-list-item-title) {
  overflow: visible;
  white-space: normal;
  text-overflow: clip;
  line-height: 1.35;
}

.subscription-features :deep(.v-list-item) {
  align-items: flex-start;
  padding-block: 6px;
}

.subscription-features :deep(.v-list-item__prepend) {
  color: var(--finance-primary);
}

.plan-option {
  cursor: pointer;
  text-align: center;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 12px 0;
  border-bottom: 1px solid var(--finance-line);
  font-size: 0.9rem;
}

.summary-row:last-child {
  border-bottom: 0;
}

.summary-row span {
  color: var(--finance-muted);
}

.summary-row strong {
  text-align: right;
}
</style>
