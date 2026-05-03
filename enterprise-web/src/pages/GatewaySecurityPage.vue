<template>
  <PageHeader title="安全配置">
    <ConfigActionBar :items="headerActionItems" />
  </PageHeader>

  <MirrorStatusPanel
    :sources="mirrorSources"
    :platform-updated-at="platformUpdatedAt"
    :mirror-updated-at="openClawUpdatedAt"
    :consistency-label="consistencyLabel"
    :consistency-tag-type="consistencyTagType"
    :consistency-note="consistencyNote"
  />

  <div class="metrics-grid">
    <MetricCard label="Gateway 端口" :value="String(form.port)" trend="gateway.port" tone="blue" />
    <MetricCard label="认证模式" :value="authModeLabel(form.authMode)" trend="gateway.auth.mode" tone="green" />
    <MetricCard label="工具 Profile" :value="form.toolProfile" trend="tools.profile" tone="violet" />
    <MetricCard label="CORS 白名单" :value="String(form.corsAllowedOrigins.length)" trend="app.cors.allowed-origins" tone="orange" />
  </div>

  <div class="two-column">
    <div class="panel light">
      <div class="card-title">Gateway 入口</div>
      <div class="list-stack gateway-security-stack">
        <div class="soft-card light">
          <div class="status-name">控制台地址</div>
          <div class="status-detail gateway-security-detail">{{ consoleAddress }}</div>
        </div>
        <div class="soft-card light">
          <div class="status-name">认证模式</div>
          <div class="status-detail gateway-security-detail">{{ authModeLabel(runtimeMirror.authMode) }}</div>
        </div>
        <div class="soft-card light">
          <div class="status-name">开放范围</div>
          <div class="status-detail gateway-security-detail">{{ accessStrategyDescription }}</div>
        </div>
      </div>
    </div>

    <div class="panel light">
      <div class="card-title">安全基线</div>
      <div class="list-stack gateway-security-stack">
        <div class="soft-card light">
          <div class="status-name">工具权限</div>
          <div class="status-detail gateway-security-detail">当前默认使用 {{ form.toolProfile }} Profile。</div>
        </div>
        <div class="soft-card light">
          <div class="status-name">Sandbox 策略</div>
          <div class="status-detail gateway-security-detail">{{ sandboxDescription }}</div>
        </div>
        <div class="soft-card light">
          <div class="status-name">CORS 白名单</div>
          <div class="status-detail gateway-security-detail">{{ corsSummary }}</div>
        </div>
      </div>
    </div>
  </div>

  <div class="panel light gateway-security-form-panel">
    <el-form label-position="top" class="gateway-form-grid">
      <el-form-item label="Gateway 端口">
        <el-input-number v-model="form.port" :min="1" :max="65535" controls-position="right" />
      </el-form-item>
      <el-form-item label="控制台访问策略">
        <el-select v-model="form.accessStrategy">
          <el-option label="本机优先" value="local-first" />
          <el-option label="企业网络可达" value="lan" />
        </el-select>
      </el-form-item>
      <el-form-item label="认证模式">
        <el-select v-model="form.authMode">
          <el-option label="Gateway Token" value="token" />
          <el-option label="未开启认证" value="none" />
        </el-select>
      </el-form-item>
      <el-form-item label="默认工具 Profile">
        <el-select v-model="form.toolProfile">
          <el-option label="full" value="full" />
          <el-option label="coding" value="coding" />
          <el-option label="messaging" value="messaging" />
          <el-option label="minimal" value="minimal" />
        </el-select>
      </el-form-item>
      <el-form-item label="默认 Sandbox">
        <el-select v-model="form.sandboxMode">
          <el-option label="off" value="off" />
          <el-option label="non-main" value="non-main" />
          <el-option label="all" value="all" />
        </el-select>
      </el-form-item>
      <el-form-item label="CORS 白名单" class="gateway-form-full-width">
        <el-input
          v-model="corsAllowedOriginsText"
          type="textarea"
          :rows="4"
          placeholder="每行一个来源，例如：http://127.0.0.1:4173"
        />
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import ConfigActionBar, { type ConfigActionItem } from '../components/ConfigActionBar.vue';
import MetricCard from '../components/MetricCard.vue';
import MirrorStatusPanel from '../components/MirrorStatusPanel.vue';
import PageHeader from '../components/PageHeader.vue';
import {
  buildConfigPreviewHtml,
  fetchPlatformSecurity,
  fetchPlatformSecurityRuntime,
  importPlatformSecurityToRuntime,
  type PlatformSecurityRecord,
  restorePlatformSecurityRuntimeBackup,
  runConfiguredLocalAction,
  savePlatformSecurity,
  syncPlatformSecurityFromRuntime
} from '../services/openclawLocalApi';

