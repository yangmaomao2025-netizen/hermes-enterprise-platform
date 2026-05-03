<template>
  <PageHeader title="系统诊断">
    <el-button type="primary" :loading="isExecuting" @click="runDiagnostics">发起诊断</el-button>
  </PageHeader>

  <div class="panel light diagnostics-status-panel">
    <StatusSegmentsBar
      :segments="statusSegments"
      :retry-visible="Boolean(loadError)"
      retry-text="重新加载"
      @retry="loadDiagnostics"
    />
  </div>

  <div class="metrics-grid">
    <MetricCard label="诊断项" :value="String(items.length)" trend="runtime / config / logs / storage" tone="blue" />
    <MetricCard label="通过" :value="String(passedCount)" trend="diagnostics pass" tone="green" />
    <MetricCard label="告警" :value="String(warningCount)" trend="diagnostics warning" tone="orange" />
    <MetricCard label="失败" :value="String(failedCount)" trend="diagnostics fail" tone="violet" />
  </div>

  <div class="cards-grid">
    <div v-for="item in items" :key="item.id" class="panel light">
      <div class="row-between">
        <div>
          <div class="card-title">{{ item.title }}</div>
          <div class="card-meta">{{ item.checkpoint }}</div>
        </div>
        <el-tag :type="item.status === 'pass' ? 'success' : item.status === 'warn' ? 'warning' : 'danger'">
          {{ item.status === 'pass' ? '通过' : item.status === 'warn' ? '告警' : '失败' }}
        </el-tag>
      </div>
      <div class="soft-card light diagnostics-detail-card">
        <div class="status-detail">{{ item.detail }}</div>
      </div>
      <div class="status-detail diagnostics-action-line">建议动作：{{ item.action }}</div>
    </div>
  </div>

  <div class="panel light diagnostics-output-panel">
    <div class="row-between diagnostics-output-head">
      <div class="card-title">诊断输出</div>
      <div class="card-actions">
        <el-button v-if="lastResult.output" text @click="copyText(lastResult.output)">复制输出</el-button>
        <el-button v-if="lastResult.output" text @click="clearResult">清空</el-button>
      </div>
    </div>
    <div v-if="lastResult.output" class="list-stack diagnostics-output-stack">
      <div class="soft-card light">
        <div class="status-name">{{ lastResult.title }}</div>
        <div class="status-detail" style="margin-top: 8px">{{ lastResult.command }}</div>
      </div>
      <el-input :model-value="lastResult.output" type="textarea" :rows="12" readonly />
    </div>
    <div v-else class="diagnostics-output-empty">执行系统诊断后，这里会显示原生命令输出。</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import MetricCard from '../components/MetricCard.vue';
import PageHeader from '../components/PageHeader.vue';
import StatusSegmentsBar from '../components/StatusSegmentsBar.vue';
import {
  fetchOpenClawDiagnostics,
  fetchOpenClawRuntime,
  fetchOpenClawStorage,
  runConfiguredLocalAction
} from '../services/openclawLocalApi';

type DiagnosticCard = {
  id: string;
  title: string;
  checkpoint: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
  action: string;
};

const isLoading = ref(false);
const isExecuting = ref(false);
const loadError = ref('');
const loadedAt = ref('');
const items = ref<DiagnosticCard[]>([]);
const lastResult = ref({
  title: '',
  command: '',
  output: ''
});

const passedCount = computed(() => items.value.filter((item) => item.status === 'pass').length);
const warningCount = computed(() => items.value.filter((item) => item.status === 'warn').length);
const failedCount = computed(() => items.value.filter((item) => item.status === 'fail').length);

const statusSegments = computed(() => [
  {
    key: 'load',
    label: '状态',
    badgeLabel: loadError.value ? '失败' : isLoading.value ? '加载中' : '已完成',
    badgeClass: loadError.value ? 'danger' : isLoading.value ? 'warning' : 'success',
    message: loadError.value || (isLoading.value ? '正在读取 Hermes 本地诊断信息' : `已加载 ${items.value.length} 项诊断`),
    time: loadedAt.value
  },
  {
    key: 'exec',
    label: '命令',
    badgeLabel: isExecuting.value ? '运行中' : lastResult.value.output ? '已执行' : '待执行',
    badgeClass: isExecuting.value ? 'warning' : lastResult.value.output ? 'success' : 'muted',
    message: isExecuting.value
      ? '正在执行 hermes doctor'
      : lastResult.value.title || '尚未发起原生命令诊断',
    time: ''
  }
]);

