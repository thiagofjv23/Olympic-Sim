import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import AppLayout from '@/presentation/layouts/AppLayout.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: AppLayout,
    children: [
      {
        path: '',
        name: 'dashboard',
        component: () => import('@/presentation/pages/dashboard/DashboardPage.vue'),
      },
      {
        path: 'club',
        name: 'club',
        component: () => import('@/presentation/pages/club/ClubPage.vue'),
      },
      {
        path: 'competitions',
        name: 'competitions',
        component: () => import('@/presentation/pages/competitions/CompetitionsPage.vue'),
      },
      {
        path: 'world',
        name: 'world',
        component: () => import('@/presentation/pages/world/WorldPage.vue'),
      },
      {
        path: 'menu',
        name: 'menu',
        component: () => import('@/presentation/pages/menu/MenuPage.vue'),
      },
    ],
  },
];

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});
