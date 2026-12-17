<script lang="ts">
/**
 * Floating tooltip built on shadcn-vue `Tooltip` components, automatically falling back
 * to a local `TooltipProvider` when mounted outside `App.vue` (e.g. standalone unit tests).
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { defineComponent } from 'vue'
import { injectTooltipProviderContext } from 'reka-ui'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

withDefaults(
  defineProps<{
    /** Tooltip text label. */
    content: string
    /** Preferred placement side relative to trigger. */
    side?: 'top' | 'right' | 'bottom' | 'left'
  }>(),
  {
    side: 'bottom',
  },
)

const PassThrough = defineComponent({
  setup(_, { slots }) {
    return () => slots.default?.()
  },
})

const hasProvider = injectTooltipProviderContext(null) !== null
const ProviderWrapper = hasProvider ? PassThrough : TooltipProvider
</script>

<template>
  <component :is="ProviderWrapper" :delay-duration="350" ignore-non-keyboard-focus>
    <Tooltip>
      <TooltipTrigger as-child>
        <slot />
      </TooltipTrigger>
      <TooltipContent :side="side" :side-offset="6" :collision-padding="8">
        {{ content }}
      </TooltipContent>
    </Tooltip>
  </component>
</template>
