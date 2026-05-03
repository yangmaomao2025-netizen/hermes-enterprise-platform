<template>
  <div class="panel light">
    <div class="filter-bar logs-filter-bar">
      <el-input v-model="keyword" placeholder="搜索来源、模块、摘要或内容" clearable />
      <el-select v-model="sourceFilter" placeholder="来源" clearable>
        <el-option label="诊断记录" value="diagnostic" />
        <el-option label="原始日志" value="raw" />
      </el-select>
      <el-select v-model="levelFilter" placeholder="级别" clearable>
        <el-option label="INFO" value="INFO" />
        <el-option label="WARN" value="WARN" />
        <el-option label="ERROR" value="ERROR" />
      </el-select>
      <el-select v-model="moduleFilter" placeholder="模块" clearable>
        <el-option
          v-for="moduleName in moduleOptions"
          :key="moduleName"
          :label="moduleName"
          :value="moduleName"
        />
      </el-select>
      <el-button :loading="isLoading" @click="loadLogs">刷新</el-button>
      <el-button @click="exportLogs">导出日志</el-button>
    </div>
  </div>

  <div class="panel light">
    <div v-if="statusMessage" class="logs-status-strip" :class="`is-${statusTone}`">
      {{ statusMessage }}
    </div>

    <el-table :data="pagedLogs" width="100%" @row-click="openDetail">
      <el-table-column label="来源" min-width="120">
        <template #default="{ row }">
          <el-tag :type="row.sourceKind === 'diagnostic' ? 'warning' : 'info'">
            {{ row.sourceKind === 'diagnostic' ? '诊断记录' : '原始日志' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="time" label="时间" min-width="180" />
      <el-table-column prop="level" label="级别" min-width="100">
        <template #default="{ row }">
          <el-tag :type="tagType(row.level)">{{ row.level }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="module" label="模块" min-width="160" />
      <el-table-column prop="summary" label="摘要" min-width="280" />
      <el-table-column label="操作" min-width="120" fixed="right">
        <template #default="{ row }">
          <el-button text @click.stop="openDetail(row)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div v-if="filteredLogs.length" class="logs-pagination">
      <div class="logs-pagination-summary">
        共 {{ filteredLogs.length }} 条，当前显示第 {{ pageStart }} - {{ pageEnd }} 条
      </div>
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        layout="total, sizes, prev, pager, next"
        :total="filteredLogs.length"
        :page-sizes="[20, 50, 100]"
      />
    </div>
  </div>

  <el-drawer v-model="drawerVisible" title="日志详情" size="520px">
    <template v-if="selectedLog">
      <div class="list-stack">
        <div class="soft-card">
          <div class="status-name">{{ selectedLog.summary }}</div>
          <div class="status-detail" style="margin-top: 8px">
            {{ selectedLog.time }} · {{ selectedLog.module }} · {{ selectedLog.level }}
          </div>
        </div>
        <el-input :model-value="selectedLog.content" type="textarea" :rows="10" readonly />
        <el-button type="primary" @click="copyLog">复制日志内容</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { RuntimeLog } from '../mock/data';
import { fetchOpenClawDiagnostics, type OpenClawDiagnosticsResponse } from '../services/openclawLocalApi';

const keyword = ref('');
const sourceFilter = ref<'diagnostic' | 'raw' | ''>('');
const levelFilter = ref('');
const moduleFilter = ref('');
const drawerVisible = ref(false);
const selectedLog = ref<DisplayLog | null>(null);
const isLoading = ref(false);
const statusMessage = ref('');
const statusTone = ref<'info' | 'warning' | 'danger'>('info');
const logs = ref<DisplayLog[]>([]);
const currentPage = ref(1);
const pageSize = ref(20);

interface DisplayLog extends RuntimeLog {
  sourceKind: 'diagnostic' | 'raw';
}

const moduleOptions = computed(() => Array.from(new Set(logs.value.map((item) => item.module))).sort());
const diagnosticCount = computed(() => logs.value.filter((item) => item.sourceKind === 'diagnostic').length);
const rawLogCount = computed(() => logs.value.filter((item) => item.sourceKind === 'raw').length);

const filteredLogs = computed(() =>
  logs.value.filter((item) => {
    const matchKeyword =
      !keyword.value ||
      item.module.includes(keyword.value) ||
      item.summary.includes(keyword.value) ||
      item.content.includes(keyword.value) ||
      (item.sourceKind === 'diagnostic' ? '诊断记录' : '原始日志').includes(keyword.value);
    const matchSource = !sourceFilter.value || item.sourceKind === sourceFilter.value;
    const matchLevel = !levelFilter.value || item.level === levelFilter.value;
    const matchModule = !moduleFilter.value || item.module === moduleFilter.value;
    return matchKeyword && matchSource && matchLevel && matchModule;
  })
);
const pagedLogs = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return filteredLogs.value.slice(start, start + pageSize.value);
});
const pageStart = computed(() => {
  if (!filteredLogs.value.length) {
    return 0;
  }
  return (currentPage.value - 1) * pageSize.value + 1;
});
const pageEnd = computed(() =>
  Math.min(currentPage.value * pageSize.value, filteredLogs.value.length)
);

function tagType(level: 'INFO' | 'WARN' | 'ERROR') {
  if (level === 'INFO') return 'info';
  if (level === 'WARN') return 'warning';
  return 'danger';
}

function extractTimestamp(line: string, fallbackTime: string) {
  const matched =
    line.match(/\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?/) ||
    line.match(/\d{2}:\d{2}:\d{2}/);
  return matched?.[0] ?? fallbackTime;
}

function detectLevel(line: string): RuntimeLog['level'] {
  if (/\bERROR\b|\bFAILED\b|\bEXCEPTION\b/i.test(line)) {
    return 'ERROR';
  }
  if (/\bWARN(?:ING)?\b/i.test(line)) {
    return 'WARN';
  }
  return 'INFO';
}

function detectModule(line: string) {
  const source = line.toLowerCase();
  if (/gateway|rpc|port|dashboard|probe/.test(source)) {
    return 'gateway';
  }
  if (/model|provider|openai|anthropic|dashscope|apikey|api key|baseurl|base url/.test(source)) {
    return 'model-service';
  }
  if (/feishu|wechat|dingtalk|qq|channel|bridge|message/.test(source)) {
    return 'message-bridge';
  }
  if (/auth|token|login|credential|secret/.test(source)) {
    return 'auth';
  }
  if (/agent|subagent|workspace|session/.test(source)) {
    return 'agent-monitor';
  }
  return 'system';
}

function normalizeSummary(line: string) {
  return line.replace(/\s+/g, ' ').trim().slice(0, 120) || 'Hermes 运行日志';
}

function buildDisplayLogs(payload: OpenClawDiagnosticsResponse) {
  const logsList: DisplayLog[] = [];
  const fallbackTime = payload.updatedAt || new Date().toLocaleString('zh-CN', { hour12: false });

  logsList.push({
    id: 'diagnostics-validation',
    level: payload.validation.valid ? 'INFO' : 'ERROR',
    module: 'config',
    time: fallbackTime,
    summary: payload.validation.valid ? 'Hermes 配置校验通过' : 'Hermes 配置校验失败',
    content: payload.validation.valid
      ? `配置路径：${payload.validation.path}\n校验结果：通过`
      : `配置路径：${payload.validation.path}\n校验结果：失败\n${payload.validation.error || ''}`.trim(),
    sourceKind: 'diagnostic'
  });

  if (!payload.recentLogs.output.trim()) {
    return logsList;
  }

  payload.recentLogs.output
    .split('\n')
    .map((line) => line.trimEnd())
    .filter(Boolean)
    .forEach((line, index) => {
      logsList.push({
        id: `diagnostics-log-${index + 1}`,
        level: detectLevel(line),
        module: detectModule(line),
        time: extractTimestamp(line, fallbackTime),
        summary: normalizeSummary(line),
        content: line,
        sourceKind: 'raw'
      });
    });

  return logsList;
}

function openDetail(row: DisplayLog) {
  selectedLog.value = row;
  drawerVisible.value = true;
}

async function copyLog() {
  if (!selectedLog.value) return;
  await navigator.clipboard.writeText(selectedLog.value.content);
  ElMessage.success('日志内容已复制');
}

async function loadLogs() {
  isLoading.value = true;
  try {
    const payload = await fetchOpenClawDiagnostics();
    logs.value = buildDisplayLogs(payload);
    currentPage.value = 1;

    if (payload.recentLogs.available) {
      statusTone.value = payload.validation.valid ? 'info' : 'warning';
      statusMessage.value = payload.validation.valid
        ? `日志读取成功：已加载 ${rawLogCount.value} 条原始日志，另含 ${diagnosticCount.value} 条诊断记录。`
        : `日志读取成功，但配置校验失败：${payload.validation.error || '请检查 config.yaml'}`
    } else if (payload.recentLogs.error) {
      statusTone.value = 'danger';
      statusMessage.value = `日志读取失败：${payload.recentLogs.error}`;
    } else {
      statusTone.value = payload.validation.valid ? 'warning' : 'danger';
      statusMessage.value = payload.validation.valid
        ? '当前未读取到原始日志输出。'
        : `配置校验失败，且当前未读取到原始日志：${payload.validation.error || '请检查 config.yaml'}`
    }
  } catch (error) {
    logs.value = [];
    statusTone.value = 'danger';
    statusMessage.value = error instanceof Error ? error.message : '本地日志读取失败';
    ElMessage.error(statusMessage.value);
  } finally {
    isLoading.value = false;
  }
}

function exportLogs() {
  if (!filteredLogs.value.length) {
    ElMessage.warning('当前没有可导出的日志');
    return;
  }

  const content = filteredLogs.value
    .map(
      (item) =>
        `[${item.time}] [${item.sourceKind === 'diagnostic' ? '诊断记录' : '原始日志'}] [${item.level}] [${item.module}] ${item.content}`
    )
    .join('\n');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `hermes-logs-${Date.now()}.log`;
  link.click();
  URL.revokeObjectURL(url);
  ElMessage.success('日志已导出');
}

onMounted(() => {
  void loadLogs();
});

watch([keyword, sourceFilter, levelFilter, moduleFilter, pageSize], () => {
  currentPage.value = 1;
});

watch(filteredLogs, (value) => {
  const maxPage = Math.max(1, Math.ceil(value.length / pageSize.value));
  if (currentPage.value > maxPage) {
    currentPage.value = maxPage;
  }
});
</script>

<style scoped>
.logs-status-strip {
  margin-bottom: 14px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel-alt) 88%, transparent);
  color: var(--muted);
  font-size: 13px;
}

.logs-status-strip.is-warning {
  border-color: rgba(215, 154, 84, 0.28);
  background: rgba(215, 154, 84, 0.08);
  color: var(--title);
}

.logs-status-strip.is-danger {
  border-color: rgba(208, 90, 100, 0.28);
  background: rgba(208, 90, 100, 0.08);
  color: var(--title);
}

.logs-pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-top: 16px;
  flex-wrap: wrap;
}

.logs-pagination-summary {
  color: var(--muted);
  font-size: 13px;
}
</style>
