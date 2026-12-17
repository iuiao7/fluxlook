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
import AppCheckbox from '@/components/common/AppCheckbox.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useI18n } from '@/composables/useI18n'
import { useAuthStore } from '@/stores/auth'
import { GITHUB_REPO_SLUG, GITHUB_REPO_URL } from '@/utils/appMeta'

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
    class="min-h-screen flex flex-col items-center justify-center gap-4 p-4 bg-muted/40 text-foreground"
  >
    <Card class="w-full max-w-md shadow-lg">
      <CardContent class="p-6 sm:p-7">
        <div class="flex items-start justify-between gap-4 mb-6">
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-xs"
            >
              <Icon icon="mingcute:rss-2-line" class="w-5 h-5" />
            </div>
            <div>
              <h1 class="text-lg font-semibold tracking-tight">{{ t('login.title') }}</h1>
              <p class="text-xs text-muted-foreground mt-0.5">{{ t('login.subtitle') }}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="xs"
            class="shrink-0"
            @click="setLocale(locale === 'zh-CN' ? 'en-US' : 'zh-CN')"
          >
            {{ locale === 'zh-CN' ? 'EN' : '中文' }}
          </Button>
        </div>

        <!-- Auth mode switcher -->
        <Tabs v-model="activeTab" class="mb-5">
          <TabsList class="grid w-full grid-cols-3">
            <TabsTrigger value="token" class="text-xs">
              {{ t('login.tokenTab') }}
            </TabsTrigger>
            <TabsTrigger value="basic" class="text-xs">
              {{ t('login.basicTab') }}
            </TabsTrigger>
            <TabsTrigger
              v-if="demoEnabled"
              value="demo"
              data-testid="demo-tab-btn"
              class="text-xs"
            >
              {{ t('login.demoTab') }}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div v-if="activeTab === 'demo'" class="space-y-4">
          <p class="text-xs leading-relaxed text-muted-foreground bg-muted/50 p-3.5 rounded-lg border border-border">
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
            <span class="block text-xs font-medium text-muted-foreground">
              {{ t('login.serverUrl') }}
            </span>
            <Input
              v-model="serverUrl"
              data-testid="server-url-input"
              type="text"
              required
              :placeholder="t('login.serverPlaceholder')"
            />
          </label>

          <template v-if="activeTab === 'token'">
            <label class="block space-y-1.5">
              <span class="block text-xs font-medium text-muted-foreground">
                {{ t('login.tokenLabel') }}
              </span>
              <Input
                v-model="token"
                data-testid="token-input"
                type="password"
                required
                :placeholder="t('login.tokenPlaceholder')"
              />
            </label>
          </template>

          <template v-else>
            <label class="block space-y-1.5">
              <span class="block text-xs font-medium text-muted-foreground">
                {{ t('login.username') }}
              </span>
              <Input
                v-model="username"
                type="text"
                required
              />
            </label>
            <label class="block space-y-1.5">
              <span class="block text-xs font-medium text-muted-foreground">
                {{ t('login.password') }}
              </span>
              <Input
                v-model="password"
                type="password"
                required
              />
            </label>
          </template>

          <AppCheckbox v-model="remember" :label="t('login.remember')" />

          <p
            v-if="errorMessage"
            data-testid="login-error"
            class="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg"
          >
            {{ errorMessage }}
          </p>

          <AppButton type="submit" variant="primary" class="w-full" :loading="isSubmitting">
            {{ isSubmitting ? t('login.connecting') : t('login.connect') }}
          </AppButton>
        </form>
      </CardContent>
    </Card>

    <a
      :href="GITHUB_REPO_URL"
      target="_blank"
      rel="noopener noreferrer"
      data-testid="login-github-link"
      class="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
    >
      <Icon icon="mingcute:github-line" class="w-3.5 h-3.5" />
      <span>{{ t('app.githubRepo') }} · {{ GITHUB_REPO_SLUG }}</span>
    </a>
  </main>
</template>
