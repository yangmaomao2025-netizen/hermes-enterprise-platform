<template>
  <PageHeader title="Agent管理">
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

  <div class="metrics-grid">
    <MetricCard
      label="已配置 Agent"
      :value="String(state.agents.length)"
      trend="agents.list[]"
      tone="green"
    />
    <MetricCard
      label="默认 Agent"
      :value="defaultAgent?.id || '-'"
      trend="agents.list[].default"
      tone="blue"
    />
    <MetricCard
      label="ACP Runtime"
      :value="String(acpAgentCount)"
      trend="agents.list[].runtime"
      tone="violet"
    />
    <MetricCard
      label="独立 Workspace"
      :value="String(workspaceCount)"
      trend="agents.list[].workspace"
      tone="orange"
    />
  </div>

  <div class="panel light">
    <div class="agent-maintenance-strip mono">
      主配置：~/.hermes/config.yaml · 关键节点：agents.list[] / bindings[] · 工作区文件：AGENTS.md /
      SOUL.md / TOOLS.md / IDENTITY.md
    </div>
  </div>

  <div class="list-stack">
    <div v-for="item in state.agents" :key="item.id" class="panel light">
      <RecordCardShell
        wrapper-class="row-between agent-admin-row"
        main-class="agent-admin-main"
        actions-class="card-actions"
      >
          <div class="agent-card-headline">
            <div class="card-title">{{ item.name }}</div>
            <div class="agent-inline-id">Agent ID：{{ item.id }}</div>
            <el-tag v-if="item.isDefault" type="primary">默认</el-tag>
            <el-tag :type="item.runtimeType === 'acp' ? 'warning' : 'success'">
              {{ item.runtimeType === 'acp' ? 'ACP' : 'Embedded' }}
            </el-tag>
            <el-tag :type="heartbeatTagType(item.id)">
              {{ heartbeatStatusText(item.id) }}
            </el-tag>
            <el-tag effect="plain">{{ toolProfileLabel(item.toolProfile) }}</el-tag>
          </div>

          <InlineInfoRow
            :items="buildAgentPrimaryInfoItems(item)"
            row-class="model-service-info-line agent-info-primary-line"
            item-class="model-service-info-item"
            label-class="model-service-info-label"
            value-class="model-service-info-value"
          />

          <InlineInfoRow
            :items="buildAgentSecondaryInfoItems(item)"
            row-class="model-service-info-line"
            item-class="model-service-info-item"
            label-class="model-service-info-label"
            value-class="model-service-info-value"
          />

          <div class="agent-heartbeat-panel" :class="`is-${heartbeatTagType(item.id)}`">
            <div class="agent-heartbeat-head">
              <span class="agent-heartbeat-title">心跳详情</span>
              <span class="agent-heartbeat-status">{{ heartbeatStatusText(item.id) }}</span>
            </div>
            <div class="agent-heartbeat-meta">
              <span>{{ heartbeatSourceSummary(item.id) }}</span>
              <span>{{ heartbeatDetailSummary(item.id) }}</span>
            </div>
          </div>
        <template #actions>
          <el-button class="channel-outline-button compact" @click="openEditDialog(item)">编辑</el-button>
          <el-button class="channel-outline-button compact agent-action-delete" @click="removeAgentItem(item)">
            删除
          </el-button>
        </template>
      </RecordCardShell>
    </div>
  </div>

  <el-dialog v-model="dialogVisible" :title="dialogTitle" width="920px" class="agent-config-dialog">
    <el-form label-position="top" class="agent-dialog-form">
      <div class="agent-dialog-card">
        <div class="agent-dialog-card-head">
          <div>
            <div class="channel-dialog-section-title">基础配置</div>
            <div class="agent-dialog-hint">
              除 `Agent ID` 外，其他字段留空时默认继承 `main` 的当前配置。
            </div>
          </div>
          <div class="agent-dialog-toggle-row">
            <span class="agent-dialog-toggle-label">设为默认 Agent</span>
            <el-switch v-model="form.isDefault" inline-prompt active-text="默认" inactive-text="普通" />
          </div>
        </div>

        <div class="agent-basic-grid">
          <el-form-item label="Agent ID">
            <template #label>
              <span>Agent ID <span class="agent-required-mark">*</span></span>
            </template>
            <el-input
              v-model="form.id"
              :disabled="dialogMode === 'edit'"
              placeholder="如 support-bot"
            />
          </el-form-item>
          <el-form-item label="显示名称">
            <el-input v-model="form.name" :placeholder="inheritedText(mainAgent?.name || 'main')" />
          </el-form-item>
        </div>

        <div class="agent-basic-stack">
          <el-form-item label="Workspace">
            <el-input
              v-model="form.workspace"
              :placeholder="inheritedText(mainAgent?.workspace || '~/.hermes/workspace')"
            />
          </el-form-item>
          <el-form-item label="Agent Dir">
            <el-input
              v-model="form.agentDir"
              :placeholder="inheritedText(mainAgent?.agentDir || '~/.hermes/agents/main/agent')"
            />
          </el-form-item>
        </div>

        <div v-if="dialogMode === 'edit'" class="subtle agent-edit-note">
          Agent ID 在 Hermes 中是稳定引用键，改名通常需要同步调整 bindings、hooks、cron。
        </div>
      </div>

      <div class="agent-dialog-advanced">
        <div class="agent-dialog-advanced-title">高级配置</div>
        <el-collapse v-model="activePanels" class="agent-config-collapse">
        <el-collapse-item title="模型与技能" name="models">
          <div class="agent-collapse-body">
              <div class="agent-dialog-grid">
                <el-form-item label="Primary Model">
                  <el-input
                    v-model="form.modelPrimary"
                    :placeholder="inheritedText(mainAgent?.modelPrimary || 'provider/model')"
                  />
                </el-form-item>
                <el-form-item label="Fallbacks">
                  <el-input
                    v-model="form.modelFallbacks"
                    :placeholder="inheritedList(mainAgent?.modelFallbacks || [])"
                  />
                </el-form-item>
                <el-form-item label="Skills">
                  <el-input
                    v-model="form.skills"
                    :placeholder="inheritedList(mainAgent?.skills || [])"
                  />
                </el-form-item>
                <el-form-item label="Subagent Model">
                  <el-input
                    v-model="form.subagentModel"
                    :placeholder="inheritedText(mainAgent?.subagentModel || '跟随 main')"
                  />
                </el-form-item>
              </div>
              <div class="channel-form-grid single">
                <el-form-item label="模型参数 params">
                  <el-input
                    v-model="form.params"
                    type="textarea"
                    :rows="4"
                    :placeholder="paramsPlaceholder"
                  />
                </el-form-item>
              </div>
              <div class="agent-dialog-grid compact-top">
                <div class="agent-inline-switch-card">
                  <div class="status-name">Memory Search</div>
                  <div class="status-detail agent-inline-switch-desc">保持与工作区记忆索引联动</div>
                  <div class="agent-inline-switch-control">
                    <el-switch
                      v-model="form.memorySearchEnabled"
                      inline-prompt
                      active-text="开启"
                      inactive-text="关闭"
                    />
                  </div>
                </div>
                <el-form-item label="Memory Sources">
                  <el-input
                    v-model="form.memorySearchSources"
                    :placeholder="inheritedList(mainAgent?.memorySearchSources || ['memory'])"
                  />
                </el-form-item>
              </div>
          </div>
        </el-collapse-item>

        <el-collapse-item title="身份与群聊" name="identity">
          <div class="agent-collapse-body">
              <div class="agent-dialog-grid">
                <el-form-item label="Identity Name">
                  <el-input
                    v-model="form.identityName"
                    :placeholder="inheritedText(mainAgent?.identityName || 'main')"
                  />
                </el-form-item>
                <el-form-item label="Theme">
                  <el-input
                    v-model="form.identityTheme"
                    :placeholder="inheritedText(mainAgent?.identityTheme || '企业平台值守')"
                  />
                </el-form-item>
                <el-form-item label="Emoji">
                  <el-input
                    v-model="form.identityEmoji"
                    :placeholder="inheritedText(mainAgent?.identityEmoji || '🧭')"
                  />
                </el-form-item>
                <el-form-item label="Avatar">
                  <el-input
                    v-model="form.identityAvatar"
                    :placeholder="inheritedText(mainAgent?.identityAvatar || 'avatars/main.png')"
                  />
                </el-form-item>
              </div>
              <div class="channel-form-grid single">
                <el-form-item label="Mention Patterns">
                  <el-input
                    v-model="form.groupMentionPatterns"
                    :placeholder="inheritedList(mainAgent?.groupMentionPatterns || ['@openclaw'])"
                  />
                </el-form-item>
              </div>
          </div>
        </el-collapse-item>

        <el-collapse-item title="运行与权限" name="runtime">
          <div class="agent-collapse-body">
              <div class="agent-dialog-grid">
                <el-form-item label="Runtime">
                  <el-select v-model="form.runtimeType">
                    <el-option label="Embedded" value="embedded" />
                    <el-option label="ACP" value="acp" />
                  </el-select>
                </el-form-item>
                <el-form-item label="Tool Profile">
                  <el-select v-model="form.toolProfile">
                    <el-option label="Minimal" value="minimal" />
                    <el-option label="Coding" value="coding" />
                    <el-option label="Messaging" value="messaging" />
                    <el-option label="Full" value="full" />
                  </el-select>
                </el-form-item>
                <el-form-item label="Sandbox Mode">
                  <el-select v-model="form.sandboxMode">
                    <el-option label="off" value="off" />
                    <el-option label="non-main" value="non-main" />
                    <el-option label="all" value="all" />
                  </el-select>
                </el-form-item>
                <el-form-item label="Sandbox Scope">
                  <el-select v-model="form.sandboxScope">
                    <el-option label="session" value="session" />
                    <el-option label="agent" value="agent" />
                    <el-option label="shared" value="shared" />
                  </el-select>
                </el-form-item>
                <el-form-item label="Workspace Access">
                  <el-select v-model="form.sandboxWorkspaceAccess">
                    <el-option label="none" value="none" />
                    <el-option label="ro" value="ro" />
                    <el-option label="rw" value="rw" />
                  </el-select>
                </el-form-item>
                <el-form-item label="Allow Agents">
                  <el-input
                    v-model="form.subagentAllowAgents"
                    :placeholder="inheritedList(mainAgent?.subagentAllowAgents || ['support-bot'])"
                  />
                </el-form-item>
              </div>

              <div v-if="form.runtimeType === 'acp'" class="agent-dialog-grid compact-top">
                <el-form-item label="ACP Agent">
                  <el-input
                    v-model="form.runtimeAcpAgent"
                    :placeholder="inheritedText(mainAgent?.runtimeAcpAgent || 'codex')"
                  />
                </el-form-item>
                <el-form-item label="ACP Backend">
                  <el-input
                    v-model="form.runtimeAcpBackend"
                    :placeholder="inheritedText(mainAgent?.runtimeAcpBackend || 'acpx')"
                  />
                </el-form-item>
                <el-form-item label="ACP Mode">
                  <el-select v-model="form.runtimeAcpMode">
                    <el-option label="persistent" value="persistent" />
                    <el-option label="oneshot" value="oneshot" />
                  </el-select>
                </el-form-item>
                <el-form-item label="ACP CWD">
                  <el-input
                    v-model="form.runtimeAcpCwd"
                    :placeholder="inheritedText(mainAgent?.runtimeAcpCwd || '/workspace/main')"
                  />
                </el-form-item>
              </div>

              <div class="agent-basic-stack compact-top">
                <el-form-item label="Tools Allow">
                  <el-input
                    v-model="form.toolAllow"
                    :placeholder="inheritedList(mainAgent?.toolAllow || ['browser'])"
                  />
                </el-form-item>
                <el-form-item label="Tools Deny">
                  <el-input
                    v-model="form.toolDeny"
                    :placeholder="inheritedList(mainAgent?.toolDeny || ['canvas'])"
                  />
                </el-form-item>
              </div>
              <div class="agent-inline-switch-card compact-top">
                <div class="status-name">Elevated 模式</div>
                <div class="status-detail agent-inline-switch-desc">控制高权限命令是否默认可用</div>
                <div class="agent-inline-switch-control">
                <el-switch
                  v-model="form.toolsElevatedEnabled"
                  inline-prompt
                  active-text="Elevated"
                  inactive-text="限制"
                />
              </div>
              </div>
          </div>
        </el-collapse-item>
        </el-collapse>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="saveAgent">保存</el-button>
    </template>
  </el-dialog>

  <el-drawer v-model="guideVisible" title="Agent 维护项" size="560px">
    <div class="list-stack">
      <div class="soft-card">
        <div class="status-name">主配置入口</div>
        <div class="status-detail mono agent-guide-detail">~/.hermes/config.yaml</div>
        <div class="status-detail agent-guide-detail">
          新建、编辑、删除子 Agent 的核心操作，都是维护 `agents.list[]`。
        </div>
      </div>

      <div class="soft-card">
        <div class="status-name">页面建议直接维护的参数</div>
        <div class="agent-guide-list agent-guide-list-top">
          <span>id</span>
          <span>default</span>
          <span>name</span>
          <span>workspace</span>
          <span>agentDir</span>
          <span>model</span>
          <span>skills</span>
          <span>identity</span>
          <span>groupChat.mentionPatterns</span>
          <span>runtime</span>
          <span>subagents.allowAgents</span>
          <span>sandbox</span>
          <span>tools.profile / allow / deny</span>
          <span>memorySearch</span>
          <span>params</span>
        </div>
      </div>

      <div class="soft-card">
        <div class="status-name">删除或改名时要同步核查</div>
        <div class="agent-guide-list agent-guide-list-top">
          <span>bindings[].agentId</span>
          <span>hooks.mappings[].agentId</span>
          <span>cron.agentId</span>
          <span>topic / route agentId</span>
        </div>
      </div>

      <div class="soft-card">
        <div class="status-name">关联文件</div>
        <div class="status-detail mono agent-guide-detail">
          &lt;workspace&gt;/AGENTS.md · SOUL.md · TOOLS.md · IDENTITY.md
        </div>
        <div class="status-detail mono agent-guide-detail is-compact">
          &lt;agentDir&gt;/auth-profiles.json · models.json
        </div>
        <div class="status-detail mono agent-guide-detail is-compact">
          ~/.hermes/agents/&lt;agentId&gt;/sessions/
        </div>
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import ConfigActionBar, { type ConfigActionItem } from '../components/ConfigActionBar.vue';
import InlineInfoRow from '../components/InlineInfoRow.vue';
import MetricCard from '../components/MetricCard.vue';
import MirrorStatusPanel from '../components/MirrorStatusPanel.vue';
import PageHeader from '../components/PageHeader.vue';
import PageHeaderPrimaryActions, {
  type PageHeaderPrimaryActionItem
} from '../components/PageHeaderPrimaryActions.vue';
import RecordCardShell from '../components/RecordCardShell.vue';
import type { AgentItem } from '../mock/data';
import { usePrototypeStore } from '../mock/store';
import {
  buildAgentsPreviewHtml,
  fetchOpenClawAgents,
  fetchPlatformAgents,
  importPlatformAgentsToOpenClaw,
  mapOpenClawAgentsToPlatform,
  restorePlatformAgentsOpenClawBackup,
  runConfiguredLocalAction,
  savePlatformAgent,
  fetchPlatformScheduler,
  deletePlatformAgent,
  syncPlatformAgentsFromOpenClaw,
  type PlatformHeartbeatState
} from '../services/openclawLocalApi';