async function loadDiagnostics(showMessage = false) {
  isLoading.value = true;
  loadError.value = '';
  try {
    const [runtime, diagnostics, storage] = await Promise.all([
      fetchOpenClawRuntime(),
      fetchOpenClawDiagnostics(),
      fetchOpenClawStorage()
    ]);

    const missingBootstrapFiles = storage.workspaces.flatMap((item) =>
      item.bootstrapFiles
        .filter((file) => file.status === 'missing')
        .map((file) => `${item.agentId}/${file.name}`)
    );
    const pendingIndexes = storage.workspaces
      .filter((item) => item.memorySearch !== '未启用' && item.indexState !== '已存在')
      .map((item) => item.agentId);

    items.value = [
      {
        id: 'gateway-runtime',
        title: 'Gateway 运行状态',
        checkpoint: `${runtime.service.openUrl} / ${runtime.service.statusCommand}`,
        status:
          runtime.runtime.status === 'healthy'
            ? 'pass'
            : runtime.runtime.status === 'warning'
              ? 'warn'
              : 'fail',
        detail: runtime.runtime.probeSummary || runtime.runtime.statusLabel,
        action:
          runtime.runtime.status === 'healthy'
            ? '保持当前服务状态，继续观察后续配置变更。'
            : '建议先执行重启网关，再重新检查健康探测与控制台访问。'
      },
      {
        id: 'config-validation',
        title: '配置文件校验',
        checkpoint: diagnostics.validation.path || '~/.hermes/config.yaml',
        status: diagnostics.validation.valid ? 'pass' : 'fail',
        detail: diagnostics.validation.valid
          ? 'hermes config validate --json 校验通过。'
          : diagnostics.validation.error || '配置校验失败。',
        action: diagnostics.validation.valid ? '当前配置结构正常。' : '优先修复配置错误后再导入平台镜像配置。'
      },
      {
        id: 'recent-logs',
        title: '近期日志风险',
        checkpoint: diagnostics.recentLogs.command,
        status:
          diagnostics.recentLogs.errorCount > 0
            ? 'fail'
            : diagnostics.recentLogs.warnCount > 0
              ? 'warn'
              : 'pass',
        detail: `最近 ${diagnostics.recentLogs.lineCount} 行日志，WARN ${diagnostics.recentLogs.warnCount} 条，ERROR ${diagnostics.recentLogs.errorCount} 条。`,
        action:
          diagnostics.recentLogs.errorCount > 0
            ? '优先排查 ERROR / failed 关键词相关日志。'
            : diagnostics.recentLogs.warnCount > 0
              ? '建议核查近期告警日志，确认是否影响渠道、模型或鉴权。'
              : '近期日志未发现明显风险。'
      },
      {
        id: 'workspace-bootstrap',
        title: '工作区引导文件',
        checkpoint: 'AGENTS.md / SOUL.md / TOOLS.md / MEMORY.md',
        status: missingBootstrapFiles.length ? 'warn' : 'pass',
        detail: missingBootstrapFiles.length
          ? `发现缺失文件：${missingBootstrapFiles.join('，')}`
          : '工作区引导文件完整，可继续维护 Agent 与工作区。 ',
        action: missingBootstrapFiles.length ? '建议先补齐缺失文件，避免 Agent 继承链不完整。' : '可继续维护知识文件与角色说明。'
      },
      {
        id: 'memory-index',
        title: '记忆索引状态',
        checkpoint: 'hermes memory status / ~/.hermes/memory/*.sqlite',
        status: pendingIndexes.length ? 'warn' : 'pass',
        detail: pendingIndexes.length
          ? `待构建索引 Agent：${pendingIndexes.join('，')}`
          : `已发现 ${storage.memory.indexStores.length} 个索引库，已启用记忆搜索 Agent ${storage.memory.enabledAgents} 个。`,
        action: pendingIndexes.length ? '建议执行重建索引，并在恢复后再次做一次 memory status 深度检查。' : '当前索引状态正常。'
      }
    ];

    loadedAt.value = diagnostics.updatedAt || runtime.service.configUpdatedAt || new Date().toLocaleString('zh-CN', { hour12: false });
    if (showMessage) {
      ElMessage.success('系统诊断信息已刷新');
    }
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '系统诊断读取失败';
    items.value = [];
    ElMessage.error(loadError.value);
  } finally {
    isLoading.value = false;
  }
}

async function runDiagnostics() {
  isExecuting.value = true;
  try {
    const result = await runConfiguredLocalAction({ id: 'doctor_scan' });
    lastResult.value = {
      title: 'Hermes 系统诊断',
      command: 'hermes doctor',
      output: [result.stdout, result.stderr].filter(Boolean).join('\n') || '命令执行完成，无输出'
    };
    if (result.ok) {
      ElMessage.success('系统诊断命令已执行');
    } else {
      ElMessage.warning('系统诊断命令已执行，请查看输出');
    }
    await loadDiagnostics(false);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '系统诊断执行失败');
  } finally {
    isExecuting.value = false;
  }
}

function clearResult() {
  lastResult.value = {
    title: '',
    command: '',
    output: ''
  };
}

async function copyText(text: string) {
  if (!text) {
    return;
  }
  await navigator.clipboard.writeText(text);
  ElMessage.success('已复制');
}

onMounted(() => {
  void loadDiagnostics(false);
});
</script>

<style scoped>
.diagnostics-status-panel {
  margin-bottom: 18px;
}

.diagnostics-detail-card {
  margin-top: 16px;
}

.diagnostics-action-line {
  margin-top: 14px;
}

.diagnostics-output-panel {
  margin-top: 18px;
}

.diagnostics-output-head {
  margin-bottom: 14px;
}

.diagnostics-output-stack {
  margin-top: 0;
}

.diagnostics-output-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 164px;
  border: 1px dashed var(--line);
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel-alt) 88%, transparent);
  color: var(--muted);
  font-size: 13px;
  text-align: center;
}
</style>
