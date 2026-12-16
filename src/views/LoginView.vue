<script lang="ts">
/**
 * Authentication entry view allowing users to connect to a self-hosted Miniflux
 * instance via API Token or Basic Auth, or enter the zero-backend Demo workspace.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import AppButton from '@/components/common/AppButton.vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthStore } from '@/stores/auth'

type LoginTab = 'token' | 'basic' | 'demo'

const router = useRouter()
const authStore = useAuthStore()
const { t, locale, setLocale } = useI18n()

const demoEnabled = import.meta.env.VITE_ENABLE_DEMO_MODE !== 'false'
const activeTab = ref<LoginTab>('token')
const serverUrl = ref<string>(import.meta.env.VITE_DEFAULT_MINIFLUX_URL ?? '')
const token = ref('')
const username = ref('')
const password = ref('')
const remember = ref(true)
const isSubmitting = ref(false)
const errorMessage = ref('')

async function handleSubmit(): Promise<void> {
  if (activeTab.value === 'demo') {
    await handleDemo()
    return
  }

  errorMessage.value = ''
  isSubmitting.value = true

  try {
    if (activeTab.value === 'token') {
      await authStore.login(
        {
          mode: 'token',
          serverUrl: serverUrl.value,
          token: token.value,
        },
        remember.value,
      )
    } else {
      await authStore.login(
        {
          mode: 'basic',
          serverUrl: serverUrl.value,
          username: username.value,
          password: password.value,
        },
        remember.value,
      )
    }
    await router.push('/')
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Connection failed'
  } finally {
    isSubmitting.value = false
  }
}

async function handleDemo(): Promise<void> {
  errorMessage.value = ''
  isSubmitting.value = true
  try {
    await authStore.enterDemoMode()
    await router.push('/')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <main
    class="min-h-screen flex items-center justify-center p-4 bg-[var(--bg-elevated)] text-[var(--text-primary)]"
  >
    <section class="glass-panel w-full max-w-md rounded-2xl p-6 sm:p-7">
      <div class="flex items-start justify-between gap-4 mb-6">
        <div class="flex items-center gap-3">
          <div
            class="w-10 h-10 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center shadow-xs"
          >
            <Icon icon="mingcute:rss-2-line" class="w-5 h-5" />
          </div>
          <div>
            <h1 class="text-lg font-semibold tracking-tight">{{ t('login.title') }}</h1>
            <p class="text-xs text-[var(--text-secondary)] mt-0.5">{{ t('login.subtitle') }}</p>
          </div>
        </div>
        <button
          type="button"
          class="text-xs px-2 py-1 rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
          @click="setLocale(locale === 'zh-CN' ? 'en-US' : 'zh-CN')"
        >
          {{ locale === 'zh-CN' ? 'EN' : '中文' }}
        </button>
      </div>

      <!-- Auth mode switcher -->
      <div class="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-hover)] mb-5 text-xs">
        <button
          type="button"
          :class="[
            'py-1.5 px-2 rounded-lg font-medium transition-colors cursor-pointer',
            activeTab === 'token'
              ? 'bg-[var(--bg-canvas)] text-[var(--text-primary)] shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
          ]"
          @click="activeTab = 'token'"
        >
          {{ t('login.tokenTab') }}
        </button>
        <button
          type="button"
          :class="[
            'py-1.5 px-2 rounded-lg font-medium transition-colors cursor-pointer',
            activeTab === 'basic'
              ? 'bg-[var(--bg-canvas)] text-[var(--text-primary)] shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
          ]"
          @click="activeTab = 'basic'"
        >
          {{ t('login.basicTab') }}
        </button>
        <button
          v-if="demoEnabled"
          type="button"
          data-testid="demo-tab-btn"
          :class="[
            'py-1.5 px-2 rounded-lg font-medium transition-colors cursor-pointer',
            activeTab === 'demo'
              ? 'bg-[var(--bg-canvas)] text-[var(--text-primary)] shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
          ]"
          @click="activeTab = 'demo'"
        >
          {{ t('login.demoTab') }}
        </button>
      </div>

      <div v-if="activeTab === 'demo'" class="space-y-4">
        <p class="text-xs leading-relaxed text-[var(--text-secondary)] bg-[var(--bg-elevated)] p-3.5 rounded-xl border border-[var(--border-hairline)]">
          {{ t('login.demoHint') }}
        </p>
        <AppButton
          data-testid="enter-demo-btn"
          variant="primary"
          class="w-full"
          :loading="isSubmitting"
          @click="handleDemo"
        >
          <Icon icon="mingcute:sparkles-line" class="w-4 h-4" />
          {{ t('login.enterDemo') }}
        </AppButton>
      </div>

      <form v-else data-testid="login-form" class="space-y-4" @submit.prevent="handleSubmit">
        <label class="block space-y-1.5">
          <span class="block text-xs font-medium text-[var(--text-secondary)]">
            {{ t('login.serverUrl') }}
          </span>
          <input
            v-model="serverUrl"
            data-testid="server-url-input"
            type="text"
            required
            :placeholder="t('login.serverPlaceholder')"
            class="w-full h-9 px-3 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)]"
          />
        </label>

        <template v-if="activeTab === 'token'">
          <label class="block space-y-1.5">
            <span class="block text-xs font-medium text-[var(--text-secondary)]">
              {{ t('login.tokenLabel') }}
            </span>
            <input
              v-model="token"
              data-testid="token-input"
              type="password"
              required
              :placeholder="t('login.tokenPlaceholder')"
              class="w-full h-9 px-3 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)]"
            />
          </label>
        </template>

        <template v-else>
          <label class="block space-y-1.5">
            <span class="block text-xs font-medium text-[var(--text-secondary)]">
              {{ t('login.username') }}
            </span>
            <input
              v-model="username"
              type="text"
              required
              class="w-full h-9 px-3 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)]"
            />
          </label>
          <label class="block space-y-1.5">
            <span class="block text-xs font-medium text-[var(--text-secondary)]">
              {{ t('login.password') }}
            </span>
            <input
              v-model="password"
              type="password"
              required
              class="w-full h-9 px-3 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)]"
            />
          </label>
        </template>

        <label class="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
          <input v-model="remember" type="checkbox" class="accent-[var(--accent)] rounded" />
          <span>{{ t('login.remember') }}</span>
        </label>

        <p
          v-if="errorMessage"
          data-testid="login-error"
          class="text-xs text-[var(--color-danger)] bg-[var(--color-danger)]/10 px-3 py-2 rounded-lg"
        >
          {{ errorMessage }}
        </p>

        <AppButton type="submit" variant="primary" class="w-full" :loading="isSubmitting">
          {{ isSubmitting ? t('login.connecting') : t('login.connect') }}
        </AppButton>
      </form>
    </section>
  </main>
</template>
