<script lang="ts">
/**
 * Keyboard shortcut cheat-sheet overlay modal triggered by `?` or toolbar button.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import AppModal from '@/components/common/AppModal.vue'
import KbdBadge from '@/components/common/KbdBadge.vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferencesStore } from '@/stores/preferences'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const preferencesStore = usePreferencesStore()
const { t } = useI18n()

const rows = [
  { action: 'nextEntry', label: '下一篇文章' },
  { action: 'prevEntry', label: '上一篇文章' },
  { action: 'toggleRead', label: '切换已读 / 未读' },
  { action: 'toggleStar', label: '切换星标收藏' },
  { action: 'fetchFullText', label: '抓取 / 切换全文' },
  { action: 'openOriginal', label: '打开原文链接' },
  { action: 'refresh', label: '刷新当前列表' },
  { action: 'focusSearch', label: '聚焦搜索框' },
  { action: 'toggleSidebar', label: '折叠 / 展开侧栏' },
  { action: 'showHelp', label: '显示快捷键帮助' },
] as const
</script>

<template>
  <AppModal :open="open" :title="t('modal.shortcuts.title')" max-width-class="sm:max-w-md" @close="emit('close')">
    <div class="grid grid-cols-1 gap-2 text-xs">
      <div
        v-for="row in rows"
        :key="row.action"
        class="flex items-center justify-between px-3 py-2 rounded-lg bg-muted/50 border border-border"
      >
        <span class="text-foreground">{{ row.label }}</span>
        <KbdBadge :label="preferencesStore.shortcuts[row.action]" />
      </div>
    </div>
  </AppModal>
</template>
