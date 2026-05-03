<template>
  <PageHeader title="消息渠道">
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

  <div class="panel light channel-section-panel">
    <div class="row-between channel-section-head">
      <div class="card-title">插件状态</div>
    </div>

    <div class="channel-plugin-grid">
      <ActionTileCard
        v-for="plugin in plugins"
        :key="plugin.key"
        :title="plugin.label"
        wrapper-class="channel-plugin-card"
        main-class="channel-plugin-main"
        head-class="channel-plugin-title"
        title-class="channel-plugin-name"
        meta-class="channel-plugin-meta"
        actions-class="channel-plugin-actions"
      >
        <template #headExtra>
          <BadgeRow :items="buildPluginBadges(plugin)" />
        </template>
        <template #meta>
          接入方式：{{ channelSetupModeLabel(plugin.key) }}；版本：{{ plugin.installed ? plugin.version : '未安装' }}；账号数：{{ groupAccountCount(plugin.key) }}
        </template>
        <template #actions>
          <button type="button" class="channel-plugin-link" @click="openHelp(plugin.helpUrl)">文档</button>
          <el-button class="channel-outline-button compact" @click="triggerPrimaryChannelAction(plugin.key)">
            {{ primaryChannelActionLabel(plugin.key) }}
          </el-button>
        </template>
      </ActionTileCard>
    </div>
  </div>

  <div class="list-stack">
    <div
      v-for="group in channelGroups"
      :key="group.key"
      class="panel light channel-account-group"
      :class="{ 'is-empty-group': group.accounts.length === 0 }"
    >
      <div class="row-between channel-account-group-head">
        <div class="channel-account-group-main">
          <div class="channel-connected-title">
            <span class="channel-connected-name">{{ group.label }}</span>
            <BadgeRow :items="buildChannelGroupBadges(group)" />
          </div>
          <InlineInfoRow :items="buildChannelGroupSummaryItems(group)" row-class="channel-account-group-summary" />
        </div>

        <div class="channel-connected-actions">
          <button type="button" class="channel-doc-link" :class="{ muted: group.accounts.length === 0 }" @click="openHelp(group.helpUrl)">查看文档</button>
          <el-button
            v-if="group.allowMultiAccount || group.accounts.length === 0"
            class="channel-outline-button compact"
            :class="{ 'channel-outline-button-muted': group.accounts.length === 0 }"
            @click="triggerPrimaryChannelAction(group.key)"
          >
            {{ primaryChannelActionLabel(group.key) }}
          </el-button>
          <el-button
            v-else
            class="channel-outline-button compact"
            @click="triggerPrimaryChannelAction(group.key)"
          >
            {{ primaryChannelActionLabel(group.key) }}
          </el-button>
        </div>
      </div>

      <div v-if="group.accounts.length" class="list-stack channel-account-list">
        <div v-for="account in group.accounts" :key="account.id" class="soft-card light channel-account-row">
          <RecordCardShell
            wrapper-class="channel-account-row"
            main-class="channel-account-main"
            actions-class="channel-account-actions"
          >
            <div class="channel-connected-title">
              <span class="status-name">{{ account.name }}</span>
              <BadgeRow :items="buildChannelAccountBadges(account)" />
            </div>

            <InlineInfoRow :items="buildChannelAccountInfoItems(account)" row-class="channel-account-summary" />

            <div class="chip-row channel-agent-chip-row">
              <span
                v-for="binding in account.bindings"
                :key="`${account.id}-${binding.id}`"
                class="channel-agent-chip"
              >
                {{ binding.label }}
              </span>
            </div>
          <template #actions>
            <el-button
              v-if="account.showLoginAction"
              class="channel-outline-button compact"
              @click="loginOrPair(account.id)"
            >
              登录
            </el-button>
            <el-button class="channel-outline-button compact" @click="openEditDialog(account.raw)">
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
            <el-button class="channel-outline-button compact agent-action-delete" @click="remove(account.id)">
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </template>
          </RecordCardShell>
        </div>
      </div>

      <div v-else class="soft-card light channel-account-empty channel-account-empty-muted">
        <span class="subtle">尚未配置账号</span>
        <el-button
          class="channel-outline-button compact channel-outline-button-muted"
          @click="triggerPrimaryChannelAction(group.key)"
        >
          {{ primaryChannelActionLabel(group.key) }}
        </el-button>
      </div>
    </div>
  </div>

  <el-dialog
    v-model="dialogVisible"
    :title="editingId ? '编辑渠道账号' : '添加渠道账号'"
    width="860px"
  >
    <div class="channel-dialog-layout">
      <div class="channel-dialog-section">
        <div class="channel-dialog-form-grid">
          <el-form-item label="渠道类型" class="channel-dialog-item">
            <el-select
              v-model="form.typeKey"
              :disabled="Boolean(editingId)"
              @change="handleTypeChange"
            >
              <el-option
                v-for="option in channelCatalog"
                :key="option.key"
                :label="option.label"
                :value="option.key"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="账号名称" class="channel-dialog-item">
            <el-input v-model="form.name" placeholder="请输入账号名称" />
          </el-form-item>
        </div>

        <div class="channel-dialog-inline-strip">
          <span>登录方式：{{ selectedMeta.formMode === 'qr' ? '扫码接入' : '应用凭据' }}</span>
          <span>回调地址：<span class="mono">{{ selectedMeta.callbackUrl }}</span></span>
          <button type="button" class="channel-doc-link" @click="openHelp(selectedMeta.helpUrl)">查看文档</button>
        </div>
      </div>

      <div class="channel-dialog-section">
        <template v-if="selectedMeta.formMode === 'qr'">
          <div class="channel-qr-card">
            <div class="channel-qr-head">
              <div class="channel-qr-meta">
                <span class="status-name">{{ selectedMeta.label }}</span>
                <span class="model-badge" :class="currentPlugin?.installed ? 'success' : 'muted'">
                  {{ currentPlugin?.installed ? '插件已就绪' : '插件未安装' }}
                </span>
                <span class="model-badge" :class="form.qrReady ? 'warning' : 'muted'">
                  {{ form.qrReady ? '待扫码' : '未生成二维码' }}
                </span>
              </div>

              <div class="channel-qr-actions">
                <el-button
                  class="channel-outline-button compact"
                  :disabled="!currentPlugin?.installed"
                  @click="generateQrCode"
                >
                  生成二维码
                </el-button>
                <el-button
                  class="channel-outline-button compact"
                  :disabled="!currentPlugin?.installed"
                  @click="generateQrCode"
                >
                  重新生成
                </el-button>
              </div>
            </div>

            <div v-if="form.qrReady" class="channel-qr-preview">
              <div class="channel-qr-box">
                <div class="channel-qr-box-head">
                  <span>登录输出</span>
                  <span class="model-badge" :class="qrPreviewStatusClass">{{ qrPreviewStatusLabel }}</span>
                </div>
                <div v-if="qrPreviewCommand" class="channel-qr-command mono">{{ qrPreviewCommand }}</div>
                <pre class="channel-qr-output">{{ qrPreviewOutput || '等待生成登录输出…' }}</pre>
              </div>
              <div class="channel-qr-tip">请按输出提示完成扫码或登录，完成后再保存渠道配置。</div>
            </div>

            <div v-else class="channel-qr-notice">
              <span>{{ currentPlugin?.installed ? '先生成二维码，再完成扫码接入。' : '请先安装插件。' }}</span>
            </div>
          </div>
        </template>

        <template v-else>
          <div class="channel-dialog-form-grid">
            <el-form-item :label="selectedMeta.firstLabel" class="channel-dialog-item">
              <el-input v-model="form.botId" :placeholder="selectedMeta.firstPlaceholder" />
            </el-form-item>

            <el-form-item :label="selectedMeta.secondLabel" class="channel-dialog-item">
              <el-input
                v-model="form.secret"
                :placeholder="selectedMeta.secondPlaceholder"
                show-password
              />
            </el-form-item>
          </div>

          <el-collapse v-if="selectedMeta.key === 'dingtalk'" class="channel-advanced-collapse">
            <el-collapse-item title="高级配置" name="advanced">
              <div class="channel-dialog-form-grid">
                <el-form-item label="Corp ID" class="channel-dialog-item">
                  <el-input v-model="form.corpId" placeholder="可选，预留企业组织标识" />
                </el-form-item>

                <el-form-item label="Agent ID" class="channel-dialog-item">
                  <el-input v-model="form.channelAgentId" placeholder="可选，预留应用 Agent ID" />
                </el-form-item>
              </div>
            </el-collapse-item>
          </el-collapse>
        </template>

        <div class="channel-dialog-form-grid single">
          <el-form-item label="路由规则" class="channel-dialog-item">
            <div class="channel-binding-editor">
              <div
                v-for="(binding, index) in form.bindings"
                :key="binding.id"
                class="channel-binding-row"
              >
                <div class="channel-binding-priority">P{{ index + 1 }}</div>

                <el-select v-model="binding.matchType" class="channel-binding-match-type">
                  <el-option label="默认路由" value="default" />
                  <el-option label="按对端" value="peer" />
                  <el-option label="按群组" value="group" />
                </el-select>

                <el-input
                  v-model="binding.matchValue"
                  class="channel-binding-match-value"
                  :disabled="binding.matchType === 'default'"
                  :placeholder="binding.matchType === 'peer' ? 'peer / user id' : binding.matchType === 'group' ? 'group / room id' : '默认路由无需填写'"
                />

                <el-select v-model="binding.agentId" class="channel-binding-agent" placeholder="请选择 Agent">
                  <el-option
                    v-for="agent in state.agents"
                    :key="agent.id"
                    :label="agent.name"
                    :value="agent.id"
                  />
                </el-select>

                <el-switch
                  v-model="binding.enabled"
                  inline-prompt
                  active-text="开"
                  inactive-text="关"
                />

                <div class="channel-binding-row-actions">
                  <el-button
                    class="channel-icon-button"
                    :disabled="index === 0"
                    @click="moveBinding(index, -1)"
                  >
                    <el-icon><Top /></el-icon>
                  </el-button>
                  <el-button
                    class="channel-icon-button"
                    :disabled="index === form.bindings.length - 1"
                    @click="moveBinding(index, 1)"
                  >
                    <el-icon><Bottom /></el-icon>
                  </el-button>
                  <el-button
                    class="channel-icon-button danger"
                    :disabled="form.bindings.length === 1"
                    @click="removeBinding(index)"
                  >
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </div>
              </div>

              <div class="channel-binding-actions">
                <el-button class="channel-outline-button compact" @click="addBinding">
                  添加规则
                </el-button>
                <span class="subtle">每条规则只指向 1 个 Agent；飞书可多账号，其他渠道为单账号。</span>
              </div>
            </div>
          </el-form-item>
        </div>

        <div class="channel-dialog-inline-checks">
          <el-checkbox v-model="form.isDefault">设为默认账号</el-checkbox>
          <el-checkbox v-model="form.enabled">启用该账号</el-checkbox>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="channel-dialog-footer dialog-footer-right">
        <el-button class="model-dialog-cancel" @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { Bottom, Delete, Edit, Plus, Top } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import ActionTileCard from '../components/ActionTileCard.vue';
