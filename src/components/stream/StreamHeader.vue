<script lang="ts">
/**
 * Folo-inspired EntryStream header providing scope title, sidebar expand/menu trigger,
 * refresh, sort/date filter popover, quick Unread/All toggle button, mark-all-read,
 * and integrated search bar.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Icon } from '@iconify/vue'
import AppButton from '@/components/common/AppButton.vue'
import AppModal from '@/components/common/AppModal.vue'
import AppPopover from '@/components/common/AppPopover.vue'
import AppTooltip from '@/components/common/AppTooltip.vue'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/composables/useI18n'
import type {
  BuiltinScopeType,
  DateRangeFilter,
  ScopeTarget,
  SortDirection,
  StreamStatusFilter,
} from '@/types'
import SearchBar from './SearchBar.vue'

const props = defineProps<{
  /** Active scope heading text. */
  title: string
  /** Current scope type controlling available filters and mark-all-read action. */
  scopeType?: ScopeTarget['type'] | BuiltinScopeType
  /** Total count returned by Miniflux for the current query. */
  totalCount: number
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
  'update:searchQuery': [query: string]
  'update:statusFilter': [status: StreamStatusFilter]
  'update:dateRange': [range: DateRangeFilter]
  'update:direction': [dir: SortDirection]
  toggleUnreadOnly: []
  submitSearch: []
  refresh: []
  markAllRead: []
  expandSidebar: []
  openDrawer: []
}>()

const { t } = useI18n()
const searchBarRef = ref<InstanceType<typeof SearchBar> | null>(null)
const confirmOpen = ref(false)

const isUnreadOnly = computed(
  () =>
    props.scopeType === 'unread' ||
    (props.scopeType !== 'history' && props.statusFilter === 'unread'),
)

function confirmMarkAllRead(): void {
  confirmOpen.value = false
  emit('markAllRead')
}

defineExpose({
  focusSearch: () => searchBarRef.value?.focus(),
})
</script>

