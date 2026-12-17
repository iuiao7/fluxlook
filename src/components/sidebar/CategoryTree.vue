<script lang="ts">
/**
 * Collapsible category group rendering its child feeds and category-level unread totals.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { useI18n } from '@/composables/useI18n'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import type { MinifluxCategory, MinifluxFeed, ScopeTarget } from '@/types'
import FeedItem from './FeedItem.vue'

const props = defineProps<{
  /** Category record. */
  category: MinifluxCategory
  /** Feeds belonging to this category. */
  feeds: MinifluxFeed[]
  /** Currently active reader scope. */
  activeScope: ScopeTarget
  /** Whether this category is currently being dragged for reordering. */
  isDragging?: boolean
  /** Optional insertion line indicator when another category hovers over this row. */
  dropIndicator?: 'before' | 'after' | null
}>()

const emit = defineEmits<{
  selectScope: [scope: ScopeTarget]
  editFeed: [feed: MinifluxFeed]
  editCategory: [category: MinifluxCategory]
  headerPointerdown: [event: PointerEvent]
}>()

/** Whether this category group is expanded to show its feeds (collapsed by default). */
const expanded = defineModel<boolean>('expanded', { default: false })

const subscriptionsStore = useSubscriptionsStore()
const { t } = useI18n()

const isCategoryActive = computed(
  () => props.activeScope.type === 'category' && props.activeScope.categoryId === props.category.id,
)

const categoryUnread = computed(() => subscriptionsStore.getCategoryUnread(props.category.id))
</script>

<template>
  <div :data-sort-id="category.id" class="relative space-y-0.5">
    <div
      v-if="dropIndicator === 'before' && !isDragging"
      data-testid="category-drop-indicator-before"
      class="pointer-events-none absolute -top-0.5 inset-x-1 h-0.5 rounded-full bg-primary z-10"
    />

    <div
      :data-testid="`category-header-${category.id}`"
      :class="[
        'group flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-sm transition-colors select-none',
        isDragging ? 'touch-none cursor-grabbing opacity-60 ring-1 ring-primary/50 bg-accent/70 shadow-sm' : 'touch-pan-y cursor-pointer',
        !isDragging && isCategoryActive
          ? 'bg-background text-primary font-semibold shadow-xs border border-border/70'
          : !isDragging
            ? 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground border border-transparent'
            : 'border border-transparent text-foreground',
      ]"
      @pointerdown="emit('headerPointerdown', $event)"
      @click="emit('selectScope', { type: 'category', categoryId: category.id })"
    >
      <button
        type="button"
        data-no-drag
        :data-testid="`category-toggle-${category.id}`"
        class="p-0.5 rounded hover:bg-accent text-muted-foreground cursor-pointer"
        @click.stop="expanded = !expanded"
      >
        <Icon
          :icon="expanded ? 'mingcute:down-line' : 'mingcute:right-line'"
          class="w-3.5 h-3.5"
        />
      </button>
      <Icon icon="mingcute:folder-2-line" class="w-4 h-4 shrink-0" />
      <span class="flex-1 truncate font-medium">{{ category.title }}</span>
      <button
        v-if="!isDragging"
        type="button"
        data-no-drag
        :data-testid="`category-edit-${category.id}`"
        class="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 p-0.5 rounded text-muted-foreground hover:text-foreground transition-opacity cursor-pointer"
        :title="t('modal.category.edit')"
        :aria-label="t('modal.category.edit')"
        @pointerdown.stop
        @click.stop="emit('editCategory', category)"
      >
        <Icon icon="mingcute:edit-2-line" class="w-3.5 h-3.5" />
      </button>
      <Icon
        v-if="isDragging"
        icon="mingcute:dots-vertical-line"
        class="w-3.5 h-3.5 shrink-0 text-primary"
      />
      <span v-else-if="categoryUnread > 0" class="text-xs tabular-nums text-muted-foreground shrink-0">
        {{ categoryUnread }}
      </span>
    </div>

    <div
      v-if="dropIndicator === 'after' && !isDragging"
      data-testid="category-drop-indicator-after"
      class="pointer-events-none absolute -bottom-0.5 inset-x-1 h-0.5 rounded-full bg-primary z-10"
    />

    <div v-if="expanded" class="pl-4 space-y-0.5">
      <FeedItem
        v-for="feed in feeds"
        :key="feed.id"
        :feed="feed"
        :active="activeScope.type === 'feed' && activeScope.feedId === feed.id"
        @select="(id) => emit('selectScope', { type: 'feed', feedId: id })"
        @edit="(f) => emit('editFeed', f)"
      />
    </div>
  </div>
</template>
