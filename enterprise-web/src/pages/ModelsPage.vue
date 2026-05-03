<template>
  <PageHeader title="模型配置">
    <ConfigActionBar :items="headerActionItems" />
    <PageHeaderPrimaryActions :items="headerPrimaryItems" />
  </PageHeader>

  <MirrorStatusPanel
    :sources="mirrorSources"
    :platform-updated-at="platformUpdatedAt"
    :mirror-updated-at="openClawUpdatedAt"
    :consistency-label="consistencyLabel"
    :consistency-tag-type="consistencyTagType"
    :consistency-note="consistencyNote"
  />

  <div class="list-stack">
    <div v-for="item in state.modelServices" :key="item.id" class="panel light model-service-card">
      <RecordCardShell
        wrapper-class="model-service-layout"
        main-class="model-service-main"
        actions-class="model-service-actions"
      >
          <BadgeRow :items="buildModelBadges(item)" row-class="model-service-badges" />

          <div class="model-service-title-line">
            <span class="card-title">{{ item.name }}</span>
            <span class="model-service-divider">/</span>
            <span class="model-service-pid">{{ item.pid }}</span>
          </div>

          <InlineInfoRow
            :items="buildModelInfoItems(item)"
            row-class="model-service-info-line"
            item-class="model-service-info-item"
            label-class="model-service-info-label"
            value-class="model-service-info-value"
          />

          <div class="chip-row model-chip-row">
            <span v-for="model in item.models" :key="model" class="model-chip">{{ model }}</span>
          </div>
        <template #actions>
          <el-button class="model-action-button model-action-edit" @click="openEditDialog(item)">
            <el-icon><Edit /></el-icon>
            编辑
          </el-button>
          <el-button class="model-action-button model-action-delete" @click="remove(item.id)">
            <el-icon><Delete /></el-icon>
            删除
          </el-button>
        </template>
      </RecordCardShell>
    </div>
  </div>

  <el-dialog
    v-model="dialogVisible"
    :title="editingId ? '编辑模型服务' : '添加模型服务'"
    width="820px"
  >
    <el-form class="assistant-api-form model-config-dialog-form">
      <div class="assistant-api-row">
        <el-form-item label="模型服务" class="assistant-api-item assistant-api-inline-item">
          <el-select v-model="form.serviceKey" placeholder="请选择模型服务" @change="handleServiceChange">
            <el-option
              v-for="option in serviceOptions"
              :key="option.key"
              :label="option.label"
              :value="option.key"
            />
          </el-select>
        </el-form-item>
        <el-form-item
          v-if="isCustomService"
          label="接口类型"
          class="assistant-api-item assistant-api-inline-item"
        >
          <el-select v-model="form.apiType">
            <el-option
              v-for="option in modelApiTypeOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
      </div>

      <div class="assistant-api-row">
        <el-form-item label="连接信息 API Base URL" class="assistant-api-item assistant-api-inline-item">
          <el-input v-model="form.endpoint" placeholder="请输入连接地址" />
        </el-form-item>
      </div>

      <div class="assistant-api-row assistant-api-row-fetch">
        <el-form-item label="API KEY" class="assistant-api-item assistant-api-inline-item">
          <div class="model-config-key-stack">
            <div v-if="editingId && editingService?.hasKey" class="model-dialog-checkbox-row">
              <el-checkbox v-model="form.keepStoredKey">保留已保存密钥</el-checkbox>
            </div>
            <el-input
              v-model="form.apiKey"
              type="password"
              show-password
              :disabled="Boolean(editingId && editingService?.hasKey && form.keepStoredKey)"
              :placeholder="
                editingId && editingService?.hasKey && form.keepStoredKey
                  ? '已保存，如需更换请先取消勾选'
                  : '请输入 API Key'
              "
            />
          </div>
        </el-form-item>
        <div class="assistant-api-action-slot">
          <el-button
            class="channel-outline-button compact"
            :loading="isFetchingModels"
            @click="fetchModelList"
          >
            获取模型清单
          </el-button>
        </div>
      </div>

      <div class="assistant-api-row assistant-api-row-models">
        <el-form-item label="模型清单" class="assistant-api-item assistant-api-inline-item">
          <el-select
            class="assistant-model-select"
            v-model="form.models"
            multiple
            collapse-tags
            collapse-tags-tooltip
            placeholder="请选择模型"
            @change="handleModelsChange"
          >
            <el-option
              v-for="model in availableModels"
              :key="model"
              :label="model"
              :value="model"
            />
          </el-select>
        </el-form-item>
        <div class="assistant-api-action-slot">
          <el-button class="channel-outline-button compact" :loading="isTesting" @click="testService">
            模型服务测试
          </el-button>
        </div>
      </div>

      <div class="assistant-api-row">
        <div class="assistant-selected-models-block assistant-api-inline-item">
          <div class="assistant-selected-models-label">已选模型</div>
          <div class="assistant-selected-models-card">
            <div v-if="form.models.length" class="assistant-selected-models">
              <div
                v-for="model in form.models"
                :key="model"
                class="assistant-selected-model"
                :class="selectedModelStateClass()"
              >
                <span>{{ model }}</span>
                <button
                  type="button"
                  class="assistant-selected-model-remove"
                  @click="removeModel(model)"
                >
                  ×
                </button>
              </div>
            </div>
            <div v-else class="assistant-selected-empty">尚未选择模型</div>
          </div>
        </div>
      </div>

      <div class="model-test-status" :class="`is-${testStatus}`">
        <span class="model-test-status-label">测试结果：</span>
        <span>{{ testMessage }}</span>
      </div>
    </el-form>

    <template #footer>
      <div class="model-dialog-footer-actions dialog-footer-right">
        <el-button class="model-dialog-cancel" @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :disabled="!canSave" @click="save">保存</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { Delete, Edit, Plus } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import BadgeRow from '../components/BadgeRow.vue';
