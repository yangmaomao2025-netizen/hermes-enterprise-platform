<template>
  <div class="shell">
    <aside class="shell-sidebar">
      <div class="brand-card">
        <div class="brand-mark">宁</div>
        <div>
          <div class="brand-title">宁唐健康 Hermes版</div>
          <div class="brand-subtitle">企业智能体服务平台</div>
        </div>
      </div>

      <div class="nav-group">
        <div class="nav-group-title">监控</div>
        <RouterLink
          v-for="item in monitorNav"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :class="{ active: route.path === item.path }"
        >
          <span>{{ item.label }}</span>
        </RouterLink>
      </div>

      <div class="nav-group">
        <div class="nav-group-title">配置</div>
        <RouterLink
          v-for="item in configNav"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :class="{ active: route.path === item.path }"
        >
          <span>{{ item.label }}</span>
        </RouterLink>
      </div>

      <div class="nav-group">
        <div class="nav-group-title">工作台</div>
        <a
          v-for="item in workspaceNav"
          :key="item.path"
          :href="resolveNavPath(item.path)"
          class="nav-item"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>{{ item.label }}</span>
        </a>
      </div>

      <div class="nav-group">
        <div class="nav-group-title">存储与恢复</div>
        <RouterLink
          v-for="item in dataNav"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :class="{ active: route.path === item.path }"
        >
          <span>{{ item.label }}</span>
        </RouterLink>
      </div>

      <div class="nav-group">
        <div class="nav-group-title">系统设置</div>
        <RouterLink
          v-for="item in settingsNav"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :class="{ active: route.path === item.path }"
        >
          <span>{{ item.label }}</span>
        </RouterLink>
      </div>

      <div class="sidebar-footer">
        <div class="sidebar-footer-label">当前环境</div>
        <div class="sidebar-footer-value">企业预演环境</div>
        <div class="sidebar-footer-helper">{{ runtimeInfo.version }}</div>
      </div>
    </aside>

    <main class="shell-main">
      <header class="shell-header">
        <div class="shell-status-strip">
          <div class="shell-status-item">
            <span class="shell-status-label">Hermes 版本</span>
            <span class="shell-status-value">{{ runtimeInfo.version }}</span>
          </div>
          <div class="shell-status-item">
            <span class="shell-status-label">Gateway</span>
            <span class="shell-status-value">{{ runtimeInfo.gateway }}</span>
          </div>
          <div class="shell-status-item">
            <span class="shell-status-label">主配置</span>
            <span class="shell-status-value">{{ runtimeInfo.configPath }}</span>
          </div>
        </div>
        <div class="shell-actions">
          <div class="header-user">
            <div class="header-user-name">{{ state.currentUser.name }}</div>
            <div class="header-user-meta">{{ state.currentUser.role }}</div>
          </div>
          <el-tag type="success" effect="dark">系统在线</el-tag>
          <el-button text @click="onLogout">退出</el-button>
        </div>
      </header>
      <section class="shell-content">
        <slot />
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { usePrototypeStore } from '../mock/store';
import { fetchOpenClawRuntime } from '../services/openclawLocalApi';

function hermesVersion(raw: string) {
  const m = raw.match(/v?(\d+\.\d+\.\d+)/);
  return m ? `v${m[1]}` : raw || 'Hermes';
}

interface NavItem {
  label: string;
  path: string;
}

const route = useRoute();
const router = useRouter();
const { state, logout } = usePrototypeStore();
const runtimeInfo = ref({
  version: 'Hermes',
  gateway: '127.0.0.1:18794',
  configPath: '~/.hermes/config.yaml'
});

const monitorNav = computed<NavItem[]>(() => [
  { label: '概览指标', path: '/console/overview' },
  { label: '宁唐助手', path: '/console/assistant' },
  { label: '服务运维', path: '/console/services' },
  { label: '运行日志', path: '/console/logs' },
  { label: '会话查看', path: '/console/web-channel' }
]);

const configNav = computed<NavItem[]>(() => [
  { label: '模型配置', path: '/console/models' },
  { label: '消息渠道', path: '/console/channels' },
  { label: '定时任务', path: '/console/scheduler' },
  { label: 'Agent管理', path: '/console/agents' },
  { label: 'Agent权限', path: '/console/user-agents' },
  { label: '安全配置', path: '/admin/gateway-security' }
]);

const workspaceNav = computed<NavItem[]>(() => [
  { label: '智能体工作台', path: '/webchat/agent-workspace' },
  { label: '独立消息窗', path: '/webchat/widget' }
]);

const dataNav = computed<NavItem[]>(() => [
  { label: '工作区管理', path: '/console/workspaces' },
  { label: '记忆与索引', path: '/console/memory-index' },
  { label: '备份与恢复', path: '/console/backups' }
]);

const settingsNav: NavItem[] = [{ label: '外观配置', path: '/admin/settings' }];

function resolveNavPath(path: string) {
  return router.resolve(path).href;
}

function onLogout() {
  logout();
  router.push('/login');
}

onMounted(async () => {
  try {
    const data = await fetchOpenClawRuntime();
    runtimeInfo.value = {
      version: data.service.version || 'Hermes',
      gateway: `127.0.0.1:${data.service.port || '18794'}`,
      configPath: data.service.configPath || '~/.hermes/config.yaml'
    };
  } catch {
    // keep fallback runtime text
  }
});
</script>
