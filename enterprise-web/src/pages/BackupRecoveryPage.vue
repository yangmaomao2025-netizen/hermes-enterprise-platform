<template>
  <PageHeader title="备份与恢复">
    <ConfigActionBar class="workspace-split-action-strip" :items="headerActionItems" />
  </PageHeader>

  <div class="metrics-grid">
    <MetricCard label="配置快照" :value="String(configSnapshots.length)" trend="config.yaml.bak*" tone="blue" />
    <MetricCard label="原生备份" :value="String(nativeBackups.length)" trend="hermes backup" tone="green" />
    <MetricCard label="记忆快照" :value="String(memorySnapshots.length)" trend="workspace / memory sqlite" tone="orange" />
    <MetricCard label="同步归档" :value="String(archiveFiles.length)" trend="archives/openclaw-sync" tone="violet" />
  </div>

  <div class="panel light mirror-toolbar">
    <div class="mirror-source-strip">
      <span>原生命令：<span class="mono">hermes backup</span> / <span class="mono">--only-config</span> / <span class="mono">--verify</span></span>
      <span>当前能力：创建备份 / 校验备份 / 恢复预检 / 执行恢复</span>
      <span>恢复执行：配置快照、记忆快照、Hermes 配置同步归档可直接恢复；原生备份仅支持预检</span>
    </div>
  </div>

  <div class="list-stack">
    <div class="panel light">
      <div class="row-between backup-split-output-head">
        <div>
          <div class="card-title">备份配置</div>
          <div class="status-detail" style="margin-top: 6px">
            {{ backupRuntimePath || '~/.hermes/enterprise/backup-runtime.json' }}
            <span v-if="backupRuntimeUpdatedAt"> · 更新于 {{ backupRuntimeUpdatedAt }}</span>
          </div>
        </div>
        <div class="card-actions">
          <el-button text @click="resetBackupConfigToSaved">读取已保存</el-button>
          <el-button text @click="resetBackupConfigToDefault">恢复默认</el-button>
          <el-button
            class="channel-outline-button"
            :loading="activeAction === 'save-config'"
            @click="saveBackupConfig"
          >
            保存配置
          </el-button>
        </div>
      </div>
      <div class="backup-config-grid">
        <div class="soft-card light">
          <div class="status-name">原生备份目录</div>
          <el-input v-model="backupConfigForm.nativeBackupRoot" placeholder="/path/to/openclaw-backups" style="margin-top: 10px" />
        </div>
        <div class="soft-card light">
          <div class="status-name">记忆快照目录</div>
          <el-input v-model="backupConfigForm.memorySnapshotRoot" placeholder="/path/to/openclaw-memory" style="margin-top: 10px" />
        </div>
        <div class="soft-card light">
          <div class="status-name">同步归档目录</div>
          <el-input v-model="backupConfigForm.syncArchiveRoot" placeholder="/path/to/openclaw-sync" style="margin-top: 10px" />
        </div>
        <div class="soft-card light">
          <div class="status-name">记录展示条数</div>
          <el-input-number v-model="backupConfigForm.historyLimit" :min="10" :max="100" style="margin-top: 10px; width: 100%" />
        </div>
      </div>
    </div>

    <div class="panel light">
      <el-collapse v-model="expandedPanels" class="backup-help-collapse">
        <el-collapse-item title="备份说明" name="notes">
          <div class="list-stack backup-split-stack">
            <div class="soft-card light">
              <div class="status-name">备份策略说明</div>
              <div class="backup-plan-grid">
                <div v-for="item in backupPlans" :key="item.title" class="soft-card light backup-plan-card">
                  <div class="agent-card-headline">
                    <div class="status-name">{{ item.title }}</div>
                    <span class="model-badge" :class="item.typeClass">{{ item.type }}</span>
                  </div>
                  <div class="backup-plan-command mono">{{ item.command }}</div>
                  <div class="backup-plan-line">{{ item.scope }}</div>
                  <div class="backup-plan-line subtle">{{ item.schedule }}</div>
                </div>
              </div>
            </div>
            <div class="soft-card light">
              <div class="status-name">自动备份策略说明</div>
              <div class="list-stack backup-split-stack">
                <div v-for="item in autoPolicies" :key="item.label" class="soft-card light backup-policy-row">
                  <span class="subtle">{{ item.label }}</span>
                  <span class="status-name">{{ item.value }}</span>
                </div>
              </div>
            </div>
          </div>
        </el-collapse-item>
      </el-collapse>
    </div>

    <div class="two-column backup-split-grid">
      <div class="panel light">
        <div class="card-title">原生备份归档</div>
        <div class="chip-row backup-snapshot-row">
          <button
            v-for="item in nativeBackups"
            :key="item"
            type="button"
            class="backup-snapshot-chip mono backup-snapshot-button"
            :class="{ 'is-active': selectedSourceType === 'native-backup' && selectedSourceName === item }"
            @click="selectSource('native-backup', item)"
          >
            {{ item }}
          </button>
          <span v-if="!nativeBackups.length" class="subtle">当前没有原生备份归档</span>
        </div>
      </div>

      <div class="panel light">
        <div class="card-title">记忆快照</div>
        <div class="chip-row backup-snapshot-row">
          <button
            v-for="item in memorySnapshots"
            :key="item"
            type="button"
            class="backup-snapshot-chip mono backup-snapshot-button"
            :class="{ 'is-active': selectedSourceType === 'memory-snapshot' && selectedSourceName === item }"
            @click="selectSource('memory-snapshot', item)"
          >
            {{ item }}
          </button>
          <span v-if="!memorySnapshots.length" class="subtle">当前没有记忆快照</span>
        </div>
      </div>
    </div>

    <div class="panel light">
      <div class="card-title">平台同步归档</div>
      <div class="chip-row backup-snapshot-row">
        <button
          v-for="item in archiveFiles"
          :key="item"
          type="button"
          class="backup-snapshot-chip mono backup-snapshot-button"
          :class="{ 'is-active': selectedSourceType === 'sync-archive' && selectedSourceName === item }"
          @click="selectSource('sync-archive', item)"
        >
          {{ item }}
        </button>
        <span v-if="!archiveFiles.length" class="subtle">当前没有平台同步归档</span>
      </div>
    </div>

    <div class="panel light">
      <div class="card-title">恢复源选择</div>
      <div class="backup-selected-source">
        <div class="backup-selected-source-head">
          <span class="status-name">{{ selectedSourceTitle }}</span>
          <span class="model-badge" :class="selectedSourceBadgeClass">{{ selectedSourceBadge }}</span>
        </div>
        <div class="backup-selected-source-line">{{ selectedSourceDescription }}</div>
        <div class="backup-selected-source-line subtle">{{ selectedSourceHint }}</div>
      </div>
      <div class="chip-row backup-snapshot-row">
        <button
          v-for="item in configSnapshots"
          :key="item"
          type="button"
          class="backup-snapshot-chip mono backup-snapshot-button"
          :class="{ 'is-active': selectedSourceType === 'config-snapshot' && selectedSourceName === item }"
          @click="selectSource('config-snapshot', item)"
        >
          {{ item }}
        </button>
        <span v-if="!configSnapshots.length" class="subtle">当前没有可选配置快照</span>
      </div>
    </div>

    <div class="panel light">
      <el-collapse v-model="expandedPanels" class="backup-help-collapse">
        <el-collapse-item title="恢复流程说明" name="restore-steps">
          <div class="list-stack backup-split-stack">
            <div v-for="(item, index) in restoreSteps" :key="item" class="soft-card light backup-step-card">
              <span class="backup-step-index">{{ index + 1 }}</span>
              <span class="backup-step-text">{{ item }}</span>
            </div>
          </div>
        </el-collapse-item>
      </el-collapse>
    </div>

    <div class="panel light">
      <div class="row-between backup-split-output-head">
        <div class="card-title">恢复源明细</div>
        <div class="card-actions">
          <el-button v-if="selectedSourceDetails.output" text @click="copyText(selectedSourceDetails.output)">复制明细</el-button>
        </div>
      </div>
      <div v-loading="selectedSourceLoading">
        <div v-if="selectedSourceDetails.output" class="list-stack backup-split-stack">
          <div class="soft-card light">
            <div class="status-name">{{ selectedSourceDetails.title }}</div>
            <div class="status-detail" style="margin-top: 8px">{{ selectedSourceDetails.command }}</div>
          </div>
          <el-input :model-value="selectedSourceDetails.output" type="textarea" :rows="12" readonly />
        </div>
        <div v-else class="backup-split-output-empty">选择恢复源后，这里会自动加载内容明细。</div>
      </div>
    </div>

    <div class="panel light">
      <div class="row-between backup-split-output-head">
        <div class="card-title">执行结果</div>
        <div class="card-actions">
          <el-button v-if="lastResult.output" text @click="copyText(lastResult.output)">复制输出</el-button>
          <el-button v-if="lastResult.output" text @click="clearResult">清空</el-button>
        </div>
      </div>
      <div v-if="lastResult.output" class="list-stack backup-split-stack">
        <div class="soft-card light">
          <div class="status-name">{{ lastResult.title }}</div>
          <div class="status-detail" style="margin-top: 8px">{{ lastResult.command }}</div>
        </div>
        <el-input :model-value="lastResult.output" type="textarea" :rows="12" readonly />
      </div>
      <div v-else class="backup-split-output-empty">创建备份、校验备份、恢复预检或执行恢复后，结果会显示在这里。</div>
    </div>

    <div class="panel light">
      <div class="row-between backup-split-output-head">
        <div class="card-title">最近执行记录</div>
        <div class="status-detail">共 {{ filteredBackupHistory.length }} 条，最多保留 {{ backupConfigForm.historyLimit }} 条</div>
      </div>
      <div class="backup-history-toolbar">
        <div class="backup-history-filter-group">
          <button
            v-for="item in historyStatusFilters"
            :key="item.value"
            type="button"
            class="backup-filter-chip"
            :class="{ 'is-active': historyStatusFilter === item.value }"
            @click="historyStatusFilter = item.value"
          >
            {{ item.label }}
          </button>
        </div>
        <el-select v-model="historyKindFilter" placeholder="全部类型" size="small" style="width: 180px">
          <el-option label="全部类型" value="all" />
          <el-option
            v-for="item in historyKindOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </div>
      <div v-if="paginatedBackupHistory.length" class="list-stack backup-split-stack" style="margin-top: 0">
        <div v-for="item in paginatedBackupHistory" :key="item.id" class="soft-card light backup-history-row">
          <div class="backup-history-head">
            <div class="backup-history-main">
              <span class="model-badge" :class="item.ok ? 'success' : 'danger'">{{ item.ok ? '成功' : '失败' }}</span>
              <span class="status-name">{{ backupHistoryKindLabel(item.kind) }}</span>
              <span v-if="item.sourceName" class="subtle mono">{{ item.sourceName }}</span>
            </div>
            <div class="backup-history-actions">
              <span class="status-detail">{{ item.updatedAt }}</span>
              <el-button text @click="viewHistoryItem(item)">查看</el-button>
            </div>
          </div>
          <div class="backup-history-summary">{{ item.summary || item.title }}</div>
          <div class="status-detail" style="margin-top: 8px">{{ item.command }}</div>
        </div>
        <div v-if="historyPageCount > 1" class="backup-history-pagination">
          <el-button text :disabled="historyPage <= 1" @click="historyPage -= 1">上一页</el-button>
          <span class="status-detail">第 {{ historyPage }} / {{ historyPageCount }} 页</span>
          <el-button text :disabled="historyPage >= historyPageCount" @click="historyPage += 1">下一页</el-button>
        </div>
      </div>
      <div v-else class="backup-split-output-empty">
        {{ backupHistory.length ? '当前筛选条件下没有记录。' : '当前还没有备份与恢复执行记录。' }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import ConfigActionBar, { type ConfigActionItem } from '../components/ConfigActionBar.vue';
import MetricCard from '../components/MetricCard.vue';
import PageHeader from '../components/PageHeader.vue';
import { fetchOpenClawStorage, runOpenClawStorageAction, saveOpenClawBackupRuntime } from '../services/openclawLocalApi';
import {
  autoPolicies,
  backupPlans,
  restoreSteps
} from './workspaceMemoryData';

const isLoading = ref(false);
const activeAction = ref('');
const expandedPanels = ref<string[]>([]);
const configSnapshots = ref<string[]>([]);
const archiveFiles = ref<string[]>([]);
const nativeBackups = ref<string[]>([]);
const memorySnapshots = ref<string[]>([]);
const backupRuntimePath = ref('');
const backupRuntimeUpdatedAt = ref('');
const defaultBackupConfigForm = ref({
  nativeBackupRoot: '',
  memorySnapshotRoot: '',
  syncArchiveRoot: '',
  historyLimit: 20
});
const backupConfigForm = ref({
  nativeBackupRoot: '',
  memorySnapshotRoot: '',
  syncArchiveRoot: '',
  historyLimit: 20
});
const savedBackupConfigForm = ref({
  nativeBackupRoot: '',
  memorySnapshotRoot: '',
  syncArchiveRoot: '',
  historyLimit: 20
});
const backupHistory = ref<
  Array<{
    id: string;
    kind: string;
    title: string;
    sourceType: string;
    sourceName: string;
    ok: boolean;
    command: string;
    summary: string;
    output: string;
    stderr: string;
    exitCode: number;
    updatedAt: string;
  }>
>([]);
const historyStatusFilter = ref<'all' | 'success' | 'failed'>('all');
const historyKindFilter = ref('all');
const historyPage = ref(1);
const historyPageSize = 6;
const selectedSourceType = ref('');
const selectedSourceName = ref('');
const selectedSourceDetails = ref({
  title: '',
  command: '',
  output: ''
});
const selectedSourceLoading = ref(false);
const lastResult = ref({
  title: '',
  command: '',
  output: ''
});
const restoreExecuteDisabled = computed(() => {
  if (!selectedSourceType.value || !selectedSourceName.value) {
    return true;
  }
  if (selectedSourceType.value === 'native-backup') {
    return true;
  }
  if (selectedSourceType.value === 'sync-archive') {
    return !/\.config\.yaml$/i.test(selectedSourceName.value);
  }
  return !['config-snapshot', 'memory-snapshot'].includes(selectedSourceType.value);
});
const restoreExecuteReason = computed(() => {
  if (!selectedSourceType.value || !selectedSourceName.value) {
    return '请先选择一个恢复源。';
  }
  if (selectedSourceType.value === 'native-backup') {
    return '原生备份当前只支持恢复预检，暂不开放直接执行恢复。';
  }
  if (selectedSourceType.value === 'sync-archive' && !/\.config\.yaml$/i.test(selectedSourceName.value)) {
    return '当前同步归档不是 Hermes 配置回滚文件，暂不支持直接执行恢复。';
  }
  return '';
});
const headerActionItems = computed<ConfigActionItem[]>(() => [
  { key: 'backup-config', label: '配置备份', onClick: backupConfig, loading: activeAction.value === 'backup-config' },
  { key: 'backup-memory', label: '记忆备份', onClick: backupMemory, loading: activeAction.value === 'backup-memory' },
  { key: 'backup-full', label: '完整备份', onClick: backupFull, loading: activeAction.value === 'backup-full' },
  { key: 'verify', label: '校验', onClick: verifyBackup, loading: activeAction.value === 'verify' },
  { key: 'restore', label: '恢复预检', onClick: restoreBackup, loading: activeAction.value === 'restore' },
  {
    key: 'restore-execute',
    label: '执行恢复',
    onClick: executeRestore,
    loading: activeAction.value === 'restore-execute',
    disabled: restoreExecuteDisabled.value
  }
]);
const historyStatusFilters = [
  { label: '全部状态', value: 'all' as const },
  { label: '成功', value: 'success' as const },
  { label: '失败', value: 'failed' as const }
];
const historyKindOptions = computed(() => {
  const kinds = Array.from(new Set(backupHistory.value.map((item) => item.kind).filter(Boolean)));
  return kinds.map((kind) => ({
    label: backupHistoryKindLabel(kind),
    value: kind
  }));
});
const filteredBackupHistory = computed(() => {
  return backupHistory.value.filter((item) => {
    if (historyStatusFilter.value === 'success' && !item.ok) {
      return false;
    }
    if (historyStatusFilter.value === 'failed' && item.ok) {
      return false;
    }
    if (historyKindFilter.value !== 'all' && item.kind !== historyKindFilter.value) {
      return false;
    }
    return true;
  });
});
const historyPageCount = computed(() => Math.max(1, Math.ceil(filteredBackupHistory.value.length / historyPageSize)));
const paginatedBackupHistory = computed(() => {
  const startIndex = (historyPage.value - 1) * historyPageSize;
  return filteredBackupHistory.value.slice(startIndex, startIndex + historyPageSize);
});

const selectedSourceTitle = computed(() => {
  if (!selectedSourceName.value) {
    return '未选择恢复源';
  }
  return selectedSourceName.value;
});

const selectedSourceBadge = computed(() => {
  if (selectedSourceType.value === 'native-backup') return '原生备份';
  if (selectedSourceType.value === 'memory-snapshot') return '记忆快照';
  if (selectedSourceType.value === 'config-snapshot') return '配置快照';
  if (selectedSourceType.value === 'sync-archive') return '同步归档';
  return '未选择';
});

const selectedSourceBadgeClass = computed(() => {
  if (selectedSourceType.value === 'native-backup') return 'success';
  if (selectedSourceType.value === 'memory-snapshot') return 'violet';
  if (selectedSourceType.value === 'config-snapshot') return 'accent';
  if (selectedSourceType.value === 'sync-archive') return 'warning';
  return 'muted';
});

const selectedSourceDescription = computed(() => {
  if (selectedSourceType.value === 'native-backup') {
    return '覆盖 config、credentials、sessions、workspace，适合升级前后的整体回退。';
  }
  if (selectedSourceType.value === 'memory-snapshot') {
    return '覆盖工作区引导文件与 memory sqlite，适合知识库与索引回退。';
  }
  if (selectedSourceType.value === 'config-snapshot') {
    return '仅回退 config.yaml，适合镜像配置回滚。';
  }
  if (selectedSourceType.value === 'sync-archive') {
    return '平台回写 Hermes 之前生成的归档，可用于镜像同步回滚。';
  }
  return '请选择一个恢复源，再执行校验或恢复预检。';
});

const selectedSourceHint = computed(() => {
  if (selectedSourceType.value === 'native-backup') {
    return '建议先执行校验，再做恢复预检。';
  }
  if (selectedSourceType.value === 'memory-snapshot') {
    return '恢复后建议重建索引并检查 Agent 会话读写。';
  }
  if (selectedSourceType.value === 'config-snapshot') {
    return '支持直接执行恢复，恢复后需要重新校验 Hermes 配置与插件状态。';
  }
  if (selectedSourceType.value === 'sync-archive') {
    return /\.config\.yaml$/i.test(selectedSourceName.value)
      ? 'Hermes 配置归档支持直接执行恢复，建议先完成预检。'
      : '当前归档仅建议查看明细或做预检，不支持直接执行恢复。';
  }
  return '可选源包括原生备份、记忆快照、配置快照和同步归档。';
});

async function loadBackupState(showMessage = true) {
  isLoading.value = true;
  try {
    const payload = await fetchOpenClawStorage();
    configSnapshots.value = payload.backups.configSnapshots;
    archiveFiles.value = payload.backups.archiveFiles;
    nativeBackups.value = payload.backups.nativeBackups;
    memorySnapshots.value = payload.backups.memorySnapshots;
    backupRuntimePath.value = payload.backupRuntime.path;
    backupRuntimeUpdatedAt.value = payload.backupRuntime.updatedAt;
    backupConfigForm.value = {
      nativeBackupRoot: payload.backupRuntime.nativeBackupRoot,
      memorySnapshotRoot: payload.backupRuntime.memorySnapshotRoot,
      syncArchiveRoot: payload.backupRuntime.syncArchiveRoot,
      historyLimit: payload.backupRuntime.historyLimit
    };
    defaultBackupConfigForm.value = {
      nativeBackupRoot: payload.backupRuntime.defaultNativeBackupRoot,
      memorySnapshotRoot: payload.backupRuntime.defaultMemorySnapshotRoot,
      syncArchiveRoot: payload.backupRuntime.defaultSyncArchiveRoot,
      historyLimit: payload.backupRuntime.defaultHistoryLimit
    };
    savedBackupConfigForm.value = { ...backupConfigForm.value };
    backupHistory.value = payload.backupHistory;
    ensureSelectedSource();
    if (showMessage) {
      ElMessage.success(
        `已读取 ${payload.backups.configSnapshots.length} 个配置快照，${payload.backups.nativeBackups.length} 个原生备份`
      );
    }
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '备份状态读取失败');
  } finally {
    isLoading.value = false;
  }
}

