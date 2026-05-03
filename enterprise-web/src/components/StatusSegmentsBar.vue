<template>
  <div class="status-segments-bar" :class="{ 'has-retry': retryVisible }">
    <div
      v-for="segment in segments"
      :key="segment.key || segment.label"
      class="status-segments-item"
    >
      <span class="status-segments-label">{{ segment.label }}</span>
      <span class="model-badge small" :class="segment.badgeClass">{{ segment.badgeLabel }}</span>
      <span class="status-segments-text">{{ segment.message }}</span>
      <span v-if="segment.time" class="status-segments-time">{{ segment.time }}</span>
    </div>

    <el-button
      v-if="retryVisible"
      class="channel-outline-button compact"
      @click="$emit('retry')"
    >
      {{ retryText }}
    </el-button>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    segments: Array<{
      key?: string;
      label: string;
      badgeLabel: string;
      badgeClass: string;
      message: string;
      time?: string;
    }>;
    retryVisible?: boolean;
    retryText?: string;
  }>(),
  {
    retryVisible: false,
    retryText: '重试'
  }
);

defineEmits<{
  retry: [];
}>();
</script>

<style scoped>
.status-segments-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  min-width: 0;
}

.status-segments-item {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 auto;
}

.status-segments-label {
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.status-segments-text {
  min-width: 0;
  max-width: 220px;
  color: var(--muted);
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1 1 auto;
}

.status-segments-time {
  color: var(--muted);
  font-size: 12px;
  white-space: nowrap;
}

@media (max-width: 1280px) {
  .status-segments-bar.has-retry {
    width: 100%;
  }
}

@media (max-width: 960px) {
  .status-segments-item {
    flex-basis: 100%;
  }
}
</style>
