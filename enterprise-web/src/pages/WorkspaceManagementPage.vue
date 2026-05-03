<template>
  <PageHeader title="工作区管理">
    <ConfigActionBar class="workspace-split-action-strip" :items="headerActionItems" />
  </PageHeader>

  <div class="metrics-grid">
    <MetricCard label="工作区" :value="String(workspaceCount)" trend="agents.defaults.workspace / agents.list[].workspace" tone="blue" />
    <MetricCard label="主工作区引导文件" :value="defaultWorkspaceBootstrap" trend="AGENTS.md / SOUL.md / TOOLS.md / MEMORY.md" tone="green" />
    <MetricCard label="会话文件" :value="String(totalSessionFiles)" trend="~/.hermes/agents/<agentId>/sessions" tone="orange" />
    <MetricCard label="主会话目录大小" :value="mainSessionSize" trend="main/sessions" tone="violet" />
  </div>

  <div class="panel light mirror-toolbar">
    <div class="mirror-source-strip">
      <span>工作区来源：<span class="mono">agents.defaults.workspace</span> / <span class="mono">agents.list[].workspace</span></span>
      <span>核心引导文件：<span class="mono">AGENTS.md</span> / <span class="mono">SOUL.md</span> / <span class="mono">TOOLS.md</span> / <span class="mono">MEMORY.md</span></span>
      <span>会话沉淀：<span class="mono">~/.hermes/agents/&lt;agentId&gt;/sessions</span></span>
    </div>
  </div>

  <div class="panel light">
    <div class="row-between workspace-split-section-head">
      <div>
        <div class="card-title">上传存储</div>
        <div class="status-detail" style="margin-top: 6px">
          平台负责上传、落盘、索引与校验；智能体基于落盘后的真实路径决定如何读取文件。
        </div>
      </div>
      <div class="card-actions">
        <el-button class="channel-outline-button compact" :loading="activeAction === 'upload-save'" @click="saveUploadStorage">
          保存配置
        </el-button>
        <el-button
          class="channel-outline-button compact"
          :loading="activeAction === 'upload-validate'"
          @click="validateUploadStorage"
        >
          校验路径
        </el-button>
        <el-button class="channel-outline-button compact" :loading="activeAction === 'upload-index'" @click="viewUploadIndex">
          查看索引
        </el-button>
      </div>
    </div>

    <div class="workspace-upload-form-grid">
      <div class="soft-card light">
        <div class="status-name">路径与规则</div>
        <el-form label-position="top" class="workspace-upload-form">
          <el-form-item label="上传根目录">
            <el-input v-model="uploadForm.storageRoot" placeholder="~/.hermes/enterprise/uploads" />
          </el-form-item>
          <div class="workspace-upload-inline-grid">
            <el-form-item label="目录分层">
              <el-select v-model="uploadForm.partitionStrategy">
                <el-option label="Agent / 用户 / 会话" value="agent-user-session" />
                <el-option label="Agent / 用户" value="agent-user" />
                <el-option label="扁平目录" value="flat" />
              </el-select>
            </el-form-item>
            <el-form-item label="命名规则">
              <el-select v-model="uploadForm.renameStrategy">
                <el-option label="时间戳 + 短ID + 安全文件名" value="timestamp-shortid-safe-name" />
                <el-option label="保留原始文件名" value="keep-original" />
              </el-select>
            </el-form-item>
          </div>
          <div class="workspace-upload-inline-grid">
            <el-form-item label="保留天数">
              <el-input-number v-model="uploadForm.retentionDays" :min="1" :max="3650" :controls="false" />
            </el-form-item>
            <el-form-item label="单文件上限(MB)">
              <el-input-number v-model="uploadForm.maxFileSizeMb" :min="1" :max="2048" :controls="false" />
            </el-form-item>
          </div>
        </el-form>
      </div>

      <div class="soft-card light">
        <div class="status-name">校验状态</div>
        <div class="workspace-upload-summary">
          <div class="workspace-split-info-line">
            <span>配置文件</span>
            <span class="workspace-split-value mono">{{ uploadStoragePath }}</span>
          </div>
          <div class="workspace-split-info-line">
            <span>生效根目录</span>
            <span class="workspace-split-value mono">{{ uploadStorageRoot }}</span>
          </div>
          <div class="workspace-split-info-line">
            <span>索引记录</span>
            <span class="workspace-split-value">{{ uploadIndexCount }} 条</span>
          </div>
        </div>
        <div class="agent-guide-list workspace-split-chip-row">
          <span
            v-for="item in uploadValidationItems"
            :key="item.key"
            class="workspace-split-file-chip workspace-upload-chip"
            :class="`is-${item.status}`"
          >
            {{ item.label }} · {{ item.detail }}
          </span>
        </div>
      </div>
    </div>

    <div class="soft-card light workspace-upload-index-panel">
      <div class="row-between workspace-split-output-head">
        <div class="status-name">最近上传索引</div>
        <div class="status-detail">{{ uploadRecentFiles.length ? '默认展示最新 12 条' : '当前暂无索引记录' }}</div>
      </div>
      <div class="workspace-upload-filter-row">
        <el-input v-model="uploadSearchKeyword" placeholder="搜索原始文件名 / 路径 / 用户" clearable />
        <el-select v-model="uploadFilterAgent" clearable placeholder="按 Agent 筛选">
          <el-option label="全部 Agent" value="" />
          <el-option v-for="item in uploadAgentOptions" :key="item" :label="item" :value="item" />
        </el-select>
        <el-input v-model="uploadFilterUser" placeholder="按用户 ID 筛选" clearable />
      </div>
      <div v-if="filteredUploadRecentFiles.length" class="list-stack">
        <div v-for="item in filteredUploadRecentFiles" :key="item.fileId" class="workspace-upload-record" @click="openUploadDetail(item)">
          <div class="row-between">
            <div class="workspace-upload-record-title">{{ item.originalName }}</div>
            <div class="workspace-upload-record-meta">{{ item.uploadedAt || '-' }}</div>
          </div>
          <div class="workspace-upload-record-line">
            <span>{{ item.sizeLabel }}</span>
            <span>{{ item.mimeType || '-' }}</span>
            <span>Agent：{{ item.agentId || '-' }}</span>
            <span>用户：{{ item.userId || '-' }}</span>
          </div>
          <div class="workspace-upload-record-line mono">{{ item.storedPath }}</div>
        </div>
      </div>
      <div v-else class="workspace-split-output-empty">
        {{ uploadRecentFiles.length ? '当前筛选条件下没有匹配记录。' : '当前暂无上传索引记录。' }}
      </div>
    </div>
  </div>

  <div class="list-stack">
    <div v-for="item in workspaceRows" :key="item.agentId" class="panel light">
      <div class="row-between workspace-split-section-head">
        <div>
          <div class="agent-card-headline">
            <div class="card-title">{{ item.name }}</div>
            <div class="agent-inline-id">Agent：{{ item.agentId }}</div>
            <span class="model-badge" :class="item.workspaceStateClass">{{ item.workspaceState }}</span>
          </div>
          <div class="model-service-info-line">
            <span class="model-service-info-item">
              <span class="model-service-info-label">Workspace：</span>
              <span class="model-service-info-value">{{ item.workspace }}</span>
            </span>
            <span class="model-service-info-item">
              <span class="model-service-info-label">记忆搜索：</span>
              <span class="model-service-info-value">{{ item.memorySearch }}</span>
            </span>
          </div>
        </div>

        <div class="card-actions">
          <el-button class="channel-outline-button compact" @click="openWorkspace(item.name)">打开工作区</el-button>
          <el-button class="channel-outline-button compact" @click="viewBootstrap(item.name)">查看引导文件</el-button>
        </div>
      </div>

      <div class="workspace-file-grid workspace-split-grid">
        <div class="soft-card light">
          <div class="status-name">核心引导文件</div>
          <div class="agent-guide-list workspace-split-chip-row">
            <span
              v-for="file in item.bootstrapFiles"
              :key="file.name"
              class="workspace-split-file-chip"
              :class="`is-${file.status}`"
            >
              {{ file.name }}
            </span>
          </div>
        </div>

        <div class="soft-card light">
          <div class="status-name">会话沉淀</div>
          <div class="workspace-split-info-stack">
            <div class="workspace-split-info-line">
              <span>目录</span>
              <span class="workspace-split-value mono">{{ item.sessionPath }}</span>
            </div>
            <div class="workspace-split-info-line">
              <span>文件数</span>
              <span class="workspace-split-value">{{ item.sessionFiles }} 个</span>
            </div>
            <div class="workspace-split-info-line">
              <span>目录大小</span>
              <span class="workspace-split-value">{{ item.sessionSize }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="panel light">
    <div class="row-between workspace-split-output-head">
      <div class="card-title">执行结果</div>
      <div class="card-actions">
        <el-button v-if="lastResult.output" text @click="copyText(lastResult.output)">复制输出</el-button>
        <el-button v-if="lastResult.output" text @click="clearResult">清空</el-button>
      </div>
    </div>
    <div v-if="lastResult.output" class="list-stack workspace-split-output-stack">
      <div class="soft-card light">
        <div class="status-name">{{ lastResult.title }}</div>
        <div class="status-detail" style="margin-top: 8px">{{ lastResult.command }}</div>
      </div>
      <el-input :model-value="lastResult.output" type="textarea" :rows="12" readonly />
    </div>
    <div v-else class="workspace-split-output-empty">点击上方动作后，这里会显示真实文件检查结果。</div>
  </div>

  <el-drawer v-model="uploadDetailVisible" title="上传索引详情" size="520px">
    <template v-if="selectedUploadRecord">
      <div class="list-stack">
        <div class="soft-card light">
          <div class="status-name">{{ selectedUploadRecord.originalName }}</div>
          <div class="status-detail" style="margin-top: 8px">状态：{{ selectedUploadRecord.status || 'active' }}</div>
        </div>
        <div class="soft-card light workspace-upload-detail-grid">
          <div class="workspace-split-info-line">
            <span>原始文件名</span>
            <span class="workspace-split-value">{{ selectedUploadRecord.originalName }}</span>
          </div>
          <div class="workspace-split-info-line">
            <span>物理文件名</span>
            <span class="workspace-split-value">{{ selectedUploadRecord.storedName }}</span>
          </div>
          <div class="workspace-split-info-line">
            <span>Agent</span>
            <span class="workspace-split-value">{{ selectedUploadRecord.agentId || '-' }}</span>
          </div>
          <div class="workspace-split-info-line">
            <span>用户</span>
            <span class="workspace-split-value">{{ selectedUploadRecord.userId || '-' }}</span>
          </div>
          <div class="workspace-split-info-line">
            <span>会话</span>
            <span class="workspace-split-value">{{ selectedUploadRecord.sessionId || '-' }}</span>
          </div>
          <div class="workspace-split-info-line">
            <span>类型</span>
            <span class="workspace-split-value">{{ selectedUploadRecord.mimeType || '-' }}</span>
          </div>
          <div class="workspace-split-info-line">
            <span>大小</span>
            <span class="workspace-split-value">{{ selectedUploadRecord.sizeLabel }}</span>
          </div>
          <div class="workspace-split-info-line">
            <span>上传时间</span>
            <span class="workspace-split-value">{{ selectedUploadRecord.uploadedAt || '-' }}</span>
          </div>
        </div>
        <div class="soft-card light">
          <div class="status-name">真实路径</div>
          <div class="workspace-upload-record-line mono" style="margin-top: 10px">{{ selectedUploadRecord.storedPath }}</div>
        </div>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import ConfigActionBar, { type ConfigActionItem } from '../components/ConfigActionBar.vue';
import MetricCard from '../components/MetricCard.vue';
import PageHeader from '../components/PageHeader.vue';
import {
  fetchOpenClawStorage,
  runOpenClawStorageAction,
  saveOpenClawUploadStorage,
  type OpenClawStorageResponse,
  type OpenClawStorageWorkspaceRow
} from '../services/openclawLocalApi';

const isLoading = ref(false);
const activeAction = ref('');
const workspaceRows = ref<OpenClawStorageWorkspaceRow[]>([]);
const uploadStorage = ref<OpenClawStorageResponse['uploadStorage'] | null>(null);
const uploadSearchKeyword = ref('');
const uploadFilterAgent = ref('');
const uploadFilterUser = ref('');
const uploadDetailVisible = ref(false);
const selectedUploadRecord = ref<OpenClawStorageResponse['uploadStorage']['recentFiles'][number] | null>(null);
const uploadForm = reactive({
  enabled: true,
  storageRoot: '~/.hermes/enterprise/uploads',
  partitionStrategy: 'agent-user-session',
  renameStrategy: 'timestamp-shortid-safe-name',
  retentionDays: 30,
  maxFileSizeMb: 50
});
const lastResult = ref({
  title: '',
  command: '',
  output: ''
});

const workspaceCount = computed(() => new Set(workspaceRows.value.map((item) => item.workspace)).size);
const totalSessionFiles = computed(() => workspaceRows.value.reduce((sum, item) => sum + item.sessionFiles, 0));
const defaultWorkspaceBootstrap = computed(() => {
  const main = workspaceRows.value.find((item) => item.agentId === 'main');
  const total = main?.bootstrapFiles.length ?? 0;
  const present = main?.bootstrapFiles.filter((item) => item.status === 'present').length ?? 0;
  return `${present}/${total}`;
});
const mainWorkspace = computed(() => workspaceRows.value.find((item) => item.agentId === 'main') ?? workspaceRows.value[0]);
const mainSessionSize = computed(() => mainWorkspace.value?.sessionSize ?? '0 B');
const uploadStoragePath = computed(() => uploadStorage.value?.path ?? '~/.hermes/enterprise/upload-storage.json');
const uploadStorageRoot = computed(() => uploadStorage.value?.rootPath ?? uploadForm.storageRoot);
const uploadValidationItems = computed(() => uploadStorage.value?.validationItems ?? []);
const uploadRecentFiles = computed(() => uploadStorage.value?.recentFiles ?? []);
const uploadIndexCount = computed(() => uploadStorage.value?.fileIndexCount ?? 0);
const uploadAgentOptions = computed(() =>
  Array.from(new Set(uploadRecentFiles.value.map((item) => item.agentId).filter(Boolean)))
);
const filteredUploadRecentFiles = computed(() =>
  uploadRecentFiles.value.filter((item) => {
    if (uploadFilterAgent.value && item.agentId !== uploadFilterAgent.value) {
      return false;
    }
    if (uploadFilterUser.value && !item.userId.includes(uploadFilterUser.value.trim())) {
      return false;
    }
    const keyword = uploadSearchKeyword.value.trim();
    if (!keyword) {
      return true;
    }
    return (
      item.originalName.includes(keyword) ||
      item.storedPath.includes(keyword) ||
      item.userId.includes(keyword) ||
      item.agentId.includes(keyword)
    );
  })
);
const headerActionItems = computed<ConfigActionItem[]>(() => [
  { key: 'status', label: '状态', onClick: loadWorkspaceState, loading: isLoading.value },
  { key: 'open', label: '打开', onClick: openDefaultWorkspace, loading: activeAction.value === 'open' },
  { key: 'view', label: '查看', onClick: viewBootstrapDocs, loading: activeAction.value === 'view' },
  { key: 'sessions', label: '会话目录', onClick: openSessionDirectory, loading: activeAction.value === 'sessions' },
  { key: 'validate', label: '校验', onClick: inspectWorkspace, loading: activeAction.value === 'validate' }
]);

async function loadWorkspaceState(showMessage = true) {
  isLoading.value = true;
  try {
    const payload = await fetchOpenClawStorage();
    workspaceRows.value = payload.workspaces;
    uploadStorage.value = payload.uploadStorage;
    uploadForm.enabled = payload.uploadStorage.enabled;
    uploadForm.storageRoot = payload.uploadStorage.rootPath || payload.uploadStorage.rootPathRaw;
    uploadForm.partitionStrategy = payload.uploadStorage.partitionStrategy;
    uploadForm.renameStrategy = payload.uploadStorage.renameStrategy;
    uploadForm.retentionDays = payload.uploadStorage.retentionDays;
    uploadForm.maxFileSizeMb = payload.uploadStorage.maxFileSizeMb;
    if (showMessage) {
      ElMessage.success(`已读取 ${payload.workspaces.length} 个工作区状态`);
    }
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '工作区状态读取失败');
  } finally {
    isLoading.value = false;
  }
}

