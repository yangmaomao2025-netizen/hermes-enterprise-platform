<template>
  <div :class="rowClass">
    <span
      v-for="item in items"
      :key="item.key"
      :class="[itemClass, item.className]"
    >
      <span :class="labelClass">{{ item.label }}：</span>
      <span :class="[valueClass, item.tone ? `${valueTonePrefix}${item.tone}` : '']">
        {{ item.value }}
      </span>
    </span>
  </div>
</template>

<script setup lang="ts">
export type InlineInfoItem = {
  key: string;
  label: string;
  value: string;
  tone?: string;
  className?: string;
};

withDefaults(
  defineProps<{
    items: InlineInfoItem[];
    rowClass?: string;
    itemClass?: string;
    labelClass?: string;
    valueClass?: string;
    valueTonePrefix?: string;
  }>(),
  {
    rowClass: 'inline-info-row',
    itemClass: 'inline-info-item',
    labelClass: 'inline-info-label',
    valueClass: 'inline-info-value',
    valueTonePrefix: 'tone-'
  }
);
</script>
