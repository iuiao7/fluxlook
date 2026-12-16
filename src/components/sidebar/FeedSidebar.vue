<script lang="ts">
/**
 * Left translucent navigation pane containing brand header, timeline scope switcher,
 * collapsible category/feed subscription tree, and bottom quick actions.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { useI18n } from '@/composables/useI18n'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth'
import { useEntriesStore } from '@/stores/entries'
import { usePreferencesStore } from '@/stores/preferences'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import type { MinifluxFeed, ScopeTarget } from '@/types'
import CategoryTree from './CategoryTree.vue'
import ScopeNav from './ScopeNav.vue'

const emit = defineEmits<{
  openSubscribe: []
  openSettings: []
  openCategories: []
  openBatchManage: []
  editFeed: [feed: MinifluxFeed]
  scopeSelected: []
}>()

const authStore = useAuthStore()
const subscriptionsStore = useSubscriptionsStore()
const entriesStore = useEntriesStore()
const preferencesStore = usePreferencesStore()
const { t } = useI18n()
const { showToast } = useToast()

const feedsByCategory = computed(() => {
  const map = new Map<number, MinifluxFeed[]>()
  for (const feed of subscriptionsStore.feeds) {
    const list = map.get(feed.category.id) ?? []
    list.push(feed)
    map.set(feed.category.id, list)
  }
  return map
})

async function handleSelectScope(scope: ScopeTarget): Promise<void> {
  entriesStore.setScope(scope)
  emit('scopeSelected')
  await entriesStore.loadEntries(true)
}

async function handleRefreshAll(): Promise<void> {
  try {
    await subscriptionsStore.refreshAll()
    await entriesStore.loadEntries(true)
    showToast(t('sidebar.refreshAll'), 'success')
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Refresh failed', 'error')
  }
}
</script>

<template>
  <div class="h-full flex flex-col">
    <!-- Top Brand & Quick Toolbar -->
    <header class="h-12 px-3.5 flex items-center justify-between border-b border-[var(--border-hairline)] shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <div class="w-6 h-6 rounded-lg bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
          <Icon icon="mingcute:rss-2-line" class="w-3.5 h-3.5" />
        </div>
        <span class="text-sm font-semibold tracking-tight truncate">{{ t('app.name') }}</span>
        <span
          v-if="authStore.isDemoMode"
          class="px-1.5 py-0.5 text-[10px] font-medium rounded bg-[var(--accent-soft)] text-[var(--accent)] shrink-0"
        >
          {{ t('sidebar.demoBadge') }}
        </span>
      </div>

      <div class="flex items-center gap-0.5">
        <button
          type="button"
          class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          :title="t('sidebar.refreshAll')"
          @click="handleRefreshAll"
        >
          <Icon icon="mingcute:refresh-2-line" class="w-4 h-4" />
        </button>
        <button
          type="button"
          class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          :title="t('sidebar.subscribe')"
          @click="emit('openSubscribe')"
        >
          <Icon icon="mingcute:add-line" class="w-4 h-4" />
        </button>
        <button
          type="button"
          class="hidden lg:inline-flex p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          :title="t('sidebar.collapse')"
          @click="preferencesStore.sidebarCollapsed = true"
        >
          <Icon icon="mingcute:layout-leftbar-close-line" class="w-4 h-4" />
        </button>
      </div>
    </header>

    <!-- Scrollable Navigation -->
    <div class="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
      <ScopeNav
        :active-scope="entriesStore.activeScope"
        :total-unread="subscriptionsStore.totalUnread"
        @select-scope="handleSelectScope"
      />

      <div class="space-y-1.5">
        <div class="flex items-center justify-between px-2">
          <span class="text-[11px] font-semibold text-[var(--text-tertiary)]">
            {{ t('sidebar.categories') }}
          </span>
          <button
            type="button"
            class="p-0.5 rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
            :title="t('sidebar.addCategory')"
            @click="emit('openCategories')"
          >
            <Icon icon="mingcute:add-circle-line" class="w-3.5 h-3.5" />
          </button>
        </div>

        <div class="space-y-1">
          <CategoryTree
            v-for="cat in subscriptionsStore.categories"
            :key="cat.id"
            :category="cat"
            :feeds="feedsByCategory.get(cat.id) ?? []"
            :active-scope="entriesStore.activeScope"
            @select-scope="handleSelectScope"
            @edit-feed="(feed) => emit('editFeed', feed)"
          />
        </div>
      </div>
    </div>

    <!-- Bottom Utility Footer -->
    <footer class="px-3 py-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-secondary)] shrink-0">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
        @click="emit('openBatchManage')"
      >
        <Icon icon="mingcute:list-check-2-line" class="w-4 h-4" />
        <span>{{ t('sidebar.manage') }}</span>
        <span
          v-if="subscriptionsStore.erroredFeeds.length > 0"
          class="w-1.5 h-1.5 rounded-full bg-[var(--color-danger)]"
        />
      </button>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
        @click="emit('openSettings')"
      >
        <Icon icon="mingcute:settings-3-line" class="w-4 h-4" />
        <span>{{ t('sidebar.settings') }}</span>
      </button>
    </footer>
  </div>
</template>
