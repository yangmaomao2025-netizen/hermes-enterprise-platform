<template>
  <div class="session-view-page">
    <PageHeader title="会话查看">
      <div class="session-view-filter-strip">
        <div class="session-view-filter-grid">
          <el-input
            v-model="userKeyword"
            class="session-view-filter-field is-keyword"
            clearable
            placeholder="搜索姓名 / 邮箱 / 用户ID"
            @keydown.enter="runUserSearch"
          />
          <el-button class="session-view-search-button" @click="runUserSearch">搜索</el-button>
          <div class="session-view-search-result" :class="{ 'is-empty': !searchedUsers.length }">
            <template v-if="searchedUsers.length">
              <button
                v-for="(user, index) in searchedUsers"
                :key="user.id"
                type="button"
                class="session-view-search-result-item"
                :class="{ active: currentUserId === user.id }"
                @click="selectUser(user.id)"
              >
                {{ user.name }}
                <span v-if="index < searchedUsers.length - 1" class="session-view-search-result-separator">，</span>
              </button>
            </template>
            <span v-else>暂无结果</span>
          </div>
        </div>
      </div>
    </PageHeader>

    <div class="panel light session-view-context-bar">
      <span class="session-view-user-pill">{{ currentUser?.name || '-' }}</span>
      <span class="session-view-context-text">{{ currentUser?.email || '-' }}</span>
      <span class="session-view-context-text">{{ currentUser?.role || '-' }}</span>
      <span class="session-view-context-text">{{ currentUser?.id || '-' }}</span>
      <el-select
        v-model="selectedAgentId"
        placeholder="暂无可用 Agent"
        class="session-view-context-agent-select"
        :disabled="!authorizedAgents.length"
      >
        <el-option
          v-for="agent in authorizedAgents"
          :key="agent.id"
          :label="agent.name"
          :value="agent.id"
        />
      </el-select>
      <span class="model-badge small" :class="sessionServiceStatusBadgeClass">{{ sessionServiceStatusLabel }}</span>
      <span class="session-view-context-tip">{{ sessionServiceStatusMessage }}</span>
      <el-button
        v-if="contextStatus === 'error' || sessionServiceStatus === 'error'"
        text
        class="session-view-context-retry"
        @click="retryInitializeSessionView"
      >
        重试
      </el-button>
    </div>

    <ConversationShell
    panel-class="session-view-console"
    sidebar-class="session-view-sidebar"
    sidebar-head-class="session-view-sidebar-head"
    main-class="session-view-main"
    header-class="session-view-header"
    stage-class="session-view-thread"
    composer-class="session-view-composer"
    sidebar-width="232px"
    :collapsed="sessionPanelCollapsed"
    @toggle-sidebar="sessionPanelCollapsed = !sessionPanelCollapsed"
    >
    <template #sidebar-header>
      <div class="qingchen-session-heading">会话列表</div>
      <el-button text @click="createSession">
        <el-icon><Plus /></el-icon>
      </el-button>
    </template>

    <template #sidebarTop>
      <el-input v-model="keyword" class="session-view-sidebar-search-field" placeholder="搜索会话..." clearable />
    </template>

    <template #session-list>
      <div v-for="session in filteredSessions" :key="session.id">
        <CompactSessionListItem
          class="session-view-session-item"
          :title="session.title"
          :subtitle="buildNativeSessionSubtitle(session)"
          :time="session.updatedAt"
          :active="selectedSessionId === session.id"
          @select="selectedSessionId = session.id"
        >
          <template #tools>
            <div class="session-view-session-item-tools">
              <el-button text class="qingchen-session-delete" @click.stop="renameSession(session.id, session.title)">
                <el-icon><EditPen /></el-icon>
              </el-button>
              <el-button text class="qingchen-session-delete" @click.stop="removeSession(session.id)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </template>
        </CompactSessionListItem>
      </div>

      <div v-if="!filteredSessions.length" class="session-view-empty-list qingchen-empty-hint">
        当前筛选条件下没有历史会话
      </div>
    </template>

    <template #title>
      <div class="session-view-header-stack">
        <div class="session-view-title-row">
          <span class="session-view-chat-title">{{ currentSession?.title || '会话查看' }}</span>
          <span class="session-view-current-agent-pill">{{ currentSessionAgentLabel }}</span>
          <span class="session-view-native-inline" :class="{ 'is-empty': !currentSession?.nativeSession }">
            {{ buildHeaderNativeLabel(currentSession?.nativeSession) }}
          </span>
          <div v-if="currentSession?.id" class="session-view-native-actions">
            <el-button
              text
              class="session-view-native-action"
              @click="openNativeSessionAuditDrawer"
            >
              查看记录
            </el-button>
            <el-button
              text
              class="session-view-native-action"
              @click="openNativeSessionPicker"
            >
              {{ currentSession?.nativeSession?.confidence === 'confirmed' ? '更换映射' : '选择原生会话' }}
            </el-button>
            <el-button
              v-if="currentSession?.nativeSession && currentSession.nativeSession.confidence !== 'confirmed'"
              text
              class="session-view-native-action"
              @click="confirmNativeSessionLink"
            >
              确认映射
            </el-button>
            <el-button
              v-else-if="currentSession?.nativeSession"
              text
              class="session-view-native-action danger"
              @click="clearNativeSessionLink"
            >
              解除映射
            </el-button>
          </div>
        </div>
      </div>
    </template>

    <template #stage>
      <div v-if="currentSession" class="qingchen-thread session-view-thread">
        <div
          v-for="message in currentSession.messages"
          :key="message.id"
          class="qingchen-thread-item"
          :class="message.role === 'user' ? 'is-user' : 'is-assistant'"
        >
          <div v-if="message.role === 'user'" class="session-view-message-row qingchen-message-row is-user">
            <div class="session-view-user-bubble qingchen-bubble-user is-compact">
              <MessageMetaHeader variant="user" title="用户消息" :time="message.time" />
              <div v-if="message.attachments?.length" class="qingchen-user-attachments">
                <div
                  v-for="attachment in message.attachments"
                  :key="attachment.id"
                  class="qingchen-user-attachment"
                >
                  <el-icon>
                    <PictureFilled v-if="attachment.kind === 'image'" />
                    <Document v-else />
                  </el-icon>
                  <span>{{ attachment.name }}</span>
                </div>
              </div>
              <RichMessageContent class="qingchen-bubble-text session-view-user-content" :content="message.content" />
            </div>
            <div class="session-view-avatar qingchen-message-avatar is-user" aria-label="用户消息">
              <el-icon><UserFilled /></el-icon>
            </div>
          </div>

          <div v-else class="session-view-message-row qingchen-message-row is-assistant">
            <div class="session-view-avatar qingchen-message-avatar is-assistant" :aria-label="`${resolveAgentName(currentSession.agentId)} 回复`">
              AI
            </div>
            <div class="session-view-answer qingchen-answer is-compact">
              <MessageMetaHeader
                :title="resolveAgentName(currentSession.agentId)"
                :time="message.time"
                :badge-label="currentSession.model"
                badge-class="success"
              />
              <RichMessageContent class="qingchen-answer-summary session-view-answer-content" :content="message.content" />
            </div>
          </div>
        </div>
      </div>

      <div v-else class="session-view-empty-stage qingchen-empty-hint">
        请选择左侧会话，或新建一个管理员测试会话。
      </div>
    </template>

    <template #composer>
      <input
        ref="fileInputRef"
        type="file"
        multiple
        class="qingchen-hidden-input"
        @change="onFileChange($event, 'file')"
      />
      <input
        ref="imageInputRef"
        type="file"
        multiple
        accept="image/*"
        class="qingchen-hidden-input"
        @change="onFileChange($event, 'image')"
      />
      <ChatComposerPanel
        v-model="draft"
        title=""
        :selected-model="selectedModel"
        :model-options="modelOptions"
        select-class="session-view-model-select qingchen-composer-select"
        :attachments="composerAttachments"
        placeholder="输入消息、粘贴日志、截图或错误信息……"
        :hint="isSending ? `正在调用 ${selectedModel || '默认模型'}，切换模型时可能需要数秒` : ''"
        :sending="isSending"
        @update:selected-model="selectedModel = $event"
        @pick-image="openImagePicker"
        @pick-file="openFilePicker"
        @remove-attachment="removeAttachment"
        @keydown="onComposerKeydown"
        @send="sendPrompt"
      />
    </template>
    </ConversationShell>

    <el-dialog
      v-model="nativeSessionDialogVisible"
      title="选择 Hermes 原生会话"
      width="860px"
      class="session-view-native-dialog"
    >
    <div class="session-view-native-dialog-toolbar">
      <el-input
        v-model="nativeSessionKeyword"
        placeholder="搜索标题 / 用户 / 渠道 / 摘要"
        clearable
        class="session-view-native-search"
      />
      <el-button class="channel-outline-button compact" @click="refreshNativeSessionCandidates">
        刷新列表
      </el-button>
    </div>

    <div class="session-view-native-dialog-summary">
      <span>平台会话：{{ currentSession?.title || '-' }}</span>
      <span>{{ currentSessionAgentLabel }}</span>
      <span>候选数量：{{ filteredNativeSessionCandidates.length }}</span>
    </div>

    <div v-loading="nativeSessionDialogLoading" class="session-view-native-dialog-list">
      <div
        v-for="item in filteredNativeSessionCandidates"
        :key="item.id"
        class="session-view-native-option"
        :class="{ active: selectedNativeSessionId === item.id }"
        @click="selectedNativeSessionId = item.id"
      >
        <div class="session-view-native-option-radio">
          <el-radio :model-value="selectedNativeSessionId" :label="item.id" size="large">
            <span />
          </el-radio>
        </div>
        <div class="session-view-native-option-body">
          <div class="session-view-native-option-title-row">
            <span class="session-view-native-option-title">{{ item.title || '未命名会话' }}</span>
            <span class="session-view-native-option-time">{{ item.updatedAt }}</span>
          </div>
          <div class="session-view-native-option-meta">
            <span>{{ item.channel }}</span>
            <span>{{ item.userLabel || item.userId || '-' }}</span>
            <span>{{ item.model || '-' }}</span>
            <span>{{ item.messageCount }} 条消息</span>
          </div>
          <div class="session-view-native-option-preview">{{ item.preview || '暂无摘要' }}</div>
        </div>
      </div>

      <div v-if="!nativeSessionDialogLoading && !filteredNativeSessionCandidates.length" class="qingchen-empty-hint">
        当前筛选条件下没有可选的 Hermes 原生会话
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer-right">
        <el-button class="model-dialog-cancel" @click="nativeSessionDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!selectedNativeSessionId || nativeSessionDialogLoading"
          @click="confirmSelectedNativeSession"
        >
          确认映射
        </el-button>
      </div>
    </template>
    </el-dialog>

    <el-drawer
      v-model="nativeSessionAuditDrawerVisible"
      title="原生会话映射记录"
      size="420px"
      class="session-view-native-audit-drawer"
    >
    <div class="session-view-native-audit-summary">
      <span>平台会话：{{ currentSession?.title || '-' }}</span>
      <span>{{ currentSessionAgentLabel }}</span>
      <span>记录数：{{ nativeSessionAudits.length }}</span>
    </div>
    <div v-loading="nativeSessionAuditsLoading" class="session-view-native-audit-list">
      <div
        v-for="item in nativeSessionAudits"
        :key="item.id"
        class="session-view-native-audit-item"
      >
        <div class="session-view-native-audit-top">
          <span class="session-view-native-audit-badge" :class="`is-${item.action}`">
            {{ nativeSessionAuditActionLabel(item.action) }}
          </span>
          <span class="session-view-native-audit-time">{{ item.createdAt }}</span>
        </div>
        <div class="session-view-native-audit-line">
          <span>来源：{{ nativeSessionAuditSourceLabel(item.source) }}</span>
          <span>操作方：{{ item.operator || '-' }}</span>
        </div>
        <div v-if="item.previousTitle" class="session-view-native-audit-line">
          <span>原关联：{{ item.previousTitle }}</span>
        </div>
        <div v-if="item.currentTitle" class="session-view-native-audit-line">
          <span>现关联：{{ item.currentTitle }}</span>
        </div>
      </div>

      <div v-if="!nativeSessionAuditsLoading && !nativeSessionAudits.length" class="qingchen-empty-hint">
        当前平台会话还没有原生映射变更记录
      </div>
    </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Delete, Document, EditPen, PictureFilled, Plus, UserFilled } from '@element-plus/icons-vue';
