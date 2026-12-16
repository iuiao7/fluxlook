<script lang="ts">
/**
 * Modal editor for updating a subscribed feed's title, category, crawler options,
 * regex filter rules, cache settings, or unsubscribing.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import AppButton from '@/components/common/AppButton.vue'
import AppModal from '@/components/common/AppModal.vue'
import { useI18n } from '@/composables/useI18n'
import { useToast } from '@/composables/useToast'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import type { MinifluxFeed } from '@/types'

const props = defineProps<{
  open: boolean
  feed: MinifluxFeed | null
}>()

const emit = defineEmits<{
  close: []
}>()

const subscriptionsStore = useSubscriptionsStore()
const { t } = useI18n()
const { showToast } = useToast()

const isSaving = ref(false)
const form = reactive({
  title: '',
  feed_url: '',
  category_id: 0,
  crawler: false,
  blocklist_rules: '',
  keeplist_rules: '',
  scraper_rules: '',
  ignore_http_cache: false,
  disabled: false,
})

watch(
  () => props.feed,
  (nextFeed) => {
    if (!nextFeed) return
    form.title = nextFeed.title
    form.feed_url = nextFeed.feed_url
    form.category_id = nextFeed.category.id
    form.crawler = nextFeed.crawler
    form.blocklist_rules = nextFeed.blocklist_rules
    form.keeplist_rules = nextFeed.keeplist_rules
    form.scraper_rules = nextFeed.scraper_rules
    form.ignore_http_cache = nextFeed.ignore_http_cache
    form.disabled = nextFeed.disabled
  },
  { immediate: true },
)

async function handleSave(): Promise<void> {
  if (!props.feed) return
  isSaving.value = true
  try {
    await subscriptionsStore.updateFeed(props.feed.id, { ...form })
    showToast(t('common.save'), 'success')
    emit('close')
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Save failed', 'error')
  } finally {
    isSaving.value = false
  }
}

async function handleDelete(): Promise<void> {
  if (!props.feed) return
  isSaving.value = true
  try {
    await subscriptionsStore.deleteFeed(props.feed.id)
    showToast(t('common.delete'), 'success')
    emit('close')
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Delete failed', 'error')
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <AppModal :open="open && feed !== null" :title="t('modal.feedEdit.title')" @close="emit('close')">
    <form class="space-y-3.5 text-xs" @submit.prevent="handleSave">
      <label class="block space-y-1">
        <span class="font-medium text-[var(--text-secondary)]">{{ t('modal.feedEdit.feedTitle') }}</span>
        <input
          v-model="form.title"
          type="text"
          required
          class="w-full h-9 px-3 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
        />
      </label>

      <label class="block space-y-1">
        <span class="font-medium text-[var(--text-secondary)]">Feed URL</span>
        <input
          v-model="form.feed_url"
          type="url"
          required
          class="w-full h-9 px-3 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
        />
      </label>

      <label class="block space-y-1">
        <span class="font-medium text-[var(--text-secondary)]">{{ t('modal.subscribe.category') }}</span>
        <select
          v-model.number="form.category_id"
          class="w-full h-9 px-3 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
        >
          <option v-for="cat in subscriptionsStore.categories" :key="cat.id" :value="cat.id">
            {{ cat.title }}
          </option>
        </select>
      </label>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label class="block space-y-1">
          <span class="font-medium text-[var(--text-secondary)]">{{ t('modal.feedEdit.blocklist') }}</span>
          <input
            v-model="form.blocklist_rules"
            type="text"
            class="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
          />
        </label>
        <label class="block space-y-1">
          <span class="font-medium text-[var(--text-secondary)]">{{ t('modal.feedEdit.keeplist') }}</span>
          <input
            v-model="form.keeplist_rules"
            type="text"
            class="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
          />
        </label>
      </div>

      <label class="block space-y-1">
        <span class="font-medium text-[var(--text-secondary)]">{{ t('modal.feedEdit.scraper') }}</span>
        <input
          v-model="form.scraper_rules"
          type="text"
          class="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
        />
      </label>

      <div class="flex flex-wrap gap-4 pt-1">
        <label class="flex items-center gap-2 cursor-pointer">
          <input v-model="form.crawler" type="checkbox" class="accent-[var(--accent)]" />
          <span>{{ t('modal.subscribe.crawler') }}</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input v-model="form.ignore_http_cache" type="checkbox" class="accent-[var(--accent)]" />
          <span>{{ t('modal.feedEdit.ignoreCache') }}</span>
        </label>
      </div>

      <div class="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between">
        <AppButton variant="danger" size="sm" :loading="isSaving" @click="handleDelete">
          {{ t('modal.feedEdit.deleteFeed') }}
        </AppButton>
        <div class="flex gap-2">
          <AppButton variant="ghost" @click="emit('close')">{{ t('common.cancel') }}</AppButton>
          <AppButton type="submit" variant="primary" :loading="isSaving">{{ t('common.save') }}</AppButton>
        </div>
      </div>
    </form>
  </AppModal>
</template>
