<template>
  <v-card :title="t('referral.title')" :subtitle="t('referral.subtitle', { days: info?.bonusDays ?? 30 })">
    <v-card-text v-if="info">
      <div class="referral-code" :aria-label="t('referral.yourCode')">{{ info.code }}</div>
      <div class="text-body-2 text-medium-emphasis mb-4">
        {{ t('referral.stats', { invited: info.invited, rewarded: info.rewarded }) }}
      </div>
      <div class="d-flex flex-wrap ga-2">
        <v-btn color="primary" prepend-icon="mdi-share-variant-outline" @click="share">{{ t('referral.share') }}</v-btn>
        <v-btn variant="outlined" prepend-icon="mdi-content-copy" @click="copyCode">{{ t('referral.copyCode') }}</v-btn>
      </div>
    </v-card-text>
    <v-card-text v-else-if="failed" class="text-medium-emphasis">{{ t('referral.loadError') }}</v-card-text>
    <v-skeleton-loader v-else type="paragraph" />
  </v-card>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { referralsAPI } from '@/api'
import { useSnackbar } from '@/stores/snackbar'
import { buildSplitUrl, shareLink } from '@/utils/shareLink'

const { t } = useI18n()
const snackbar = useSnackbar()
const info = ref(null)
const failed = ref(false)

onMounted(async () => {
  try {
    info.value = (await referralsAPI.me()).data
  } catch {
    failed.value = true
  }
})

const share = async () => {
  const url = buildSplitUrl(`/register?ref=${info.value.code}`)
  try {
    const result = await shareLink({ title: t('referral.shareTitle'), text: t('referral.shareText', { days: info.value.bonusDays }), url })
    if (result === 'copied') snackbar.success(t('referral.linkCopied'))
  } catch {
    snackbar.error(t('referral.loadError'))
  }
}

const copyCode = async () => {
  try {
    await navigator.clipboard.writeText(info.value.code)
    snackbar.success(t('referral.codeCopied'))
  } catch {
    snackbar.error(t('referral.loadError'))
  }
}
</script>

<style scoped>
.referral-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 1.75rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  margin-bottom: 0.5rem;
  user-select: all;
}
</style>
