<template>
  <div class="list-stack">
    <div class="panel light service-section service-overview-panel">
      <div class="service-section-head">
        <div class="service-header-main">
          <div class="service-icon">
            <el-icon><Monitor /></el-icon>
          </div>
          <div>
            <div class="card-title">{{ serviceInfo.name }}</div>
            <div class="card-meta">{{ serviceInfo.version }} · {{ bindLabel }}</div>
          </div>
        </div>
        <div class="service-head-status">
          <span class="service-head-status-label">本地服务状态</span>
          <el-tag :type="serviceStatusTagType">
            {{ serviceStatusLabel }}
          </el-tag>
          <el-button class="channel-outline-button compact" @click="openDashboard">打开企业控制台</el-button>
          <el-button type="primary" class="service-head-refresh" @click="refreshStatus">刷新服务</el-button>
        </div>
      </div>

      <div class="service-summary-strip">
        <div class="service-summary-item">
          <span class="service-summary-label">Gateway</span>
          <span class="service-summary-value">127.0.0.1:{{ serviceInfo.port }}</span>
          <div class="service-summary-meta">
            <el-tag size="small" :type="serviceStatusTagType">
              {{ serviceStatusLabel }}
            </el-tag>
            <span class="service-summary-meta-text">{{ bindLabel }}</span>
          </div>
        </div>
        <div class="service-summary-item is-wide">
          <span class="service-summary-label">RPC 探测</span>
          <span class="service-summary-value">{{ probeSummary }}</span>
          <div class="service-summary-meta">
            <span class="service-summary-meta-text">{{ serviceInfo.probeTarget }}</span>
          </div>
        </div>
        <div class="service-summary-item is-wide">
          <span class="service-summary-label">配置文件</span>
          <span class="service-summary-value">{{ serviceInfo.configPath || '未读取' }}</span>
          <div class="service-summary-meta">
            <span class="service-summary-meta-text">更新时间：{{ serviceInfo.configUpdatedAt || '未知' }}</span>
          </div>
        </div>
        <div class="service-summary-item service-summary-actions">
          <span class="service-summary-label">服务控制</span>
          <div class="service-inline-actions is-compact">
            <button
              v-for="item in serviceActions"
              :key="item.id"
              type="button"
              class="service-inline-action service-inline-action-compact"
              :disabled="runningActionId === item.id"
              @click="runAction(item.id)"
            >
              <span class="service-inline-action-icon" :class="item.id">{{ serviceActionIcon(item.id) }}</span>
              <span>{{ runningActionId === item.id ? '执行中...' : item.title }}</span>
            </button>
            <button
              v-if="updateCheck.ready"
              type="button"
              class="service-inline-action service-inline-action-compact"
              :disabled="runningActionId === updateAction.id"
              @click="confirmAndRunUpdate"
            >
              <span class="service-inline-action-icon" :class="updateAction.id">{{ serviceActionIcon(updateAction.id) }}</span>
              <span>{{ runningActionId === updateAction.id ? '更新中...' : updateAction.title }}</span>
            </button>
          </div>
        </div>
      </div>
      <div v-if="updateCheck.ready" class="soft-card light" style="margin-top: 14px">
        <div class="status-name">更新检查结果</div>
        <div class="status-detail" style="margin-top: 8px">{{ updateCheck.summary }}</div>
        <div class="status-detail" style="margin-top: 8px">检查时间：{{ updateCheck.checkedAt }}</div>
      </div>
    </div>

    <div v-if="serviceIssues.length" class="panel light service-section">
      <div class="service-section-head">
        <div class="card-title">状态提示</div>
      </div>
      <div class="list-stack">
        <div v-for="issue in serviceIssues" :key="issue" class="soft-card light">
          <div class="status-detail">{{ issue }}</div>
        </div>
      </div>
    </div>

    <div class="panel light service-section">
      <div class="service-section-head">
        <div class="card-title">常用运维命令</div>
      </div>
      <div class="service-control-grid">
        <button
          v-for="item in utilityActions"
          :key="item.id"
          type="button"
          class="service-control-card"
          :disabled="runningActionId === item.id"
          @click="runAction(item.id)"
        >
          <div class="service-control-icon" :class="item.id">{{ serviceActionIcon(item.id) }}</div>
          <div class="service-control-label">
            {{ runningActionId === item.id ? '执行中...' : item.title }}
          </div>
          <div class="status-detail" style="margin-top: 8px">{{ item.description }}</div>
        </button>
      </div>
    </div>

    <div class="panel light service-section">
      <div class="service-section-head">
        <div class="card-title">命令输出</div>
        <div class="card-actions">
          <el-button v-if="lastResult.output" text @click="copyText(lastResult.output)">复制输出</el-button>
          <el-button v-if="lastResult.output" text @click="clearResult">清空</el-button>
        </div>
      </div>
      <div v-if="lastResult.output" class="list-stack">
        <div class="soft-card light">
          <div class="status-name">{{ lastResult.title }}</div>
          <div class="status-detail" style="margin-top: 8px">{{ lastResult.command }}</div>
        </div>
        <el-input :model-value="lastResult.output" type="textarea" :rows="12" readonly />
      </div>
      <div v-else class="service-output-empty">
        执行服务控制或常用运维命令后，结果会显示在这里。
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Monitor } from '@element-plus/icons-vue';
import { fetchOpenClawRuntime, runConfiguredLocalAction } from '../services/openclawLocalApi';