import ConfigActionBar, { type ConfigActionItem } from '../components/ConfigActionBar.vue';
import InlineInfoRow from '../components/InlineInfoRow.vue';
import MirrorStatusPanel from '../components/MirrorStatusPanel.vue';
import PageHeader from '../components/PageHeader.vue';
import PageHeaderPrimaryActions, {
  type PageHeaderPrimaryActionItem
} from '../components/PageHeaderPrimaryActions.vue';
import RecordCardShell from '../components/RecordCardShell.vue';
import {
  defaultModelProviderOptions,
  getDefaultModelProviderOption,
  getDefaultModelProviderOptionByRecord,
  modelApiTypeOptions
} from '../config/modelProviders';
import type { ModelService } from '../mock/data';
import { usePrototypeStore } from '../mock/store';
import {
  buildConfigPreviewHtml,
  deletePlatformModel,
  fetchPlatformModels,
  fetchRemoteModelCatalog,
  fetchOpenClawConfig,
  importPlatformModelsToOpenClaw,
  mapOpenClawModelsToPlatform,
  runConfiguredLocalAction,
  restorePlatformModelsOpenClawBackup,
  savePlatformModel,
  syncPlatformModelsFromOpenClaw,
  testRemoteModelService
} from '../services/openclawLocalApi';

const { state } = usePrototypeStore();
const MODEL_SECRET_CACHE_KEY = 'nt-openclaw-model-secret-cache';
const serviceOptions = defaultModelProviderOptions;

