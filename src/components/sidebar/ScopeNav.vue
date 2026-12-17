<script lang="ts">
/**
 * Folo-inspired top timeline scope switcher (All / Unread / Starred / History).
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { Badge } from '@/components/ui/badge'
import { useI18n, type I18nKey } from '@/composables/useI18n'
import type { BuiltinScopeType, ScopeTarget } from '@/types'

const props = defineProps<{
  /** Currently active reader scope. */
  activeScope: ScopeTarget
  /** Aggregated total unread count. */
  totalUnread: number
}>()

const emit = defineEmits<{
  selectScope: [scope: ScopeTarget]
}>()

const { t } = useI18n()

const scopes = computed<Array<{ type: BuiltinScopeType; labelKey: I18nKey; icon: string; badge?: number }>>(() => [
  { type: 'all', labelKey: 'sidebar.all', icon: 'mingcute:inbox-line' },
  { type: 'unread', labelKey: 'sidebar.unread', icon: 'mingcute:book-2-line', badge: props.totalUnread },
  { type: 'starred', labelKey: 'sidebar.starred', icon: 'mingcute:star-line' },
  { type: 'history', labelKey: 'sidebar.history', icon: 'mingcute:time-line' },
])
</script>

<template>
  <nav class="space-y-0.5" aria-label="Timeline Scopes">
    <button
      v-for="item in scopes"
      :key="item.type"
      type="button"
      :data-testid="`scope-${item.type}`"
      :class="[
        'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer select-none',
        activeScope.type === item.type
          ? 'bg-background text-primary shadow-xs border border-border/70'
          : 'text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground border border-transparent',
      ]"
      @click="emit('selectScope', { type: item.type })"
    >
      <Icon :icon="item.icon" class="w-4 h-4 shrink-0" />
      <span class="flex-1 text-left">{{ t(item.labelKey) }}</span>
      <Badge
        v-if="item.badge && item.badge > 0"
        class="h-5 px-1.5 text-[11px] leading-none font-semibold tabular-nums"
      >
        {{ item.badge }}
      </Badge>
    </button>
  </nav>
</template>
