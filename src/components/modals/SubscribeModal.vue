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
import { computed, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import AppButton from '@/components/common/AppButton.vue'
import AppCheckbox from '@/components/common/AppCheckbox.vue'
import AppModal from '@/components/common/AppModal.vue'
import AppSelect from '@/components/common/AppSelect.vue'
import { Input } from '@/components/ui/input'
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

const categoryOptions = computed(() =>
  subscriptionsStore.categories.map((cat) => ({ value: cat.id, label: cat.title })),
)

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
        <label class="block text-xs font-medium text-muted-foreground">
          {{ t('modal.subscribe.urlLabel') }}
        </label>
        <div class="flex gap-2">
          <Input
            v-model="feedUrl"
            data-testid="subscribe-url-input"
            type="url"
            placeholder="https://example.com/feed.xml"
            class="flex-1"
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
            'w-full text-left px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors',
            feedUrl === item.url
              ? 'border-primary bg-primary/10'
              : 'border-border hover:bg-accent',
          ]"
          @click="feedUrl = item.url"
        >
          <p class="font-medium text-foreground truncate">{{ item.title }}</p>
          <p class="text-muted-foreground truncate">{{ item.url }}</p>
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
        <div class="space-y-1.5">
          <span class="block text-xs font-medium text-muted-foreground">
            {{ t('modal.subscribe.category') }}
          </span>
          <AppSelect
            :model-value="categoryId"
            :options="categoryOptions"
            @update:model-value="(val) => (categoryId = Number(val))"
          />
        </div>

        <div class="pb-1.5">
          <AppCheckbox v-model="crawler" :label="t('modal.subscribe.crawler')" />
        </div>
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

      <div class="pt-4 border-t border-border flex items-center justify-between gap-2">
        <span class="text-xs font-medium text-muted-foreground">
          {{ t('modal.subscribe.opmlSection') }}
        </span>
        <div class="flex items-center gap-2">
          <label class="inline-flex items-center gap-1.5 px-3 h-7 rounded-md border border-border bg-background text-xs font-medium hover:bg-accent cursor-pointer shadow-2xs transition-colors">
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