const dialogVisible = ref(false);
const editingId = ref('');
const editingService = ref<ModelService | null>(null);
const isFetchingModels = ref(false);
const isTesting = ref(false);
const testStatus = ref<'idle' | 'success' | 'error'>('idle');
const testMessage = ref('请先测试模型服务');
const lastTestSignature = ref('');
const platformUpdatedAt = ref('');
const openClawUpdatedAt = ref('');
const lastImportBackupPath = ref('');
const openClawMirror = ref<ModelService[]>([]);
const fetchedModels = ref<string[]>([...serviceOptions[0].models]);
const mirrorSources = [
  '平台配置：企业平台模型服务表',
  'Hermes 镜像：<span class="mono">models.list</span> / provider endpoints',
  '测试校验：平台发起模型连通性测试'
];
const headerPrimaryItems: PageHeaderPrimaryActionItem[] = [
  { key: 'create-model', label: '添加模型服务', icon: Plus, onClick: openCreateDialog }
];
const headerActionItems = computed<ConfigActionItem[]>(() => [
  { key: 'sync', label: '同步', onClick: syncOpenClawConfig },
  { key: 'import', label: '导入', onClick: importOpenClawConfig },
  {
    key: 'restore-import-backup',
    label: '恢复',
    onClick: restoreLastImportBackup,
    disabled: !lastImportBackupPath.value
  },
  { key: 'restart', label: '重启', onClick: restartGateway },
  { key: 'validate', label: '校验', onClick: validateConfigConsistency },
  { key: 'view', label: '查看', onClick: viewConfigFile }
]);

const form = reactive({
  serviceKey: serviceOptions[0].key,
  apiType: serviceOptions[0].apiType ?? 'openai',
  endpoint: serviceOptions[0].endpoint,
  models: [...serviceOptions[0].models.slice(0, 2)],
  apiKey: '',
  keepStoredKey: true
});

const availableModels = computed(() => fetchedModels.value);
const isCustomService = computed(() => form.serviceKey === 'custom-template');
const canSave = computed(
  () => testStatus.value === 'success' && lastTestSignature.value === createFormSignature()
);
const consistencyMatched = computed(
  () => buildModelSignature(state.modelServices) === buildModelSignature(openClawMirror.value)
);
const consistencyLabel = computed(() => (consistencyMatched.value ? '一致' : '待同步'));
const consistencyTagType = computed(() => (consistencyMatched.value ? 'success' : 'warning'));
const consistencyNote = computed(() =>
  consistencyMatched.value ? '平台模型配置与 Hermes 镜像一致' : '平台模型配置与 Hermes 镜像存在差异'
);

function buildModelSignature(source: ModelService[]) {
  return JSON.stringify(
    source
      .map((item) => ({
        pid: item.pid,
        endpoint: item.endpoint,
        apiType: item.apiType || 'openai',
        models: [...item.models].sort()
      }))
      .sort((a, b) => a.pid.localeCompare(b.pid))
  );
}

function cloneModelServices(source: ModelService[]) {
  return source.map((item) => ({
    ...item,
    models: [...item.models],
    availableModels: [...item.availableModels]
  }));
}

function applyPlatformModels(items: ModelService[]) {
  state.modelServices = cloneModelServices(items);
}

function getServiceOption(key: string) {
  return getDefaultModelProviderOption(key);
}

function getServiceOptionByRecord(item: ModelService) {
  return getDefaultModelProviderOptionByRecord(item.pid, item.name);
}

function resetForm() {
  const option = serviceOptions[0];
  form.serviceKey = option.key;
  form.apiType = option.apiType ?? 'openai';
  form.endpoint = option.endpoint;
  form.models = [...option.models.slice(0, 2)];
  form.apiKey = '';
  form.keepStoredKey = true;
  fetchedModels.value = [...option.models];
  editingId.value = '';
  editingService.value = null;
  resetTestState();
}