import ChatComposerPanel from '../components/ChatComposerPanel.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import CompactSessionListItem from '../components/CompactSessionListItem.vue';
import ConversationShell from '../components/ConversationShell.vue';
import MessageMetaHeader from '../components/MessageMetaHeader.vue';
import PageHeader from '../components/PageHeader.vue';
import RichMessageContent from '../components/RichMessageContent.vue';
import { usePrototypeStore } from '../mock/store';
import { fetchPlatformUsers } from '../services/openclawLocalApi';
import {
  clearWidgetNativeSessionLink,
  confirmWidgetNativeSessionLink,
  createWidgetSession,
  deleteWidgetSession,
  deleteWidgetUpload,
  exchangeWidgetToken,
  getWidgetSessionMessages,
  listNativeSessionAudits,
  listNativeOpenClawSessions,
  listWidgetAgentModels,
  listWidgetSessions,
  renameWidgetSession,
  resolvePreferredWidgetModel,
  sendWidgetMessage,
  setRecentWidgetModel,
  uploadWidgetFiles
} from '../services/webWidgetApi';
import type {
  WidgetAgentOption,
  WidgetNativeSessionAuditItem,
  WidgetNativeSessionLink
} from '../services/webWidgetApi';

type AttachmentKind = 'file' | 'image';

interface SessionAttachment {
  id: string;
  kind: AttachmentKind;
  name: string;
  sizeLabel: string;
}

interface SessionMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  time: string;
  attachments?: SessionAttachment[];
}

interface SessionRecord {
  id: string;
  userId: string;
  userLabel?: string;
  channel?: string;
  agentId: string;
  title: string;
  preview: string;
  updatedAt: string;
  model: string;
  nativeSession?: WidgetNativeSessionLink | null;
  messages: SessionMessage[];
}

interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface NativeSessionCandidate {
  id: string;
  agentId: string;
  userId: string;
  userLabel: string;
  channel: string;
  title: string;
  preview: string;
  updatedAt: string;
  model: string;
  messageCount: number;
}

interface NativeSessionAuditRecord {
  id: string;
  action: string;
  source?: string | null;
  operator?: string | null;
  createdAt: string;
  previousTitle?: string | null;
  currentTitle?: string | null;
}

const route = useRoute();
const router = useRouter();
const { state, replaceUsers } = usePrototypeStore();

