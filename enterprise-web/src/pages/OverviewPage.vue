<template>
  <PageHeader title="概览指标" />

  <div class="metrics-grid">
    <MetricCard
      v-for="item in metrics"
      :key="item.key"
      :label="item.label"
      :value="item.value"
      :trend="item.trend"
      :tone="item.tone"
    />
  </div>

  <div class="panel light">
    <div class="row-between">
      <div>
        <div class="card-title">最近会话</div>
        <div class="card-meta">最近一次刷新：{{ refreshTime }}</div>
      </div>
      <div class="overview-agent-tabs">
        <el-tag
          v-for="group in sessionGroups"
          :key="group.agentLabel"
          size="small"
          class="overview-agent-tab"
          :type="selectedAgentLabel === group.agentLabel ? 'primary' : 'info'"
          @click="selectedAgentLabel = group.agentLabel"
        >
          {{ group.agentLabel }}
        </el-tag>
      </div>
    </div>
    <div class="list-stack overview-stack">
      <div
        v-if="activeSessionGroup"
        class="soft-card light overview-agent-group"
      >
        <div class="row-between overview-agent-group-head">
          <div class="status-name">{{ activeSessionGroup.agentLabel }}</div>
          <el-tag size="small">{{ activeSessionGroup.items.length }} 条</el-tag>
        </div>
        <div class="list-stack overview-agent-session-list">
          <div
            v-for="item in activeSessionGroup.items"
            :key="item.id"
            class="overview-agent-session-item"
          >
            <div class="status-name">{{ item.title }}</div>
            <div class="status-detail overview-session-meta">{{ item.updatedAt }}</div>
            <div class="status-detail overview-session-preview">{{ item.preview }}</div>
          </div>
        </div>
      </div>
      <div v-if="!sessionGroups.length" class="soft-card light">
        <div class="status-detail">当前未发现可展示的历史会话。</div>
      </div>
    </div>
  </div>

  <div class="panel light">
    <div class="row-between">
      <div>
        <div class="card-title">最近日志</div>
        <div class="card-meta">{{ recentLogsSummary }}</div>
      </div>
      <el-tag>{{ recentLogsLines.length }} 行</el-tag>
    </div>
    <div class="overview-logs-panel">
      <div v-if="recentLogsLines.length" class="overview-logs-code">
        <div v-for="(line, index) in recentLogsLines" :key="`${index}-${line}`" class="overview-log-line">
          {{ line }}
        </div>
      </div>
      <div v-else class="soft-card light">
        <div class="status-detail">当前未读取到最近日志。</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import MetricCard from '../components/MetricCard.vue';
import PageHeader from '../components/PageHeader.vue';
import {
  fetchOpenClawAgents,
  fetchOpenClawConfig,
  fetchOpenClawDiagnostics,
  fetchOpenClawPlugins,
  fetchOpenClawRuntime,
  fetchOpenClawStorage,
  fetchOpenClawSessions
} from '../services/openclawLocalApi';

const nowText = () => new Date().toLocaleString('zh-CN', { hour12: false });
const refreshTime = ref(nowText());
const metrics = ref<
  Array<{
    key: string;
    label: string;
    value: string;
    trend: string;
    tone: 'blue' | 'green' | 'orange' | 'violet';
  }>
>([]);
const sessionGroups = ref<
  Array<{
    agentLabel: string;
    items: Array<{
      id: string;
      title: string;
      preview: string;
      updatedAt: string;
    }>;
  }>
>([]);
const selectedAgentLabel = ref('');
const recentLogsLines = ref<string[]>([]);
const recentLogsSummary = ref('最近日志未加载');
let refreshTimer: number | null = null;

const activeSessionGroup = computed(() => {
  if (!sessionGroups.value.length) {
    return null;
  }
  return (
    sessionGroups.value.find((group) => group.agentLabel === selectedAgentLabel.value) ??
    sessionGroups.value[0]
  );
});

function providerDisplayName(key: string) {
  if (key === 'zai') return '智谱';
  if (key === 'minimax') return 'MiniMax';
  if (key === 'openai') return 'OpenAI';
  if (key === 'bailian-coding') return '百炼';
  if (key === 'kimi') return 'Kimi';
  return key;
}

