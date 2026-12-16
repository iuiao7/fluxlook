<script lang="ts">
/**
 * Modal for creating, renaming, and deleting Miniflux subscription categories.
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
import { useI18n } from '@/composables/useI18n'
import { useToast } from '@/composables/useToast'
import { useSubscriptionsStore } from '@/stores/subscriptions'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const subscriptionsStore = useSubscriptionsStore()
const { t } = useI18n()
const { showToast } = useToast()

const newTitle = ref('')
const editingId = ref<number | null>(null)
const editingTitle = ref('')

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
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Failed', 'error')
  }
}
</script>

<template>
  <AppModal :open="open" :title="t('modal.category.title')" @close="emit('close')">
    <div class="space-y-4 text-sm">
      <form class="flex gap-2" @submit.prevent="handleCreate">
        <input
          v-model="newTitle"
          type="text"
          :placeholder="t('modal.category.name')"
          class="flex-1 h-9 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
        />
        <AppButton type="submit" variant="primary" :disabled="!newTitle.trim()">
          {{ t('modal.category.create') }}
        </AppButton>
      </form>

      <ul class="divide-y divide-[var(--border-hairline)]">
        <li
          v-for="cat in subscriptionsStore.categories"
          :key="cat.id"
          class="py-2.5 flex items-center justify-between gap-2"
        >
          <input
            v-if="editingId === cat.id"
            v-model="editingTitle"
            type="text"
            class="flex-1 h-8 px-2.5 text-sm rounded-lg bg-[var(--bg-canvas)] border border-[var(--accent)]"
            @keyup.enter="handleRename(cat.id)"
          />
          <span v-else class="flex-1 truncate font-medium">{{ cat.title }}</span>

          <div class="flex items-center gap-1">
            <AppButton
              v-if="editingId === cat.id"
              size="sm"
              variant="primary"
              @click="handleRename(cat.id)"
            >
              {{ t('common.save') }}
            </AppButton>
            <button
              v-else
              type="button"
              class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              @click="
                () => {
                  editingId = cat.id
                  editingTitle = cat.title
                }
              "
            >
              <Icon icon="mingcute:edit-2-line" class="w-4 h-4" />
            </button>
            <button
              type="button"
              class="p-1.5 rounded-lg text-[var(--color-danger)] hover:bg-[var(--bg-hover)] cursor-pointer"
              @click="handleDelete(cat.id)"
            >
              <Icon icon="mingcute:delete-2-line" class="w-4 h-4" />
            </button>
          </div>
        </li>
      </ul>
    </div>
  </AppModal>
</template>
