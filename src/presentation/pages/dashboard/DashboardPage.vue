<script setup lang="ts">
import { ref } from 'vue';

const title = ref('Olympics Sim');
</script>

<template>
  <main class="dashboard">
    <h1>{{ title }}</h1>
    <p>
      Scaffold da Fase 0. A simulação, o mundo e as competições serão construídos
      sobre esta fundação.
    </p>
  </main>
</template>

<style scoped>
.dashboard {
  max-width: 640px;
  margin: 0 auto;
  padding: 2rem 1rem;
}

.dashboard h1 {
  margin-bottom: 0.5rem;
}
</style>