import BadgeRow from '../components/BadgeRow.vue';
import ConfigActionBar, { type ConfigActionItem } from '../components/ConfigActionBar.vue';
import InlineInfoRow from '../components/InlineInfoRow.vue';
import MirrorStatusPanel from '../components/MirrorStatusPanel.vue';
import PageHeader from '../components/PageHeader.vue';
import PageHeaderPrimaryActions, {
  type PageHeaderPrimaryActionItem
} from '../components/PageHeaderPrimaryActions.vue';
import RecordCardShell from '../components/RecordCardShell.vue';
import type { ChannelAccountState, ChannelBindingMatchType, ChannelBindingRule, MessageChannel } from '../mock/data';
import { usePrototypeStore } from '../mock/store';
import {
  buildConfigPreviewHtml,
  deletePlatformChannel,
  fetchOpenClawConfig,
  fetchOpenClawPlugins,
  fetchPlatformChannels,
  importPlatformChannelsToOpenClaw,
  mapOpenClawChannelsToPlatform,
  mapOpenClawPlugins,
  runConfiguredLocalAction,
  runOpenClawChannelLogin,
  restorePlatformChannelsOpenClawBackup,
  savePlatformChannel,
  syncPlatformChannelsFromOpenClaw
} from '../services/openclawLocalApi';