const sessionPanelCollapsed = ref(false);
const keyword = ref('');
const draft = ref('');
const userKeyword = ref('');
const committedUserKeyword = ref('');
const showAllUsersInSearch = ref(false);
const fileInputRef = ref<HTMLInputElement | null>(null);
const imageInputRef = ref<HTMLInputElement | null>(null);
const composerAttachments = ref<SessionAttachment[]>([]);
const selectedSessionId = ref('');
const selectedModel = ref('');
const widgetTokenValue = ref('');
const sessionMessages = ref<SessionMessage[]>([]);
const availableAgents = ref<WidgetAgentOption[]>([]);
const availableAgentModelOptions = ref<Array<{ value: string; label: string }>>([]);
const skipSessionWatch = ref(false);
const isInitializingView = ref(false);
const isSending = ref(false);
const nativeSessionDialogVisible = ref(false);
const nativeSessionDialogLoading = ref(false);
const nativeSessionKeyword = ref('');
const nativeSessionCandidates = ref<NativeSessionCandidate[]>([]);
const selectedNativeSessionId = ref('');
const nativeSessionAuditDrawerVisible = ref(false);
const nativeSessionAuditsLoading = ref(false);
const nativeSessionAudits = ref<NativeSessionAuditRecord[]>([]);
const contextStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle');
const contextStatusMessage = ref('等待加载当前用户上下文');
const sessionServiceStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle');
const sessionServiceStatusMessage = ref('等待加载会话与模型');

const currentUserId = ref(typeof route.query.userId === 'string' ? route.query.userId : 'user-2');
const selectedAgentId = ref('');
const preferredSessionId = ref(typeof route.query.sessionId === 'string' ? route.query.sessionId : '');
const sessions = ref<SessionRecord[]>([]);

const availableUsers = computed<SessionUser[]>(() => {
  return state.users.map((item) => ({
    id: item.id,
    name: item.name,
    email: item.email,
    role: item.role
  }));
});

const searchedUsers = computed<SessionUser[]>(() => {
  const keywordValue = committedUserKeyword.value.trim();
  if (!keywordValue) {
    return showAllUsersInSearch.value ? availableUsers.value : currentUser.value ? [currentUser.value] : [];
  }

  return availableUsers.value.filter((item) =>
    item.name.includes(keywordValue) ||
    item.email.includes(keywordValue) ||
    item.id.includes(keywordValue)
  );
});

const currentUser = computed<SessionUser | undefined>(() =>
  availableUsers.value.find((item) => item.id === currentUserId.value)
);

const searchableUsers = computed<SessionUser[]>(() =>
  availableUsers.value.filter((item) => {
    const keywordValue = userKeyword.value.trim();
    return (
      !keywordValue ||
      item.name.includes(keywordValue) ||
      item.email.includes(keywordValue) ||
      item.id.includes(keywordValue)
    );
  })
);

const authorizedAgents = computed<WidgetAgentOption[]>(() => availableAgents.value);

const filteredSessions = computed(() =>
  sessions.value.filter(
    (item) =>
      item.userId === currentUser.value?.id &&
      item.agentId === selectedAgentId.value &&
      (!keyword.value || item.title.includes(keyword.value) || item.preview.includes(keyword.value))
  )
);

const modelOptions = computed(() => availableAgentModelOptions.value);

const currentSessionSummary = computed(
  () => filteredSessions.value.find((item) => item.id === selectedSessionId.value) ?? filteredSessions.value[0]
);

const currentSession = computed(() =>
  currentSessionSummary.value
    ? {
        ...currentSessionSummary.value,
        messages: sessionMessages.value
      }
    : undefined
);

const currentSessionAgentLabel = computed(
  () => authorizedAgents.value.find((item) => item.id === selectedAgentId.value)?.name ?? '未选择 Agent'
);
const filteredNativeSessionCandidates = computed(() => {
  const keywordValue = nativeSessionKeyword.value.trim().toLowerCase();
  const user = currentUser.value;
  const session = currentSession.value;
  const lastMessage = session?.messages?.[session.messages.length - 1];
  const userTerms = [user?.id, user?.name, user?.email]
    .filter((item): item is string => Boolean(item?.trim()))
    .map((item) => item.toLowerCase());
  const sessionTerms = [session?.title, lastMessage?.content, session?.nativeSession?.title]
    .filter((item): item is string => Boolean(item?.trim()))
    .map((item) => item.toLowerCase());

  const scopedItems = nativeSessionCandidates.value.filter((item) => {
    if (!session) {
      return true;
    }
    const haystack = [item.userId, item.userLabel, item.title, item.preview, item.channel, item.model]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return userTerms.some((term) => haystack.includes(term)) || sessionTerms.some((term) => haystack.includes(term));
  });
  const sourceItems = scopedItems.length ? scopedItems : nativeSessionCandidates.value;

  const filteredItems = keywordValue
    ? sourceItems.filter((item) =>
        [item.title, item.preview, item.userLabel, item.userId, item.channel, item.model]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(keywordValue)
      )
    : sourceItems;

  return filteredItems.sort((left, right) => {
    const leftActive = left.id === currentSession.value?.nativeSession?.nativeSessionId ? 1 : 0;
    const rightActive = right.id === currentSession.value?.nativeSession?.nativeSessionId ? 1 : 0;
    if (leftActive !== rightActive) {
      return rightActive - leftActive;
    }
    return right.updatedAt.localeCompare(left.updatedAt);
  });
});
const sessionServiceStatusLabel = computed(() => {
  if (sessionServiceStatus.value === 'loading') {
    return '加载中';
  }
  if (sessionServiceStatus.value === 'error') {
    return '失败';
  }
  if (sessionServiceStatus.value === 'ready') {
    return '已就绪';
  }
  return '待加载';
});
const sessionServiceStatusBadgeClass = computed(() => {
  if (sessionServiceStatus.value === 'loading') {
    return 'warning';
  }
  if (sessionServiceStatus.value === 'error') {
    return 'danger';
  }
  if (sessionServiceStatus.value === 'ready') {
    return 'success';
  }
  return 'muted';
});
watch(
  () => [currentUser.value?.id, authorizedAgents.value.map((item) => item.id).join('|')],
  () => {
    const routeAgentId = typeof route.query.agentId === 'string' ? route.query.agentId : '';
    selectedAgentId.value =
      authorizedAgents.value.find((item) => item.id === routeAgentId)?.id ??
      authorizedAgents.value[0]?.id ??
      '';
  },
  { immediate: true }
);

watch(
  () => currentUserId.value,
  async (value, oldValue) => {
    if (!value || value === oldValue) {
      return;
    }
    composerAttachments.value = [];
    draft.value = '';
    try {
      await initializeSessionView();
    } catch (error) {
      ElMessage.warning(error instanceof Error ? error.message : '会话服务初始化失败');
    }
  }
);

watch(
  () => selectedAgentId.value,
  async (value, oldValue) => {
    if (isInitializingView.value || !widgetTokenValue.value || !value || value === oldValue) {
      if (!value) {
        sessions.value = [];
        sessionMessages.value = [];
      }
      return;
    }
    try {
      await loadAgentContext(value);
    } catch (error) {
      ElMessage.warning(error instanceof Error ? error.message : '会话上下文加载失败');
    }
  }
);

watch(
  () => [selectedSessionId.value, filteredSessions.value.map((item) => item.id).join('|')],
  () => {
    if (!filteredSessions.value.length) {
      selectedSessionId.value = '';
      sessionMessages.value = [];
      return;
    }
    if (!filteredSessions.value.some((item) => item.id === selectedSessionId.value)) {
      selectedSessionId.value =
        filteredSessions.value.find((item) => item.id === preferredSessionId.value)?.id ??
        filteredSessions.value[0]?.id ??
        '';
    }
  },
  { immediate: true }
);

watch(
  () => [currentUserId.value, selectedAgentId.value, selectedSessionId.value].join('|'),
  () => {
    router.replace({
      path: route.path,
      query: {
        ...route.query,
        userId: currentUserId.value || undefined,
        agentId: selectedAgentId.value || undefined,
        sessionId: selectedSessionId.value || undefined
      }
    });
  }
);

