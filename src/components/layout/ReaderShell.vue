<script lang="ts">
/**
 * Responsive 3-pane workspace shell (Folo-style):
 * - Desktop (`>= 1024px`): Collapsible resizable Sidebar + Stream + Reader.
 * - Tablet (`768px–1023px`): Stream + Reader with slide-over Sidebar drawer.
 * - Mobile (`< 768px`): Single-pane stack navigation between Sidebar, Stream, and Reader.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useResizablePanes } from '@/composables/useResizablePanes'
import { usePreferencesStore } from '@/stores/preferences'

export type MobilePane = 'sidebar' | 'stream' | 'reader'

const props = withDefaults(
  defineProps<{
    /** Active pane when viewport is in mobile stack mode. */
    mobilePane?: MobilePane
    /** Controls tablet drawer sidebar visibility. */
    tabletDrawerOpen?: boolean
    /** Title shown on mobile back header when viewing reader. */
    mobileHeaderTitle?: string
  }>(),
  {
    mobilePane: 'stream',
    tabletDrawerOpen: false,
    mobileHeaderTitle: '',
  },
)

const emit = defineEmits<{
  'update:mobilePane': [pane: MobilePane]
  'update:tabletDrawerOpen': [open: boolean]
}>()

const preferencesStore = usePreferencesStore()

const { layoutMode, startResize } = useResizablePanes({
  sidebarWidth: preferencesStore.sidebarWidth,
  streamWidth: preferencesStore.streamWidth,
  onUpdateSidebarWidth: (w) => {
    preferencesStore.sidebarWidth = w
  },
  onUpdateStreamWidth: (w) => {
    preferencesStore.streamWidth = w
  },
})
</script>

<template>
  <div class="h-screen w-screen overflow-hidden flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
    <!-- Desktop Sidebar -->
    <template v-if="layoutMode === 'desktop'">
      <aside
        v-if="!preferencesStore.sidebarCollapsed"
        class="sidebar-surface shrink-0 h-full border-r border-[var(--border-hairline)] flex flex-col overflow-hidden"
        :style="{ width: `${preferencesStore.sidebarWidth}px` }"
      >
        <slot name="sidebar" />
      </aside>

      <div
        v-if="!preferencesStore.sidebarCollapsed"
        role="separator"
        aria-orientation="vertical"
        class="w-1 -ml-0.5 cursor-col-resize hover:bg-[var(--accent)]/40 transition-colors shrink-0 z-10"
        @pointerdown="startResize('sidebar', $event, preferencesStore.sidebarWidth)"
      />

      <!-- Middle Stream -->
      <section
        class="shrink-0 h-full border-r border-[var(--border-hairline)] bg-[var(--bg-stream)] flex flex-col overflow-hidden"
        :style="{ width: `${preferencesStore.streamWidth}px` }"
      >
        <slot name="stream" />
      </section>

      <div
        role="separator"
        aria-orientation="vertical"
        class="w-1 -ml-0.5 cursor-col-resize hover:bg-[var(--accent)]/40 transition-colors shrink-0 z-10"
        @pointerdown="startResize('stream', $event, preferencesStore.streamWidth)"
      />

      <!-- Right Reader -->
      <main class="flex-1 min-w-0 h-full bg-[var(--bg-canvas)] flex flex-col overflow-hidden">
        <slot name="reader" />
      </main>
    </template>

    <!-- Tablet 2-Pane + Slide-Over Drawer -->
    <template v-else-if="layoutMode === 'tablet'">
      <div
        v-if="props.tabletDrawerOpen"
        class="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs"
        @click="emit('update:tabletDrawerOpen', false)"
      />
      <aside
        v-if="props.tabletDrawerOpen"
        class="sidebar-surface fixed inset-y-0 left-0 z-50 w-72 border-r border-[var(--border-hairline)] flex flex-col overflow-hidden shadow-2xl"
      >
        <slot name="sidebar" />
      </aside>

      <section
        class="w-[330px] shrink-0 h-full border-r border-[var(--border-hairline)] bg-[var(--bg-stream)] flex flex-col overflow-hidden"
      >
        <slot name="stream" />
      </section>

      <main class="flex-1 min-w-0 h-full bg-[var(--bg-canvas)] flex flex-col overflow-hidden">
        <slot name="reader" />
      </main>
    </template>

    <!-- Mobile Stack Navigation -->
    <template v-else>
      <div class="w-full h-full flex flex-col overflow-hidden">
        <div
          v-show="props.mobilePane === 'sidebar'"
          class="sidebar-surface flex-1 h-full flex flex-col overflow-hidden"
        >
          <slot name="sidebar" />
        </div>

        <div
          v-show="props.mobilePane === 'stream'"
          class="flex-1 h-full bg-[var(--bg-stream)] flex flex-col overflow-hidden"
        >
          <slot name="stream" />
        </div>

        <div
          v-show="props.mobilePane === 'reader'"
          class="flex-1 h-full bg-[var(--bg-canvas)] flex flex-col overflow-hidden"
        >
          <div
            class="h-11 px-3 border-b border-[var(--border-hairline)] flex items-center gap-2 shrink-0"
          >
            <button
              type="button"
              class="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              @click="emit('update:mobilePane', 'stream')"
            >
              <Icon icon="mingcute:left-line" class="w-4 h-4" />
              <span>返回</span>
            </button>
            <span class="text-xs font-medium truncate text-[var(--text-primary)]">
              {{ mobileHeaderTitle }}
            </span>
          </div>
          <div class="flex-1 min-h-0 overflow-hidden">
            <slot name="reader" />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
