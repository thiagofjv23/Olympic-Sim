<script setup lang="ts">
import { RouterView } from 'vue-router';
import BottomNav from '@/presentation/components/BottomNav.vue';
</script>

<template>
  <div class="app-shell">
    <main class="content">
      <RouterView />
    </main>
    <BottomNav />
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  max-width: 720px;
  margin: 0 auto;
}

.content {
  flex: 1;
  padding: 1.25rem 1rem 1.5rem;
}
</style>