const LAST_SECURITY_RUNTIME_BACKUP_KEY = 'nt-platform-security-last-runtime-backup';
const platformUpdatedAt = ref('未同步');
const openClawUpdatedAt = ref('未读取');
const runtimeMirror = ref<PlatformSecurityRecord>({
  port: 18789,
  accessStrategy: 'local-first',
  toolProfile: 'full',
  sandboxMode: 'off',
  authMode: 'token',
  corsAllowedOrigins: []
});
const platformRaw = ref('');
const runtimeRaw = ref('');
const lastRuntimeBackupPath = ref('');
const form = reactive<PlatformSecurityRecord>({
  port: 18789,
  accessStrategy: 'local-first',
  toolProfile: 'full',
  sandboxMode: 'off',
  authMode: 'token',
  corsAllowedOrigins: []
});
const corsAllowedOriginsText = ref('');

const mirrorSources = [
  '平台配置：<span class="mono">~/.hermes/enterprise/platform-security.json</span>',
  '运行配置：<span class="mono">config.yaml</span> + <span class="mono">backend/src/main/resources/application.yml</span>',
  '校验：平台配置与运行配置字段逐项比对，并执行 <span class="mono">hermes config validate --json</span>'
];

const headerActionItems = computed<ConfigActionItem[]>(() => [
  { key: 'save', label: '保存', onClick: savePlatformConfig },
  { key: 'sync', label: '同步', onClick: syncRuntimeToPlatform },
  { key: 'import', label: '导入', onClick: importPlatformToRuntime },
  { key: 'restore', label: '恢复', onClick: restoreRuntimeConfig },
  { key: 'restart', label: '重启', onClick: restartGateway },
  { key: 'validate', label: '校验', onClick: validateConfigConsistency },
  { key: 'view', label: '查看', onClick: viewConfigFile }
]);

const draftSecurity = computed<PlatformSecurityRecord>(() => ({
  port: Number(form.port || 18789),
  accessStrategy: form.accessStrategy === 'lan' ? 'lan' : 'local-first',
  toolProfile: form.toolProfile || 'full',
  sandboxMode: form.sandboxMode === 'non-main' || form.sandboxMode === 'all' ? form.sandboxMode : 'off',
  authMode: form.authMode === 'none' ? 'none' : 'token',
  corsAllowedOrigins: parseCorsAllowedOriginsText(corsAllowedOriginsText.value)
}));

const consoleAddress = computed(() => `http://127.0.0.1:${form.port}`);
const consistencyMatched = computed(() => buildSecuritySignature(draftSecurity.value) === buildSecuritySignature(runtimeMirror.value));
const consistencyLabel = computed(() => (consistencyMatched.value ? '一致' : '待同步'));
const consistencyTagType = computed(() => (consistencyMatched.value ? 'success' : 'warning'));
const consistencyNote = computed(() =>
  consistencyMatched.value ? '平台安全配置与运行配置一致' : '平台安全配置与运行配置存在差异'
);
const accessStrategyDescription = computed(() =>
  form.accessStrategy === 'lan' ? 'Gateway 监听企业网络访问，请按需限制来源。' : 'Gateway 仅本机优先访问。'
);
const sandboxDescription = computed(() => {
  if (form.sandboxMode === 'off') {
    return '当前未配置全局 Sandbox，子 Agent 继续按各自配置运行。';
  }
  return `当前全局 Sandbox 模式为 ${form.sandboxMode}。`;
});
const corsSummary = computed(() =>
  draftSecurity.value.corsAllowedOrigins.length ? draftSecurity.value.corsAllowedOrigins.join('、') : '当前未配置允许来源'
);

function accessStrategyLabel(value: string) {
  return value === 'lan' ? '企业网络可达' : '本机优先';
}

function authModeLabel(value: string) {
  if (value === 'none') {
    return '未开启认证';
  }
  return 'Gateway Token';
}