function readSecretCache() {
  if (typeof window === 'undefined') {
    return {} as Record<string, string>;
  }
  try {
    const raw = window.localStorage.getItem(MODEL_SECRET_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeSecretCache(next: Record<string, string>) {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(MODEL_SECRET_CACHE_KEY, JSON.stringify(next));
}

function handleServiceChange(key: string) {
  const option = getServiceOption(key);
  form.apiType = option.apiType ?? 'openai';
  form.endpoint = option.endpoint;
  form.models = [];
  fetchedModels.value = [...option.models];
  resetTestState('服务已切换，请重新获取模型清单并测试模型服务');
}

function createFormSignature() {
  return JSON.stringify({
    serviceKey: form.serviceKey,
    apiType: form.apiType,
    endpoint: form.endpoint.trim(),
    models: [...form.models].sort(),
    apiKey: form.apiKey.trim(),
    keepStoredKey: form.keepStoredKey,
    hasStoredKey: Boolean(editingService.value?.hasKey)
  });
}

function resolveApiKeyForRequest() {
  const inputKey = form.apiKey.trim();
  if (inputKey) {
    return inputKey;
  }
  if (editingId.value && editingService.value?.hasKey && form.keepStoredKey) {
    return readSecretCache()[editingId.value] || '';
  }
  return '';
}

function resetTestState(message = '请先测试模型服务') {
  testStatus.value = 'idle';
  testMessage.value = message;
  lastTestSignature.value = '';
}

function removeModel(model: string) {
  form.models = form.models.filter((item) => item !== model);
  resetTestState('模型已更新，请重新测试模型服务');
}

function selectedModelStateClass() {
  if (testStatus.value === 'success') {
    return 'is-success';
  }
  if (testStatus.value === 'error') {
    return 'is-error';
  }
  return '';
}

function handleModelsChange() {
  resetTestState('模型已更新，请重新测试模型服务');
}

async function fetchModelList() {
  if (!form.endpoint.trim()) {
    ElMessage.warning('请先填写连接地址后再获取模型清单');
    return;
  }
  const apiKey = resolveApiKeyForRequest();
  if (!apiKey) {
    ElMessage.warning('请先填写 API Key 后再获取模型清单');
    return;
  }

  isFetchingModels.value = true;
  resetTestState('正在获取模型清单...');
  try {
    const data = await fetchRemoteModelCatalog({
      endpoint: form.endpoint.trim(),
      apiType: form.apiType,
      apiKey
    });
    fetchedModels.value = [...data.models];
    form.models = form.models.filter((item) => data.models.includes(item));
    if (!form.models.length && data.models.length) {
      form.models = [data.models[0]];
    }
    resetTestState(`已获取 ${data.models.length} 个模型，请继续测试模型服务`);
    ElMessage.success(`模型清单已更新，共 ${data.models.length} 个模型`);
  } catch (error) {
    testStatus.value = 'error';
    testMessage.value = error instanceof Error ? error.message : '获取模型清单失败';
    lastTestSignature.value = '';
    ElMessage.error(testMessage.value);
  } finally {
    isFetchingModels.value = false;
  }
}

function openCreateDialog() {
  resetForm();
  dialogVisible.value = true;
}

function openEditDialog(item: ModelService) {
  const option = getServiceOptionByRecord(item);
  editingId.value = item.id;
  editingService.value = item;
  form.serviceKey = option.key;
  form.apiType = item.apiType || option.apiType || 'openai';
  form.endpoint = item.endpoint;
  form.models = [...item.models];
  fetchedModels.value = item.availableModels.length ? [...item.availableModels] : [...item.models];
  form.apiKey = '';
  form.keepStoredKey = item.hasKey;
  dialogVisible.value = true;
  resetTestState('请先测试模型服务');
}

function authStatusText(item: ModelService) {
  if (!item.enabled) {
    return '已停用';
  }
  if (item.authStatus === 'ready') {
    return '已准备好';
  }
  if (item.authStatus === 'error') {
    return '认证异常';
  }
  return '待配置';
}

function authBadgeClass(item: ModelService) {
  if (!item.enabled) {
    return 'muted';
  }
  if (item.authStatus === 'ready') {
    return 'success';
  }
  if (item.authStatus === 'error') {
    return 'danger';
  }
  return 'warning';
}

function buildModelBadges(item: ModelService) {
  return [
    { key: 'provider', label: item.provider, tone: 'accent' },
    { key: 'models', label: `${item.models.length} 个模型`, tone: 'violet' },
    {
      key: 'api-key',
      label: item.hasKey ? '已配置密钥' : '未配置密钥',
      tone: item.hasKey ? 'success' : 'muted'
    }
  ];
}

function buildModelInfoItems(item: ModelService) {
  return [
    { key: 'endpoint', label: '连接地址', value: item.endpoint },
    {
      key: 'auth-status',
      label: '认证状态',
      value: authStatusText(item),
      tone: authBadgeClass(item)
    },
    { key: 'updated-at', label: '最近更新', value: item.updatedAt }
  ];
}

async function remove(id: string) {
  try {
    await ElMessageBox.confirm('确认删除该模型服务吗？删除后平台模型配置会立即更新。', '删除确认', {
      type: 'warning'
    });
  } catch {
    return;
  }

  const result = await deletePlatformModel({ id });
  const nextCache = readSecretCache();
  delete nextCache[id];
  writeSecretCache(nextCache);
  applyPlatformModels(result.items);
  platformUpdatedAt.value = result.updatedAt || '';
  ElMessage.success(result.message || '模型服务已删除');
}

async function loadPlatformModels() {
  const payload = await fetchPlatformModels();
  applyPlatformModels(payload.items);
  platformUpdatedAt.value = payload.updatedAt || '';
  return payload;
}

async function refreshOpenClawMirror() {
  const payload = await fetchOpenClawConfig();
  const imported = mapOpenClawModelsToPlatform(payload);
  openClawMirror.value = cloneModelServices(imported);
  openClawUpdatedAt.value = payload.updatedAt || '';
  return imported;
}

async function syncOpenClawConfig() {
  const result = await syncPlatformModelsFromOpenClaw();
  applyPlatformModels(result.items);
  platformUpdatedAt.value = result.updatedAt || '';
  await refreshOpenClawMirror();
  ElMessage.success(result.message || '已从 Hermes 同步平台模型配置');
}

async function importOpenClawConfig() {
  const result = await importPlatformModelsToOpenClaw();
  lastImportBackupPath.value = result.backupPath || '';
  await refreshOpenClawMirror();
  openClawUpdatedAt.value = result.updatedAt || openClawUpdatedAt.value;
  ElMessage.success(`${result.message}，并已把平台模型配置导入 Hermes`);
}

async function restoreLastImportBackup() {
  if (!lastImportBackupPath.value) {
    ElMessage.warning('当前没有可恢复的导入前备份');
    return;
  }
  const result = await restorePlatformModelsOpenClawBackup({
    backupPath: lastImportBackupPath.value
  });
  await refreshOpenClawMirror();
  openClawUpdatedAt.value = result.updatedAt || openClawUpdatedAt.value;
  ElMessage.success(result.message || '已恢复上次导入前的 Hermes 配置');
}

async function validateConfigConsistency() {
  const imported = await refreshOpenClawMirror();

  if (buildModelSignature(state.modelServices) === buildModelSignature(imported)) {
    ElMessage.success('平台模型配置与 Hermes 配置一致，无需再次同步或导入');
    return;
  }
  ElMessage.warning('检测到平台模型配置与 Hermes 配置存在差异，建议先同步查看，再决定是否导入');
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

async function viewConfigFile() {
  const [platformPayload, openClawPayload] = await Promise.all([
    fetchPlatformModels(),
    fetchOpenClawConfig()
  ]);
  const previewHtml = `
    ${buildConfigPreviewHtml('平台模型配置文件', platformPayload)}
    <div style="height: 16px"></div>
    ${buildConfigPreviewHtml('Hermes 配置文件', openClawPayload)}
  `;
  await ElMessageBox.alert(previewHtml, '查看配置', {
    dangerouslyUseHTMLString: true,
    confirmButtonText: '关闭'
  });
}

async function testService() {
  if (!form.endpoint.trim()) {
    ElMessage.warning('请填写连接地址后再测试');
    return;
  }
  if (!form.models.length) {
    ElMessage.warning('请至少添加一个模型后再测试');
    return;
  }

  isTesting.value = true;
  try {
    const apiKey = resolveApiKeyForRequest();
    if (!apiKey) {
      throw new Error('请填写 API Key 后再测试');
    }
    const data = await testRemoteModelService({
      endpoint: form.endpoint.trim(),
      apiType: form.apiType,
      models: [...form.models],
      apiKey
    });
    testStatus.value = 'success';
    testMessage.value = data.message || '测试通过';
    lastTestSignature.value = createFormSignature();
    ElMessage.success(data.message || '模型服务测试通过');
  } catch (error) {
    testStatus.value = 'error';
    testMessage.value = error instanceof Error ? error.message : '测试失败，请稍后重试';
    lastTestSignature.value = '';
    ElMessage.error(testMessage.value);
  } finally {
    isTesting.value = false;
  }
}

async function save() {
  const option = getServiceOption(form.serviceKey);
  if (!form.endpoint.trim()) {
    ElMessage.warning('请填写连接地址');
    return;
  }
  if (!form.models.length) {
    ElMessage.warning('请至少添加一个模型');
    return;
  }
  if (!canSave.value) {
    ElMessage.warning('请先测试模型服务，测试通过后再保存');
    return;
  }

  const hasKey = editingId.value
    ? form.keepStoredKey
      ? Boolean(editingService.value?.hasKey)
      : Boolean(form.apiKey.trim())
    : Boolean(form.apiKey.trim());
  const nextId = editingId.value || `model-${Date.now().toString(36)}`;

  const enabled = editingService.value?.enabled ?? true;
  const authStatus = !enabled ? 'pending' : hasKey ? 'ready' : 'pending';

  const draft: ModelService & { apiKey?: string } = {
    id: nextId,
    provider: option.provider,
    name: option.label,
    pid: option.pid,
    apiType: form.apiType as ModelService['apiType'],
    endpoint: form.endpoint.trim(),
    models: [...form.models],
    availableModels: Array.from(new Set([...fetchedModels.value, ...option.models, ...form.models])),
    enabled,
    hasKey,
    authStatus,
    updatedAt: new Date().toLocaleString('zh-CN', { hour12: false })
  };

  if (form.apiKey.trim()) {
    draft.apiKey = form.apiKey.trim();
  }

  const result = await savePlatformModel({
    service: draft,
    keepStoredKey: form.keepStoredKey
  });

  const nextCache = readSecretCache();
  if (form.apiKey.trim()) {
    nextCache[nextId] = form.apiKey.trim();
  }
  if (editingId.value && form.keepStoredKey && !form.apiKey.trim() && nextCache[editingId.value]) {
    nextCache[nextId] = nextCache[editingId.value];
  }
  if (!result.item?.hasKey) {
    delete nextCache[nextId];
  }
  writeSecretCache(nextCache);

  applyPlatformModels(result.items);
  platformUpdatedAt.value = result.updatedAt || '';
  dialogVisible.value = false;
  ElMessage.success(result.message || (editingId.value ? '模型服务已保存' : '模型服务已添加'));
  resetForm();
}

watch(
  () => [
    dialogVisible.value,
    form.serviceKey,
    form.apiType,
    form.endpoint,
    form.models.join('|'),
    form.apiKey,
    form.keepStoredKey,
    editingService.value?.hasKey ?? false
  ],
  (current, previous) => {
    if (!dialogVisible.value) {
      return;
    }
    if (!previous) {
      return;
    }
    if (current.slice(1).join('||') !== previous.slice(1).join('||')) {
      resetTestState();
    }
  }
);

onMounted(() => {
  applyPlatformModels([]);
  openClawMirror.value = [];
  Promise.allSettled([loadPlatformModels(), refreshOpenClawMirror()]).then((results) => {
    const [platformResult, mirrorResult] = results;
    if (platformResult.status === 'rejected') {
      ElMessage.warning('读取平台模型配置失败，当前不展示占位模型数据');
    }
    if (mirrorResult.status === 'rejected') {
      ElMessage.warning('读取 Hermes 模型镜像失败，请稍后重试');
    }
  });
});
</script>
