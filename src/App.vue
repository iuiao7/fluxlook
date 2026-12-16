<script lang="ts">
/**
 * Root FluxBook application shell initializing theme synchronization and global toast stack.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import AppToastContainer from '@/components/common/AppToastContainer.vue'
import { useTheme } from '@/composables/useTheme'

useTheme()
</script>

<template>
  <RouterView />
  <AppToastContainer />
</template>
