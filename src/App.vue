<script lang="ts">
/**
 * Root FluxLook application shell initializing theme synchronization and global toast stack.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import AppToastContainer from '@/components/common/AppToastContainer.vue'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useTheme } from '@/composables/useTheme'

useTheme()
</script>

<template>
  <TooltipProvider :delay-duration="350" ignore-non-keyboard-focus>
    <RouterView />
    <AppToastContainer />
  </TooltipProvider>
</template>