type ChannelKey = 'feishu' | 'wechat_work' | 'dingtalk' | 'wechat' | 'qq_bot';

interface ChannelPluginState {
  key: ChannelKey;
  label: string;
  kind: '内置' | '插件';
  installed: boolean;
  version: string;
  helpUrl: string;
}

interface ChannelMeta {
  key: ChannelKey;
  label: string;
  kind: '内置' | '插件';
  installed: boolean;
  version: string;
  helpUrl: string;
  formMode: 'credentials' | 'qr';
  firstLabel: string;
  secondLabel: string;
  firstPlaceholder: string;
  secondPlaceholder: string;
  callbackUrl: string;
}

const mirrorSources = [
  '平台配置：渠道类型 + 渠道账号 + Agent 绑定关系',
  'Hermes 镜像：渠道配置、插件状态与登录配对状态',
  '管理方式：仅飞书支持多账号，其他渠道为单账号绑定 Agent',
  '规则命中：精确匹配优先，默认路由兜底；同层按配置顺序生效'
];
const headerPrimaryItems: PageHeaderPrimaryActionItem[] = [
  {
    key: 'create-feishu-account',
    label: '添加飞书账号',
    icon: Plus,
    onClick: () => openCreateDialog('feishu')
  }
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
  { key: 'view', label: '查看', onClick: viewConfigItems }
]);

const channelCatalog: ChannelMeta[] = [
  {
    key: 'feishu',
    label: '飞书',
    kind: '内置',
    installed: true,
    version: '2026.3.13',
    helpUrl: '/help/channels/feishu.html',
    formMode: 'credentials',
    firstLabel: 'App ID',
    secondLabel: 'App Secret',
    firstPlaceholder: '请输入飞书 App ID',
    secondPlaceholder: '请输入飞书 App Secret',
    callbackUrl: 'https://gateway.ningtang.health/callback/feishu'
  },
  {
    key: 'wechat_work',
    label: '企业微信',
    kind: '插件',
    installed: false,
    version: '未安装',
    helpUrl: '/help/channels/wecom.html',
    formMode: 'credentials',
    firstLabel: 'Corp ID',
    secondLabel: 'Secret',
    firstPlaceholder: '请输入企业微信 Corp ID',
    secondPlaceholder: '请输入企业微信 Secret',
    callbackUrl: 'https://gateway.ningtang.health/callback/wecom'
  },
  {
    key: 'dingtalk',
    label: '钉钉',
    kind: '插件',
    installed: true,
    version: '0.7.5',
    helpUrl: '/help/channels/dingtalk.html',
    formMode: 'credentials',
    firstLabel: 'Client ID',
    secondLabel: 'Client Secret',
    firstPlaceholder: '请输入钉钉 Client ID',
    secondPlaceholder: '请输入钉钉 Client Secret',
    callbackUrl: 'https://gateway.ningtang.health/callback/dingtalk'
  },
  {
    key: 'wechat',
    label: '微信',
    kind: '插件',
    installed: false,
    version: '未安装',
    helpUrl: '/help/channels/wechat.html',
    formMode: 'qr',
    firstLabel: '',
    secondLabel: '',
    firstPlaceholder: '',
    secondPlaceholder: '',
    callbackUrl: '扫码登录后自动建立会话'
  },
  {
    key: 'qq_bot',
    label: 'QQ Bot',
    kind: '插件',
    installed: false,
    version: '未安装',
    helpUrl: '/help/channels/qq-bot.html',
    formMode: 'credentials',
    firstLabel: 'App ID',
    secondLabel: 'App Secret',
    firstPlaceholder: '请输入 QQ Bot App ID',
    secondPlaceholder: '请输入 QQ Bot App Secret',
    callbackUrl: 'https://gateway.ningtang.health/callback/qq'
  }
];

