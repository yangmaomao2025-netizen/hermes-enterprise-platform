<template>
  <div class="config-action-strip">
    <el-button
      v-for="item in items"
      :key="item.key"
      class="channel-outline-button"
      :loading="Boolean(item.loading)"
      :disabled="Boolean(item.disabled)"
      @click="item.onClick"
    >
      {{ item.label }}
    </el-button>
  </div>
</template>

<script setup lang="ts">
export type ConfigActionItem = {
  key: string;
  label: string;
  onClick: () => void | Promise<void>;
  loading?: boolean;
  disabled?: boolean;
};

defineProps<{
  items: ConfigActionItem[];
}>();
</script>
