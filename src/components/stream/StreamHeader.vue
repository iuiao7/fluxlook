<script lang="ts">
/**
 * Sticky frosted header above EntryStream providing scope title, sidebar expand/menu trigger,
 * view-mode switcher (list / card / gallery), status/date filters, search, and batch mark-all-read.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { ref } from 'vue'
import { Icon } from '@iconify/vue'
import AppButton from '@/components/common/AppButton.vue'
import AppModal from '@/components/common/AppModal.vue'
import AppPopover from '@/components/common/AppPopover.vue'
import { useI18n } from '@/composables/useI18n'
import type {
  BuiltinScopeType,
  DateRangeFilter,
  ScopeTarget,
  SortDirection,
  StreamStatusFilter,
  ViewMode,
} from '@/types'
import SearchBar from './SearchBar.vue'

const props = defineProps<{
  /** Active scope heading text. */
  title: string
  /** Current scope type controlling available filters and mark-all-read action. */
  scopeType?: ScopeTarget['type'] | BuiltinScopeType
  /** Total count returned by Miniflux for the current query. */
  totalCount: number
  /** Active view mode. */
  viewMode: ViewMode
  /** Current search query. */
  searchQuery: string
  /** Current status filter. */
  statusFilter: StreamStatusFilter
  /** Current date range filter. */
  dateRange: DateRangeFilter
  /** Current sort direction. */
  direction: SortDirection
  /** Whether the desktop sidebar is collapsed. */
  sidebarCollapsed: boolean
  /** Loading state indicator. */
  loading: boolean
}>()

const emit = defineEmits<{
  'update:viewMode': [mode: ViewMode]
  'update:searchQuery': [query: string]
  'update:statusFilter': [status: StreamStatusFilter]
  'update:dateRange': [range: DateRangeFilter]
  'update:direction': [dir: SortDirection]
  submitSearch: []
  refresh: []
  markAllRead: []
  expandSidebar: []
  openDrawer: []
}>()

const { t } = useI18n()
const searchBarRef = ref<InstanceType<typeof SearchBar> | null>(null)
const confirmOpen = ref(false)

function confirmMarkAllRead(): void {
  confirmOpen.value = false
  emit('markAllRead')
}

defineExpose({
  focusSearch: () => searchBarRef.value?.focus(),
})
</script>