watch(
  () => currentSessionSummary.value?.id,
  () => {
    selectedModel.value = resolvePreferredWidgetModel(
      selectedAgentId.value,
      modelOptions.value,
      currentSessionSummary.value?.model ?? ''
    );
    if (nativeSessionAuditDrawerVisible.value) {
      void refreshNativeSessionAudits();
    }
  }
);

watch(selectedSessionId, async (value, oldValue) => {
  if (!widgetTokenValue.value || !value || value === oldValue || skipSessionWatch.value) {
    if (!value) {
      sessionMessages.value = [];
    }
    return;
  }
  try {
    await loadSessionMessages(value);
  } catch (error) {
    ElMessage.warning(error instanceof Error ? error.message : '会话消息加载失败');
  }
});

watch(selectedModel, (value) => {
  if (!value) {
    return;
  }
  if (selectedAgentId.value) {
    setRecentWidgetModel(selectedAgentId.value, value);
  }
  const target = sessions.value.find((item) => item.id === currentSessionSummary.value?.id);
  if (target) {
    target.model = value;
  }
});

function runUserSearch() {
  committedUserKeyword.value = userKeyword.value.trim();
  showAllUsersInSearch.value = !committedUserKeyword.value;
  if (!committedUserKeyword.value) {
    return;
  }
  if (searchableUsers.value.length === 1) {
    currentUserId.value = searchableUsers.value[0].id;
  }
}

function selectUser(userId: string) {
  currentUserId.value = userId;
}

function resolveAgentName(agentId: string) {
  return (
    availableAgents.value.find((item) => item.id === agentId)?.name ??
    state.agents.find((item) => item.id === agentId)?.name ??
    agentId
  );
}

function buildNativeSessionSubtitle(session: SessionRecord) {
  if (!session.nativeSession) {
    return '原生候选：未匹配';
  }
  const sourceLabel = nativeSessionSourceLabel(session.nativeSession);
  return `${session.nativeSession.confidence === 'confirmed' ? '已映射' : '原生候选'}：${session.nativeSession.channel}/${session.nativeSession.userLabel} · ${nativeSessionConfidenceLabel(session.nativeSession.confidence)}${sourceLabel ? ` · ${sourceLabel}` : ''}`;
}

function buildHeaderNativeLabel(link?: WidgetNativeSessionLink | null) {
  if (!link) {
    return '原生候选：暂无明确匹配';
  }
  return `${link.confidence === 'confirmed' ? '已映射' : '原生候选'}：${link.title || '未命名会话'}`;
}

function nativeSessionConfidenceLabel(confidence?: string) {
  if (confidence === 'confirmed') {
    return '已确认';
  }
  if (confidence === 'high') {
    return '高匹配';
  }
  return '中匹配';
}

function nativeSessionSourceLabel(link?: WidgetNativeSessionLink | null) {
  if (!link) {
    return '';
  }
  if (link.confidence !== 'confirmed') {
    return '自动候选';
  }
  if (link.source === 'manual') {
    return '人工确认';
  }
  if (link.source === 'auto') {
    return '自动确认';
  }
  return '已确认';
}

function nativeSessionAuditActionLabel(action?: string) {
  if (action === 'unlinked') {
    return '解除映射';
  }
  return '确认映射';
}

function nativeSessionAuditSourceLabel(source?: string | null) {
  if (source === 'manual') {
    return '人工操作';
  }
  if (source === 'auto') {
    return '自动匹配';
  }
  return source || '-';
}

function mapNativeSessionAudits(items: WidgetNativeSessionAuditItem[]): NativeSessionAuditRecord[] {
  return items.map((item) => ({
    id: item.id,
    action: item.action,
    source: item.source,
    operator: item.operator,
    createdAt: item.createdAt,
    previousTitle: item.previousTitle ?? null,
    currentTitle: item.currentTitle ?? null
  }));
}

async function createSession() {
  if (!widgetTokenValue.value || !selectedAgentId.value) {
    ElMessage.warning('请先选择用户和 Agent');
    return;
  }
  const created = await createWidgetSession(widgetTokenValue.value, {
    agentId: selectedAgentId.value,
    title: '新建测试会话'
  });
  await loadAgentContext(selectedAgentId.value, created.id);
  ElMessage.success('测试会话已创建');
}

async function removeSession(id: string) {
  if (!widgetTokenValue.value) {
    return;
  }
  await deleteWidgetSession(widgetTokenValue.value, id);
  await loadAgentContext(selectedAgentId.value);
  ElMessage.success('会话已删除');
}

async function renameSession(id: string, currentTitle: string) {
  try {
    const { value } = await ElMessageBox.prompt('请输入新的会话名称', '重命名会话', {
      inputValue: currentTitle
    });
    if (!value) {
      return;
    }
    if (!widgetTokenValue.value) {
      return;
    }
    await renameWidgetSession(widgetTokenValue.value, id, {
      title: value.trim() || currentTitle
    });
    await loadAgentContext(selectedAgentId.value, id);
    ElMessage.success('会话名称已更新');
  } catch {
    // ignore cancel
  }
}

async function confirmNativeSessionLink() {
  if (!widgetTokenValue.value || !currentSession.value?.nativeSession || !currentSession.value?.id) {
    return;
  }
  const updated = await confirmWidgetNativeSessionLink(widgetTokenValue.value, currentSession.value.id, {
    nativeSessionId: currentSession.value.nativeSession.nativeSessionId
  });
  const target = sessions.value.find((item) => item.id === updated.id);
  if (target) {
    target.nativeSession = updated.nativeSession ?? null;
  }
  if (nativeSessionAuditDrawerVisible.value) {
    await refreshNativeSessionAudits();
  }
  ElMessage.success('原生会话映射已确认');
}

async function openNativeSessionPicker() {
  if (!currentSession.value?.id || !selectedAgentId.value) {
    ElMessage.warning('请先选择平台会话');
    return;
  }
  nativeSessionDialogVisible.value = true;
  nativeSessionKeyword.value = '';
  await refreshNativeSessionCandidates();
}

async function refreshNativeSessionCandidates() {
  if (!selectedAgentId.value) {
    nativeSessionCandidates.value = [];
    selectedNativeSessionId.value = '';
    return;
  }
  nativeSessionDialogLoading.value = true;
  try {
    const response = await listNativeOpenClawSessions({
      agentId: selectedAgentId.value,
      limit: 300
    });
    nativeSessionCandidates.value = response.items.map((item) => ({
      id: item.id,
      agentId: item.agentId,
      userId: item.userId,
      userLabel: item.userLabel,
      channel: item.channel,
      title: item.title,
      preview: item.preview,
      updatedAt: item.updatedAt,
      model: item.model,
      messageCount: item.messageCount
    }));
    selectedNativeSessionId.value =
      currentSession.value?.nativeSession?.nativeSessionId ??
      filteredNativeSessionCandidates.value[0]?.id ??
      '';
  } catch (error) {
    nativeSessionCandidates.value = [];
    selectedNativeSessionId.value = '';
    ElMessage.warning(error instanceof Error ? error.message : '原生会话列表加载失败');
  } finally {
    nativeSessionDialogLoading.value = false;
  }
}

async function openNativeSessionAuditDrawer() {
  if (!currentSession.value?.id) {
    ElMessage.warning('请先选择平台会话');
    return;
  }
  nativeSessionAuditDrawerVisible.value = true;
  await refreshNativeSessionAudits();
}

async function refreshNativeSessionAudits() {
  if (!currentSession.value?.id) {
    nativeSessionAudits.value = [];
    return;
  }
  nativeSessionAuditsLoading.value = true;
  try {
    const response = await listNativeSessionAudits({
      sessionId: currentSession.value.id,
      userId: currentUser.value?.id,
      agentId: selectedAgentId.value,
      limit: 40
    });
    nativeSessionAudits.value = mapNativeSessionAudits(response.items);
  } catch (error) {
    nativeSessionAudits.value = [];
    ElMessage.warning(error instanceof Error ? error.message : '映射记录加载失败');
  } finally {
    nativeSessionAuditsLoading.value = false;
  }
}

