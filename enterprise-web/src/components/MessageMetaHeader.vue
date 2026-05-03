<template>
  <div
    v-if="variant === 'user'"
    class="qingchen-user-head"
    :class="['is-user', customClass]"
  >
    <span>{{ title }}</span>
    <span>{{ time }}</span>
  </div>

  <div
    v-else
    class="qingchen-answer-head"
    :class="customClass"
  >
    <div class="qingchen-answer-main" :class="{ 'is-inline': inlineMeta }">
      <span class="qingchen-answer-name">{{ title }}</span>
      <span class="qingchen-answer-meta">{{ time }}</span>
      <span v-if="metaExtra" class="qingchen-answer-meta extra">{{ metaExtra }}</span>
    </div>
    <div v-if="badgeLabel || !!slots.actions" class="qingchen-answer-head-side">
      <span v-if="badgeLabel" class="model-badge small" :class="badgeClass">{{ badgeLabel }}</span>
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSlots } from 'vue';

const slots = useSlots();

withDefaults(
  defineProps<{
    variant?: 'user' | 'assistant';
    title: string;
    time: string;
    badgeLabel?: string;
    badgeClass?: string;
    customClass?: string;
    inlineMeta?: boolean;
    metaExtra?: string;
  }>(),
  {
    variant: 'assistant',
    badgeLabel: '',
    badgeClass: '',
    customClass: '',
    inlineMeta: false,
    metaExtra: ''
  }
);
</script>

<style scoped>
.qingchen-answer-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.qingchen-answer-main.is-inline {
  flex-direction: row;
  align-items: center;
  gap: 8px;
}

.qingchen-answer-meta.extra {
  white-space: nowrap;
}
</style>