async function saveBackupConfig() {
  activeAction.value = 'save-config';
  try {
    const result = await saveOpenClawBackupRuntime({
      nativeBackupRoot: backupConfigForm.value.nativeBackupRoot,
      memorySnapshotRoot: backupConfigForm.value.memorySnapshotRoot,
      syncArchiveRoot: backupConfigForm.value.syncArchiveRoot,
      historyLimit: backupConfigForm.value.historyLimit
    });
    backupRuntimePath.value = result.path;
    backupRuntimeUpdatedAt.value = result.updatedAt;
    savedBackupConfigForm.value = {
      nativeBackupRoot: result.backupRuntime.nativeBackupRoot,
      memorySnapshotRoot: result.backupRuntime.memorySnapshotRoot,
      syncArchiveRoot: result.backupRuntime.syncArchiveRoot,
      historyLimit: result.backupRuntime.historyLimit
    };
    backupHistory.value = result.backupHistory;
    await loadBackupState(false);
    ElMessage.success('备份配置已保存');
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '备份配置保存失败');
  } finally {
    activeAction.value = '';
  }
}

function selectSource(type: string, name: string) {
  selectedSourceType.value = type;
  selectedSourceName.value = name;
}

async function loadSelectedSourceDetails() {
  if (!selectedSourceType.value || !selectedSourceName.value) {
    selectedSourceDetails.value = {
      title: '',
      command: '',
      output: ''
    };
    return;
  }
  selectedSourceLoading.value = true;
  try {
    const result = await runOpenClawStorageAction({
      action: 'backup.source-details',
      sourceType: selectedSourceType.value,
      sourceName: selectedSourceName.value
    });
    selectedSourceDetails.value = {
      title: result.title,
      command: result.command,
      output: result.output || '当前恢复源没有可展示的明细'
    };
  } catch (error) {
    selectedSourceDetails.value = {
      title: '恢复源明细加载失败',
      command: 'backup.source-details',
      output: error instanceof Error ? error.message : '恢复源明细加载失败'
    };
  } finally {
    selectedSourceLoading.value = false;
  }
}