async function confirmSelectedNativeSession() {
  if (!widgetTokenValue.value || !currentSession.value?.id || !selectedNativeSessionId.value) {
    return;
  }
  const updated = await confirmWidgetNativeSessionLink(widgetTokenValue.value, currentSession.value.id, {
    nativeSessionId: selectedNativeSessionId.value
  });
  const target = sessions.value.find((item) => item.id === updated.id);
  if (target) {
    target.nativeSession = updated.nativeSession ?? null;
  }
  if (nativeSessionAuditDrawerVisible.value) {
    await refreshNativeSessionAudits();
  }
  nativeSessionDialogVisible.value = false;
  ElMessage.success('原生会话映射已更新');
}

async function clearNativeSessionLink() {
  if (!widgetTokenValue.value || !currentSession.value?.id) {
    return;
  }
  await ElMessageBox.confirm('解除后将保留平台会话，但移除与 Hermes 原生会话的确认关联。', '解除映射', {
    type: 'warning',
    confirmButtonText: '确认解除',
    cancelButtonText: '取消'
  });
  const updated = await clearWidgetNativeSessionLink(widgetTokenValue.value, currentSession.value.id);
  const target = sessions.value.find((item) => item.id === updated.id);
  if (target) {
    target.nativeSession = updated.nativeSession ?? null;
  }
  if (nativeSessionAuditDrawerVisible.value) {
    await refreshNativeSessionAudits();
  }
  ElMessage.success('原生会话映射已解除');
}

function openFilePicker() {
  fileInputRef.value?.click();
}

function openImagePicker() {
  imageInputRef.value?.click();
}

async function onFileChange(event: Event, kind: AttachmentKind) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  if (!files.length) {
    return;
  }

  if (!widgetTokenValue.value || !selectedAgentId.value) {
    ElMessage.warning('请先选择用户和 Agent');
    input.value = '';
    return;
  }

  const uploaded = await uploadWidgetFiles(widgetTokenValue.value, {
    agentId: selectedAgentId.value,
    sessionId: selectedSessionId.value || undefined,
    files,
    kind
  });

  composerAttachments.value = [
    ...composerAttachments.value,
    ...uploaded.map((item) => ({
      id: item.uploadId,
      kind: item.kind,
      name: item.name,
      sizeLabel: `${Math.max(1, Math.round(item.size / 1024))} KB`
    }))
  ];
  input.value = '';
}

async function removeAttachment(id: string) {
  if (widgetTokenValue.value) {
    await deleteWidgetUpload(widgetTokenValue.value, id);
  }
  composerAttachments.value = composerAttachments.value.filter((item) => item.id !== id);
}

function onComposerKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    void sendPrompt();
  }
}

async function sendPrompt() {
  if (!draft.value.trim() && !composerAttachments.value.length) {
    ElMessage.warning('请输入消息或上传附件');
    return;
  }
  if (!widgetTokenValue.value || !selectedAgentId.value) {
    ElMessage.warning('请先选择用户和 Agent');
    return;
  }
  if (!currentSession.value) {
    await createSession();
  }
  isSending.value = true;
  sessionServiceStatus.value = 'loading';
  sessionServiceStatusMessage.value = `正在调用 ${selectedModel.value || '默认模型'} 发送消息，切换模型时可能需要数秒`;
  try {
    const response = await sendWidgetMessage(widgetTokenValue.value, {
      sessionId: selectedSessionId.value || undefined,
      agentId: selectedAgentId.value,
      model: selectedModel.value,
      content: draft.value.trim(),
      uploads: composerAttachments.value.map((item) => ({
        uploadId: item.id,
        kind: item.kind
      })),
      stream: false
    });
    draft.value = '';
    composerAttachments.value = [];
    await loadAgentContext(selectedAgentId.value, response.sessionId);
  } finally {
    isSending.value = false;
  }
}

function mapWidgetMessages(messages: Array<{
  id: string;
  role: string;
  content: string;
  time: string;
  uploads?: Array<{ id: string; name: string; kind: string }>;
}>): SessionMessage[] {
  return messages.map((message) => ({
    id: message.id,
    role: message.role === 'assistant' ? 'assistant' : 'user',
    content: message.content,
    time: message.time,
    attachments: message.uploads?.map((upload) => ({
      id: upload.id,
      kind: upload.kind === 'image' ? 'image' : 'file',
      name: upload.name,
      sizeLabel: ''
    }))
  }));
}

async function initializeSessionView(preferredAgentId?: string) {
  if (!currentUser.value) {
    sessions.value = [];
    sessionMessages.value = [];
    widgetTokenValue.value = '';
    contextStatus.value = 'idle';
    contextStatusMessage.value = '请选择用户后加载上下文';
    sessionServiceStatus.value = 'idle';
    sessionServiceStatusMessage.value = '等待加载会话与模型';
    return;
  }

  isInitializingView.value = true;
  widgetTokenValue.value = '';
  availableAgents.value = [];
  contextStatus.value = 'loading';
  contextStatusMessage.value = `正在初始化 ${currentUser.value.name} 的身份与授权`;
  sessionServiceStatus.value = 'idle';
  sessionServiceStatusMessage.value = '等待会话服务加载';
  try {
    const bootstrap = await exchangeWidgetToken({
      token: 'nt_admin_session_view',
      userId: currentUser.value.id,
      agentId: preferredAgentId || selectedAgentId.value || undefined,
      mode: 'widget',
      sourceApp: 'admin-session-view',
      clientNonce: `${Date.now()}`
    });

    widgetTokenValue.value = bootstrap.widgetToken;
    availableAgents.value = bootstrap.availableAgents;
    availableAgentModelOptions.value = bootstrap.modelOptions;
    selectedAgentId.value = bootstrap.defaultAgentId;
    selectedModel.value = resolvePreferredWidgetModel(bootstrap.defaultAgentId, bootstrap.modelOptions);
    contextStatus.value = 'ready';
    contextStatusMessage.value = `已识别 ${currentUser.value.name}，授权 ${bootstrap.availableAgents.length} 个 Agent`;
    if (!bootstrap.availableAgents.length || !bootstrap.defaultAgentId) {
      sessions.value = [];
      sessionMessages.value = [];
      sessionServiceStatus.value = 'idle';
      sessionServiceStatusMessage.value = '平台权限未返回可用 Agent';
      return;
    }
    await loadAgentContext(selectedAgentId.value);
  } catch (error) {
    contextStatus.value = 'error';
    contextStatusMessage.value =
      error instanceof Error ? error.message : '用户上下文初始化失败，请稍后重试';
    sessionServiceStatus.value = 'idle';
    sessionServiceStatusMessage.value = '等待用户上下文恢复后再加载';
    throw error;
  } finally {
    isInitializingView.value = false;
  }
}