async function refreshOverview() {
  const [runtime, agents, sessions, diagnostics, config, storage, plugins] = await Promise.all([
    fetchOpenClawRuntime(),
    fetchOpenClawAgents(),
    fetchOpenClawSessions(),
    fetchOpenClawDiagnostics(),
    fetchOpenClawConfig(),
    fetchOpenClawStorage(),
    fetchOpenClawPlugins()
  ]);

  const providerItems = config.summary.providers;
  const modelCount = new Set(providerItems.flatMap((item) => item.models)).size;
  const providerNames = providerItems.map((item) => providerDisplayName(item.key));
  const modelServiceDescription = providerNames.length
    ? `${providerItems.length} 个服务：${providerNames.join('、')}`
    : 'models.providers 未配置';
  const enabledPluginCount = plugins.items.filter((item) => item.enabled).length;
  const enabledPluginNames = plugins.items
    .filter((item) => item.enabled)
    .map((item) => item.name || item.id);
  const defaultAgents = agents.items.filter((item) => item.isDefault).map((item) => item.id);
  const allAgentNames = agents.items.map((item) => item.name || item.id).filter(Boolean);
  const backupTotal =
    storage.backups.nativeBackups.length +
    storage.backups.memorySnapshots.length +
    storage.backups.archiveFiles.length;
  const versionLabel = runtime.service.version.replace(/^Hermes\s*/i, '') || runtime.service.version;

  metrics.value = [
    {
      key: 'gateway',
      label: 'Gateway 状态',
      value: runtime.runtime.statusLabel,
      trend: runtime.runtime.probeSummary || runtime.service.openUrl,
      tone: 'blue'
    },
    {
      key: 'config',
      label: '配置文件状态',
      value: diagnostics.validation.valid ? '通过' : '失败',
      trend: diagnostics.validation.path || config.path,
      tone: 'green'
    },
    {
      key: 'agents',
      label: 'Agent 状态',
      value: String(agents.items.length),
      trend:
        agents.items.length > 0
          ? `${defaultAgents.length ? `默认 ${defaultAgents.join('、')} · ` : ''}${allAgentNames.join('、')}`
          : '当前未发现已配置 Agent',
      tone: 'orange'
    },
    {
      key: 'models',
      label: '模型状态',
      value: String(modelCount),
      trend: modelServiceDescription,
      tone: 'violet'
    },
    {
      key: 'mcp',
      label: 'MCP / 扩展状态',
      value: String(enabledPluginCount),
      trend: enabledPluginNames.length ? enabledPluginNames.join('、') : '当前未发现已挂载扩展',
      tone: 'blue'
    },
    {
      key: 'sessions',
      label: '记录会话状态',
      value: String(sessions.items.length),
      trend: sessions.items.length ? `最近更新：${sessions.items[0]?.updatedAt || '未知'}` : '当前没有历史会话',
      tone: 'green'
    },
    {
      key: 'backup',
      label: '备份状态',
      value: String(backupTotal),
      trend:
        backupTotal > 0
          ? `原生 ${storage.backups.nativeBackups.length} · 记忆 ${storage.backups.memorySnapshots.length} · 归档 ${storage.backups.archiveFiles.length}`
          : '当前没有可用备份或归档',
      tone: 'orange'
    },
    {
      key: 'version',
      label: '版本状态',
      value: versionLabel,
      trend: 'Hermes Runtime',
      tone: 'violet'
    }
  ];

  const agentNameMap = new Map(agents.items.map((item) => [item.id, item.name || item.id]));

  const groupedSessions = new Map<
    string,
    Array<{
      id: string;
      title: string;
      preview: string;
      updatedAt: string;
    }>
  >();

  sessions.items
    .slice()
    .sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime())
    .forEach((item) => {
      const agentLabel = agentNameMap.get(item.agentId) || item.agentId;
      if (!groupedSessions.has(agentLabel)) {
        groupedSessions.set(agentLabel, []);
      }
      const target = groupedSessions.get(agentLabel)!;
      if (target.length >= 5) {
        return;
      }
      target.push({
        id: item.id,
        title: item.title || item.userLabel || item.sessionKey,
        preview:
          item.preview ||
          (item.messages.length ? item.messages[item.messages.length - 1]?.content : '') ||
          '暂无预览内容',
        updatedAt: item.updatedAt
      });
    });

  sessionGroups.value = Array.from(groupedSessions.entries()).map(([agentLabel, items]) => ({
    agentLabel,
    items
  }));
  if (!sessionGroups.value.some((group) => group.agentLabel === selectedAgentLabel.value)) {
    selectedAgentLabel.value = sessionGroups.value[0]?.agentLabel || '';
  }

  recentLogsLines.value = diagnostics.recentLogs.lines.slice(-15);
  recentLogsSummary.value = diagnostics.recentLogs.available
    ? `命令：${diagnostics.recentLogs.command} · WARN ${diagnostics.recentLogs.warnCount} · ERROR ${diagnostics.recentLogs.errorCount}`
    : diagnostics.recentLogs.error || '当前未读取到最近日志';

  refreshTime.value = nowText();
}

onMounted(() => {
  void refreshOverview();
  refreshTimer = window.setInterval(() => {
    void refreshOverview();
  }, 30000);
});

onUnmounted(() => {
  if (refreshTimer) {
    window.clearInterval(refreshTimer);
    refreshTimer = null;
  }
});
</script>

<style scoped>
.overview-stack {
  margin-top: 18px;
}

.overview-agent-group {
  padding: 16px 18px;
}

.overview-agent-tabs {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.overview-agent-tab {
  cursor: pointer;
}

.overview-agent-group-head {
  align-items: center;
}

.overview-agent-session-list {
  margin-top: 14px;
  gap: 12px;
}

.overview-agent-session-item {
  padding-top: 10px;
  border-top: 1px solid rgba(148, 163, 184, 0.12);
}

.overview-agent-session-item:first-child {
  padding-top: 0;
  border-top: 0;
}

.overview-session-meta {
  margin-top: 6px;
}

.overview-session-preview {
  margin-top: 8px;
}

.overview-logs-panel {
  margin-top: 18px;
}

.overview-logs-code {
  padding: 18px 20px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.42);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace;
  font-size: 12px;
  line-height: 1.7;
  color: rgba(226, 232, 240, 0.92);
  overflow-x: auto;
}

.overview-log-line + .overview-log-line {
  margin-top: 4px;
}
</style>
