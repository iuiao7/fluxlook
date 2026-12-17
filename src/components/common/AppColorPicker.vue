<script lang="ts">
/**
 * Accent color selector built on shadcn-vue (`reka-ui` Slider, Input, Button)
 * pairing circular preset swatches with an expandable 2D HSV spectrum picker and hex input.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { SliderRoot, SliderThumb, SliderTrack } from 'reka-ui'
import AppTooltip from '@/components/common/AppTooltip.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useI18n } from '@/composables/useI18n'
import { hexToHsv, hsvToHex, isLightHexColor, normalizeHexColor } from '@/utils/color'

const props = defineProps<{
  /** Active hex color value (`#rrggbb`). */
  modelValue: string
  /** Preset swatch hex colors shown ahead of the custom trigger. */
  presets: readonly string[]
  /** Setting row title. */
  label: string
  /** Optional setting row description. */
  description?: string
  /** Tooltip/label for the custom color trigger button. */
  customLabel: string
}>()

const emit = defineEmits<{
  'update:modelValue': [hex: string]
}>()

const { t } = useI18n()

const normalizedColor = computed(() => normalizeHexColor(props.modelValue) ?? '#ff5c00')
const isCustomActive = computed(() => !props.presets.includes(normalizedColor.value))

const panelOpen = ref(false)
const padRef = ref<HTMLElement | null>(null)
const hexDraft = ref(normalizedColor.value)

const initialHsv = hexToHsv(normalizedColor.value)
const hsv = reactive({ h: initialHsv.h, s: initialHsv.s, v: initialHsv.v })

watch(normalizedColor, (nextHex) => {
  hexDraft.value = nextHex
  const parsed = hexToHsv(nextHex)
  // Preserve current hue when moving through grayscale edge (`s === 0`)
  if (parsed.s > 0) {
    hsv.h = parsed.h
  }
  hsv.s = parsed.s
  hsv.v = parsed.v
})

function emitHsvColor(): void {
  const nextHex = hsvToHex(hsv.h, hsv.s, hsv.v)
  hexDraft.value = nextHex
  emit('update:modelValue', nextHex)
}

function updatePadFromPointer(clientX: number, clientY: number): void {
  const el = padRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return

  const ratioX = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
  const ratioY = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height))
  hsv.s = Math.round(ratioX * 100)
  hsv.v = Math.round((1 - ratioY) * 100)
  emitHsvColor()
}

function handlePadPointerMove(event: PointerEvent): void {
  if (event.cancelable) event.preventDefault()
  updatePadFromPointer(event.clientX, event.clientY)
}

function detachPadListeners(): void {
  if (typeof window === 'undefined') return
  window.removeEventListener('pointermove', handlePadPointerMove)
  window.removeEventListener('pointerup', detachPadListeners)
  window.removeEventListener('pointercancel', detachPadListeners)
}

function handlePadPointerDown(event: PointerEvent): void {
  if (event.pointerType === 'mouse' && event.button !== 0) return
  updatePadFromPointer(event.clientX, event.clientY)
  if (typeof window !== 'undefined') {
    window.addEventListener('pointermove', handlePadPointerMove)
    window.addEventListener('pointerup', detachPadListeners)
    window.addEventListener('pointercancel', detachPadListeners)
  }
}

function handleHueChange(values: number[] | undefined): void {
  const nextHue = values?.[0]
  if (typeof nextHue !== 'number' || !Number.isFinite(nextHue)) return
  hsv.h = Math.min(359, Math.max(0, Math.round(nextHue)))
  emitHsvColor()
}

function handleHexInput(rawValue: string | number): void {
  const text = String(rawValue)
  hexDraft.value = text
  const fullHex = normalizeHexColor(text, false)
  if (fullHex) {
    emit('update:modelValue', fullHex)
  }
}

function commitHexInput(): void {
  const nextHex = normalizeHexColor(hexDraft.value, true)
  if (nextHex) {
    hexDraft.value = nextHex
    emit('update:modelValue', nextHex)
  } else {
    hexDraft.value = normalizedColor.value
  }
}

onBeforeUnmount(detachPadListeners)
</script>