async function loadAgentContext(agentId: string, preferredSessionIdArg?: string) {
  if (!widgetTokenValue.value || !agentId) {
    sessions.value = [];
    sessionMessages.value = [];
    sessionServiceStatus.value = 'idle';
    sessionServiceStatusMessage.value = '请选择 Agent 后加载会话与模型';
    return;
  }
  sessionServiceStatus.value = 'loading';
  sessionServiceStatusMessage.value = `正在加载 ${resolveAgentName(agentId)} 的会话与模型`;

  try {
    const [modelsResponse, sessionsResponse, nativeSessionsResponse] = await Promise.all([
      listWidgetAgentModels(widgetTokenValue.value, agentId),
      listWidgetSessions(widgetTokenValue.value, {
        agentId,
        keyword: keyword.value.trim() || undefined
      }),
      listNativeOpenClawSessions({
        agentId,
        keyword: keyword.value.trim() || undefined
      }).catch(() => ({ items: [], total: 0 }))
    ]);

    availableAgentModelOptions.value = modelsResponse.items;
    selectedModel.value = resolvePreferredWidgetModel(agentId, modelsResponse.items, modelsResponse.defaultModel);
    sessions.value = sessionsResponse.items.map((item) => ({
      id: item.id,
      userId: item.userId,
      agentId: item.agentId,
      title: item.title,
      preview: item.lastMessagePreview,
      updatedAt: item.updatedAt,
      model: item.model,
      nativeSession: item.nativeSession ?? null,
      messages: []
    }));

    const nextSessionId =
      sessions.value.find((item) => item.id === preferredSessionIdArg)?.id ??
      sessions.value.find((item) => item.id === preferredSessionId.value)?.id ??
      sessions.value[0]?.id ??
      '';

    skipSessionWatch.value = true;
    selectedSessionId.value = nextSessionId;
    skipSessionWatch.value = false;

    if (nextSessionId) {
      await loadSessionMessages(nextSessionId);
    } else {
      sessionMessages.value = [];
      selectedModel.value = resolvePreferredWidgetModel(agentId, modelsResponse.items, modelsResponse.defaultModel);
    }

    sessionServiceStatus.value = 'ready';
    sessionServiceStatusMessage.value = sessions.value.length
      ? `已加载 ${sessions.value.length} 条平台会话；Hermes 原生索引 ${nativeSessionsResponse.total} 条`
      : `已完成初始化，暂无平台会话；Hermes 原生索引 ${nativeSessionsResponse.total} 条`;
  } catch (error) {
    sessionServiceStatus.value = 'error';
    sessionServiceStatusMessage.value =
      error instanceof Error ? error.message : '会话上下文加载失败，请稍后重试';
    throw error;
  }
}

async function loadSessionMessages(sessionId: string) {
  if (!widgetTokenValue.value || !sessionId) {
    sessionMessages.value = [];
    return;
  }

  try {
    const detail = await getWidgetSessionMessages(widgetTokenValue.value, sessionId);
    sessionMessages.value = mapWidgetMessages(detail.messages);
    selectedModel.value = resolvePreferredWidgetModel(selectedAgentId.value, modelOptions.value, detail.session.model);
    const target = sessions.value.find((item) => item.id === sessionId);
    if (target) {
      target.nativeSession = detail.session.nativeSession ?? target.nativeSession ?? null;
    }
  } catch (error) {
    sessionServiceStatus.value = 'error';
    sessionServiceStatusMessage.value =
      error instanceof Error ? error.message : '会话消息加载失败，请稍后重试';
    throw error;
  }
}

async function retryInitializeSessionView() {
  try {
    await initializeSessionView(selectedAgentId.value || undefined);
  } catch (error) {
    ElMessage.warning(error instanceof Error ? error.message : '会话服务初始化失败');
  }
}

onMounted(async () => {
  try {
    const platformUsers = await fetchPlatformUsers();
    replaceUsers(platformUsers.items);
  } catch (error) {
    ElMessage.warning(error instanceof Error ? `平台用户加载失败：${error.message}` : '平台用户加载失败');
  }

  try {
    if (!availableUsers.value.find((item) => item.id === currentUserId.value)) {
      currentUserId.value = availableUsers.value[0]?.id ?? currentUserId.value;
    }
    await initializeSessionView();
  } catch (error) {
    ElMessage.warning(error instanceof Error ? `会话服务初始化失败：${error.message}` : '会话服务初始化失败');
  }
});
</script>

<style scoped>
.session-view-page {
  display: flex;
  flex-direction: column;
  gap: 0;
  height: calc(100vh - 118px);
  min-height: calc(100vh - 118px);
  overflow: hidden;
}

.session-view-filter-strip {
  width: min(1360px, calc(100vw - 520px));
  min-width: 0;
  margin-bottom: 12px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: color-mix(in srgb, var(--panel-bg) 92%, transparent);
  overflow-x: auto;
}

.session-view-filter-grid {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  min-width: 920px;
  gap: 10px;
}

.session-view-filter-field {
  width: 100%;
  flex: 0 0 420px;
}

.session-view-search-button {
  flex: 0 0 88px;
  height: 36px;
  padding: 0 16px;
  border-radius: 8px;
}

.session-view-search-result {
  flex: 1 1 auto;
  min-height: 36px;
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 0;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--muted);
  background: color-mix(in srgb, var(--panel-alt) 78%, transparent);
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
}

.session-view-search-result.is-empty {
  color: var(--muted);
}

.session-view-search-result-item {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
}

.session-view-search-result-item.active {
  color: var(--title);
  font-weight: 600;
}

.session-view-search-result-separator {
  color: var(--muted);
}

.session-view-console {
  height: 100%;
  min-height: 0;
  margin-top: -1px;
  border-top-left-radius: 0;
  border-top-right-radius: 0;
}

.session-view-context-bar {
  display: flex;
  align-items: center;
  gap: 0;
  margin-bottom: 0;
  padding: 8px 12px;
  min-height: 0;
  flex-wrap: wrap;
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
}

.session-view-context-label {
  color: var(--muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  margin-right: 10px;
}

.session-view-context-text {
  color: var(--text-subtle);
  font-size: 12px;
  white-space: nowrap;
  margin-left: 14px;
}

.session-view-context-agent-select {
  width: 180px;
  flex: 0 0 auto;
  margin-left: 10px;
}

.session-view-context-agent-select :deep(.el-select__wrapper) {
  min-height: 30px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--panel-alt) 92%, #111722 8%);
  border: 1px solid color-mix(in srgb, var(--line) 88%, transparent);
  box-shadow: none;
}

.session-view-context-agent-select :deep(.el-select__selected-item),
.session-view-context-agent-select :deep(.el-select__placeholder),
.session-view-context-agent-select :deep(.el-select__caret) {
  color: var(--title);
}

.session-view-context-tip {
  color: var(--muted);
  font-size: 12px;
  white-space: nowrap;
  margin-left: 12px;
}

.session-view-context-service-label {
  margin-left: 14px;
}

.session-view-context-retry {
  margin-left: 8px;
  padding: 0;
  font-size: 12px;
}

.session-view-sidebar.qingchen-session-panel {
  gap: 0;
  background: color-mix(in srgb, var(--panel-alt) 92%, transparent);
  border-right: 1px solid var(--line);
}

.session-view-sidebar :deep(.conversation-shell-sidebar-top) {
  gap: 10px;
  padding: 8px 10px 0;
}

.session-view-sidebar :deep(.conversation-shell-sidebar-top .el-input__wrapper) {
  min-height: 34px;
  padding: 0 10px;
  border-radius: 10px;
}

.session-view-sidebar :deep(.qingchen-session-list) {
  flex: 1 1 auto;
  min-height: 0;
  padding: 8px 8px 10px;
  gap: 4px;
  overflow: auto;
}

:deep(.session-view-sidebar-head),
:deep(.session-view-header) {
  display: flex;
  align-items: center;
  flex: 0 0 44px;
  height: 44px !important;
  min-height: 44px !important;
  padding: 0 10px !important;
  background: color-mix(in srgb, var(--panel-bg) 97%, var(--panel-alt) 3%);
  box-sizing: border-box;
}

:deep(.session-view-sidebar-head) {
  border-bottom: 1px solid color-mix(in srgb, var(--line) 92%, transparent);
}

:deep(.session-view-sidebar-head .qingchen-session-heading) {
  font-size: 12px;
  line-height: 1;
}

:deep(.session-view-sidebar-head .el-button) {
  width: 24px;
  height: 24px;
  min-width: 24px;
  min-height: 24px;
  padding: 0;
  border-radius: 6px;
  font-size: 14px;
}

