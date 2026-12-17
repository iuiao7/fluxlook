<script lang="ts">
/**
 * Modal for creating, renaming, and deleting Miniflux subscription categories.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import AppButton from '@/components/common/AppButton.vue'
import AppModal from '@/components/common/AppModal.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useI18n } from '@/composables/useI18n'
import { useLongPressReorder } from '@/composables/useLongPressReorder'
import { useToast } from '@/composables/useToast'
import { usePreferencesStore } from '@/stores/preferences'
import { useSubscriptionsStore } from '@/stores/subscriptions'

const props = defineProps<{
  open: boolean
  /** Optional category ID to enter inline rename mode immediately when opening. */
  initialEditCategoryId?: number | null
}>()

const emit = defineEmits<{
  close: []
}>()

const subscriptionsStore = useSubscriptionsStore()
const preferencesStore = usePreferencesStore()
const { t } = useI18n()
const { showToast } = useToast()

const newTitle = ref('')
const editingId = ref<number | null>(null)
const editingTitle = ref('')
const confirmDeleteId = ref<number | null>(null)
const categoryListRef = ref<HTMLElement | null>(null)

const orderedCategoryIds = computed(() =>
  subscriptionsStore.orderedCategories.map((cat) => cat.id),
)

const {
  draggingId: draggingCategoryId,
  dropTarget: categoryDropTarget,
  handlePointerDown: handleCategoryPointerDown,
} = useLongPressReorder(
  categoryListRef,
  orderedCategoryIds,
  (nextIds) => {
    preferencesStore.setCategoryOrder(nextIds)
    showToast(t('sidebar.categoryOrderSavedLocal'), 'info')
  },
  { holdDelayMs: 0 },
)

watch(
  () => [props.open, props.initialEditCategoryId] as const,
  ([isOpen, targetId]) => {
    confirmDeleteId.value = null
    if (!isOpen) {
      editingId.value = null
      editingTitle.value = ''
      return
    }
    if (targetId != null) {
      const target = subscriptionsStore.categoryById.get(targetId)
      if (target) {
        editingId.value = target.id
        editingTitle.value = target.title
      }
    }
  },
  { immediate: true },
)

async function handleCreate(): Promise<void> {
  if (!newTitle.value.trim()) return
  try {
    await subscriptionsStore.createCategory(newTitle.value.trim())
    newTitle.value = ''
    showToast(t('modal.category.create'), 'success')
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Failed', 'error')
  }
}

async function handleRename(id: number): Promise<void> {
  if (!editingTitle.value.trim()) return
  try {
    await subscriptionsStore.updateCategory(id, editingTitle.value.trim())
    editingId.value = null
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Failed', 'error')
  }
}

async function handleDelete(id: number): Promise<void> {
  try {
    await subscriptionsStore.deleteCategory(id)
    confirmDeleteId.value = null
    showToast(t('common.delete'), 'success')
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Failed', 'error')
  }
}
</script>