const { state, uid } = usePrototypeStore();

const plugins = ref<ChannelPluginState[]>(
  channelCatalog.map((item) => ({
    key: item.key,
    label: item.label,
    kind: item.kind,
    installed: false,
    version: '未安装',
    helpUrl: item.helpUrl
  }))
);

const dialogVisible = ref(false);
const editingId = ref('');
const platformUpdatedAt = ref('');
const openClawUpdatedAt = ref('');
const lastImportBackupPath = ref('');
const qrPreviewCommand = ref('');
const qrPreviewOutput = ref('');
const qrPreviewStatus = ref<'idle' | 'running' | 'ready' | 'error'>('idle');

const form = reactive({
  typeKey: 'feishu' as ChannelKey,
  name: '',
  botId: '',
  secret: '',
  corpId: '',
  channelAgentId: '',
  isDefault: false,
  qrReady: false,
  bindings: [] as Array<ChannelBindingRule>,
  enabled: true
});

const openClawMirrorChannels = ref<MessageChannel[]>([]);
const openClawMirrorPlugins = ref<ChannelPluginState[]>(clonePlugins(plugins.value));

const selectedMeta = computed(
  () => channelCatalog.find((item) => item.key === form.typeKey) ?? channelCatalog[0]
);

const currentPlugin = computed(
  () => plugins.value.find((item) => item.key === form.typeKey) ?? plugins.value[0]
);

const channelGroups = computed(() =>
  channelCatalog.map((meta) => {
    const plugin = plugins.value.find((item) => item.key === meta.key) ?? plugins.value[0];
    const accounts = state.messageChannels
      .filter((item) => item.type === meta.label)
      .map((item) => {
        const bindings = item.bindings.map((binding) => {
          const agent = state.agents.find((candidate) => candidate.id === binding.agentId);
          return {
            id: binding.id,
            label: `${binding.enabled ? '' : '停用 / '}${bindingMatchLabel(binding.matchType, binding.matchValue)} -> ${agent?.name ?? binding.agentId}`
          };
        });

        const defaultBinding = item.bindings.find((binding) => binding.matchType === 'default' && binding.enabled);
        const defaultAgent = state.agents.find((candidate) => candidate.id === defaultBinding?.agentId);

        return {
          id: item.id,
          name: item.name,
          botId: item.botId,
          status: item.status,
          isDefault: item.isDefault,
          updatedAt: item.updatedAt,
          defaultAgentName: defaultAgent?.name ?? '未设置',
          accountStateLabel: accountStateLabel(item.accountState),
          accountStateClass: accountStateClass(item.accountState),
          bindings,
          showLoginAction: meta.formMode === 'qr' || item.accountState !== 'ready',
          raw: item
        };
      });

    const helpHost = resolveHelpHost(meta.helpUrl);

    return {
      key: meta.key,
      label: meta.label,
      formMode: meta.formMode,
      allowMultiAccount: meta.key === 'feishu',
      installed: plugin.installed,
      helpUrl: meta.helpUrl,
      helpHost,
      accounts,
      bindingCount: accounts.reduce((sum, item) => sum + item.bindings.length, 0),
      defaultAccountName: accounts.find((item) => item.isDefault)?.name ?? '未设置'
    };
  })
);

const consistencyMatched = computed(
  () =>
    buildChannelSignature(state.messageChannels, plugins.value) ===
    buildChannelSignature(openClawMirrorChannels.value, openClawMirrorPlugins.value)
);
const consistencyLabel = computed(() => (consistencyMatched.value ? '一致' : '待同步'));
const consistencyTagType = computed(() => (consistencyMatched.value ? 'success' : 'warning'));
const consistencyNote = computed(() =>
  consistencyMatched.value ? '平台消息渠道配置与 Hermes 镜像一致' : '平台消息渠道配置与 Hermes 镜像存在差异'
);

function buildChannelSignature(
  channels: MessageChannel[],
  pluginState: Array<{ key: string; installed: boolean; version: string }>
) {
  return JSON.stringify({
    channels: channels
      .map((item) => ({
        type: item.typeKey || item.type,
        accountKey: item.accountKey || item.id,
        botId: item.botId,
        corpId: item.corpId || '',
        channelAgentId: item.channelAgentId || '',
        status: item.status,
        isDefault: item.isDefault,
        bindings: item.bindings
          .map((binding) => ({
            agentId: binding.agentId,
            matchType: binding.matchType,
            matchValue: binding.matchValue,
            enabled: binding.enabled
          }))
          .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
      }))
      .sort((a, b) =>
        `${a.type}:${a.accountKey}`.localeCompare(`${b.type}:${b.accountKey}`)
      ),
    plugins: pluginState
      .map((item) => ({
        key: item.key,
        installed: item.installed
      }))
      .sort((a, b) => a.key.localeCompare(b.key))
  });
}