<template>
  <header class="shrink-0 border-b border-[var(--border-hairline)] bg-[var(--bg-stream)]/90 backdrop-blur-md px-3 py-2.5 space-y-2">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5 min-w-0">
        <button
          v-if="sidebarCollapsed"
          type="button"
          class="hidden lg:inline-flex p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          :title="t('sidebar.expand')"
          @click="emit('expandSidebar')"
        >
          <Icon icon="mingcute:layout-leftbar-open-line" class="w-4 h-4" />
        </button>

        <button
          type="button"
          class="lg:hidden p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          aria-label="Open menu"
          @click="emit('openDrawer')"
        >
          <Icon icon="mingcute:menu-line" class="w-4 h-4" />
        </button>

        <h1 class="text-sm font-semibold truncate text-[var(--text-primary)]">{{ title }}</h1>
        <span class="text-xs text-[var(--text-tertiary)] tabular-nums shrink-0">{{ totalCount }}</span>
      </div>

      <div class="flex items-center gap-1 shrink-0">
        <!-- View Switcher -->
        <div class="inline-flex items-center p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          <button
            type="button"
            data-testid="view-mode-list"
            :title="t('stream.viewList')"
            :class="[
              'p-1 rounded-md cursor-pointer transition-colors',
              viewMode === 'list' ? 'bg-[var(--bg-canvas)] text-[var(--accent)] shadow-xs' : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]',
            ]"
            @click="emit('update:viewMode', 'list')"
          >
            <Icon icon="mingcute:list-check-line" class="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-testid="view-mode-card"
            :title="t('stream.viewCard')"
            :class="[
              'p-1 rounded-md cursor-pointer transition-colors',
              viewMode === 'card' ? 'bg-[var(--bg-canvas)] text-[var(--accent)] shadow-xs' : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]',
            ]"
            @click="emit('update:viewMode', 'card')"
          >
            <Icon icon="mingcute:layout-4-line" class="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-testid="view-mode-gallery"
            :title="t('stream.viewGallery')"
            :class="[
              'p-1 rounded-md cursor-pointer transition-colors',
              viewMode === 'gallery' ? 'bg-[var(--bg-canvas)] text-[var(--accent)] shadow-xs' : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]',
            ]"
            @click="emit('update:viewMode', 'gallery')"
          >
            <Icon icon="mingcute:grid-2-line" class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Filters Popover -->
        <AppPopover align="right" width-class="w-60">
          <template #trigger>
            <button
              type="button"
              class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              title="Filter & Sort"
            >
              <Icon icon="mingcute:filter-line" class="w-4 h-4" />
            </button>
          </template>

          <div class="space-y-3 text-xs">
            <div v-if="props.scopeType !== 'unread' && props.scopeType !== 'history'" class="space-y-1">
              <p class="font-medium text-[var(--text-secondary)]">阅读状态</p>
              <div class="grid grid-cols-3 gap-1">
                <button
                  v-for="st in (['all', 'unread', 'read'] as const)"
                  :key="st"
                  type="button"
                  :class="[
                    'py-1 rounded-md border text-center cursor-pointer',
                    statusFilter === st
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)]',
                  ]"
                  @click="emit('update:statusFilter', st)"
                >
                  {{ st === 'all' ? t('stream.filterAll') : st === 'unread' ? t('stream.filterUnread') : t('stream.filterRead') }}
                </button>
              </div>
            </div>

            <div class="space-y-1">
              <p class="font-medium text-[var(--text-secondary)]">发布时间</p>
              <div class="grid grid-cols-4 gap-1">
                <button
                  v-for="rng in (['all', 'today', '7d', '30d'] as const)"
                  :key="rng"
                  type="button"
                  :class="[
                    'py-1 rounded-md border text-center cursor-pointer',
                    dateRange === rng
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)]',
                  ]"
                  @click="emit('update:dateRange', rng)"
                >
                  {{ rng }}
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between pt-1 border-t border-[var(--border-hairline)]">
              <span class="text-[var(--text-secondary)]">排序方向</span>
              <button
                type="button"
                class="px-2 py-1 rounded-md border border-[var(--border-hairline)] hover:bg-[var(--bg-hover)] cursor-pointer"
                @click="emit('update:direction', direction === 'desc' ? 'asc' : 'desc')"
              >
                {{ direction === 'desc' ? '最新优先' : '最早优先' }}
              </button>
            </div>
          </div>
        </AppPopover>

        <button
          type="button"
          class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          :title="t('common.refresh')"
          @click="emit('refresh')"
        >
          <Icon icon="mingcute:refresh-2-line" :class="['w-4 h-4', loading ? 'animate-spin text-[var(--accent)]' : '']" />
        </button>

        <button
          v-if="props.scopeType !== 'starred' && props.scopeType !== 'history'"
          type="button"
          data-testid="mark-all-read-btn"
          class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--bg-hover)] cursor-pointer"
          :title="t('stream.markAllRead')"
          @click="confirmOpen = true"
        >
          <Icon icon="mingcute:check-circle-line" class="w-4 h-4" />
        </button>
      </div>
    </div>

    <SearchBar
      ref="searchBarRef"
      :model-value="searchQuery"
      @update:model-value="(val) => emit('update:searchQuery', val)"
      @submit="emit('submitSearch')"
    />

    <AppModal :open="confirmOpen" :title="t('stream.markAllRead')" max-width-class="max-w-sm" @close="confirmOpen = false">
      <p class="text-sm text-[var(--text-secondary)] mb-5">{{ t('stream.markAllReadConfirm') }}</p>
      <div class="flex justify-end gap-2">
        <AppButton variant="ghost" @click="confirmOpen = false">{{ t('common.cancel') }}</AppButton>
        <AppButton data-testid="mark-all-confirm-btn" variant="primary" @click="confirmMarkAllRead">
          {{ t('common.confirm') }}
        </AppButton>
      </div>
    </AppModal>
  </header>
</template>