type AgentFormState = {
  id: string;
  name: string;
  isDefault: boolean;
  workspace: string;
  agentDir: string;
  modelPrimary: string;
  modelFallbacks: string;
  skills: string;
  identityName: string;
  identityTheme: string;
  identityEmoji: string;
  identityAvatar: string;
  groupMentionPatterns: string;
  runtimeType: AgentItem['runtimeType'];
  runtimeAcpAgent: string;
  runtimeAcpBackend: string;
  runtimeAcpMode: AgentItem['runtimeAcpMode'];
  runtimeAcpCwd: string;
  subagentAllowAgents: string;
  subagentModel: string;
  sandboxMode: AgentItem['sandboxMode'];
  sandboxScope: AgentItem['sandboxScope'];
  sandboxWorkspaceAccess: AgentItem['sandboxWorkspaceAccess'];
  toolProfile: AgentItem['toolProfile'];
  toolAllow: string;
  toolDeny: string;
  toolsElevatedEnabled: boolean;
  memorySearchEnabled: boolean;
  memorySearchSources: string;
  params: string;
};

const { state, uid } = usePrototypeStore();

const guideVisible = ref(false);
const dialogVisible = ref(false);
const dialogMode = ref<'create' | 'edit'>('create');
const editingAgentId = ref('');
const activePanels = ref<string[]>([]);
const mirrorSources = [
  '平台配置：企业平台 Agent 管理表',
  'Hermes 镜像：<span class="mono">agents.list</span> / <span class="mono">bindings[]</span>',
  '工作区文件：<span class="mono">AGENTS.md</span> / <span class="mono">SOUL.md</span> / <span class="mono">TOOLS.md</span>'
];
const headerPrimaryItems: PageHeaderPrimaryActionItem[] = [
  { key: 'create-agent', label: '新建Agent', onClick: openCreateDialog }
];
const platformUpdatedAt = ref('');
const openClawUpdatedAt = ref('');
const lastImportBackupPath = ref('');
const openClawMirror = ref<AgentItem[]>([]);
const heartbeatStates = ref<PlatformHeartbeatState[]>([]);
const headerActionItems = computed<ConfigActionItem[]>(() => [
  { key: 'sync', label: '同步', onClick: syncOpenClawAgentConfig },
  { key: 'import', label: '导入', onClick: importOpenClawAgentConfig },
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

const form = reactive<AgentFormState>(createEmptyForm());

const mainAgent = computed(
  () => state.agents.find((item) => item.id === 'main') ?? state.agents.find((item) => item.isDefault) ?? state.agents[0]
);
const defaultAgent = computed(() => state.agents.find((item) => item.isDefault) ?? state.agents[0]);
const acpAgentCount = computed(() => state.agents.filter((item) => item.runtimeType === 'acp').length);
const workspaceCount = computed(() => new Set(state.agents.map((item) => item.workspace || 'default')).size);
const dialogTitle = computed(() => (dialogMode.value === 'edit' ? '编辑Agent' : '新建Agent'));
const paramsPlaceholder = computed(() =>
  inheritedText(mainAgent.value?.params || '{"temperature":0.4}')
);
const consistencyMatched = computed(
  () => buildAgentSignature(state.agents) === buildAgentSignature(openClawMirror.value)
);
const consistencyLabel = computed(() => (consistencyMatched.value ? '一致' : '待同步'));
const consistencyTagType = computed(() => (consistencyMatched.value ? 'success' : 'warning'));
const consistencyNote = computed(() =>
  consistencyMatched.value ? '平台智能体配置与 Hermes 镜像一致' : '平台智能体配置与 Hermes 镜像存在差异'
);

function createEmptyForm(): AgentFormState {
  return {
    id: '',
    name: '',
    isDefault: false,
    workspace: '',
    agentDir: '',
    modelPrimary: '',
    modelFallbacks: '',
    skills: '',
    identityName: '',
    identityTheme: '',
    identityEmoji: '',
    identityAvatar: '',
    groupMentionPatterns: '',
    runtimeType: 'embedded',
    runtimeAcpAgent: '',
    runtimeAcpBackend: '',
    runtimeAcpMode: 'persistent',
    runtimeAcpCwd: '',
    subagentAllowAgents: '',
    subagentModel: '',
    sandboxMode: 'off',
    sandboxScope: 'agent',
    sandboxWorkspaceAccess: 'rw',
    toolProfile: 'coding',
    toolAllow: '',
    toolDeny: '',
    toolsElevatedEnabled: true,
    memorySearchEnabled: true,
    memorySearchSources: 'memory',
    params: ''
  };
}

function buildAgentSignature(source: AgentItem[]) {
  return JSON.stringify(
    source
      .map((item) => ({
        id: item.id,
        name: item.name,
        isDefault: item.isDefault,
        workspace: item.workspace,
        agentDir: item.agentDir,
        modelPrimary: item.modelPrimary,
        modelFallbacks: [...item.modelFallbacks].sort(),
        identityName: item.identityName,
        identityTheme: item.identityTheme,
        identityEmoji: item.identityEmoji,
        identityAvatar: item.identityAvatar,
        groupMentionPatterns: [...item.groupMentionPatterns].sort(),
        runtimeType: item.runtimeType,
        runtimeAcpAgent: item.runtimeAcpAgent,
        runtimeAcpBackend: item.runtimeAcpBackend,
        runtimeAcpMode: item.runtimeAcpMode,
        runtimeAcpCwd: item.runtimeAcpCwd,
        subagentAllowAgents: [...item.subagentAllowAgents].sort(),
        subagentModel: item.subagentModel,
        sandboxMode: item.sandboxMode,
        sandboxScope: item.sandboxScope,
        sandboxWorkspaceAccess: item.sandboxWorkspaceAccess,
        toolProfile: item.toolProfile,
        toolAllow: [...item.toolAllow].sort(),
        toolDeny: [...item.toolDeny].sort(),
        toolsElevatedEnabled: item.toolsElevatedEnabled,
        params: item.params
      }))
      .sort((a, b) => a.id.localeCompare(b.id))
  );
}

function cloneAgents(source: AgentItem[]) {
  return source.map((item) => ({
    ...item,
    modelFallbacks: [...item.modelFallbacks],
    skills: [...item.skills],
    groupMentionPatterns: [...item.groupMentionPatterns],
    subagentAllowAgents: [...item.subagentAllowAgents],
    toolAllow: [...item.toolAllow],
    toolDeny: [...item.toolDeny],
    memorySearchSources: [...item.memorySearchSources]
  }));
}

function applyPlatformAgents(items: AgentItem[]) {
  state.agents = cloneAgents(items);
}

function applyForm(next: AgentFormState) {
  Object.assign(form, next);
}

function normalizeList(value: string) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function withTextFallback(value: string, fallback: string) {
  return value.trim() || fallback;
}

function withListFallback(value: string, fallback: string[]) {
  const normalized = normalizeList(value);
  return normalized.length ? normalized : fallback;
}

function inheritedText(value: string) {
  return `留空继承 main：${value}`;
}

function inheritedList(values: string[]) {
  return values.length ? `留空继承 main：${values.join(', ')}` : '留空继承 main';
}

function toFormState(item: AgentItem): AgentFormState {
  return {
    id: item.id,
    name: item.name,
    isDefault: item.isDefault,
    workspace: item.workspace,
    agentDir: item.agentDir,
    modelPrimary: item.modelPrimary,
    modelFallbacks: item.modelFallbacks.join(', '),
    skills: item.skills.join(', '),
    identityName: item.identityName,
    identityTheme: item.identityTheme,
    identityEmoji: item.identityEmoji,
    identityAvatar: item.identityAvatar,
    groupMentionPatterns: item.groupMentionPatterns.join(', '),
    runtimeType: item.runtimeType,
    runtimeAcpAgent: item.runtimeAcpAgent,
    runtimeAcpBackend: item.runtimeAcpBackend,
    runtimeAcpMode: item.runtimeAcpMode,
    runtimeAcpCwd: item.runtimeAcpCwd,
    subagentAllowAgents: item.subagentAllowAgents.join(', '),
    subagentModel: item.subagentModel,
    sandboxMode: item.sandboxMode,
    sandboxScope: item.sandboxScope,
    sandboxWorkspaceAccess: item.sandboxWorkspaceAccess,
    toolProfile: item.toolProfile,
    toolAllow: item.toolAllow.join(', '),
    toolDeny: item.toolDeny.join(', '),
    toolsElevatedEnabled: item.toolsElevatedEnabled,
    memorySearchEnabled: item.memorySearchEnabled,
    memorySearchSources: item.memorySearchSources.join(', '),
    params: item.params
  };
}

function openCreateDialog() {
  dialogMode.value = 'create';
  editingAgentId.value = '';
  activePanels.value = [];
  applyForm(createEmptyForm());
  const mainDefaults = mainAgent.value;
  if (mainDefaults) {
    form.runtimeType = mainDefaults.runtimeType;
    form.runtimeAcpMode = mainDefaults.runtimeAcpMode;
    form.sandboxMode = mainDefaults.sandboxMode;
    form.sandboxScope = mainDefaults.sandboxScope;
    form.sandboxWorkspaceAccess = mainDefaults.sandboxWorkspaceAccess;
    form.toolProfile = mainDefaults.toolProfile;
    form.toolsElevatedEnabled = mainDefaults.toolsElevatedEnabled;
    form.memorySearchEnabled = mainDefaults.memorySearchEnabled;
  }
  form.id = `agent-${uid('sub').slice(-4)}`;
  dialogVisible.value = true;
}

function openEditDialog(item: AgentItem) {
  dialogMode.value = 'edit';
  editingAgentId.value = item.id;
  activePanels.value = [];
  applyForm(toFormState(item));
  dialogVisible.value = true;
}

async function syncOpenClawAgentConfig() {
  const result = await syncPlatformAgentsFromOpenClaw();
  applyPlatformAgents(result.items);
  platformUpdatedAt.value = result.updatedAt || '';
  await refreshOpenClawMirror();
  ElMessage.success(result.message || '已从 Hermes 同步平台 Agent 配置');
}

async function importOpenClawAgentConfig() {
  const result = await importPlatformAgentsToOpenClaw();
  lastImportBackupPath.value = result.backupPath || '';
  await refreshOpenClawMirror();
  openClawUpdatedAt.value = result.updatedAt || openClawUpdatedAt.value;
  ElMessage.success(`${result.message}，并已把平台 Agent 配置导入 Hermes`);
}

async function restoreLastImportBackup() {
  if (!lastImportBackupPath.value) {
    ElMessage.warning('当前没有可恢复的导入前备份');
    return;
  }
  const result = await restorePlatformAgentsOpenClawBackup({
    backupPath: lastImportBackupPath.value
  });
  await refreshOpenClawMirror();
  openClawUpdatedAt.value = result.updatedAt || openClawUpdatedAt.value;
  ElMessage.success(result.message || '已恢复上次导入前的 Hermes Agent 配置');
}

async function validateConfigConsistency() {
  const imported = await refreshOpenClawMirror();

  if (buildAgentSignature(state.agents) === buildAgentSignature(imported)) {
    ElMessage.success('平台 Agent 配置与 Hermes 本地 Agent 镜像一致，无需再次同步或导入');
    return;
  }
  ElMessage.warning('检测到平台 Agent 配置与 Hermes 本地 Agent 镜像存在差异，建议先同步查看，再决定是否导入');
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
  const payload = await fetchOpenClawAgents();
  await ElMessageBox.alert(buildAgentsPreviewHtml(payload), '查看配置', {
    dangerouslyUseHTMLString: true,
    confirmButtonText: '关闭'
  });
}

function saveAgent() {
  const agentId = form.id.trim();
  if (!agentId) {
    ElMessage.warning('请先填写 Agent ID。');
    return;
  }
  const duplicate = state.agents.find(
    (item) => item.id === agentId && item.id !== editingAgentId.value
  );
  if (duplicate) {
    ElMessage.warning('Agent ID 已存在，请使用新的 ID。');
    return;
  }

  const paramsValue = form.params.trim();
  if (paramsValue) {
    try {
      const parsed = JSON.parse(paramsValue);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        ElMessage.warning('params 需要填写为 JSON 对象。');
        return;
      }
    } catch {
      ElMessage.warning('params 不是合法的 JSON。');
      return;
    }
  }

  const mainDefaults = mainAgent.value ?? state.agents[0];
  const payload: AgentItem = {
    id: agentId,
    name: form.name.trim() || agentId,
    isDefault: form.isDefault,
    workspace: withTextFallback(form.workspace, mainDefaults?.workspace || ''),
    agentDir: withTextFallback(form.agentDir, mainDefaults?.agentDir || ''),
    modelPrimary: withTextFallback(form.modelPrimary, mainDefaults?.modelPrimary || ''),
    modelFallbacks: withListFallback(form.modelFallbacks, mainDefaults?.modelFallbacks || []),
    skills: withListFallback(form.skills, mainDefaults?.skills || []),
    identityName: withTextFallback(form.identityName, mainDefaults?.identityName || ''),
    identityTheme: withTextFallback(form.identityTheme, mainDefaults?.identityTheme || ''),
    identityEmoji: withTextFallback(form.identityEmoji, mainDefaults?.identityEmoji || ''),
    identityAvatar: withTextFallback(form.identityAvatar, mainDefaults?.identityAvatar || ''),
    groupMentionPatterns: withListFallback(
      form.groupMentionPatterns,
      mainDefaults?.groupMentionPatterns || []
    ),
    runtimeType: form.runtimeType,
    runtimeAcpAgent: withTextFallback(form.runtimeAcpAgent, mainDefaults?.runtimeAcpAgent || ''),
    runtimeAcpBackend: withTextFallback(
      form.runtimeAcpBackend,
      mainDefaults?.runtimeAcpBackend || ''
    ),
    runtimeAcpMode: form.runtimeAcpMode,
    runtimeAcpCwd: withTextFallback(form.runtimeAcpCwd, mainDefaults?.runtimeAcpCwd || ''),
    subagentAllowAgents: withListFallback(
      form.subagentAllowAgents,
      mainDefaults?.subagentAllowAgents || []
    ),
    subagentModel: withTextFallback(form.subagentModel, mainDefaults?.subagentModel || ''),
    sandboxMode: form.sandboxMode,
    sandboxScope: form.sandboxScope,
    sandboxWorkspaceAccess: form.sandboxWorkspaceAccess,
    toolProfile: form.toolProfile,
    toolAllow: withListFallback(form.toolAllow, mainDefaults?.toolAllow || []),
    toolDeny: withListFallback(form.toolDeny, mainDefaults?.toolDeny || []),
    toolsElevatedEnabled: form.toolsElevatedEnabled,
    memorySearchEnabled: form.memorySearchEnabled,
    memorySearchSources: withListFallback(
      form.memorySearchSources,
      mainDefaults?.memorySearchSources || ['memory']
    ) as AgentItem['memorySearchSources'],
    params: paramsValue || mainDefaults?.params || ''
  };

  savePlatformAgent({ agent: payload }).then((result) => {
    applyPlatformAgents(result.items);
    platformUpdatedAt.value = result.updatedAt || '';
    dialogVisible.value = false;
    ElMessage.success(result.message || (dialogMode.value === 'edit' ? 'Agent 已更新。' : 'Agent 已创建。'));
  });
}

async function removeAgentItem(item: AgentItem) {
  try {
    await ElMessageBox.confirm(
      item.isDefault
        ? '当前是默认 Agent，删除后系统会把列表中的下一个 Agent 设为默认。是否继续？'
        : '删除后需要同步核查 bindings、hooks、cron 等引用项。是否继续？',
      `删除 ${item.id}`,
      {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消'
      }
    );
    const result = await deletePlatformAgent({ id: item.id });
    applyPlatformAgents(result.items);
    platformUpdatedAt.value = result.updatedAt || '';
    ElMessage.success(result.message || 'Agent 已删除。');
  } catch {
    // ignore user cancel
  }
}

function skillsSummary(skills: string[]) {
  if (!skills.length) {
    return '未限制';
  }
  if (skills.length === 1 && skills[0] === 'all') {
    return '全部技能';
  }
  return skills.join('、');
}

function modelSummary(item: AgentItem) {
  if (!item.modelPrimary && item.modelFallbacks.length === 0) {
    return '继承默认模型';
  }
  if (item.modelFallbacks.length === 0) {
    return item.modelPrimary || '继承默认模型';
  }
  return `${item.modelPrimary || '继承默认'} + ${item.modelFallbacks.length} 个回退`;
}

function identitySummary(item: AgentItem) {
  const name = item.identityName || item.name || item.id;
  return [name, item.identityEmoji].filter(Boolean).join(' · ');
}

function allowAgentsSummary(item: AgentItem) {
  if (!item.subagentAllowAgents.length) {
    return '同 Agent';
  }
  if (item.subagentAllowAgents.includes('*')) {
    return '允许任意 Agent';
  }
  return item.subagentAllowAgents.join('、');
}

function sandboxSummary(item: AgentItem) {
  return `${item.sandboxMode} / ${item.sandboxScope} / ${item.sandboxWorkspaceAccess}`;
}

function buildAgentPrimaryInfoItems(item: AgentItem) {
  return [
    { key: 'workspace', label: 'Workspace', value: item.workspace || '继承默认工作区' },
    { key: 'model', label: 'Model', value: modelSummary(item) },
    { key: 'skills', label: 'Skills', value: skillsSummary(item.skills) }
  ];
}

function buildAgentSecondaryInfoItems(item: AgentItem) {
  return [
    { key: 'identity', label: 'Identity', value: identitySummary(item) },
    { key: 'allow-agents', label: '子Agent调用', value: allowAgentsSummary(item) },
    { key: 'heartbeat', label: '心跳', value: heartbeatSummary(item.id) },
    { key: 'sandbox', label: 'Sandbox', value: sandboxSummary(item) }
  ];
}

function heartbeatPriority(status: PlatformHeartbeatState['status']) {
  if (status === 'offline') return 4;
  if (status === 'warning') return 3;
  if (status === 'healthy') return 2;
  if (status === 'paused') return 1;
  return 0;
}

function resolveAgentHeartbeat(agentId: string) {
  const matched = heartbeatStates.value.filter((item) => item.agentId === agentId);
  if (!matched.length) {
    return null;
  }
  return matched.sort((left, right) => heartbeatPriority(right.status) - heartbeatPriority(left.status))[0];
}

function heartbeatStatusText(agentId: string) {
  const item = resolveAgentHeartbeat(agentId);
  if (!item) {
    return '未配置心跳';
  }
  if (item.status === 'healthy') return '心跳正常';
  if (item.status === 'warning') return '心跳告警';
  if (item.status === 'offline') return '心跳离线';
  if (item.status === 'paused') return '心跳暂停';
  return '等待首跳';
}

function formatHeartbeatTime(value: string) {
  if (!value) {
    return '尚未回报';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString('zh-CN', { hour12: false });
}

function heartbeatSummary(agentId: string) {
  const item = resolveAgentHeartbeat(agentId);
  if (!item) {
    return '未配置';
  }
  const beatAt = item.lastBeatAt ? `最近 ${formatHeartbeatTime(item.lastBeatAt)}` : '尚未回报';
  return `${heartbeatStatusText(agentId)} · ${beatAt}`;
}

function heartbeatDetailSummary(agentId: string) {
  const item = resolveAgentHeartbeat(agentId);
  if (!item) {
    return '去“配置 -> 定时任务”创建心跳任务后，这里会显示最近一次心跳时间。';
  }
  const timeSummary = item.lastBeatAt ? `最近心跳：${formatHeartbeatTime(item.lastBeatAt)}` : '';
  if (item.status === 'healthy') {
    return timeSummary || item.message || '最近一次心跳成功';
  }
  if (item.message) {
    return timeSummary ? `${timeSummary} · ${item.message}` : item.message;
  }
  return timeSummary || '等待首次心跳回报';
}

function heartbeatSourceSummary(agentId: string) {
  const item = resolveAgentHeartbeat(agentId);
  if (!item) {
    return '来源：未配置心跳任务';
  }
  return item.sourceJobName ? `来源任务：${item.sourceJobName}` : '来源任务：平台心跳';
}

function heartbeatTagType(agentId: string) {
  const status = resolveAgentHeartbeat(agentId)?.status;
  if (status === 'healthy') return 'success';
  if (status === 'warning') return 'warning';
  if (status === 'offline') return 'danger';
  return 'info';
}

function toolProfileLabel(profile: AgentItem['toolProfile']) {
  if (profile === 'minimal') return 'Minimal';
  if (profile === 'messaging') return 'Messaging';
  if (profile === 'full') return 'Full';
  return 'Coding';
}

async function loadPlatformAgents() {
  const payload = await fetchPlatformAgents();
  applyPlatformAgents(payload.items);
  platformUpdatedAt.value = payload.updatedAt || '';
  return payload;
}

async function refreshOpenClawMirror() {
  const payload = await fetchOpenClawAgents();
  const imported = cloneAgents(mapOpenClawAgentsToPlatform(payload));
  openClawMirror.value = cloneAgents(imported);
  openClawUpdatedAt.value = payload.updatedAt || '';
  return imported;
}

async function loadHeartbeatStates() {
  const payload = await fetchPlatformScheduler();
  heartbeatStates.value = payload.heartbeats;
  return payload;
}

onMounted(() => {
  applyPlatformAgents([]);
  openClawMirror.value = [];
  Promise.allSettled([loadPlatformAgents(), refreshOpenClawMirror(), loadHeartbeatStates()]).then((results) => {
    const [platformResult, mirrorResult, heartbeatResult] = results;
    if (platformResult.status === 'rejected') {
      ElMessage.warning('读取平台 Agent 配置失败，当前不展示占位 Agent 数据');
    }
    if (mirrorResult.status === 'rejected') {
      ElMessage.warning('读取 Hermes Agent 镜像失败，请稍后重试');
    }
    if (heartbeatResult.status === 'rejected') {
      ElMessage.warning('读取 Agent 心跳状态失败，当前不展示心跳摘要');
    }
  });
});
</script>

<style scoped>
.agent-heartbeat-panel {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 16px;
  background: rgba(15, 23, 42, 0.04);
}

.agent-heartbeat-panel.is-success {
  background: rgba(34, 197, 94, 0.12);
}

.agent-heartbeat-panel.is-warning {
  background: rgba(245, 158, 11, 0.12);
}

.agent-heartbeat-panel.is-danger {
  background: rgba(239, 68, 68, 0.12);
}

.agent-heartbeat-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.agent-heartbeat-title {
  color: var(--title);
  font-weight: 600;
}

.agent-heartbeat-status {
  color: var(--title);
  font-size: 13px;
}

.agent-heartbeat-meta {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 8px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}
</style>
