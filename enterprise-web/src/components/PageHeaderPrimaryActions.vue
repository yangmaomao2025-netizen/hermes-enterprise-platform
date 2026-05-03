<template>
  <div class="page-header-extra-actions">
    <el-button
      v-for="item in items"
      :key="item.key"
      :type="item.type ?? 'primary'"
      :loading="Boolean(item.loading)"
      :disabled="Boolean(item.disabled)"
      @click="item.onClick"
    >
      <el-icon v-if="item.icon"><component :is="item.icon" /></el-icon>
      {{ item.label }}
    </el-button>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue';

export type PageHeaderPrimaryActionItem = {
  key: string;
  label: string;
  onClick: () => void | Promise<void>;
  icon?: Component;
  type?: 'primary' | 'default' | 'success' | 'warning' | 'info' | 'danger';
  loading?: boolean;
  disabled?: boolean;
};

defineProps<{
  items: PageHeaderPrimaryActionItem[];
}>();
</script>
