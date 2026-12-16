<script lang="ts">
/**
 * Compact keyboard keycap badge for shortcut hints and cheat sheets.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
defineProps<{
  /** Key label displayed inside the badge. */
  label: string
}>()
</script>

<template>
  <kbd
    class="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 text-[11px] font-mono font-medium rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-secondary)]"
  >
    {{ label }}
  </kbd>
</template>