interface ServiceActionItem {
  id: string;
  title: string;
  command: string;
  description?: string;
}
const serviceInfo = ref({
  name: 'Hermes本地服务',
  version: 'Hermes',
  port: '18794',
  access: '浏览器访问',
  openUrl: 'http://127.0.0.1:9119/',
  statusCommand: 'hermes status && hermes gateway status',
  configPath: '',
  bind: 'loopback',
  probeTarget: '',
  configUpdatedAt: ''
});
const serviceRunning = ref(false);
const serviceStatusOutput = ref('');
const serviceStatus = ref<'healthy' | 'warning' | 'offline'>('offline');
const serviceStatusLabel = ref('未运行');
const serviceIssues = ref<string[]>([]);
const lastResult = ref({
  title: '',
  command: '',
  output: ''
});
const runningActionId = ref('');
const updateCheck = ref({
  ready: false,
  summary: '',
  output: '',
  checkedAt: ''
});

const serviceActions = computed<ServiceActionItem[]>(() => [
  {
    id: 'gateway_start',
    title: '启动',
    command: 'hermes enterprise'
  },
  {
    id: 'gateway_stop',
    title: '停止',
    command: 'pkill -f "hermes enterprise"'
  },
  {
    id: 'gateway_restart',
    title: '重启',
    command: 'pkill -f "hermes enterprise" && sleep 2 && hermes enterprise'
  },
  {
    id: 'check_updates',
    title: '检查更新',
    command: 'hermes update --check'
  }
]);
const updateAction: ServiceActionItem = {
  id: 'hermes_upgrade',
  title: '执行更新',
  command: 'hermes update --yes'
};
const utilityActions: ServiceActionItem[] = [
  {
    id: 'models_status',
    title: '模型状态',
    command: 'hermes status',
    description: '检查模型认证、接口连通性和可用模型。'
  },
  {
    id: 'channels_list',
    title: '渠道列表',
    command: 'hermes status',
    description: '查看当前接入的消息渠道和账号状态。'
  },
  {
    id: 'sessions_list',
    title: '会话列表',
    command: 'hermes sessions list',
    description: '读取最近会话和活跃会话摘要。'
  },
  {
    id: 'logs_recent',
    title: '近期日志',
    command: 'hermes logs -n 80',
    description: '读取最近一段 Gateway 运行日志。'
  },
  {
    id: 'config_file',
    title: '配置路径',
    command: 'hermes config path',
    description: '查看当前生效的 Hermes 配置文件路径。'
  },
  {
    id: 'doctor_scan',
    title: '系统诊断',
    command: 'hermes doctor',
    description: '执行官方诊断，检查环境和运行问题。'
  }
];

const probeSummary = computed(() => {
  if (serviceStatusOutput.value.trim()) {
    return serviceStatusOutput.value.split('\n').filter(Boolean)[0] || serviceStatusOutput.value;
  }
  return serviceRunning.value ? '状态检查已完成。' : '尚未获取到服务状态输出。';
});

const serviceStatusTagType = computed(() => {
  if (serviceStatus.value === 'healthy') {
    return 'success';
  }
  if (serviceStatus.value === 'warning') {
    return 'warning';
  }
  return 'danger';
});

const bindLabel = computed(() => {
  if (serviceInfo.value.bind === 'loopback') {
    return '本机访问';
  }
  if (serviceInfo.value.bind === '0.0.0.0' || serviceInfo.value.bind === 'all') {
    return '全网卡监听';
  }
  return serviceInfo.value.bind || '未知绑定';
});