function ensureSelectedSource() {
  const selectedStillExists =
    (selectedSourceType.value === 'native-backup' && nativeBackups.value.includes(selectedSourceName.value)) ||
    (selectedSourceType.value === 'memory-snapshot' && memorySnapshots.value.includes(selectedSourceName.value)) ||
    (selectedSourceType.value === 'config-snapshot' && configSnapshots.value.includes(selectedSourceName.value)) ||
    (selectedSourceType.value === 'sync-archive' && archiveFiles.value.includes(selectedSourceName.value));

  if (selectedStillExists) {
    return;
  }

  if (nativeBackups.value.length) {
    selectSource('native-backup', nativeBackups.value[0]);
    return;
  }
  if (memorySnapshots.value.length) {
    selectSource('memory-snapshot', memorySnapshots.value[0]);
    return;
  }
  if (configSnapshots.value.length) {
    selectSource('config-snapshot', configSnapshots.value[0]);
    return;
  }
  if (archiveFiles.value.length) {
    selectSource('sync-archive', archiveFiles.value[0]);
    return;
  }
  selectSource('', '');
}

async function runBackupAction(action: string, actionKey: string, withSelection = false) {
  activeAction.value = actionKey;
  try {
    const result = await runOpenClawStorageAction({
      action,
      sourceType: withSelection ? selectedSourceType.value : undefined,
      sourceName: withSelection ? selectedSourceName.value : undefined
    });
    lastResult.value = {
      title: result.title,
      command: result.command,
      output: result.output || '操作已完成，无输出'
    };
    await loadBackupState(false);
    if (result.ok) {
      ElMessage.success('操作已执行');
    } else {
      ElMessage.warning('命令已执行，请查看结果');
    }
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '操作执行失败');
  } finally {
    activeAction.value = '';
  }
}

