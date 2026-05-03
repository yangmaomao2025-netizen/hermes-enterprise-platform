<template>
  <div :class="rowClass">
    <span
      v-for="item in items"
      :key="item.key"
      :class="['model-badge', item.tone, item.size === 'small' ? 'small' : '', item.className]"
    >
      {{ item.label }}
    </span>
  </div>
</template>

<script setup lang="ts">
export type BadgeRowItem = {
  key: string;
  label: string;
  tone?: string;
  size?: 'default' | 'small';
  className?: string;
};

withDefaults(
  defineProps<{
    items: BadgeRowItem[];
    rowClass?: string;
  }>(),
  {
    rowClass: 'status-badge-row'
  }
);
</script>