function parseCorsAllowedOriginsText(value: string) {
  return Array.from(
    new Set(
      value
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );
}

function applySecurityToForm(security: PlatformSecurityRecord) {
  form.port = Number(security.port || 18789);
  form.accessStrategy = security.accessStrategy === 'lan' ? 'lan' : 'local-first';
  form.toolProfile = security.toolProfile || 'full';
  form.sandboxMode =
    security.sandboxMode === 'non-main' || security.sandboxMode === 'all' ? security.sandboxMode : 'off';
  form.authMode = security.authMode === 'none' ? 'none' : 'token';
  form.corsAllowedOrigins = [...security.corsAllowedOrigins];
  corsAllowedOriginsText.value = form.corsAllowedOrigins.join('\n');
}

function buildFormSecurity(): PlatformSecurityRecord {
  const corsAllowedOrigins = parseCorsAllowedOriginsText(corsAllowedOriginsText.value);
  form.corsAllowedOrigins = corsAllowedOrigins;
  return {
    port: Number(form.port || 18789),
    accessStrategy: form.accessStrategy === 'lan' ? 'lan' : 'local-first',
    toolProfile: form.toolProfile || 'full',
    sandboxMode: form.sandboxMode === 'non-main' || form.sandboxMode === 'all' ? form.sandboxMode : 'off',
    authMode: form.authMode === 'none' ? 'none' : 'token',
    corsAllowedOrigins
  };
}

function buildSecuritySignature(source: PlatformSecurityRecord) {
  return JSON.stringify({
    port: Number(source.port || 18789),
    accessStrategy: source.accessStrategy || 'local-first',
    toolProfile: source.toolProfile || 'full',
    sandboxMode: source.sandboxMode || 'off',
    authMode: source.authMode || 'token',
    corsAllowedOrigins: [...(source.corsAllowedOrigins ?? [])].sort()
  });
}

async function loadPlatformConfig(showMessage = false) {
  const payload = await fetchPlatformSecurity();
  applySecurityToForm(payload.security);
  platformUpdatedAt.value = payload.updatedAt || '未同步';
  platformRaw.value = payload.raw;
  if (showMessage) {
    ElMessage.success('已加载平台安全配置');
  }
}

async function loadRuntimeConfig(showMessage = false) {
  const payload = await fetchPlatformSecurityRuntime();
  runtimeMirror.value = { ...payload.security };
  openClawUpdatedAt.value = payload.updatedAt || '未读取';
  runtimeRaw.value = payload.raw;
  if (showMessage) {
    ElMessage.success('已读取运行安全配置');
  }
}

async function savePlatformConfig() {
  const result = await savePlatformSecurity({
    security: buildFormSecurity()
  });
  platformUpdatedAt.value = result.updatedAt || platformUpdatedAt.value;
  await loadPlatformConfig();
  ElMessage.success(result.message);
}

async function syncRuntimeToPlatform() {
  const result = await syncPlatformSecurityFromRuntime();
  platformUpdatedAt.value = result.updatedAt || platformUpdatedAt.value;
  await Promise.all([loadPlatformConfig(), loadRuntimeConfig()]);
  ElMessage.success(result.message);
}

async function importPlatformToRuntime() {
  const result = await importPlatformSecurityToRuntime();
  lastRuntimeBackupPath.value = result.backupPath || '';
  if (lastRuntimeBackupPath.value) {
    localStorage.setItem(LAST_SECURITY_RUNTIME_BACKUP_KEY, lastRuntimeBackupPath.value);
  }
  await Promise.all([loadPlatformConfig(), loadRuntimeConfig()]);
  ElMessage.success(result.message);
}

async function restoreRuntimeConfig() {
  const backupPath = lastRuntimeBackupPath.value || localStorage.getItem(LAST_SECURITY_RUNTIME_BACKUP_KEY) || '';
  if (!backupPath) {
    ElMessage.warning('当前没有可恢复的运行配置备份');
    return;
  }
  const result = await restorePlatformSecurityRuntimeBackup({ backupPath });
  lastRuntimeBackupPath.value = result.backupPath || backupPath;
  localStorage.setItem(LAST_SECURITY_RUNTIME_BACKUP_KEY, lastRuntimeBackupPath.value);
  await Promise.all([loadPlatformConfig(), loadRuntimeConfig()]);
  ElMessage.success(result.message);
}

async function restartGateway() {
  const result = await runConfiguredLocalAction({ id: 'gateway_restart' });
  const summary = [result.stdout, result.stderr].filter(Boolean).join('\n').split('\n')[0] || 'Hermes Gateway 已执行重启命令';
  if (result.ok) {
    ElMessage.success(summary);
    return;
  }
  ElMessage.error(summary || 'Hermes Gateway 重启失败');
}

async function validateConfigConsistency() {
  await loadRuntimeConfig();
  if (buildSecuritySignature(draftSecurity.value) === buildSecuritySignature(runtimeMirror.value)) {
    ElMessage.success('平台安全配置与运行配置一致，无需再次同步或导入');
    return;
  }
  ElMessage.warning('检测到平台安全配置与运行配置存在差异，建议先同步查看，再决定是否导入');
}

async function viewConfigFile() {
  await Promise.all([loadPlatformConfig(), loadRuntimeConfig()]);
  await ElMessageBox.alert(
    `${buildConfigPreviewHtml('平台安全配置', {
      path: '~/.hermes/enterprise/platform-security.json',
      updatedAt: platformUpdatedAt.value,
      raw: platformRaw.value
    })}<div style="height:12px"></div>${buildConfigPreviewHtml('运行安全配置', {
      path: '~/.hermes/config.yaml + backend/src/main/resources/application.yml',
      updatedAt: openClawUpdatedAt.value,
      raw: runtimeRaw.value
    })}`,
    '查看配置',
    {
    dangerouslyUseHTMLString: true,
    confirmButtonText: '关闭'
    }
  );
}

onMounted(() => {
  lastRuntimeBackupPath.value = localStorage.getItem(LAST_SECURITY_RUNTIME_BACKUP_KEY) || '';
  void Promise.all([loadPlatformConfig(), loadRuntimeConfig()]);
});
</script>

<style scoped>
.gateway-security-stack {
  margin-top: 16px;
}

.gateway-security-detail {
  margin-top: 8px;
}

.gateway-security-form-panel {
  margin-top: 18px;
}

.gateway-form-full-width {
  grid-column: 1 / -1;
}
</style>