<template>
  <header class="shrink-0 bg-background/90 backdrop-blur-md">
    <div class="h-12 px-3.5 flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5 min-w-0">
        <AppTooltip v-if="sidebarCollapsed" :content="t('sidebar.expand')">
          <Button
            variant="ghost"
            size="icon-sm"
            class="hidden lg:inline-flex text-muted-foreground hover:text-foreground"
            :aria-label="t('sidebar.expand')"
            @click="emit('expandSidebar')"
          >
            <Icon icon="mingcute:layout-leftbar-open-line" class="w-4 h-4" />
          </Button>
        </AppTooltip>

        <Button
          variant="ghost"
          size="icon-sm"
          class="lg:hidden text-muted-foreground hover:text-foreground"
          aria-label="Open menu"
          @click="emit('openDrawer')"
        >
          <Icon icon="mingcute:menu-line" class="w-4 h-4" />
        </Button>

        <h1 class="text-[15px] font-semibold tracking-tight truncate text-foreground">
          {{ title }}
        </h1>
      </div>

      <div class="flex items-center gap-0.5 shrink-0">
        <AppTooltip :content="t('common.refresh')">
          <Button
            variant="ghost"
            size="icon-sm"
            data-testid="stream-refresh-btn"
            class="text-muted-foreground hover:text-foreground"
            :aria-label="t('common.refresh')"
            @click="emit('refresh')"
          >
            <Icon
              icon="mingcute:refresh-2-line"
              :class="['w-4 h-4', loading ? 'animate-spin text-primary' : '']"
            />
          </Button>
        </AppTooltip>

        <!-- Sort & Date Filter Popover -->
        <AppPopover align="right" width-class="w-64" :tooltip="t('stream.filterAndSort')">
          <template #trigger>
            <Button
              variant="ghost"
              size="icon-sm"
              class="text-muted-foreground hover:text-foreground"
              :aria-label="t('stream.filterAndSort')"
            >
              <Icon icon="mingcute:sort-descending-line" class="w-4 h-4" />
            </Button>
          </template>

          <div class="space-y-3 text-xs">
            <div
              v-if="props.scopeType !== 'unread' && props.scopeType !== 'history'"
              class="space-y-1.5"
            >
              <p class="font-medium text-muted-foreground">{{ t('stream.filterStatus') }}</p>
              <div class="grid grid-cols-3 gap-1">
                <button
                  v-for="st in (['all', 'unread', 'read'] as const)"
                  :key="st"
                  type="button"
                  :class="[
                    'py-1.5 rounded-md border text-center cursor-pointer transition-colors',
                    statusFilter === st
                      ? 'border-primary bg-primary/10 text-primary font-medium'
                      : 'border-border text-muted-foreground hover:text-foreground hover:bg-accent',
                  ]"
                  @click="emit('update:statusFilter', st)"
                >
                  {{
                    st === 'all'
                      ? t('stream.filterAll')
                      : st === 'unread'
                        ? t('stream.filterUnread')
                        : t('stream.filterRead')
                  }}
                </button>
              </div>
            </div>

            <div class="space-y-1.5">
              <p class="font-medium text-muted-foreground">{{ t('stream.filterDate') }}</p>
              <div class="grid grid-cols-4 gap-1">
                <button
                  v-for="rng in (
                    [
                      { id: 'all', label: t('stream.dateAll') },
                      { id: 'today', label: t('stream.dateToday') },
                      { id: '7d', label: t('stream.date7d') },
                      { id: '30d', label: t('stream.date30d') },
                    ] as const
                  )"
                  :key="rng.id"
                  type="button"
                  :class="[
                    'py-1.5 rounded-md border text-center cursor-pointer transition-colors',
                    dateRange === rng.id
                      ? 'border-primary bg-primary/10 text-primary font-medium'
                      : 'border-border text-muted-foreground hover:text-foreground hover:bg-accent',
                  ]"
                  @click="emit('update:dateRange', rng.id)"
                >
                  {{ rng.label }}
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between pt-2 border-t border-border">
              <span class="text-muted-foreground">{{ t('stream.sortDirection') }}</span>
              <Button
                variant="outline"
                size="xs"
                @click="emit('update:direction', direction === 'desc' ? 'asc' : 'desc')"
              >
                {{ direction === 'desc' ? t('stream.sortDesc') : t('stream.sortAsc') }}
              </Button>
            </div>
          </div>
        </AppPopover>

        <!-- Unread / All Quick Toggle -->
        <AppTooltip
          v-if="props.scopeType !== 'history'"
          :content="isUnreadOnly ? t('stream.toggleUnreadToAll') : t('stream.toggleAllToUnread')"
        >
          <Button
            variant="ghost"
            size="icon-sm"
            data-testid="toggle-unread-btn"
            :aria-pressed="isUnreadOnly"
            :aria-label="
              isUnreadOnly ? t('stream.toggleUnreadToAll') : t('stream.toggleAllToUnread')
            "
            :class="isUnreadOnly ? 'text-primary hover:text-primary' : 'text-muted-foreground hover:text-foreground'"
            @click="emit('toggleUnreadOnly')"
          >
            <Icon
              :icon="isUnreadOnly ? 'mingcute:round-fill' : 'mingcute:round-line'"
              class="w-4 h-4"
            />
          </Button>
        </AppTooltip>

        <!-- Mark All Read -->
        <AppTooltip
          v-if="props.scopeType !== 'starred' && props.scopeType !== 'history'"
          :content="t('stream.markAllRead')"
        >
          <Button
            variant="ghost"
            size="icon-sm"
            data-testid="mark-all-read-btn"
            class="text-muted-foreground hover:text-primary"
            :aria-label="t('stream.markAllRead')"
            @click="confirmOpen = true"
          >
            <Icon icon="mingcute:check-circle-line" class="w-4 h-4" />
          </Button>
        </AppTooltip>
      </div>
    </div>

    <div class="px-3.5 pb-2.5 border-b border-border/60">
      <SearchBar
        ref="searchBarRef"
        :model-value="searchQuery"
        @update:model-value="(val) => emit('update:searchQuery', val)"
        @submit="emit('submitSearch')"
      />
    </div>

    <AppModal
      :open="confirmOpen"
      :title="t('stream.markAllRead')"
      max-width-class="sm:max-w-sm"
      @close="confirmOpen = false"
    >
      <p class="text-sm text-muted-foreground mb-5">{{ t('stream.markAllReadConfirm') }}</p>
      <div class="flex justify-end gap-2">
        <AppButton variant="ghost" @click="confirmOpen = false">{{ t('common.cancel') }}</AppButton>
        <AppButton data-testid="mark-all-confirm-btn" variant="primary" @click="confirmMarkAllRead">
          {{ t('common.confirm') }}
        </AppButton>
      </div>
    </AppModal>
  </header>
</template>
