<template>
  <div :class="wrapperClass">
    <div :class="mainClass">
      <slot />
    </div>
    <div v-if="$slots.actions" :class="actionsClass">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  wrapperClass: string;
  mainClass: string;
  actionsClass: string;
}>();
</script>