const qrPreviewStatusLabel = computed(() => {
  if (qrPreviewStatus.value === 'running') return '执行中';
  if (qrPreviewStatus.value === 'ready') return '已生成';
  if (qrPreviewStatus.value === 'error') return '失败';
  return '待生成';
});

const qrPreviewStatusClass = computed(() => {
  if (qrPreviewStatus.value === 'running') return 'warning';
  if (qrPreviewStatus.value === 'ready') return 'success';
  if (qrPreviewStatus.value === 'error') return 'danger';
  return 'muted';
});

function mergePluginStatus(
  importedPlugins: Array<{ key: string; installed: boolean; version: string }>,
  inventory: Awaited<ReturnType<typeof fetchOpenClawPlugins>> | null
) {
  return channelCatalog.map((meta) => {
    const current = plugins.value.find((item) => item.key === meta.key);
    const matched = importedPlugins.find((candidate) => candidate.key === meta.key);
    const inventoryMatched = inventory?.items.find((candidate) => candidate.channelIds.includes(meta.key));
    return matched || inventoryMatched || current
      ? {
          key: meta.key,
          label: meta.label,
          kind: meta.kind,
          helpUrl: meta.helpUrl,
          installed: inventoryMatched ? inventoryMatched.enabled : matched?.installed ?? current?.installed ?? false,
          version: inventoryMatched?.version || matched?.version || current?.version || '未安装'
        }
      : {
          key: meta.key,
          label: meta.label,
          kind: meta.kind,
          helpUrl: meta.helpUrl,
          installed: false,
          version: '未安装'
        };
  });
}

function channelPluginPayload() {
  return plugins.value.map((item) => ({
    key: item.key,
    installed: item.installed,
    version: item.version
  }));
}

function resolveHelpHost(url: string) {
  try {
    const resolved = /^https?:\/\//i.test(url)
      ? new URL(url)
      : new URL(url, window.location.origin);
    if (resolved.origin === window.location.origin) {
      return '项目内文档';
    }
    return resolved.host.replace(/^www\./, '');
  } catch {
    return '项目内文档';
  }
}

function cloneChannels(channels: MessageChannel[]) {
  return channels.map((item) => ({
    ...item,
    bindings: item.bindings.map((binding) => ({ ...binding }))
  }));
}

function clonePlugins(pluginState: ChannelPluginState[]) {
  return pluginState.map((item) => ({ ...item }));
}

function getMetaByType(type: string) {
  return channelCatalog.find((item) => item.label === type) ?? channelCatalog[0];
}

function accountStateLabel(stateValue: ChannelAccountState) {
  if (stateValue === 'ready') {
    return '已就绪';
  }
  if (stateValue === 'expired') {
    return '已失效';
  }
  return '待登录';
}

function accountStateClass(stateValue: ChannelAccountState) {
  if (stateValue === 'ready') {
    return 'success';
  }
  if (stateValue === 'expired') {
    return 'danger';
  }
  return 'warning';
}

function groupAccountCount(key: ChannelKey) {
  const meta = channelCatalog.find((item) => item.key === key);
  if (!meta) {
    return 0;
  }
  return state.messageChannels.filter((item) => item.type === meta.label).length;
}

function channelSetupModeLabel(key: ChannelKey) {
  if (key === 'wechat') {
    return '扫码绑定';
  }
  if (key === 'wechat_work') {
    return '安装插件 / 配置凭据';
  }
  return '配置凭据';
}

function primaryChannelActionLabel(key: ChannelKey) {
  const plugin = plugins.value.find((item) => item.key === key);
  if (key === 'wechat') {
    return '扫码绑定';
  }
  if (key === 'wechat_work') {
    return plugin?.installed ? '配置凭据' : '安装插件';
  }
  return '配置凭据';
}

function buildPluginBadges(plugin: ChannelPluginState) {
  return [
    { key: 'kind', label: plugin.kind, tone: plugin.kind === '内置' ? 'accent' : 'violet' },
    {
      key: 'installed',
      label: plugin.installed ? '已安装' : '未安装',
      tone: plugin.installed ? 'success' : 'muted'
    }
  ];
}

function buildChannelGroupBadges(group: {
  installed: boolean;
  accounts: Array<unknown>;
  allowMultiAccount: boolean;
  formMode: 'credentials' | 'qr';
}) {
  return [
    {
      key: 'installed',
      label: group.installed ? '插件已就绪' : '插件未安装',
      tone: group.installed ? 'success' : 'muted'
    },
    { key: 'count', label: `${group.accounts.length} 个账号`, tone: 'violet' },
    { key: 'multi-account', label: group.allowMultiAccount ? '多账号' : '单账号', tone: 'accent' },
    { key: 'form-mode', label: group.formMode === 'qr' ? '扫码接入' : '凭据接入', tone: 'muted' }
  ];
}

function buildChannelGroupSummaryItems(group: {
  defaultAccountName: string;
  bindingCount: number;
  helpHost: string;
}) {
  return [
    { key: 'default-account', label: '默认账号', value: group.defaultAccountName },
    { key: 'bindings', label: '路由规则', value: `${group.bindingCount} 条` },
    { key: 'help-host', label: '帮助文档', value: group.helpHost }
  ];
}