async function runWorkspaceAction(action: string, actionKey: string, agentId?: string) {
  activeAction.value = actionKey;
  try {
    const result = await runOpenClawStorageAction({ action, agentId });
    lastResult.value = {
      title: result.title,
      command: result.command,
      output: result.output || '操作已完成，无输出'
    };
    if (result.ok) {
      ElMessage.success('操作已执行');
    } else {
      ElMessage.warning('检查已完成，请查看结果');
    }
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '操作执行失败');
  } finally {
    activeAction.value = '';
  }
}

function openDefaultWorkspace() {
  return runWorkspaceAction('workspace.open', 'open', mainWorkspace.value?.agentId);
}

function viewBootstrapDocs() {
  return runWorkspaceAction('workspace.bootstrap', 'view', mainWorkspace.value?.agentId);
}

function openSessionDirectory() {
  return runWorkspaceAction('workspace.sessions', 'sessions', mainWorkspace.value?.agentId);
}

function inspectWorkspace() {
  return runWorkspaceAction('workspace.validate', 'validate');
}

async function saveUploadStorage() {
  activeAction.value = 'upload-save';
  try {
    const payload = await saveOpenClawUploadStorage({
      enabled: uploadForm.enabled,
      storageRoot: uploadForm.storageRoot,
      partitionStrategy: uploadForm.partitionStrategy,
      renameStrategy: uploadForm.renameStrategy,
      retentionDays: uploadForm.retentionDays,
      maxFileSizeMb: uploadForm.maxFileSizeMb,
      allowedExtensions: []
    });
    uploadStorage.value = payload.uploadStorage;
    lastResult.value = {
      title: '上传存储配置',
      command: payload.path,
      output: [
        `已保存上传根目录：${payload.uploadStorage.rootPath}`,
        `目录分层：${payload.uploadStorage.partitionStrategy}`,
        `命名规则：${payload.uploadStorage.renameStrategy}`
      ].join('\n')
    };
    ElMessage.success('上传存储配置已保存');
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '上传存储配置保存失败');
  } finally {
    activeAction.value = '';
  }
}

