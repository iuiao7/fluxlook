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
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useI18n } from '@/composables/useI18n'
import { useToast } from '@/composables/useToast'
import { usePreferencesStore } from '@/stores/preferences'
import { useSubscriptionsStore } from '@/stores/subscriptions'

defineProps<{
  open: boolean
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

      <ul class="divide-y divide-border">
        <li
          v-for="cat in subscriptionsStore.orderedCategories"
          :key="cat.id"
          class="py-2.5 flex items-center justify-between gap-2"
        >
          <form
            v-if="editingId === cat.id"
            class="flex flex-1 items-center gap-2"
            @submit.prevent="handleRename(cat.id)"
          >
            <Input
              v-model="editingTitle"
              type="text"
              class="flex-1"
            />
            <AppButton size="sm" type="submit" variant="primary">
              {{ t('common.save') }}
            </AppButton>
          </form>
          <template v-else>
            <span class="flex-1 truncate font-medium">{{ cat.title }}</span>

            <div class="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                class="text-muted-foreground hover:text-foreground"
                @click="
                  () => {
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
                class="text-destructive hover:text-destructive"
                @click="handleDelete(cat.id)"
              >
                <Icon icon="mingcute:delete-2-line" class="w-4 h-4" />
              </Button>
            </div>
          </template>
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
