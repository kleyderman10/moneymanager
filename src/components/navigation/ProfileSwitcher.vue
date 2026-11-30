<template>
  <div class="kf-profiles">
    <v-menu location="top" :close-on-content-click="true">
      <template #activator="{ props: menu }">
        <button
          v-bind="menu"
          type="button"
          class="kf-profiles__current"
          :class="{ 'kf-profiles__current--biz': profiles.isBusiness }"
          :aria-label="t('profiles.switchTitle')"
        >
          <v-icon :icon="profiles.isBusiness ? 'mdi-storefront-outline' : 'mdi-account-outline'" size="20" />
          <span class="kf-profiles__copy">
            <small>{{ profiles.isBusiness ? t('profiles.business') : t('profiles.personal') }}</small>
            <strong>{{ profiles.active?.name }}</strong>
          </span>
          <v-icon icon="mdi-unfold-more-horizontal" size="18" />
        </button>
      </template>

      <v-list density="comfortable" class="kf-profiles__menu">
        <v-list-subheader>{{ t('profiles.switchTitle') }}</v-list-subheader>
        <v-list-item
          prepend-icon="mdi-account-outline"
          :title="profiles.personal?.name"
          :subtitle="t('profiles.personal')"
          :active="!profiles.isBusiness"
          @click="profiles.select(null)"
        />
        <v-list-item
          v-for="biz in profiles.businesses"
          :key="biz.id"
          prepend-icon="mdi-storefront-outline"
          :title="biz.name"
          :subtitle="t('profiles.business')"
          :active="biz.id === profiles.activeId"
          @click="profiles.select(biz.id)"
        />
        <v-divider class="my-1" />
        <v-list-item
          prepend-icon="mdi-plus"
          :title="t('profiles.add')"
          :subtitle="profiles.canCreate ? undefined : t('profiles.limit', { max: profiles.max })"
          :disabled="!profiles.canCreate"
          @click="dialog = true"
        />
      </v-list>
    </v-menu>

    <v-dialog v-model="dialog" max-width="420">
      <v-card class="pa-2">
        <v-card-title>{{ t('profiles.add') }}</v-card-title>
        <v-card-text>
          <v-text-field
            v-model="name"
            :label="t('profiles.nameLabel')"
            :hint="t('profiles.nameHint')"
            persistent-hint
            maxlength="60"
            autofocus
            @keyup.enter="submit"
          />
          <v-alert v-if="profiles.trialAvailable && !error" type="info" variant="tonal" density="compact" class="mt-3">
            {{ t('profiles.trialNotice', { days: 14 }) }}
          </v-alert>
          <v-alert v-if="error" :type="planRequired ? 'warning' : 'error'" variant="tonal" density="compact" class="mt-3">
            {{ error }}
            <div v-if="planRequired" class="mt-2">
              <v-btn size="small" color="primary" variant="flat" @click="goToPlans">{{ t('profiles.seePlans') }}</v-btn>
            </div>
          </v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">{{ t('profiles.cancel') }}</v-btn>
          <v-btn color="primary" variant="flat" :loading="saving" :disabled="name.trim().length < 2" @click="submit">
            {{ t('profiles.create') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useProfileStore } from '@/stores/profile'

const { t } = useI18n()
const profiles = useProfileStore()

const dialog = ref(false)
const name = ref('')
const saving = ref(false)
const error = ref('')
const planRequired = ref(false)
const router = useRouter()

const submit = async () => {
  if (name.value.trim().length < 2 || saving.value) return
  saving.value = true
  error.value = ''
  planRequired.value = false
  const result = await profiles.create(name.value.trim())
  saving.value = false
  if (!result.success) {
    planRequired.value = result.code === 'BUSINESS_PLAN_REQUIRED'
    error.value = result.message || t('profiles.createError')
  }
}

const goToPlans = () => {
  dialog.value = false
  router.push({ name: 'Subscription', query: { tier: 'business' } })
}
</script>

<style scoped>
.kf-profiles {
  margin: 8px 12px 0;
}

.kf-profiles__current {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 48px;
  padding: 8px 12px;
  border: 1px solid var(--kf-border-subtle);
  border-radius: var(--kf-radius);
  background: var(--kf-gradient-card);
  color: var(--kf-text);
  text-align: left;
  cursor: pointer;
}

.kf-profiles__current--biz {
  border-color: var(--kf-warning);
}

.kf-profiles__current--biz .v-icon,
.kf-profiles__current--biz .kf-profiles__copy small {
  color: var(--kf-warning);
}

.kf-profiles__copy {
  min-width: 0;
  flex: 1 1 auto;
}

.kf-profiles__copy small,
.kf-profiles__copy strong {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kf-profiles__copy small {
  color: var(--kf-text-secondary);
  font-size: 0.68rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.kf-profiles__copy strong {
  font-size: 0.86rem;
}

.kf-profiles__menu {
  min-width: 240px;
}
</style>