function validateUploadStorage() {
  return runWorkspaceAction('upload-storage.validate', 'upload-validate');
}

function viewUploadIndex() {
  return runWorkspaceAction('upload-storage.index', 'upload-index');
}

function openUploadDetail(item: OpenClawStorageResponse['uploadStorage']['recentFiles'][number]) {
  selectedUploadRecord.value = item;
  uploadDetailVisible.value = true;
}

function openWorkspace(name: string) {
  const target = workspaceRows.value.find((item) => item.name === name);
  if (!target) {
    ElMessage.warning(`未找到 ${name} 工作区`);
    return;
  }
  void runWorkspaceAction('workspace.open', 'open', target.agentId);
}

function viewBootstrap(name: string) {
  const target = workspaceRows.value.find((item) => item.name === name);
  if (!target) {
    ElMessage.warning(`未找到 ${name} 的引导文件信息`);
    return;
  }
  void runWorkspaceAction('workspace.bootstrap', 'view', target.agentId);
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
  void loadWorkspaceState(false);
});
</script>

<style scoped>
.workspace-split-action-strip {
  grid-template-columns: repeat(5, 112px);
}

.workspace-split-section-head {
  margin-bottom: 14px;
}

.workspace-split-output-head {
  margin-bottom: 14px;
}

.workspace-split-output-stack {
  margin-top: 0;
}