.session-view-session-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

.session-view-main {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: color-mix(in srgb, var(--panel-bg) 98%, transparent);
}

:deep(.session-view-header) {
  gap: 8px;
  border-bottom: 1px solid color-mix(in srgb, var(--line) 92%, transparent);
  flex-wrap: nowrap;
  justify-content: space-between;
}

:deep(.session-view-header .qingchen-chat-title) {
  flex: 1 1 auto;
  min-width: 0;
  height: 28px !important;
  min-height: 28px !important;
  gap: 8px;
  align-items: center;
  font-size: 14px;
  font-weight: 600;
}

:deep(.session-view-header .qingchen-chat-actions) {
  flex: 0 0 auto;
  height: 28px !important;
  min-height: 28px !important;
  gap: 6px;
  flex-wrap: nowrap;
  align-items: center;
}

:deep(.session-view-header .qingchen-session-toggle) {
  width: 28px;
  height: 28px;
  min-width: 28px;
  border-radius: 7px;
  font-size: 14px;
}

.session-view-title-row {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 8px;
  min-width: 0;
}

.session-view-chat-title {
  color: var(--title);
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.session-view-header-inline {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.session-view-header-stack {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
}

.session-view-user-pill {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 11px;
  border-radius: 6px;
  border: 1px solid color-mix(in srgb, var(--accent) 14%, var(--line));
  background: color-mix(in srgb, var(--panel-bg) 92%, transparent);
  color: var(--title);
  font-size: 13px;
  font-weight: 600;
}

.session-view-current-agent-pill {
  display: inline-flex;
  align-items: center;
  min-height: 20px;
  padding: 0 7px;
  border-radius: 5px;
  border: 1px solid rgba(63, 181, 106, 0.24);
  background: rgba(46, 148, 85, 0.18);
  color: #8fdbab;
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  flex: 0 0 auto;
}

.session-view-native-inline {
  display: inline-flex;
  align-items: center;
  min-height: 20px;
  padding: 0 7px;
  border-radius: 5px;
  border: 1px solid color-mix(in srgb, var(--line) 88%, transparent);
  background: color-mix(in srgb, var(--panel-alt) 84%, transparent);
  color: var(--text-subtle);
  font-size: 10px;
  white-space: nowrap;
  line-height: 1;
  flex: 0 0 auto;
}

.session-view-native-inline.is-empty {
  color: var(--muted);
}

.session-view-native-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
  flex: 0 0 auto;
}

.session-view-native-action {
  padding: 0;
  min-height: 20px;
  font-size: 10px;
  line-height: 1;
}

.session-view-native-action.danger {
  color: var(--danger);
}

.session-view-native-hint.is-empty {
  color: var(--muted);
}

.session-view-thread {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  width: 100%;
  margin: 0;
  padding: 12px 12px 28px;
  background: var(--panel-bg);
  gap: 10px;
}

.session-view-console :deep(.el-select__wrapper),
.session-view-console :deep(.el-input__wrapper),
.session-view-filter-strip :deep(.el-select__wrapper),
.session-view-filter-strip :deep(.el-input__wrapper) {
  min-height: 36px;
  border-radius: 8px;
}

.session-view-head-select {
  width: 180px;
}

.session-view-sidebar-search-field :deep(.el-input__wrapper) {
  min-height: 30px;
  border-radius: 7px;
}

.session-view-sidebar-search-field {
  width: 100%;
}

.session-view-sidebar-search-field :deep(.el-input__wrapper) {
  padding: 0 10px;
  background: color-mix(in srgb, var(--panel-bg) 90%, #0f141d 10%);
  border: 1px solid color-mix(in srgb, var(--line) 88%, transparent);
  box-shadow: none;
}

.session-view-sidebar-search-field :deep(.el-input__inner) {
  font-size: 12px;
}

.session-view-session-item {
  width: 100%;
  text-align: left;
  cursor: pointer;
}

.session-view-session-item :deep(.qingchen-session-item-head) {
  position: relative;
}

.session-view-session-item :deep(.qingchen-session-item-right) {
  top: 0;
  right: 0;
  width: 100%;
  justify-content: flex-end;
}

.session-view-native-dialog :deep(.el-dialog) {
  border-radius: 12px;
}

.session-view-native-dialog-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.session-view-native-search {
  flex: 1 1 auto;
}

.session-view-native-dialog-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 12px;
  color: var(--muted);
  font-size: 12px;
}

.session-view-native-dialog-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 360px;
  max-height: 520px;
  overflow: auto;
  padding-right: 4px;
}

.session-view-native-option {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 10px;
  align-items: flex-start;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: color-mix(in srgb, var(--panel-bg) 90%, transparent);
  cursor: pointer;
  transition: border-color 0.18s ease, background 0.18s ease;
}

.session-view-native-option:hover,
.session-view-native-option.active {
  border-color: color-mix(in srgb, var(--brand) 50%, var(--line));
  background: color-mix(in srgb, var(--brand-soft) 56%, var(--panel-bg));
}

.session-view-native-option-radio {
  display: flex;
  align-items: flex-start;
  padding-top: 2px;
}

.session-view-native-option-radio :deep(.el-radio) {
  margin-right: 0;
  height: 18px;
}

.session-view-native-option-radio :deep(.el-radio__label) {
  display: none;
}

.session-view-native-option-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.session-view-native-option-title-row,
.session-view-native-option-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.session-view-native-option-title-row {
  justify-content: space-between;
}

.session-view-native-option-title {
  min-width: 0;
  color: var(--title);
  font-size: 13px;
  font-weight: 600;
}

.session-view-native-option-time,
.session-view-native-option-meta {
  color: var(--muted);
  font-size: 12px;
}

.session-view-native-option-meta {
  flex-wrap: wrap;
  gap: 8px 12px;
}

.session-view-native-option-preview {
  color: var(--text-subtle);
  font-size: 12px;
  line-height: 1.5;
}

.session-view-native-audit-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
  margin-bottom: 12px;
  color: var(--muted);
  font-size: 12px;
}

.session-view-native-audit-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 220px;
}

.session-view-native-audit-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: color-mix(in srgb, var(--panel-bg) 92%, transparent);
}

.session-view-native-audit-top,
.session-view-native-audit-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.session-view-native-audit-line {
  color: var(--text-subtle);
  font-size: 12px;
}

.session-view-native-audit-badge {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.session-view-native-audit-badge.is-linked {
  color: #0f5c3f;
  background: rgba(49, 165, 103, 0.16);
}

.session-view-native-audit-badge.is-unlinked {
  color: #915a09;
  background: rgba(213, 148, 22, 0.18);
}

.session-view-native-audit-time {
  color: var(--muted);
  font-size: 12px;
}

.session-view-message-row.is-user,
.session-view-message-row.is-assistant {
  justify-content: flex-start;
  gap: 8px;
}

.session-view-message-row.is-user {
  justify-content: flex-end;
}

.session-view-user-bubble.qingchen-bubble-user {
  max-width: min(72%, 620px);
  padding: 10px 12px;
  border-radius: 10px 10px 6px 10px;
  box-shadow: 0 10px 22px rgba(81, 96, 225, 0.2);
}

.session-view-user-content,
.session-view-answer-content {
  color: inherit;
  font: inherit;
  font-size: 12px;
  line-height: 1.6;
}

.session-view-user-content :deep(a),
.session-view-answer-content :deep(a) {
  color: inherit;
  border-bottom-color: currentColor;
}

.session-view-user-content :deep(li),
.session-view-answer-content :deep(li),
.session-view-user-content :deep(p),
.session-view-answer-content :deep(p) {
  line-height: 1.6;
}

.session-view-user-content :deep(ul),
.session-view-answer-content :deep(ul),
.session-view-user-content :deep(ol),
.session-view-answer-content :deep(ol) {
  padding-left: 16px;
}

.session-view-answer.qingchen-answer {
  width: min(100%, 700px);
  padding: 10px 12px;
  border-radius: 10px;
  transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
}

.session-view-user-bubble :deep(.qingchen-user-head),
.session-view-answer :deep(.qingchen-answer-head) {
  margin-bottom: 4px;
}

.session-view-user-bubble :deep(.qingchen-user-head) {
  font-size: 11px;
}

.session-view-answer :deep(.qingchen-answer-name) {
  font-size: 12px;
  font-weight: 700;
}

.session-view-answer :deep(.qingchen-answer-meta) {
  font-size: 11px;
}

.session-view-answer :deep(.model-badge.small) {
  min-height: 20px;
  padding: 0 8px;
  border-radius: 6px;
  font-size: 11px;
}

.session-view-avatar.qingchen-message-avatar {
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  font-size: 10px;
}

.session-view-composer.qingchen-composer.is-compact {
  position: relative;
  z-index: 2;
  flex: 0 0 auto;
  margin-top: auto;
  padding: 10px 12px 12px;
  border-top-color: color-mix(in srgb, var(--line) 82%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 94%, var(--panel-alt) 6%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
}

.session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-header) {
  display: none;
}

.session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-files.is-compact) {
  margin-bottom: 8px;
}