function backupConfig() {
  return runBackupAction('backup.config', 'backup-config');
}

function backupMemory() {
  return runBackupAction('backup.memory', 'backup-memory');
}

function backupFull() {
  return runBackupAction('backup.full', 'backup-full');
}

function verifyBackup() {
  return runBackupAction('backup.verify', 'verify', true);
}

function restoreBackup() {
  return runBackupAction('backup.restore-preview', 'restore', true);
}

async function executeRestore() {
  if (restoreExecuteDisabled.value) {
    ElMessage.warning(restoreExecuteReason.value || '当前恢复源暂不支持直接执行恢复');
    return;
  }

  const impactText =
    selectedSourceType.value === 'memory-snapshot'
      ? '将覆盖工作区引导文件与本地 memory sqlite，失败时会自动回滚到执行前快照。'
      : '将覆盖当前 config.yaml，失败时会自动回滚到执行前配置。';

  try {
    await ElMessageBox.confirm(
      `确认执行恢复：${selectedSourceName.value}\n\n${impactText}`,
      '执行恢复确认',
      {
        confirmButtonText: '确认恢复',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
  } catch {
    return;
  }

  await runBackupAction('backup.restore-execute', 'restore-execute', true);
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

function resetBackupConfigToSaved() {
  backupConfigForm.value = { ...savedBackupConfigForm.value };
  ElMessage.success('已恢复到已保存配置');
}

function resetBackupConfigToDefault() {
  backupConfigForm.value = { ...defaultBackupConfigForm.value };
  ElMessage.success('已恢复默认配置，可按需保存');
}

function viewHistoryItem(item: (typeof backupHistory.value)[number]) {
  lastResult.value = {
    title: item.title,
    command: item.command,
    output: [item.output, item.stderr ? `stderr:\n${item.stderr}` : ''].filter(Boolean).join('\n\n') || item.summary || '该记录没有保存详细输出'
  };
}

function backupHistoryKindLabel(kind: string) {
  const mapping: Record<string, string> = {
    'backup-config': '配置备份',
    'backup-full': '完整备份',
    'backup-memory': '记忆快照',
    'backup-verify': '备份校验',
    'restore-preview': '恢复预检',
    'restore-execute': '执行恢复'
  };
  return mapping[kind] || kind;
}

onMounted(() => {
  void loadBackupState(false);
});

watch([selectedSourceType, selectedSourceName], () => {
  void loadSelectedSourceDetails();
});

watch([historyStatusFilter, historyKindFilter], () => {
  historyPage.value = 1;
});

watch(filteredBackupHistory, (items) => {
  if (!items.length) {
    historyPage.value = 1;
    return;
  }
  if (historyPage.value > historyPageCount.value) {
    historyPage.value = historyPageCount.value;
  }
});
</script>

<style scoped>
.workspace-split-action-strip {
  grid-template-columns: repeat(6, 112px);
}

.backup-plan-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.backup-config-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.backup-plan-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.backup-plan-command {
  color: var(--title);
  font-size: 12px;
  line-height: 1.6;
}

.backup-plan-line {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.6;
}

.backup-split-grid {
  align-items: start;
}

.backup-split-stack {
  margin-top: 14px;
}

.backup-policy-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.backup-snapshot-row {
  margin-top: 14px;
}

.backup-split-output-head {
  margin-bottom: 14px;
}

.backup-help-collapse {
  --el-collapse-header-height: 44px;
  border-top: 0;
  border-bottom: 0;
}

.backup-help-collapse :deep(.el-collapse-item__wrap) {
  border-bottom: 0;
}

.backup-help-collapse :deep(.el-collapse-item__header) {
  font-weight: 700;
  color: var(--title);
  background: transparent;
  border-bottom: 0;
}

.backup-help-collapse :deep(.el-collapse-item__content) {
  padding-bottom: 0;
}

.backup-snapshot-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--panel-alt) 90%, transparent);
  color: var(--title);
  font-size: 12px;
  font-weight: 600;
}

