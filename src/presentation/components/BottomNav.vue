<script setup lang="ts">
import { RouterLink } from 'vue-router';

const tabs = [
  { to: '/', label: 'Início', icon: '🏠' },
  { to: '/club', label: 'Clube', icon: '🏟️' },
  { to: '/competitions', label: 'Provas', icon: '🏅' },
  { to: '/world', label: 'Mundo', icon: '🌍' },
  { to: '/menu', label: 'Menu', icon: '☰' },
] as const;
</script>

<template>
  <nav class="bottom-nav">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      class="tab"
      active-class="active"
    >
      <span class="icon">{{ tab.icon }}</span>
      <span class="label">{{ tab.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: sticky;
  bottom: 0;
  display: flex;
  border-top: 1px solid rgba(128, 128, 128, 0.25);
  background: var(--color-bg);
  padding-bottom: env(safe-area-inset-bottom);
}

.tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  padding: 0.5rem 0.25rem;
  color: inherit;
  text-decoration: none;
  opacity: 0.6;
  font-size: 0.7rem;
}

.tab.active {
  opacity: 1;
  color: #5aa0ff;
}

.icon {
  font-size: 1.2rem;
}
</style>