<template>
  <AppModal :open="open" :title="t('modal.category.title')" @close="emit('close')">
    <div class="space-y-4 text-sm">
      <form class="flex gap-2" @submit.prevent="handleCreate">
        <Input
          v-model="newTitle"
          type="text"
          :placeholder="t('modal.category.name')"
          class="flex-1"
        />
        <AppButton type="submit" variant="primary" :disabled="!newTitle.trim()">
          {{ t('modal.category.create') }}
        </AppButton>
      </form>

      <ul ref="categoryListRef" class="divide-y divide-border">
        <li
          v-for="cat in subscriptionsStore.orderedCategories"
          :key="cat.id"
          :data-sort-id="cat.id"
          :class="[
            'relative py-2.5 flex items-center justify-between gap-2 transition-colors',
            draggingCategoryId === cat.id ? 'opacity-60 bg-accent/50 rounded-md px-1' : '',
          ]"
        >
          <div
            v-if="
              categoryDropTarget?.id === cat.id &&
              categoryDropTarget.position === 'before' &&
              draggingCategoryId !== cat.id
            "
            data-testid="modal-category-drop-before"
            class="pointer-events-none absolute -top-0.5 inset-x-0 h-0.5 rounded-full bg-primary z-10"
          />

          <form
            v-if="editingId === cat.id"
            class="flex flex-1 items-center gap-2"
            @submit.prevent="handleRename(cat.id)"
          >
            <Input
              v-model="editingTitle"
              :data-testid="`category-rename-input-${cat.id}`"
              type="text"
              class="flex-1"
            />
            <AppButton size="sm" type="submit" variant="primary">
              {{ t('common.save') }}
            </AppButton>
            <AppButton
              size="sm"
              type="button"
              variant="ghost"
              @click="editingId = null"
            >
              {{ t('common.cancel') }}
            </AppButton>
          </form>

          <div
            v-else-if="confirmDeleteId === cat.id"
            :data-testid="`category-delete-confirm-row-${cat.id}`"
            class="flex flex-1 items-center justify-between gap-2 rounded-md bg-destructive/10 px-2.5 py-1.5"
          >
            <span class="text-xs font-medium text-destructive truncate">
              {{ t('modal.category.deleteConfirm', { title: cat.title }) }}
            </span>
            <div class="flex items-center gap-1.5 shrink-0">
              <AppButton
                size="sm"
                variant="danger"
                :data-testid="`category-delete-confirm-${cat.id}`"
                @click="handleDelete(cat.id)"
              >
                {{ t('common.confirm') }}
              </AppButton>
              <AppButton
                size="sm"
                variant="ghost"
                :data-testid="`category-delete-cancel-${cat.id}`"
                @click="confirmDeleteId = null"
              >
                {{ t('common.cancel') }}
              </AppButton>
            </div>
          </div>

          <template v-else>
            <button
              v-if="subscriptionsStore.orderedCategories.length > 1"
              type="button"
              :data-testid="`category-modal-drag-${cat.id}`"
              :title="t('modal.category.dragHandle')"
              :aria-label="t('modal.category.dragHandle')"
              class="p-1 -ml-1 rounded text-muted-foreground/70 hover:text-foreground hover:bg-accent cursor-grab active:cursor-grabbing touch-none shrink-0"
              @pointerdown="handleCategoryPointerDown(cat.id, $event)"
            >
              <Icon icon="mingcute:dots-vertical-line" class="w-4 h-4" />
            </button>

            <span class="flex-1 truncate font-medium">{{ cat.title }}</span>

            <div class="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                :data-testid="`category-modal-edit-${cat.id}`"
                class="text-muted-foreground hover:text-foreground"
                @click="
                  () => {
                    confirmDeleteId = null
                    editingId = cat.id
                    editingTitle = cat.title
                  }
                "
              >
                <Icon icon="mingcute:edit-2-line" class="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                :data-testid="`category-delete-${cat.id}`"
                class="text-destructive hover:text-destructive"
                @click="
                  () => {
                    editingId = null
                    confirmDeleteId = cat.id
                  }
                "
              >
                <Icon icon="mingcute:delete-2-line" class="w-4 h-4" />
              </Button>
            </div>
          </template>

          <div
            v-if="
              categoryDropTarget?.id === cat.id &&
              categoryDropTarget.position === 'after' &&
              draggingCategoryId !== cat.id
            "
            data-testid="modal-category-drop-after"
            class="pointer-events-none absolute -bottom-0.5 inset-x-0 h-0.5 rounded-full bg-primary z-10"
          />
        </li>
      </ul>

      <div class="flex items-center justify-between gap-2 rounded-lg bg-muted/40 border border-border/60 px-3 py-2 text-xs text-muted-foreground">
        <span class="leading-relaxed">{{ t('modal.category.orderNotice') }}</span>
        <AppButton
          v-if="preferencesStore.categoryOrder.length > 0"
          size="sm"
          variant="ghost"
          class="shrink-0"
          @click="preferencesStore.resetCategoryOrder()"
        >
          {{ t('sidebar.resetCategoryOrder') }}
        </AppButton>
      </div>
    </div>
  </AppModal>
</template>