.session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-file.is-compact) {
  border-radius: 7px;
  border-color: color-mix(in srgb, var(--line) 86%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 88%, var(--panel-alt) 12%);
}

.session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-bar.is-compact) {
  gap: 8px;
  padding: 8px 10px;
  border-radius: 9px;
  border: 1px solid color-mix(in srgb, var(--line) 90%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 98%, var(--panel-alt) 2%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
}

.session-view-composer.qingchen-composer.is-compact :deep(.session-view-model-select .el-select__wrapper) {
  min-height: 34px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--line) 90%, transparent) !important;
  background: color-mix(in srgb, var(--panel-bg) 90%, var(--panel-alt) 10%) !important;
  box-shadow: none !important;
}

.session-view-composer.qingchen-composer.is-compact :deep(.session-view-model-select) {
  min-width: 0;
  --el-fill-color-blank: color-mix(in srgb, var(--panel-alt) 90%, #141b26 10%);
  --el-fill-color-light: color-mix(in srgb, var(--panel-alt) 92%, #10161f 8%);
  --el-disabled-bg-color: color-mix(in srgb, var(--panel-alt) 90%, #141b26 10%);
  --el-disabled-text-color: color-mix(in srgb, var(--muted) 90%, #bcc8da 10%);
  --el-text-color-placeholder: color-mix(in srgb, var(--muted) 86%, #bcc8da 14%);
  --el-text-color-regular: var(--title);
  --el-border-color: color-mix(in srgb, var(--line) 86%, transparent);
  --el-border-color-hover: color-mix(in srgb, var(--accent) 22%, var(--line));
}

.session-view-composer.qingchen-composer.is-compact :deep(.session-view-model-select .el-select__selected-item),
.session-view-composer.qingchen-composer.is-compact :deep(.session-view-model-select .el-select__placeholder),
.session-view-composer.qingchen-composer.is-compact :deep(.session-view-model-select .el-select__caret) {
  color: var(--title) !important;
}

.session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-actions) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 8px;
  width: 100%;
}

.session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-tool) {
  min-width: 84px;
  height: 34px;
  padding: 0 12px;
  border-radius: 7px;
  justify-content: center;
  border-color: color-mix(in srgb, var(--line) 90%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 90%, var(--panel-alt) 10%);
  color: color-mix(in srgb, var(--muted) 76%, #d7deeb 24%);
}

.session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-prefix.is-compact) {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--panel-alt) 78%, var(--panel-bg) 22%);
  border: 1px solid color-mix(in srgb, var(--line) 90%, transparent);
  color: var(--muted);
}

.session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-field .el-textarea__inner) {
  min-height: 32px !important;
  padding: 2px 0;
  background: transparent !important;
  color: var(--title);
  caret-color: color-mix(in srgb, var(--accent) 80%, white 20%);
}

.session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-field .el-textarea__inner::placeholder) {
  color: color-mix(in srgb, var(--muted) 86%, #a7b4c8 14%);
}

.session-view-composer.qingchen-composer.is-compact :deep(.qingchen-send-button.is-compact) {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  box-shadow: 0 8px 18px rgba(86, 104, 235, 0.2);
}

.session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-hint.is-compact) {
  margin-top: 6px;
  text-align: left;
}

body[data-theme-mode='light'] .session-view-filter-strip {
  background: #ffffff;
  border-color: #dbe3ef;
}

body[data-theme-mode='light'] .session-view-context-bar {
  background: #ffffff;
  border-color: #dbe3ef;
}

body[data-theme-mode='light'] .session-view-context-agent-select :deep(.el-select__wrapper) {
  background: #ffffff;
  border-color: #dbe3ef;
}

body[data-theme-mode='light'] .session-view-search-result {
  background: #f7f9fc;
  border-color: #dbe3ef;
}

body[data-theme-mode='light'] .session-view-native-option {
  background: #ffffff;
  border-color: #dbe3ef;
}

body[data-theme-mode='light'] .session-view-native-option:hover,
body[data-theme-mode='light'] .session-view-native-option.active {
  background: #f6f9fe;
  border-color: #7d97c6;
}

body[data-theme-mode='light'] .session-view-native-audit-item {
  background: #ffffff;
  border-color: #dbe3ef;
}

body[data-theme-mode='light'] .session-view-user-bubble.qingchen-bubble-user {
  box-shadow: 0 10px 22px rgba(100, 113, 234, 0.18);
}

body[data-theme-mode='light'] .session-view-answer.qingchen-answer {
  background: #f7f9fd;
  border-color: #d6deeb;
}

body[data-theme-mode='light'] .session-view-sidebar-search-field :deep(.el-input__wrapper) {
  background: #ffffff;
  border-color: #dbe3ef;
}

body[data-theme-mode='light'] .session-view-composer.qingchen-composer.is-compact {
  background: #ffffff;
}

body[data-theme-mode='light'] .session-view-composer.qingchen-composer.is-compact :deep(.session-view-model-select .el-select__wrapper) {
  background: #f7f9fc !important;
  border-color: #dbe3ef !important;
}

body[data-theme-mode='light'] .session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-tool) {
  background: #f7f9fc;
  border-color: #dbe3ef;
  color: #526277;
}

body[data-theme-mode='light'] .session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-bar.is-compact) {
  background: #fbfcfe;
  border-color: #dbe3ef;
}

body[data-theme-mode='light'] .session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-file.is-compact) {
  background: #f7f9fc;
  border-color: #dbe3ef;
}

@media (max-width: 960px) {
  .session-view-filter-strip {
    width: 100%;
  }

  .qingchen-chat-title {
    width: 100%;
  }

  .session-view-session-tools,
  .qingchen-composer-actions {
    flex-wrap: wrap;
  }

  .session-view-head-select {
    width: 100%;
  }

  .session-view-context-bar {
    align-items: flex-start;
  }

  .session-view-context-agent-select {
    width: 100%;
  }

  .session-view-context-divider {
    display: none;
  }

  .session-view-native-dialog-summary,
  .session-view-native-option-title-row,
  .session-view-native-audit-top,
  .session-view-native-audit-line {
    flex-direction: column;
    align-items: flex-start;
  }

  :deep(.session-view-header) {
    padding: 0 10px !important;
  }

  .session-view-composer.qingchen-composer.is-compact :deep(.qingchen-composer-actions) {
    grid-template-columns: 1fr;
  }
}
</style>
