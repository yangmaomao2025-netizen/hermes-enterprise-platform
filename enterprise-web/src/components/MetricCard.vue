<template>
  <div class="metric-card" :class="tone">
    <div class="metric-label">{{ label }}</div>
    <div class="metric-value">{{ value }}</div>
    <div class="metric-trend">{{ trend }}</div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label: string;
  value: string;
  trend: string;
  tone: 'blue' | 'green' | 'orange' | 'violet';
}>();
</script>
