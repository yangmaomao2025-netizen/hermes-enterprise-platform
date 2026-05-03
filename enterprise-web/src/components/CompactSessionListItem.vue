<template>
  <button
    type="button"
    class="qingchen-session-item"
    :class="{ active }"
    @click="$emit('select')"
  >
    <div class="qingchen-session-item-head">
      <div class="qingchen-session-item-main">
        <div class="qingchen-session-item-title">{{ title }}</div>
        <div v-if="subtitle" class="qingchen-session-item-subtitle">{{ subtitle }}</div>
      </div>
      <div class="qingchen-session-item-right">
        <span class="qingchen-session-item-time">{{ time }}</span>
        <div v-if="$slots.tools" class="qingchen-session-item-tools">
          <slot name="tools" />
        </div>
      </div>
    </div>
  </button>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  subtitle?: string;
  time: string;
  active?: boolean;
}>();

defineEmits<{
  select: [];
}>();
</script>

<style scoped>
.qingchen-session-item-main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding-right: 72px;
}

.qingchen-session-item-subtitle {
  font-size: 10px;
  line-height: 1.3;
  color: var(--text-subtle);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