function buildChannelAccountBadges(account: {
  accountStateClass: string;
  accountStateLabel: string;
  status: string;
  isDefault: boolean;
}) {
  return [
    {
      key: 'account-state',
      label: account.accountStateLabel,
      tone: account.accountStateClass
    },
    {
      key: 'enabled',
      label: account.status === 'enabled' ? '已启用' : '已停用',
      tone: account.status === 'enabled' ? 'success' : 'muted'
    },
    ...(account.isDefault ? [{ key: 'default', label: '默认账号', tone: 'accent' }] : [])
  ];
}

function buildChannelAccountInfoItems(account: {
  botId: string;
  defaultAgentName: string;
  bindings: Array<{ id: string; label: string }>;
  updatedAt: string;
}) {
  return [
    { key: 'account-id', label: 'AccountId', value: account.botId },
    { key: 'default-agent', label: '默认路由', value: account.defaultAgentName },
    { key: 'bindings', label: '路由规则', value: `${account.bindings.length} 条` },
    { key: 'updated-at', label: '更新时间', value: account.updatedAt }
  ];
}

function openHelp(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resetForm() {
  form.typeKey = 'feishu';
  form.name = '';
  form.botId = '';
  form.secret = '';
  form.corpId = '';
  form.channelAgentId = '';
  form.isDefault = false;
  form.qrReady = false;
  form.bindings = [createBinding()];
  form.enabled = true;
  editingId.value = '';
  qrPreviewCommand.value = '';
  qrPreviewOutput.value = '';
  qrPreviewStatus.value = 'idle';
}

function openCreateDialog(typeKey?: ChannelKey) {
  resetForm();
  if (typeKey) {
    const meta = channelCatalog.find((item) => item.key === typeKey) ?? channelCatalog[0];
    if (meta.key !== 'feishu') {
      const existing = state.messageChannels.find((item) => item.type === meta.label);
      if (existing) {
        openEditDialog(existing);
        return;
      }
    }
    form.typeKey = typeKey;
    handleTypeChange(typeKey);
  }
  dialogVisible.value = true;
}

function openEditDialog(item: MessageChannel) {
  const meta = getMetaByType(item.type);
  editingId.value = item.id;
  form.typeKey = meta.key;
  form.name = item.name;
  form.botId = item.botId;
  form.secret = item.secret;
  form.corpId = item.corpId || '';
  form.channelAgentId = item.channelAgentId || '';
  form.isDefault = item.isDefault;
  form.qrReady = meta.formMode === 'qr';
  form.bindings = item.bindings.map((binding) => ({ ...binding }));
  form.enabled = item.status === 'enabled';
  qrPreviewCommand.value = '';
  qrPreviewOutput.value = '';
  qrPreviewStatus.value = 'idle';
  dialogVisible.value = true;
}

function handleTypeChange(typeKey: ChannelKey) {
  const meta = channelCatalog.find((item) => item.key === typeKey) ?? channelCatalog[0];
  form.name = '';
  form.botId = '';
  form.secret = '';
  form.corpId = '';
  form.channelAgentId = '';
  form.isDefault = false;
  form.qrReady = false;
  form.bindings = [createBinding()];
  form.enabled = true;
  qrPreviewCommand.value = '';
  qrPreviewOutput.value = '';
  qrPreviewStatus.value = 'idle';

  if (meta.formMode === 'qr') {
    form.name = `${meta.label}扫码账号`;
  }
}

function createBinding(): ChannelBindingRule {
  return {
    id: uid('binding'),
    agentId: state.agents[0]?.id ?? 'main',
    matchType: 'default',
    matchValue: '',
    enabled: true
  };
}

function bindingMatchLabel(matchType: ChannelBindingMatchType, matchValue: string) {
  if (matchType === 'peer') {
    return `对端:${matchValue || '未填写'}`;
  }
  if (matchType === 'group') {
    return `群组:${matchValue || '未填写'}`;
  }
  return '默认';
}

function addBinding() {
  form.bindings.push(createBinding());
}

function removeBinding(index: number) {
  if (form.bindings.length === 1) {
    return;
  }
  form.bindings.splice(index, 1);
}

function moveBinding(index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= form.bindings.length) {
    return;
  }
  const [binding] = form.bindings.splice(index, 1);
  form.bindings.splice(target, 0, binding);
}

async function syncOpenClawConfig() {
  const result = await syncPlatformChannelsFromOpenClaw();
  state.messageChannels = cloneChannels(result.items);
  plugins.value = mergePluginStatus(result.plugins, null);
  platformUpdatedAt.value = result.updatedAt || '';
  await refreshOpenClawMirror();
  ElMessage.success(result.message || '已从 Hermes 同步平台渠道配置');
}

async function importOpenClawConfig() {
  const result = await importPlatformChannelsToOpenClaw();
  lastImportBackupPath.value = result.backupPath || '';
  await refreshOpenClawMirror();
  openClawUpdatedAt.value = result.updatedAt || openClawUpdatedAt.value;
  ElMessage.success(`${result.message}，并已把平台渠道配置导入 Hermes`);
}

