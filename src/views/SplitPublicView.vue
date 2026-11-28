<template>
  <v-container class="split-public d-flex align-center justify-center">
    <v-card max-width="440" width="100%" class="pa-2">
      <div v-if="loading" class="text-center pa-8"><v-progress-circular indeterminate color="primary" /></div>

      <template v-else-if="info">
        <v-card-title>{{ info.title }}</v-card-title>
        <v-card-text>
          <div class="text-body-2 text-medium-emphasis">{{ t('splits.publicFrom', { name: info.ownerName }) }}</div>
          <div class="kf-amount text-h4 my-3">{{ money(info.amount, info.currency) }}</div>
          <div class="text-caption text-medium-emphasis">{{ t('splits.publicFor', { name: info.participantName }) }} · {{ date(info.date) }}</div>
          <v-alert v-if="done" type="success" variant="tonal" class="mt-4">{{ t('splits.publicDone') }}</v-alert>
          <v-alert v-else-if="suggestApp" type="info" variant="tonal" class="mt-4">{{ t('splits.publicLinkedHint') }}</v-alert>
          <v-alert v-else-if="!loggedIn" type="info" variant="tonal" class="mt-4">{{ t('splits.publicLogin') }}</v-alert>
        </v-card-text>
        <v-card-actions v-if="!done && suggestApp" class="flex-column ga-2">
          <v-btn color="primary" block variant="flat" :href="appUrl" prepend-icon="mdi-open-in-app">{{ t('splits.publicOpenInApp') }}</v-btn>
          <v-btn block variant="text" @click="continueWeb = true">{{ t('splits.publicContinueWeb') }}</v-btn>
        </v-card-actions>
        <v-card-actions v-else-if="!done">
          <v-btn v-if="!loggedIn" color="primary" block variant="flat" @click="goLogin">{{ t('splits.publicLoginBtn') }}</v-btn>
          <v-btn v-else color="primary" block variant="flat" :loading="accepting" @click="accept">{{ t('splits.accept') }}</v-btn>
        </v-card-actions>
        <v-card-actions v-else>
          <v-btn color="primary" block variant="tonal" @click="router.push('/splits')">{{ t('splits.publicOpenApp') }}</v-btn>
        </v-card-actions>

        <section v-if="showDownload" class="download-banner" :aria-label="t('splits.downloadTitle')">
          <div class="download-banner__title">{{ t('splits.downloadTitle') }}</div>
          <p class="download-banner__text">{{ t('splits.downloadText') }}</p>
          <div class="d-flex flex-wrap ga-2">
            <v-btn :href="appUrl" variant="tonal" color="primary" size="small" prepend-icon="mdi-open-in-app">{{ t('splits.downloadHaveApp') }}</v-btn>
            <v-btn :href="PLAY_STORE_URL" target="_blank" rel="noopener" variant="outlined" size="small" prepend-icon="mdi-google-play">Google Play</v-btn>
            <v-btn :href="APP_STORE_URL" target="_blank" rel="noopener" variant="outlined" size="small" prepend-icon="mdi-apple">App Store</v-btn>
            <v-btn variant="text" size="small" @click="router.push('/register')">{{ t('splits.downloadWeb') }}</v-btn>
          </div>
        </section>
      </template>

      <v-card-text v-else class="text-center">
        <v-icon size="x-large" color="warning">mdi-link-off</v-icon>
        <div class="mt-2">{{ t('splits.publicInvalid') }}</div>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Capacitor } from '@capacitor/core'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { splitsAPI } from '@/api'
import { useSnackbar } from '@/stores/snackbar'
import { useLocale } from '@/composables/useLocale'

const { t } = useI18n()
const { money, date } = useLocale()
const route = useRoute()
const router = useRouter()
const snackbar = useSnackbar()

const token = route.params.token
const loggedIn = Boolean(localStorage.getItem('accessToken'))
const loading = ref(true)
const accepting = ref(false)
const done = ref(false)
const info = ref(null)
const continueWeb = ref(false)

// Quien ya tiene Knexura Flow no debería iniciar sesión en el navegador: se le lleva a la app.
const appUrl = `knexuraflow://split/${encodeURIComponent(token)}`
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=online.knexura.moneymanager'
const APP_STORE_URL = 'https://apps.apple.com/app/id6811473215'
// Quien llega desde un enlace compartido y aún no tiene cuenta: invitación a descargar la app.
const showDownload = computed(() => !Capacitor.isNativePlatform() && !loggedIn && !suggestApp.value)
const suggestApp = computed(() => Boolean(info.value?.linked) && !Capacitor.isNativePlatform() && !continueWeb.value)

onMounted(async () => {
  try {
    info.value = (await splitsAPI.getShared(token)).data
  } catch {
    info.value = null
  }
  loading.value = false
  // Dentro de la app y con sesión: directo a "Recibidas", sin pasos extra.
  if (info.value?.linked && Capacitor.isNativePlatform() && loggedIn) {
    router.replace({ path: '/splits', query: { tab: 'received' } })
  }
})

// Tras iniciar sesión o registrarse, el usuario vuelve a esta misma pantalla.
const goLogin = () => router.push({ name: 'Login', query: { redirect: route.fullPath } })

const accept = async () => {
  accepting.value = true
  try {
    await splitsAPI.acceptShared(token)
    done.value = true
  } catch (error) {
    snackbar.error(error?.response?.data?.message || t('splits.saveError'))
  }
  accepting.value = false
}
</script>

<style scoped>
.split-public { min-height: 100vh; }
.download-banner { margin: 0.5rem 1rem 1rem; padding: 1rem; border-radius: 12px; border: 1px solid rgba(var(--v-theme-primary), 0.35); background: rgba(var(--v-theme-primary), 0.08); }
.download-banner__title { font-weight: 700; margin-bottom: 0.25rem; }
.download-banner__text { font-size: 0.875rem; margin: 0 0 0.75rem; opacity: 0.8; }
</style>