.workspace-split-grid {
  margin-top: 16px;
}

.workspace-upload-form-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(320px, 0.9fr);
  gap: 16px;
  margin-top: 12px;
}

.workspace-upload-form :deep(.el-form-item) {
  margin-bottom: 14px;
}

.workspace-upload-inline-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.workspace-upload-summary {
  display: grid;
  gap: 10px;
  margin-top: 12px;
}

.workspace-upload-chip.is-success {
  border-color: rgba(53, 136, 96, 0.2);
}

.workspace-upload-chip.is-warning {
  border-color: rgba(180, 120, 38, 0.28);
}

.workspace-upload-chip.is-danger {
  border-color: rgba(184, 74, 74, 0.28);
}

.workspace-upload-index-panel {
  margin-top: 16px;
}

.workspace-upload-record {
  display: grid;
  gap: 6px;
  padding: 12px 14px;
  border: 1px solid var(--line-soft);
  border-radius: 10px;
  background: var(--panel-soft);
}

.workspace-upload-record-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.workspace-upload-record-meta {
  font-size: 12px;
  color: var(--text-tertiary);
}

.workspace-upload-record-line {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 12px;
  color: var(--text-secondary);
}

.workspace-split-chip-row {
  margin-top: 12px;
}

.workspace-split-file-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid var(--line);
  font-size: 12px;
  font-weight: 600;
}

