<script lang="ts">
/**
 * Batch feed operations modal: inspect and refresh errored feeds, filter feeds by
 * URL/title, preview host replacements (e.g. RSSHub instance migration), and apply in bulk.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '@/components/common/AppButton.vue'
import AppModal from '@/components/common/AppModal.vue'
import { useI18n } from '@/composables/useI18n'
import { useToast } from '@/composables/useToast'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import { filterFeedsByPattern, replaceFeedHost } from '@/utils/rssUrl'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const subscriptionsStore = useSubscriptionsStore()
const { t } = useI18n()
const { showToast } = useToast()

const filterPattern = ref('')
const newHost = ref('')
const isWorking = ref(false)

const matchedFeeds = computed(() =>
  filterFeedsByPattern(subscriptionsStore.feeds, filterPattern.value),
)

async function handleRefreshErrored(): Promise<void> {
  isWorking.value = true
  try {
    const count = await subscriptionsStore.refreshErroredFeeds()
    showToast(`Refreshed ${count} feeds`, 'success')
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Refresh failed', 'error')
  } finally {
    isWorking.value = false
  }
}

async function handleApplyHost(): Promise<void> {
  if (!newHost.value.trim() || matchedFeeds.value.length === 0) return
  isWorking.value = true
  try {
    const ids = matchedFeeds.value.map((f) => f.id)
    const count = await subscriptionsStore.batchReplaceHost(ids, newHost.value.trim())
    showToast(`Updated ${count} feeds`, 'success')
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Batch update failed', 'error')
  } finally {
    isWorking.value = false
  }
}
</script>

<template>
  <AppModal :open="open" :title="t('modal.batch.title')" max-width-class="max-w-xl" @close="emit('close')">
    <div class="space-y-6 text-xs">
      <!-- Section 1: Errored feeds -->
      <section class="space-y-2.5">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">
            {{ t('modal.batch.errored') }} ({{ subscriptionsStore.erroredFeeds.length }})
          </h3>
          <AppButton
            v-if="subscriptionsStore.erroredFeeds.length > 0"
            size="sm"
            variant="primary"
            :loading="isWorking"
            @click="handleRefreshErrored"
          >
            {{ t('modal.batch.refreshErrored') }}
          </AppButton>
        </div>

        <p
          v-if="subscriptionsStore.erroredFeeds.length === 0"
          class="text-[var(--text-secondary)] bg-[var(--bg-elevated)] p-3 rounded-xl"
        >
          {{ t('modal.batch.noErrors') }}
        </p>

        <ul v-else class="space-y-1.5 max-h-36 overflow-y-auto">
          <li
            v-for="feed in subscriptionsStore.erroredFeeds"
            :key="feed.id"
            class="p-2.5 rounded-xl bg-[var(--color-danger)]/8 border border-[var(--color-danger)]/20 flex items-center justify-between gap-2"
          >
            <div class="min-w-0">
              <p class="font-medium text-[var(--text-primary)] truncate">{{ feed.title }}</p>
              <p class="text-[var(--color-danger)] truncate">{{ feed.parsing_error_message }}</p>
            </div>
          </li>
        </ul>
      </section>

      <!-- Section 2: Batch Host Replacement -->
      <section class="space-y-3 pt-4 border-t border-[var(--border-hairline)]">
        <h3 class="text-sm font-semibold">{{ t('modal.batch.replaceHost') }}</h3>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            v-model="filterPattern"
            data-testid="batch-filter-input"
            type="text"
            :placeholder="t('modal.batch.filterPattern')"
            class="h-9 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
          />
          <input
            v-model="newHost"
            data-testid="batch-host-input"
            type="text"
            :placeholder="t('modal.batch.newHost')"
            class="h-9 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
          />
        </div>

        <div class="max-h-40 overflow-y-auto rounded-xl border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
          <div
            v-for="feed in matchedFeeds"
            :key="feed.id"
            class="px-3 py-2 space-y-0.5 bg-[var(--bg-elevated)]/60"
          >
            <p class="font-medium text-[var(--text-primary)] truncate">{{ feed.title }}</p>
            <p class="text-[11px] text-[var(--text-tertiary)] truncate">{{ feed.feed_url }}</p>
            <p v-if="newHost.trim()" class="text-[11px] text-[var(--accent)] truncate">
              → {{ replaceFeedHost(feed.feed_url, newHost) }}
            </p>
          </div>
        </div>

        <div class="flex justify-end">
          <AppButton
            data-testid="batch-apply-host-btn"
            variant="primary"
            :disabled="!newHost.trim() || matchedFeeds.length === 0"
            :loading="isWorking"
            @click="handleApplyHost"
          >
            {{ t('modal.batch.applyHost') }} ({{ matchedFeeds.length }})
          </AppButton>
        </div>
      </section>
    </div>
  </AppModal>
</template>
