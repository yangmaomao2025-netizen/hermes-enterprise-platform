<template>
  <div :class="wrapperClass">
    <div :class="mainClass">
      <div :class="headClass">
        <div :class="titleClass">{{ title }}</div>
        <div v-if="$slots.headExtra" :class="headExtraClass">
          <slot name="headExtra" />
        </div>
      </div>

      <div v-if="$slots.meta" :class="metaClass">
        <slot name="meta" />
      </div>

      <div v-if="$slots.default" :class="bodyClass">
        <slot />
      </div>
    </div>

    <div v-if="$slots.actions" :class="actionsClass">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string;
    wrapperClass?: string;
    mainClass?: string;
    headClass?: string;
    titleClass?: string;
    headExtraClass?: string;
    metaClass?: string;
    bodyClass?: string;
    actionsClass?: string;
  }>(),
  {
    wrapperClass: 'action-tile-card',
    mainClass: 'action-tile-main',
    headClass: 'action-tile-head',
    titleClass: 'action-tile-title',
    headExtraClass: 'action-tile-head-extra',
    metaClass: 'action-tile-meta',
    bodyClass: 'action-tile-body',
    actionsClass: 'action-tile-actions'
  }
);
</script>