function serviceActionIcon(id: string) {
  if (id === 'gateway_start') return '▶';
  if (id === 'gateway_stop') return '■';
  if (id === 'gateway_restart') return '↻';
  if (id === updateAction.id) return '↑';
  if (id === 'models_status') return '◎';
  if (id === 'channels_list') return '◫';
  if (id === 'sessions_list') return '☰';
  if (id === 'logs_recent') return '≡';
  if (id === 'config_file') return '⌂';
  if (id === 'doctor_scan') return '✦';
  return '↺';
}

function formatCheckedAt(value = new Date()) {
  return value.toLocaleString('zh-CN', { hour12: false });
}

function buildUpdateSummary(output: string) {
  const normalized = output.toLowerCase();
  if (!output.trim()) {
    return '更新状态已检查，但没有返回明确输出，请确认后再决定是否执行更新。';
  }
  if (normalized.includes('latest unknown')) {
    return '已完成更新检查，但当前未拿到远端最新版本信息。你可以先核对网络与包管理器状态，再决定是否执行更新。';
  }
  const lines = output
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => line !== 'Hermes update status');
  if (!lines.length) {
    return '已完成更新检查，请根据命令输出确认是否执行更新。';
  }
  return `已完成更新检查，请确认是否执行更新。${lines.slice(0, 2).join('；')}`;
}

async function loadService(options: { syncResult?: boolean } = {}) {
  const data = await fetchOpenClawRuntime();
  serviceInfo.value = {
    ...data.service,
    configUpdatedAt: data.service.configUpdatedAt ?? ''
  };
  serviceRunning.value = Boolean(data.runtime.runtimeRunning);
  serviceStatus.value = data.runtime.status;
  serviceStatusLabel.value = data.runtime.statusLabel;
  serviceStatusOutput.value = data.runtime.probeSummary;
  serviceIssues.value = [...data.runtime.issues];
  if (options.syncResult) {
    lastResult.value = {
      title: 'Hermes 服务状态',
      command: 'hermes status && hermes gateway status',
      output: data.runtime.combinedOutput || '暂无状态输出'
    };
  }
}

async function refreshStatus(showMessage = true) {
  await loadService({ syncResult: true });
  if (showMessage) {
    ElMessage.success('服务状态已刷新');
  }
}

async function runAction(id: string) {
  const action = [...serviceActions.value, ...utilityActions].find((item) => item.id === id);
  if (!action) {
    ElMessage.warning('当前操作不存在');
    return;
  }
  runningActionId.value = id;
  try {
    const result = await runConfiguredLocalAction({ id });
    if (!result.ok) {
      throw new Error(result.error || result.stderr || '执行失败');
    }
    const output = [result.stdout, result.stderr].filter(Boolean).join('\n') || '命令执行完成，无输出';
    lastResult.value = {
      title: action.title,
      command: action.command,
      output
    };
    if (id === 'check_updates') {
      updateCheck.value = {
        ready: true,
        summary: buildUpdateSummary(output),
        output,
        checkedAt: formatCheckedAt()
      };
      ElMessage.success('已完成更新检查，请确认是否执行更新');
    } else {
      ElMessage.success('操作已执行');
    }
    await loadService();
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '执行失败');
  } finally {
    runningActionId.value = '';
  }
}

async function confirmAndRunUpdate() {
  await ElMessageBox.confirm(
    `${updateCheck.value.summary}\n\n确认后将执行 Hermes 更新。`,
    '执行更新',
    {
      confirmButtonText: '执行更新',
      cancelButtonText: '取消',
      type: 'warning'
    }
  );

  runningActionId.value = updateAction.id;
  try {
    const result = await runConfiguredLocalAction({ id: updateAction.id });
    if (!result.ok) {
      throw new Error(result.error || result.stderr || '更新执行失败');
    }
    lastResult.value = {
      title: updateAction.title,
      command: updateAction.command,
      output: [result.stdout, result.stderr].filter(Boolean).join('\n') || '更新命令已执行，无额外输出'
    };
    updateCheck.value = {
      ready: false,
      summary: '',
      output: '',
      checkedAt: ''
    };
    ElMessage.success('更新命令已执行');
    await loadService();
  } catch (error) {
    if (error === 'cancel') {
      return;
    }
    ElMessage.error(error instanceof Error ? error.message : '更新执行失败');
  } finally {
    runningActionId.value = '';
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

function openDashboard() {
  window.open(serviceInfo.value.openUrl, '_blank');
}

onMounted(() => {
  refreshStatus(false);
});
</script>
