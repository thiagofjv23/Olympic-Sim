<script setup lang="ts">
const props = defineProps<{ label: string; value: number; max?: number }>();
const pct = () => Math.round((props.value / (props.max ?? 100)) * 100);
</script>

<template>
  <div class="ability">
    <span class="label">{{ label }}</span>
    <span class="track"><span
      class="fill"
      :style="{ width: pct() + '%' }"
    /></span>
    <span class="num">{{ Math.round(value) }}</span>
  </div>
</template>

<style scoped>
.ability {
  display: grid;
  grid-template-columns: 5.5rem 1fr 2rem;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
}

.label {
  opacity: 0.8;
}

.track {
  height: 8px;
  border-radius: 999px;
  background: rgba(128, 128, 128, 0.25);
  overflow: hidden;
}

.fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #2e6be6, #5aa0ff);
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
