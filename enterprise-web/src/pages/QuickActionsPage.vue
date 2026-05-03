<template>
  <PageHeader title="快捷操作">
    <el-button type="primary" @click="refreshStatus">刷新状态</el-button>
  </PageHeader>

  <div class="panel light">
    <div class="service-header">
      <div class="service-header-main">
        <div class="service-icon">
          <el-icon><Monitor /></el-icon>
        </div>
        <div>
          <div class="card-title">{{ serviceInfo.name }}</div>
          <div class="card-meta">（{{ serviceInfo.version }}）</div>
        </div>
      </div>
        <el-button type="primary" @click="openService">打开 Hermes</el-button>
    </div>

    <div class="service-meta-grid">
      <div class="service-meta-item">
        <div class="service-inline-meta">
          <span class="service-inline-label">端口：</span>
          <span class="service-inline-value">{{ serviceInfo.port }}</span>
        </div>
      </div>
      <div class="service-meta-item">
        <div class="service-inline-meta">
          <span class="service-inline-label">运行状态：</span>
          <el-tag :type="serviceRunning ? 'success' : 'info'">
            {{ serviceRunning ? '运行中' : '待配置 / 未运行' }}
          </el-tag>
        </div>
      </div>
      <div class="service-meta-item">
        <div class="service-inline-meta">
          <span class="service-inline-label">状态命令：</span>
          <span class="service-inline-value">{{ serviceInfo.statusCommand || '-' }}</span>
        </div>
      </div>
      <div class="service-meta-item">
        <div class="service-inline-meta">
          <span class="service-inline-label">访问方式：</span>
          <span class="service-inline-value">{{ serviceInfo.access }}</span>
        </div>
      </div>
    </div>

    <div class="card-title" style="margin-top: 20px">运行操作</div>
    <div class="service-control-grid">
      <button
        v-for="item in serviceActions"
        :key="item.id"
        type="button"
        class="service-control-card"
        @click="handleServiceAction(item)"
      >
        <div class="service-control-icon" :class="item.id">{{ serviceActionIcon(item.id) }}</div>
        <div class="service-control-label">{{ item.title }}</div>
      </button>
    </div>
  </div>

  <div class="cards-grid">
    <div v-for="item in secondaryActions" :key="item.id" class="panel light">
      <div class="row-between">
        <div class="title-with-help">
          <div class="card-title">{{ item.title }}</div>
          <el-popover placement="top-start" :width="260" trigger="click">
            <template #reference>
              <el-button class="help-icon-button" text circle>
                <el-icon><InfoFilled /></el-icon>
              </el-button>
            </template>
            <div class="status-detail">{{ item.description }}</div>
          </el-popover>
        </div>
        <div class="card-actions">
          <el-button v-if="item.path" @click="router.push(item.path)">打开页面</el-button>
          <el-tag>{{ item.type }}</el-tag>
        </div>
      </div>
      <div class="soft-card light" style="margin-top: 16px">
        <div class="status-detail">建议命令</div>
        <div class="status-name" style="margin-top: 8px; word-break: break-all">
          {{ item.command || '尚未配置命令' }}
        </div>
      </div>
      <div class="card-actions" style="margin-top: 16px">
        <el-button type="primary" :disabled="!item.command" @click="runAction(item.id)">运行</el-button>
        <el-button text @click="openEdit(item)">配置命令</el-button>
        <el-button text :disabled="!item.command" @click="copyCommand(item.command)">复制命令</el-button>
      </div>
    </div>
  </div>

  <el-dialog v-model="configVisible" title="配置快捷操作命令" width="640px">
    <el-form label-position="top">
      <el-form-item label="操作名称">
        <el-input :model-value="editingAction?.title || ''" readonly />
      </el-form-item>
      <el-form-item label="命令">
        <el-input
          v-model="editingCommand"
          type="textarea"
          :rows="4"
          placeholder="请输入本地执行命令"
        />
      </el-form-item>
      <div class="subtle">
        `Gateway 重启` 和 `服务重启` 没有在 Hermes 官方文档中看到统一稳定命令，建议按你的本机部署方式填写。
      </div>
    </el-form>
    <template #footer>
      <el-button @click="configVisible = false">取消</el-button>
      <el-button type="primary" @click="saveCommand">保存</el-button>
    </template>
  </el-dialog>

  <el-drawer v-model="resultVisible" title="执行结果" size="520px">
    <div class="list-stack">
      <div class="soft-card">
        <div class="status-name">{{ lastResult.title }}</div>
        <div class="status-detail" style="margin-top: 8px">{{ lastResult.command }}</div>
      </div>
      <el-input :model-value="lastResult.output" type="textarea" :rows="14" readonly />
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { InfoFilled, Monitor } from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import PageHeader from '../components/PageHeader.vue';
import { fetchOpenClawRuntime } from '../services/openclawLocalApi';