.backup-snapshot-button {
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease;
}

.backup-snapshot-button.is-active {
  border-color: color-mix(in srgb, var(--accent) 42%, transparent);
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  color: var(--accent-strong);
}

.backup-selected-source {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 14px;
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel-alt) 92%, transparent);
}

.backup-selected-source-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.backup-selected-source-line {
  color: var(--title);
  font-size: 13px;
  line-height: 1.6;
}

.backup-history-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.backup-history-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.backup-history-filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.backup-filter-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--panel-alt) 90%, transparent);
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease;
}

.backup-filter-chip.is-active {
  border-color: color-mix(in srgb, var(--accent) 42%, transparent);
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  color: var(--accent-strong);
}

.backup-history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.backup-history-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}

.backup-history-main {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.backup-history-summary {
  color: var(--title);
  font-size: 13px;
  line-height: 1.6;
}

.backup-history-pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}

.backup-step-card {
  display: flex;
  align-items: center;
  gap: 12px;
}

.backup-step-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--accent) 20%, transparent);
  color: var(--accent-strong);
  font-size: 12px;
  font-weight: 700;
  flex: 0 0 auto;
}

.backup-step-text {
  color: var(--title);
  font-size: 13px;
  line-height: 1.6;
}

.backup-split-output-empty {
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

@media (max-width: 1100px) {
  .backup-plan-grid {
    grid-template-columns: 1fr;
  }

  .backup-config-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 960px) {
  .backup-policy-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .backup-history-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
