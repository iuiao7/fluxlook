<script lang="ts">
/**
 * Modal dialog for discovering and subscribing to RSS/Atom/JSON feeds
 * and importing/exporting OPML subscription backups.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import AppButton from '@/components/common/AppButton.vue'
import AppModal from '@/components/common/AppModal.vue'
import { useI18n } from '@/composables/useI18n'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import type { FeedDiscoverResult } from '@/types'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const authStore = useAuthStore()
const subscriptionsStore = useSubscriptionsStore()
const { t } = useI18n()
const { showToast } = useToast()

const feedUrl = ref('')
const categoryId = ref<number>(0)
const crawler = ref(false)
const discovered = ref<FeedDiscoverResult[]>([])
const isDiscovering = ref(false)
const isSubmitting = ref(false)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      categoryId.value = subscriptionsStore.categories[0]?.id ?? 0
      discovered.value = []
    }
  },
  { immediate: true },
)

async function handleDiscover(): Promise<void> {
  if (!authStore.api || !feedUrl.value.trim()) return
  isDiscovering.value = true
  try {
    discovered.value = await authStore.api.discoverFeeds(feedUrl.value.trim())
    const firstCandidate = discovered.value[0]
    if (firstCandidate) {
      feedUrl.value = firstCandidate.url
    }
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Discovery failed', 'error')
  } finally {
    isDiscovering.value = false
  }
}

async function handleSubscribe(): Promise<void> {
  if (!feedUrl.value.trim()) return
  isSubmitting.value = true
  try {
    await subscriptionsStore.createFeed({
      feed_url: feedUrl.value.trim(),
      category_id: categoryId.value,
      crawler: crawler.value,
    })
    showToast(t('modal.subscribe.add'), 'success')
    feedUrl.value = ''
    emit('close')
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Subscribe failed', 'error')
  } finally {
    isSubmitting.value = false
  }
}

async function handleImportOpml(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file || !authStore.api) return
  try {
    const xml = await file.text()
    await authStore.api.importOpml(xml)
    await subscriptionsStore.fetchAll()
    showToast('OPML imported', 'success')
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'OPML import failed', 'error')
  } finally {
    input.value = ''
  }
}

async function handleExportOpml(): Promise<void> {
  if (!authStore.api) return
  try {
    const xml = await authStore.api.exportOpml()
    const blob = new Blob([xml], { type: 'application/xml' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'fluxlook-subscriptions.opml'
    link.click()
    URL.revokeObjectURL(url)
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'OPML export failed', 'error')
  }
}
</script>

<template>
  <AppModal :open="open" :title="t('modal.subscribe.title')" @close="emit('close')">
    <div class="space-y-5 text-sm">
      <div class="space-y-2">
        <label class="block text-xs font-medium text-[var(--text-secondary)]">
          {{ t('modal.subscribe.urlLabel') }}
        </label>
        <div class="flex gap-2">
          <input
            v-model="feedUrl"
            data-testid="subscribe-url-input"
            type="url"
            placeholder="https://example.com/feed.xml"
            class="flex-1 h-9 px-3 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)]"
          />
          <AppButton data-testid="discover-btn" :loading="isDiscovering" @click="handleDiscover">
            {{ t('modal.subscribe.discover') }}
          </AppButton>
        </div>
      </div>

      <div v-if="discovered.length > 0" class="space-y-1.5">
        <button
          v-for="item in discovered"
          :key="item.url"
          type="button"
          data-testid="discover-candidate"
          :class="[
            'w-full text-left px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors',
            feedUrl === item.url
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border-hairline)] hover:bg-[var(--bg-hover)]',
          ]"
          @click="feedUrl = item.url"
        >
          <p class="font-medium text-[var(--text-primary)] truncate">{{ item.title }}</p>
          <p class="text-[var(--text-tertiary)] truncate">{{ item.url }}</p>
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label class="block space-y-1.5">
          <span class="block text-xs font-medium text-[var(--text-secondary)]">
            {{ t('modal.subscribe.category') }}
          </span>
          <select
            v-model.number="categoryId"
            class="w-full h-9 px-3 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)]"
          >
            <option v-for="cat in subscriptionsStore.categories" :key="cat.id" :value="cat.id">
              {{ cat.title }}
            </option>
          </select>
        </label>

        <label class="flex items-center gap-2 text-xs text-[var(--text-secondary)] pt-6 cursor-pointer">
          <input v-model="crawler" type="checkbox" class="accent-[var(--accent)]" />
          <span>{{ t('modal.subscribe.crawler') }}</span>
        </label>
      </div>

      <div class="flex justify-end">
        <AppButton
          data-testid="subscribe-submit-btn"
          variant="primary"
          :loading="isSubmitting"
          :disabled="!feedUrl.trim()"
          @click="handleSubscribe"
        >
          {{ t('modal.subscribe.add') }}
        </AppButton>
      </div>

      <div class="pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
        <span class="text-xs font-medium text-[var(--text-secondary)]">
          {{ t('modal.subscribe.opmlSection') }}
        </span>
        <div class="flex items-center gap-2">
          <label class="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium hover:bg-[var(--bg-hover)] cursor-pointer">
            <Icon icon="mingcute:upload-2-line" class="w-3.5 h-3.5" />
            <span>{{ t('modal.subscribe.importOpml') }}</span>
            <input type="file" accept=".opml,.xml" class="hidden" @change="handleImportOpml" />
          </label>
          <AppButton size="sm" @click="handleExportOpml">
            <Icon icon="mingcute:download-2-line" class="w-3.5 h-3.5" />
            {{ t('modal.subscribe.exportOpml') }}
          </AppButton>
        </div>
      </div>
    </div>
  </AppModal>
</template>
