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
import { computed, ref } from 'vue'
import { Icon } from '@iconify/vue'
import AppTooltip from '@/components/common/AppTooltip.vue'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useI18n } from '@/composables/useI18n'
import { useLongPressReorder } from '@/composables/useLongPressReorder'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth'
import { useEntriesStore } from '@/stores/entries'
import { usePreferencesStore } from '@/stores/preferences'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import type { MinifluxCategory, MinifluxFeed, ScopeTarget } from '@/types'
import { GITHUB_REPO_URL } from '@/utils/appMeta'
import CategoryTree from './CategoryTree.vue'
import ScopeNav from './ScopeNav.vue'

const emit = defineEmits<{
  openSubscribe: []
  openSettings: []
  openCategories: []
  openBatchManage: []
  editFeed: [feed: MinifluxFeed]
  editCategory: [category: MinifluxCategory]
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

/** Container element holding sortable CategoryTree items. */
const categoryListRef = ref<HTMLElement | null>(null)
/** Tracks IDs of expanded categories; all categories start collapsed by default. */
const expandedCategoryIds = ref<Set<number>>(new Set())

const orderedCategoryIds = computed(() =>
  subscriptionsStore.orderedCategories.map((cat) => cat.id),
)

const {
  draggingId: draggingCategoryId,
  dropTarget: categoryDropTarget,
  handlePointerDown: handleCategoryPointerDown,
  consumeSuppressedClick,
} = useLongPressReorder(categoryListRef, orderedCategoryIds, (nextIds) => {
  preferencesStore.setCategoryOrder(nextIds)
  showToast(t('sidebar.categoryOrderSavedLocal'), 'info')
})

const allCategoriesExpanded = computed(
  () =>
    subscriptionsStore.orderedCategories.length > 0 &&
    subscriptionsStore.orderedCategories.every((cat) => expandedCategoryIds.value.has(cat.id)),
)

/**
 * Updates a single category's expanded state while preserving Set reactivity.
 *
 * @param categoryId - Target category ID.
 * @param isExpanded - Next expanded state.
 */
function setCategoryExpanded(categoryId: number, isExpanded: boolean): void {
  const next = new Set(expandedCategoryIds.value)
  if (isExpanded) {
    next.add(categoryId)
  } else {
    next.delete(categoryId)
  }
  expandedCategoryIds.value = next
}

/**
 * Expands all categories when any are collapsed, or collapses all when every category is expanded.
 */
function toggleAllCategories(): void {
  if (allCategoriesExpanded.value) {
    expandedCategoryIds.value = new Set()
    return
  }
  expandedCategoryIds.value = new Set(subscriptionsStore.orderedCategories.map((cat) => cat.id))
}

function handleResetCategoryOrder(): void {
  preferencesStore.resetCategoryOrder()
  showToast(t('sidebar.categoryOrderReset'), 'info')
}

async function handleSelectScope(scope: ScopeTarget): Promise<void> {
  if (consumeSuppressedClick()) return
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
          <div class="flex items-center gap-1 min-w-0">
            <span class="text-xs font-medium text-muted-foreground">
              {{ t('sidebar.categories') }}
            </span>
            <AppTooltip v-if="subscriptionsStore.orderedCategories.length > 1" :content="t('sidebar.categoryOrderInfo')">
              <button
                type="button"
                data-testid="category-order-info-btn"
                class="inline-flex items-center justify-center text-muted-foreground/70 hover:text-foreground cursor-help"
                :aria-label="t('sidebar.categoryOrderInfo')"
              >
                <Icon icon="mingcute:information-line" class="w-3.5 h-3.5" />
              </button>
            </AppTooltip>
          </div>
          <div class="flex items-center gap-0.5">
            <AppTooltip
              v-if="preferencesStore.categoryOrder.length > 0"
              :content="t('sidebar.resetCategoryOrder')"
            >
              <Button
                variant="ghost"
                size="icon-xs"
                data-testid="reset-category-order-btn"
                class="text-muted-foreground hover:text-foreground"
                :aria-label="t('sidebar.resetCategoryOrder')"
                @click="handleResetCategoryOrder"
              >
                <Icon icon="mingcute:restore-line" class="w-3.5 h-3.5" />
              </Button>
            </AppTooltip>
            <AppTooltip
              :content="
                allCategoriesExpanded
                  ? t('sidebar.collapseAllCategories')
                  : t('sidebar.expandAllCategories')
              "
            >
              <Button
                variant="ghost"
                size="icon-xs"
                data-testid="toggle-all-categories-btn"
                class="text-muted-foreground hover:text-foreground"
                :disabled="subscriptionsStore.orderedCategories.length === 0"
                :aria-label="
                  allCategoriesExpanded
                    ? t('sidebar.collapseAllCategories')
                    : t('sidebar.expandAllCategories')
                "
                :aria-expanded="allCategoriesExpanded"
                @click="toggleAllCategories"
              >
                <Icon
                  :icon="
                    allCategoriesExpanded
                      ? 'mingcute:chevrons-down-up-line'
                      : 'mingcute:chevrons-up-down-line'
                  "
                  class="w-3.5 h-3.5"
                />
              </Button>
            </AppTooltip>
            <AppTooltip :content="t('sidebar.manageCategories')">
              <Button
                variant="ghost"
                size="icon-xs"
                data-testid="manage-categories-btn"
                class="text-muted-foreground hover:text-foreground"
                :aria-label="t('sidebar.manageCategories')"
                @click="emit('openCategories')"
              >
                <Icon icon="mingcute:folder-cog-line" class="w-3.5 h-3.5" />
              </Button>
            </AppTooltip>
          </div>
        </div>

        <div ref="categoryListRef" class="space-y-1">
          <CategoryTree
            v-for="cat in subscriptionsStore.orderedCategories"
            :key="cat.id"
            :category="cat"
            :feeds="feedsByCategory.get(cat.id) ?? []"
            :active-scope="entriesStore.activeScope"
            :expanded="expandedCategoryIds.has(cat.id)"
            :is-dragging="draggingCategoryId === cat.id"
            :drop-indicator="
              categoryDropTarget?.id === cat.id ? categoryDropTarget.position : null
            "
            @header-pointerdown="(event) => handleCategoryPointerDown(cat.id, event)"
            @update:expanded="(isExpanded) => setCategoryExpanded(cat.id, isExpanded)"
            @select-scope="handleSelectScope"
            @edit-feed="(feed) => emit('editFeed', feed)"
            @edit-category="(catToEdit) => emit('editCategory', catToEdit)"
          />
        </div>

        <p
          v-if="subscriptionsStore.orderedCategories.length > 1"
          data-testid="category-sort-hint"
          class="px-2 pt-1 text-[11px] leading-snug text-muted-foreground/75"
        >
          {{ t('sidebar.categoryLocalOrderHint') }}
        </p>
      </div>
    </div>

    <!-- Bottom Utility Footer -->
    <footer class="px-2.5 py-2 border-t border-border flex items-center justify-between gap-1 shrink-0">
      <Button
        variant="ghost"
        size="sm"
        class="flex-1 min-w-0 justify-start text-muted-foreground hover:text-foreground gap-1.5"
        @click="emit('openBatchManage')"
      >
        <Icon icon="mingcute:list-check-2-line" class="w-4 h-4 shrink-0" />
        <span class="truncate">{{ t('sidebar.manage') }}</span>
        <span
          v-if="subscriptionsStore.erroredFeeds.length > 0"
          class="ml-auto w-1.5 h-1.5 rounded-full bg-destructive shrink-0"
        />
      </Button>

      <AppTooltip :content="t('app.githubRepo')">
        <a
          :href="GITHUB_REPO_URL"
          target="_blank"
          rel="noopener noreferrer"
          data-testid="sidebar-github-link"
          :aria-label="t('app.githubRepo')"
          :class="[
            buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
            'shrink-0 text-muted-foreground hover:text-foreground',
          ]"
        >
          <Icon icon="mingcute:github-line" class="w-4 h-4" />
        </a>
      </AppTooltip>
    </footer>
  </div>
</template>