const router = useRouter();
const quickActions = ref<
  Array<{
    id: string;
    title: string;
    type: string;
    description: string;
    command: string;
    path: string;
  }>
>([]);
const serviceInfo = ref({
  name: 'Hermes本地服务',
  version: 'Hermes',
  port: '18794',
  access: '浏览器访问',
  openUrl: 'http://127.0.0.1:9119/',
  statusCommand: 'hermes status'
});
const serviceRunning = ref(false);
const configVisible = ref(false);
const resultVisible = ref(false);
const editingAction = ref<(typeof quickActions.value)[number] | null>(null);
const editingCommand = ref('');
const lastResult = ref({
  title: '',
  command: '',
  output: ''
});

const serviceActionIds = ['gateway_start', 'gateway_stop', 'gateway_restart', 'check_updates'];
const serviceActions = computed(() =>
  quickActions.value.filter((item) => serviceActionIds.includes(item.id))
);
const secondaryActions = computed(() =>
  quickActions.value.filter((item) => !serviceActionIds.includes(item.id))
);

async function loadActions() {
  const response = await fetch('/__local/actions');
  const data = await response.json();
  quickActions.value = data.actions;
}

async function loadService() {
  const data = await fetchOpenClawRuntime();
  serviceInfo.value = {
    name: data.service.name,
    version: data.service.version,
    port: data.service.port,
    access: data.service.access,
    openUrl: data.service.openUrl,
    statusCommand: data.service.statusCommand
  };
  serviceRunning.value = Boolean(data.runtime.runtimeRunning);
}

async function refreshStatus() {
  await Promise.all([loadActions(), loadService()]);
  ElMessage.success('状态已刷新');
}

async function copyCommand(command: string) {
  await navigator.clipboard.writeText(command);
  ElMessage.success('命令已复制');
}

function openEdit(action: (typeof quickActions.value)[number]) {
  editingAction.value = action;
  editingCommand.value = action.command;
  configVisible.value = true;
}

async function saveCommand() {
  if (!editingAction.value) return;
  const response = await fetch('/__local/actions/update', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      id: editingAction.value.id,
      command: editingCommand.value
    })
  });
  const data = await response.json();
  if (!data.ok) {
    ElMessage.error(data.error || '保存失败');
    return;
  }
  configVisible.value = false;
  await loadActions();
  ElMessage.success('命令已保存');
}

async function runAction(id: string) {
  const action = quickActions.value.find((item) => item.id === id);
  if (!action) return;
  const response = await fetch('/__local/actions/run', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ id })
  });
  const data = await response.json();
  if (!data.ok) {
    ElMessage.error(data.error || '执行失败');
    return;
  }
  lastResult.value = {
    title: action.title,
    command: action.command,
    output: [data.stdout, data.stderr].filter(Boolean).join('\n') || '命令执行完成，无输出'
  };
  resultVisible.value = true;
  ElMessage.success('操作已执行');
  if (serviceActionIds.includes(id)) {
    loadService();
  }
}

function serviceActionIcon(id: string) {
  if (id === 'gateway_start') return '▶';
  if (id === 'gateway_stop') return '■';
  if (id === 'gateway_restart') return '↻';
  return '↺';
}

function openService() {
  window.open(serviceInfo.value.openUrl, '_blank');
}

function handleServiceAction(action: (typeof quickActions.value)[number]) {
  if (!action.command) {
    openEdit(action);
    return;
  }
  runAction(action.id);
}

onMounted(() => {
  refreshStatus();
});
</script>
