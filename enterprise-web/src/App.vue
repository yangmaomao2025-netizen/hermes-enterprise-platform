<template>
  <router-view v-if="isPublicRoute" />
  <AppShell v-else>
    <router-view />
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, watchEffect } from 'vue';
import { useRoute } from 'vue-router';
import AppShell from './layouts/AppShell.vue';
import { usePrototypeStore } from './mock/store';

const route = useRoute();
const isPublicRoute = computed(() => Boolean(route.meta.public));
const { state } = usePrototypeStore();

function resolveThemeMode(mode: string) {
  if (mode !== 'system') {
    return mode;
  }
  if (typeof window === 'undefined') {
    return 'dark';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const applyTheme = () => {
  if (typeof document === 'undefined') {
    return;
  }
  document.body.dataset.themeFamily = state.themeFamily;
  document.body.dataset.themeMode = resolveThemeMode(state.themeMode);
};

let mediaQuery: MediaQueryList | null = null;
let mediaListener: (() => void) | null = null;

watchEffect(() => {
  applyTheme();
});

onMounted(() => {
  if (typeof window === 'undefined') {
    return;
  }
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  mediaListener = () => {
    if (state.themeMode === 'system') {
      applyTheme();
    }
  };
  mediaQuery.addEventListener('change', mediaListener);
  applyTheme();
});

onUnmounted(() => {
  if (mediaQuery && mediaListener) {
    mediaQuery.removeEventListener('change', mediaListener);
  }
});
</script>
