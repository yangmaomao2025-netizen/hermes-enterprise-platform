<template>
  <PageHeader title="记忆与索引">
    <ConfigActionBar class="workspace-split-action-strip" :items="headerActionItems" />
  </PageHeader>

  <div class="metrics-grid">
    <MetricCard
      label="启用记忆搜索 Agent"
      :value="String(memoryEnabledAgents)"
      trend="agents.list[].memorySearch.enabled"
      tone="blue"
    />
    <MetricCard
      label="已发现索引库"
      :value="String(indexStoreCount)"
      trend="~/.hermes/memory/*.sqlite"
      tone="green"
    />
    <MetricCard
      label="检索来源类型"
      :value="String(sourceTypeCount)"
      trend="memory / sessions"
      tone="orange"
    />
    <MetricCard
      label="可用操作"
      :value="String(memoryOps.length)"
      trend="状态 / 重建 / 搜索 / 校验 / 查看"
      tone="violet"
    />
  </div>

  <div class="panel light mirror-toolbar">
    <div class="mirror-source-strip">
      <span>配置来源：<span class="mono">memorySearch.enabled</span> / <span class="mono">memorySearch.sources</span></span>
      <span>索引库位置：<span class="mono">memorySearch.store.path</span> / <span class="mono">~/.hermes/memory/*.sqlite</span></span>
      <span>原生命令：<span class="mono">hermes memory status</span> / <span class="mono">index --force</span> / <span class="mono">search</span></span>
    </div>
  </div>

  <div class="two-column memory-split-grid">
    <div class="panel light">
      <div class="card-title">索引状态</div>
      <div class="list-stack memory-split-stack">
        <div v-for="item in workspaceRows" :key="item.agentId" class="soft-card light">
          <div class="row-between memory-split-row">
            <div class="agent-card-headline">
              <div class="status-name">{{ item.name }}</div>
              <div class="agent-inline-id">Agent：{{ item.agentId }}</div>
              <span class="model-badge" :class="item.workspaceStateClass">{{ item.indexState }}</span>
            </div>
            <span class="subtle mono">{{ item.indexPath }}</span>
          </div>
          <div class="memory-split-meta-line">
            <span>记忆来源：{{ item.memorySources.join(' / ') }}</span>
            <span>检查命令：<span class="mono">{{ item.indexCommand }}</span></span>
          </div>
        </div>
      </div>
    </div>

    <div class="panel light">
      <div class="card-title">原生命令</div>
      <div class="list-stack memory-split-stack">
        <div v-for="item in memoryOps" :key="item.command" class="soft-card light">
          <div class="status-name">{{ item.label }}</div>
          <div class="subtle mono memory-split-command">{{ item.command }}</div>
        </div>
      </div>
    </div>
  </div>

  <div class="panel light">
    <el-collapse v-model="expandedPanels" class="memory-help-collapse">
      <el-collapse-item title="字段说明" name="notes">
        <div class="list-stack memory-split-stack">
          <div class="soft-card light">
            <div class="status-name">保留配置项</div>
            <div class="chip-row memory-split-chip-row">
              <span v-for="field in memoryConfigFields" :key="field" class="memory-field-chip">
                {{ field }}
              </span>
            </div>
          </div>
          <div class="soft-card light">
            <div class="status-name">可信指标</div>
            <div class="chip-row memory-split-chip-row">
              <span v-for="item in reliableIndicators" :key="item" class="memory-field-chip is-reliable">
                {{ item }}
              </span>
            </div>
          </div>
        </div>
      </el-collapse-item>
    </el-collapse>
  </div>

  <div class="panel light">
    <div class="row-between memory-split-output-head">
      <div class="card-title">执行结果</div>
      <div class="card-actions">
        <el-button v-if="lastResult.output" text @click="copyText(lastResult.output)">复制输出</el-button>
        <el-button v-if="lastResult.output" text @click="clearResult">清空</el-button>
      </div>
    </div>
    <div v-if="lastResult.output" class="list-stack memory-split-stack">
      <div class="soft-card light">
        <div class="status-name">{{ lastResult.title }}</div>
        <div class="status-detail" style="margin-top: 8px">{{ lastResult.command }}</div>
      </div>
      <el-input :model-value="lastResult.output" type="textarea" :rows="12" readonly />
    </div>
    <div v-else class="memory-split-output-empty">重建、搜索或校验记忆索引后，结果会显示在这里。</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import ConfigActionBar, { type ConfigActionItem } from '../components/ConfigActionBar.vue';
import MetricCard from '../components/MetricCard.vue';
import PageHeader from '../components/PageHeader.vue';
import {
  fetchOpenClawStorage,
  runOpenClawStorageAction,
  type OpenClawStorageWorkspaceRow
} from '../services/openclawLocalApi';
import {
  memoryConfigFields,
  memoryOps,
  reliableIndicators
} from './workspaceMemoryData';

const isLoading = ref(false);
const activeAction = ref('');
const expandedPanels = ref<string[]>([]);
const workspaceRows = ref<OpenClawStorageWorkspaceRow[]>([]);
const indexStorePaths = ref<Array<{ name: string; path: string }>>([]);
const sourceTypes = ref<string[]>([]);
const lastResult = ref({
  title: '',
  command: '',
  output: ''
});

const memoryEnabledAgents = computed(() => workspaceRows.value.filter((item) => item.memorySearch !== '未启用').length);
const indexStoreCount = computed(() => indexStorePaths.value.length);
const sourceTypeCount = computed(() => sourceTypes.value.length);
const headerActionItems = computed<ConfigActionItem[]>(() => [
  { key: 'status', label: '状态', onClick: loadMemoryState, loading: isLoading.value },
  { key: 'rebuild', label: '重建索引', onClick: rebuildIndex, loading: activeAction.value === 'rebuild' },
  { key: 'search', label: '搜索', onClick: searchMemory, loading: activeAction.value === 'search' },
  { key: 'validate', label: '校验', onClick: validateMemory, loading: activeAction.value === 'validate' },
  { key: 'view', label: '查看', onClick: viewIndexFiles, loading: activeAction.value === 'view' }
]);

async function loadMemoryState(showMessage = true) {
  isLoading.value = true;
  try {
    const payload = await fetchOpenClawStorage();
    workspaceRows.value = payload.workspaces;
    indexStorePaths.value = payload.memory.indexStores;
    sourceTypes.value = payload.memory.sourceTypes;
    if (showMessage) {
      ElMessage.success(`已读取 ${payload.memory.indexStores.length} 个索引库`);
    }
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '记忆索引状态读取失败');
  } finally {
    isLoading.value = false;
  }
}

async function runMemoryAction(action: string, actionKey: string, extra: Record<string, string> = {}) {
  activeAction.value = actionKey;
  try {
    const result = await runOpenClawStorageAction({ action, ...extra });
    lastResult.value = {
      title: result.title,
      command: result.command,
      output: result.output || '命令执行完成，无输出'
    };
    if (action === 'memory.rebuild') {
      await loadMemoryState(false);
    }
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

function rebuildIndex() {
  return runMemoryAction('memory.rebuild', 'rebuild');
}

function searchMemory() {
  const query = window.prompt('请输入要检索的关键词');
  if (query === null) {
    return;
  }
  return runMemoryAction('memory.search', 'search', { query });
}

function validateMemory() {
  return runMemoryAction('memory.validate', 'validate');
}

function viewIndexFiles() {
  return runMemoryAction('memory.files', 'view');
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
  void loadMemoryState(false);
});
</script>

<style scoped>
.workspace-split-action-strip {
  grid-template-columns: repeat(5, 112px);
}

.memory-split-grid {
  align-items: start;
}

.memory-split-stack {
  margin-top: 14px;
}

.memory-split-row {
  align-items: flex-start;
}

.memory-split-meta-line {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-top: 10px;
  color: var(--muted);
  font-size: 13px;
}

.memory-split-command {
  margin-top: 8px;
}

.memory-split-chip-row {
  margin-top: 14px;
}

.memory-split-output-head {
  margin-bottom: 14px;
}

.memory-help-collapse {
  --el-collapse-header-height: 44px;
  border-top: 0;
  border-bottom: 0;
}

.memory-help-collapse :deep(.el-collapse-item__wrap) {
  border-bottom: 0;
}

.memory-help-collapse :deep(.el-collapse-item__header) {
  font-weight: 700;
  color: var(--title);
  background: transparent;
  border-bottom: 0;
}

.memory-help-collapse :deep(.el-collapse-item__content) {
  padding-bottom: 0;
}

.memory-field-chip {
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

.memory-field-chip.is-reliable {
  color: color-mix(in srgb, var(--green) 86%, white 14%);
  background: color-mix(in srgb, var(--green) 12%, transparent);
  border-color: color-mix(in srgb, var(--green) 24%, transparent);
}

.memory-field-chip.is-removable {
  color: color-mix(in srgb, var(--orange) 88%, white 12%);
  background: color-mix(in srgb, var(--orange) 12%, transparent);
  border-color: color-mix(in srgb, var(--orange) 24%, transparent);
}

body[data-theme-mode='light'] .memory-field-chip.is-reliable {
  background: #eaf7ef;
  border-color: #b8e0c5;
  color: #1f8a52;
}

.memory-split-output-empty {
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

@media (max-width: 960px) {
  .memory-split-row {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
