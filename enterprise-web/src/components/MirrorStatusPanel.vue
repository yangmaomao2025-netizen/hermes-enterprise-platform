<template>
  <div :class="['panel', 'light', 'mirror-toolbar', panelClass]">
    <div class="mirror-source-strip">
      <span v-for="(item, index) in sources" :key="`${index}-${item}`" v-html="item" />
    </div>

    <div class="mirror-sync-strip">
      <div class="mirror-sync-item">
        <span class="mirror-sync-label">{{ platformLabel }}</span>
        <span class="mirror-sync-value">{{ platformUpdatedAt }}</span>
      </div>
      <div class="mirror-sync-item">
        <span class="mirror-sync-label">{{ mirrorLabel }}</span>
        <span class="mirror-sync-value">{{ mirrorUpdatedAt }}</span>
      </div>
      <div class="mirror-sync-item">
        <span class="mirror-sync-label">{{ consistencyTitle }}</span>
        <span class="mirror-sync-value">
          <el-tag size="small" :type="consistencyTagType">{{ consistencyLabel }}</el-tag>
          <span class="mirror-sync-note">{{ consistencyNote }}</span>
        </span>
      </div>
    </div>

    <slot />
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    sources: string[];
    platformUpdatedAt: string;
    mirrorUpdatedAt: string;
    consistencyLabel: string;
    consistencyNote: string;
    consistencyTagType?: string;
    platformLabel?: string;
    mirrorLabel?: string;
    consistencyTitle?: string;
    panelClass?: string;
  }>(),
  {
    consistencyTagType: 'info',
    platformLabel: '平台配置',
    mirrorLabel: 'Hermes 镜像',
    consistencyTitle: '一致性',
    panelClass: ''
  }
);
</script>