<template>
  <div class="py-3 space-y-3">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="min-w-0 space-y-0.5">
        <p class="text-sm font-medium text-foreground">{{ label }}</p>
        <p v-if="description" class="text-xs text-muted-foreground">{{ description }}</p>
      </div>

      <div class="flex items-center gap-2 shrink-0 flex-wrap">
        <button
          v-for="hex in presets"
          :key="hex"
          type="button"
          :aria-label="hex"
          :style="{ backgroundColor: hex }"
          :class="[
            'w-6 h-6 rounded-full flex items-center justify-center transition-transform cursor-pointer hover:scale-105',
            normalizedColor === hex
              ? 'ring-2 ring-offset-2 ring-offset-background ring-foreground/40 scale-105'
              : '',
          ]"
          @click="emit('update:modelValue', hex)"
        >
          <Icon
            v-if="normalizedColor === hex"
            icon="mingcute:check-line"
            class="w-3.5 h-3.5 text-white"
          />
        </button>

        <AppTooltip :content="customLabel">
          <button
            type="button"
            data-testid="accent-color-custom-btn"
            :aria-label="customLabel"
            :aria-expanded="panelOpen"
            :style="
              isCustomActive
                ? { backgroundColor: normalizedColor }
                : {
                    background:
                      'conic-gradient(from 90deg, #ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
                  }
            "
            :class="[
              'w-6 h-6 rounded-full flex items-center justify-center transition-transform cursor-pointer hover:scale-105 border border-border/70',
              isCustomActive || panelOpen
                ? 'ring-2 ring-offset-2 ring-offset-background ring-foreground/40 scale-105'
                : '',
            ]"
            @click="panelOpen = !panelOpen"
          >
            <Icon
              v-if="isCustomActive"
              icon="mingcute:check-line"
              :class="[
                'w-3.5 h-3.5',
                isLightHexColor(normalizedColor) ? 'text-zinc-900' : 'text-white',
              ]"
            />
            <span
              v-else
              class="w-3 h-3 rounded-full bg-background/95 flex items-center justify-center shadow-2xs"
            >
              <Icon icon="mingcute:palette-line" class="w-2.5 h-2.5 text-foreground" />
            </span>
          </button>
        </AppTooltip>
      </div>
    </div>

    <!-- Expandable shadcn-vue custom picker panel -->
    <div
      v-if="panelOpen"
      data-testid="accent-color-panel"
      class="rounded-xl border border-border bg-muted/35 p-3.5 space-y-3"
    >
      <!-- 2D HSV Saturation & Brightness Pad -->
      <div
        ref="padRef"
        data-testid="accent-color-pad"
        :style="{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }"
        class="relative h-32 w-full rounded-lg border border-border/70 overflow-hidden cursor-crosshair select-none touch-none"
        @pointerdown="handlePadPointerDown"
      >
        <div
          class="absolute inset-0 pointer-events-none"
          style="background: linear-gradient(to right, #fff, transparent)"
        />
        <div
          class="absolute inset-0 pointer-events-none"
          style="background: linear-gradient(to top, #000, transparent)"
        />
        <span
          :style="{
            left: `${hsv.s}%`,
            top: `${100 - hsv.v}%`,
            backgroundColor: normalizedColor,
          }"
          class="pointer-events-none absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ring-1 ring-black/25"
        />
      </div>

      <!-- Hue Slider (reka-ui Slider) -->
      <SliderRoot
        data-testid="accent-color-hue"
        :model-value="[hsv.h]"
        :min="0"
        :max="359"
        :step="1"
        class="relative flex w-full touch-none items-center select-none py-1"
        @update:model-value="handleHueChange"
      >
        <SliderTrack
          class="relative h-2.5 w-full grow overflow-hidden rounded-full border border-border/60"
          style="background: linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)"
        />
        <SliderThumb
          class="block size-4 rounded-full border-2 border-white bg-background shadow-sm ring-1 ring-black/20 transition-shadow hover:ring-3 hover:ring-ring/50 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden cursor-grab active:cursor-grabbing"
        />
      </SliderRoot>

      <!-- Preview Swatch + Manual Hex Input + Close -->
      <div class="flex items-center gap-2">
        <span
          :style="{ backgroundColor: normalizedColor }"
          class="w-8 h-8 rounded-lg border border-border shrink-0 shadow-2xs"
        />
        <form class="flex-1" @submit.prevent="commitHexInput" @focusout="commitHexInput">
          <Input
            data-testid="accent-color-input"
            type="text"
            maxlength="7"
            placeholder="#ff5c00"
            :aria-label="customLabel"
            :model-value="hexDraft"
            class="h-8 font-mono text-xs uppercase"
            @update:model-value="handleHexInput"
          />
        </form>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          class="shrink-0 text-muted-foreground"
          @click="panelOpen = false"
        >
          {{ t('common.close') }}
        </Button>
      </div>
    </div>
  </div>
</template>