async function restoreLastImportBackup() {
  if (!lastImportBackupPath.value) {
    ElMessage.warning('当前没有可恢复的导入前备份');
    return;
  }
  const result = await restorePlatformChannelsOpenClawBackup({
    backupPath: lastImportBackupPath.value
  });
  await refreshOpenClawMirror();
  openClawUpdatedAt.value = result.updatedAt || openClawUpdatedAt.value;
  ElMessage.success(result.message || '已恢复上次导入前的 Hermes 渠道配置');
}

async function validateConfigConsistency() {
  await refreshOpenClawMirror();

  if (
    buildChannelSignature(state.messageChannels, plugins.value) ===
    buildChannelSignature(openClawMirrorChannels.value, openClawMirrorPlugins.value)
  ) {
    ElMessage.success('平台消息渠道配置与 Hermes 配置一致，无需再次同步或导入');
    return;
  }
  ElMessage.warning('检测到平台消息渠道配置与 Hermes 配置存在差异，建议先同步查看，再决定是否导入');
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

async function viewConfigItems() {
  const [platformPayload, openClawPayload] = await Promise.all([
    fetchPlatformChannels(),
    fetchOpenClawConfig()
  ]);
  const previewHtml = `
    ${buildConfigPreviewHtml('平台渠道配置文件', platformPayload)}
    <div style="height: 16px"></div>
    ${buildConfigPreviewHtml('Hermes 配置项', openClawPayload)}
  `;
  await ElMessageBox.alert(previewHtml, '查看配置', {
    dangerouslyUseHTMLString: true,
    confirmButtonText: '关闭'
  });
}

async function triggerPrimaryChannelAction(key: ChannelKey) {
  const meta = channelCatalog.find((item) => item.key === key);
  const plugin = plugins.value.find((item) => item.key === key);
  if (!meta || !plugin) {
    return;
  }

  if (key === 'wechat_work') {
    const inventory = await fetchOpenClawPlugins().catch(() => null);
    const matched = inventory?.items.find((item) => item.channelIds.includes(key));
    if (matched) {
      plugin.installed = matched.enabled;
      plugin.version = matched.version || plugin.version;
    }
    if (!plugin.installed) {
      openHelp(meta.helpUrl);
      ElMessage.warning('企业微信需要先按文档安装插件，安装完成后再回来配置凭据');
      return;
    }
  }

  openCreateDialog(key);
}

async function generateQrCode() {
  if (!currentPlugin.value?.installed) {
    ElMessage.warning('请先安装对应插件');
    return;
  }
  qrPreviewStatus.value = 'running';
  form.qrReady = true;
  form.botId = form.botId.trim() || `wechat-login-${Date.now().toString().slice(-6)}`;
  try {
    const result = await runOpenClawChannelLogin({
      channel: form.typeKey,
      account: form.botId.trim()
    });
    qrPreviewCommand.value = result.command;
    qrPreviewOutput.value =
      result.output || [result.stdout, result.stderr].filter(Boolean).join('\n') || '命令执行完成，无输出';
    qrPreviewStatus.value = result.ok ? 'ready' : 'error';
    ElMessage.success(result.ok ? '已生成登录输出，请按提示完成扫码或登录' : '登录命令已执行，请查看输出');
  } catch (error) {
    qrPreviewCommand.value = `openclaw channels login --channel ${form.typeKey}`;
    qrPreviewOutput.value = error instanceof Error ? error.message : '登录命令执行失败';
    qrPreviewStatus.value = 'error';
    ElMessage.error(error instanceof Error ? error.message : '登录命令执行失败');
  }
}

async function loginOrPair(id: string) {
  const target = state.messageChannels.find((item) => item.id === id);
  if (!target) {
    return;
  }
  try {
    const result = await runOpenClawChannelLogin({
      channel: target.typeKey || target.type,
      account: target.accountKey || target.id
    });
    await ElMessageBox.alert(
      `<div style="font-size:13px;line-height:1.7">
        <div><strong>${target.name}</strong></div>
        <div style="margin-top:8px;color:var(--muted)">命令：${result.command}</div>
        <pre style="margin-top:12px;max-height:420px;overflow:auto;padding:12px;border:1px solid var(--line);border-radius:8px;background:var(--panel-alt);white-space:pre-wrap;">${escapeHtml(
          result.output || [result.stdout, result.stderr].filter(Boolean).join('\n') || '命令执行完成，无输出'
        )}</pre>
      </div>`,
      '渠道登录输出',
      {
        dangerouslyUseHTMLString: true,
        confirmButtonText: '关闭'
      }
    );
    platformUpdatedAt.value = new Date().toLocaleString('zh-CN', { hour12: false });
    ElMessage.success(result.ok ? `${target.name} 已发起登录 / 配对命令` : `${target.name} 登录命令已执行，请查看输出`);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '渠道登录命令执行失败');
  }
}

async function remove(id: string) {
  try {
    await ElMessageBox.confirm('确认删除该渠道账号吗？', '删除确认', { type: 'warning' });
  } catch {
    return;
  }
  const result = await deletePlatformChannel({
    id,
    plugins: channelPluginPayload()
  });
  state.messageChannels = cloneChannels(result.items);
  plugins.value = mergePluginStatus(result.plugins, null);
  platformUpdatedAt.value = result.updatedAt || '';
  ElMessage.success(result.message || '渠道账号已删除');
}

