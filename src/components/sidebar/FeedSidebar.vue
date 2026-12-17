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
import AppTooltip from '@/components/common/AppTooltip.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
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
    <header class="h-12 px-3.5 flex items-center justify-between border-b border-border shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <div class="w-6 h-6 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-xs">
          <Icon icon="mingcute:rss-2-line" class="w-3.5 h-3.5" />
        </div>
        <span class="text-sm font-semibold tracking-tight truncate">{{ t('app.name') }}</span>
        <Badge v-if="authStore.isDemoMode" variant="secondary" class="text-[10px] px-1.5 py-0 h-4 shrink-0">
          {{ t('sidebar.demoBadge') }}
        </Badge>
      </div>

      <div class="flex items-center gap-0.5">
        <AppTooltip :content="t('sidebar.settings')">
          <Button
            variant="ghost"
            size="icon-sm"
            data-testid="open-settings-btn"
            class="text-muted-foreground hover:text-foreground"
            :aria-label="t('sidebar.settings')"
            @click="emit('openSettings')"
          >
            <Icon icon="mingcute:settings-3-line" class="w-4 h-4" />
          </Button>
        </AppTooltip>
        <AppTooltip :content="t('sidebar.refreshAll')">
          <Button
            variant="ghost"
            size="icon-sm"
            class="text-muted-foreground hover:text-foreground"
            :aria-label="t('sidebar.refreshAll')"
            @click="handleRefreshAll"
          >
            <Icon icon="mingcute:refresh-2-line" class="w-4 h-4" />
          </Button>
        </AppTooltip>
        <AppTooltip :content="t('sidebar.subscribe')">
          <Button
            variant="ghost"
            size="icon-sm"
            class="text-muted-foreground hover:text-foreground"
            :aria-label="t('sidebar.subscribe')"
            @click="emit('openSubscribe')"
          >
            <Icon icon="mingcute:add-line" class="w-4 h-4" />
          </Button>
        </AppTooltip>
        <AppTooltip :content="t('sidebar.collapse')">
          <Button
            variant="ghost"
            size="icon-sm"
            class="hidden lg:inline-flex text-muted-foreground hover:text-foreground"
            :aria-label="t('sidebar.collapse')"
            @click="preferencesStore.sidebarCollapsed = true"
          >
            <Icon icon="mingcute:layout-leftbar-close-line" class="w-4 h-4" />
          </Button>
        </AppTooltip>
      </div>
    </header>

    <!-- Scrollable Navigation -->
    <div class="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
      <ScopeNav
        :active-scope="entriesStore.activeScope"
        :total-unread="subscriptionsStore.totalUnread"
        @select-scope="handleSelectScope"
      />

      <Separator />

      <div class="space-y-1.5">
        <div class="flex items-center justify-between px-2">
          <span class="text-xs font-medium text-muted-foreground">
            {{ t('sidebar.categories') }}
          </span>
          <AppTooltip :content="t('sidebar.addCategory')">
            <Button
              variant="ghost"
              size="icon-xs"
              class="text-muted-foreground hover:text-foreground"
              :aria-label="t('sidebar.addCategory')"
              @click="emit('openCategories')"
            >
              <Icon icon="mingcute:add-circle-line" class="w-3.5 h-3.5" />
            </Button>
          </AppTooltip>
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
    <footer class="px-2.5 py-2 border-t border-border flex items-center justify-between gap-1 shrink-0">
      <Button
        variant="ghost"
        size="sm"
        class="w-full justify-start text-muted-foreground hover:text-foreground gap-1.5"
        @click="emit('openBatchManage')"
      >
        <Icon icon="mingcute:list-check-2-line" class="w-4 h-4" />
        <span>{{ t('sidebar.manage') }}</span>
        <span
          v-if="subscriptionsStore.erroredFeeds.length > 0"
          class="ml-auto w-1.5 h-1.5 rounded-full bg-destructive"
        />
      </Button>
    </footer>
  </div>
</template>
