import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import LoginView from '@/views/LoginView.vue'
import ReaderView from '@/views/ReaderView.vue'

/**
 * Application router mapping timeline scopes (`/unread`, `/all`, `/starred`, `/history`,
 * `/category/:categoryId`, `/feed/:feedId`) and authenticating access before rendering `ReaderView`.
 */
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { public: true },
    },
    {
      path: '/',
      redirect: '/unread',
    },
    {
      path: '/unread',
      name: 'scope-unread',
      component: ReaderView,
      meta: { scopeType: 'unread' },
    },
    {
      path: '/all',
      name: 'scope-all',
      component: ReaderView,
      meta: { scopeType: 'all' },
    },
    {
      path: '/starred',
      name: 'scope-starred',
      component: ReaderView,
      meta: { scopeType: 'starred' },
    },
    {
      path: '/history',
      name: 'scope-history',
      component: ReaderView,
      meta: { scopeType: 'history' },
    },
    {
      path: '/category/:categoryId(\\d+)',
      name: 'scope-category',
      component: ReaderView,
      meta: { scopeType: 'category' },
    },
    {
      path: '/feed/:feedId(\\d+)',
      name: 'scope-feed',
      component: ReaderView,
      meta: { scopeType: 'feed' },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/unread',
    },
  ],
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()
  if (!authStore.isAuthenticated) {
    await authStore.restoreSession()
  }

  if (!to.meta.public && !authStore.isAuthenticated) {
    return { name: 'login' }
  }
  if (to.name === 'login' && authStore.isAuthenticated) {
    return { path: '/unread' }
  }
  return true
})

export default router