async function save() {
  if (!form.name.trim()) {
    ElMessage.warning('请输入账号名称');
    return;
  }

  if (form.bindings.length === 0) {
    ElMessage.warning('请至少配置一条路由规则');
    return;
  }

  if (selectedMeta.value.formMode === 'qr') {
    if (!currentPlugin.value?.installed) {
      ElMessage.warning('请先安装对应插件');
      return;
    }
    if (!form.qrReady) {
      ElMessage.warning('请先生成二维码并完成扫码');
      return;
    }
  } else if (!form.botId.trim() || !form.secret.trim()) {
    ElMessage.warning('请补充账号凭据');
    return;
  }

  if (selectedMeta.value.key !== 'feishu') {
    const duplicate = state.messageChannels.find(
      (item) => item.type === selectedMeta.value.label && item.id !== editingId.value
    );
    if (duplicate) {
      ElMessage.warning(`${selectedMeta.value.label} 当前仅支持单账号配置，请编辑现有配置`);
      return;
    }
  }

  const hasInvalidBinding = form.bindings.some((binding) => {
    if (!binding.agentId.trim()) {
      return true;
    }
    if (binding.matchType === 'default') {
      return false;
    }
    return !binding.matchValue.trim();
  });
  if (hasInvalidBinding) {
    ElMessage.warning('请补全每条路由规则的匹配条件与 Agent');
    return;
  }

  const defaultBindings = form.bindings.filter((binding) => binding.matchType === 'default');
  if (defaultBindings.length > 1) {
    ElMessage.warning('同一账号仅保留一条默认路由');
    return;
  }

  if (!form.bindings.some((binding) => binding.enabled)) {
    ElMessage.warning('请至少启用一条路由规则');
    return;
  }

  const now = new Date().toLocaleString('zh-CN', { hour12: false });
  const payload: MessageChannel = {
    id: editingId.value || uid('channel'),
    accountKey:
      state.messageChannels.find((item) => item.id === editingId.value)?.accountKey ||
      (form.isDefault ? 'main' : form.botId.trim().replace(/[^a-zA-Z0-9_-]+/g, '-') || uid('account')),
    typeKey: selectedMeta.value.key,
    type: selectedMeta.value.label,
    name: form.name.trim(),
    botId: form.botId.trim() || `${selectedMeta.value.key}-session`,
    secret: form.secret.trim() || `${selectedMeta.value.key}-secret`,
    corpId: form.corpId.trim(),
    channelAgentId: form.channelAgentId.trim(),
    status: form.enabled ? 'enabled' : 'disabled',
    isDefault: form.isDefault,
    bindings: form.bindings.map((binding) => ({
      ...binding,
      matchValue: binding.matchType === 'default' ? '' : binding.matchValue.trim()
    })),
    accountState: form.enabled ? 'ready' : 'pending',
    updatedAt: now
  };

  const result = await savePlatformChannel({
    channel: payload,
    plugins: channelPluginPayload()
  });

  state.messageChannels = cloneChannels(result.items);
  plugins.value = mergePluginStatus(result.plugins, null);
  platformUpdatedAt.value = result.updatedAt || '';
  dialogVisible.value = false;
  ElMessage.success(result.message || (editingId.value ? '渠道账号已保存' : '渠道账号已新增'));
  resetForm();
}

async function loadPlatformChannels() {
  const payload = await fetchPlatformChannels();
  state.messageChannels = cloneChannels(payload.items);
  plugins.value = mergePluginStatus(payload.plugins, null);
  platformUpdatedAt.value = payload.updatedAt || '';
  return payload;
}

async function refreshOpenClawMirror() {
  const payload = await fetchOpenClawConfig();
  const importedChannels = mapOpenClawChannelsToPlatform(payload);
  const importedPlugins = mapOpenClawPlugins(payload);
  const pluginInventory = await fetchOpenClawPlugins().catch(() => null);
  openClawMirrorChannels.value = cloneChannels(importedChannels);
  openClawMirrorPlugins.value = mergePluginStatus(importedPlugins, pluginInventory);
  openClawUpdatedAt.value = payload.updatedAt || '';
  return {
    channels: importedChannels,
    plugins: openClawMirrorPlugins.value
  };
}

onMounted(() => {
  state.messageChannels = [];
  openClawMirrorChannels.value = [];
  plugins.value = mergePluginStatus([], null);
  openClawMirrorPlugins.value = mergePluginStatus([], null);
  Promise.allSettled([loadPlatformChannels(), refreshOpenClawMirror()]).then((results) => {
    const [platformResult, mirrorResult] = results;
    if (platformResult.status === 'rejected') {
      ElMessage.warning('读取平台渠道配置失败，当前不展示占位渠道数据');
    }
    if (mirrorResult.status === 'rejected') {
      ElMessage.warning('读取 Hermes 渠道镜像失败，请稍后重试');
    }
  });
});
</script>

<style scoped>
.channel-qr-box {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  min-height: 220px;
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel-alt) 92%, transparent);
}

.channel-qr-box-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.channel-qr-command {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.channel-qr-output {
  margin: 0;
  padding: 12px;
  min-height: 140px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--panel);
  color: var(--title);
  font-size: 12px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  overflow: auto;
}

.channel-qr-tip {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
}
</style>