.workspace-split-file-chip.is-present {
  color: color-mix(in srgb, var(--green) 86%, white 14%);
  background: color-mix(in srgb, var(--green) 12%, transparent);
  border-color: color-mix(in srgb, var(--green) 24%, transparent);
}

.workspace-split-file-chip.is-missing {
  color: color-mix(in srgb, var(--orange) 88%, white 12%);
  background: color-mix(in srgb, var(--orange) 12%, transparent);
  border-color: color-mix(in srgb, var(--orange) 22%, transparent);
}

.workspace-split-info-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 12px;
}

.workspace-split-output-empty {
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

.workspace-split-info-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--muted);
  font-size: 13px;
}

.workspace-split-value {
  color: var(--title);
  font-weight: 500;
  text-align: right;
}

body[data-theme-mode='light'] .workspace-split-file-chip.is-present {
  background: #eaf7ef;
  border-color: #b8e0c5;
  color: #1f8a52;
}

body[data-theme-mode='light'] .workspace-split-file-chip.is-missing {
  background: #fff2e7;
  border-color: #efcfb0;
  color: #b56a22;
}

@media (max-width: 960px) {
  .workspace-upload-form-grid,
  .workspace-upload-inline-grid {
    grid-template-columns: 1fr;
  }

  .workspace-split-info-line {
    align-items: flex-start;
    flex-direction: column;
  }

  .workspace-split-value {
    text-align: left;
  }
}
</style>
