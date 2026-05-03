<template>
  <section
    class="qingchen-console qingchen-compact-chat"
    :class="[panelClass, { 'is-session-collapsed': collapsed, 'conversation-shell-embedded': embedded }]"
    :style="shellStyle"
  >
    <aside class="qingchen-session-panel" :class="sidebarClass">
      <div class="qingchen-session-head" :class="sidebarHeadClass">
        <slot name="sidebar-header" />
      </div>

      <div v-if="$slots.sidebarTop" class="conversation-shell-sidebar-top">
        <slot name="sidebarTop" />
      </div>

      <div class="qingchen-session-list">
        <slot name="session-list" />
      </div>
    </aside>

    <section class="qingchen-chat-panel" :class="mainClass">
      <header v-if="showHeader" class="qingchen-chat-header" :class="headerClass">
        <div class="qingchen-chat-title">
          <button
            type="button"
            class="qingchen-session-toggle"
            @click="$emit('toggle-sidebar')"
          >
            <el-icon><Operation /></el-icon>
          </button>
          <slot name="title" />
        </div>

        <div class="qingchen-chat-actions">
          <slot name="actions" />
        </div>
      </header>

      <div class="qingchen-chat-stage" :class="stageClass">
        <slot name="stage" />
      </div>

      <footer class="qingchen-composer is-compact" :class="composerClass">
        <slot name="composer" />
      </footer>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Operation } from '@element-plus/icons-vue';

const props = withDefaults(
  defineProps<{
    collapsed?: boolean;
    panelClass?: string;
    sidebarClass?: string;
    sidebarHeadClass?: string;
    mainClass?: string;
    headerClass?: string;
    stageClass?: string;
    composerClass?: string;
    embedded?: boolean;
    showHeader?: boolean;
    sidebarWidth?: string;
  }>(),
  {
    collapsed: false,
    panelClass: '',
    sidebarClass: '',
    sidebarHeadClass: '',
    mainClass: '',
    headerClass: '',
    stageClass: '',
    composerClass: '',
    embedded: false,
    showHeader: true,
    sidebarWidth: '340px'
  }
);

defineEmits<{
  'toggle-sidebar': [];
}>();

const shellStyle = computed(() =>
  props.sidebarWidth
    ? {
        gridTemplateColumns: props.collapsed ? '0 minmax(0, 1fr)' : `${props.sidebarWidth} minmax(0, 1fr)`
      }
    : undefined
);
</script>

<style scoped>
.conversation-shell-embedded {
  min-height: 0;
  height: 100%;
  border: none;
  border-radius: 0;
  box-shadow: none;
  background: transparent;
}

.conversation-shell-embedded .qingchen-chat-panel,
.conversation-shell-embedded .qingchen-session-panel {
  min-height: 0;
}

.conversation-shell-sidebar-top {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 18px 0;
}
</style>
