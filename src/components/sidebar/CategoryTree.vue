<script lang="ts">
/**
 * Collapsible category group rendering its child feeds and category-level unread totals.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Icon } from '@iconify/vue'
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
}>()

const emit = defineEmits<{
  selectScope: [scope: ScopeTarget]
  editFeed: [feed: MinifluxFeed]
}>()

const subscriptionsStore = useSubscriptionsStore()
const expanded = ref(true)

const isCategoryActive = computed(
  () => props.activeScope.type === 'category' && props.activeScope.categoryId === props.category.id,
)

const categoryUnread = computed(() => subscriptionsStore.getCategoryUnread(props.category.id))
</script>

<template>
  <div class="space-y-0.5">
    <div
      :class="[
        'flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer select-none',
        isCategoryActive
          ? 'bg-[var(--bg-active)] text-[var(--accent)] font-semibold'
          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
      ]"
      @click="emit('selectScope', { type: 'category', categoryId: category.id })"
    >
      <button
        type="button"
        :data-testid="`category-toggle-${category.id}`"
        class="p-0.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-tertiary)] cursor-pointer"
        @click.stop="expanded = !expanded"
      >
        <Icon
          :icon="expanded ? 'mingcute:down-line' : 'mingcute:right-line'"
          class="w-3.5 h-3.5"
        />
      </button>
      <Icon icon="mingcute:folder-2-line" class="w-4 h-4 shrink-0" />
      <span class="flex-1 truncate font-medium">{{ category.title }}</span>
      <span v-if="categoryUnread > 0" class="text-[11px] tabular-nums shrink-0">
        {{ categoryUnread }}
      </span>
    </div>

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
