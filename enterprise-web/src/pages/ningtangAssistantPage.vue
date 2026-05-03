<template>
  <div class="qingchen-page assistant-workbench">
    <ConversationShell
      panel-class="assistant-console"
      sidebar-class="assistant-sidebar"
      sidebar-head-class="assistant-sidebar-head"
      main-class="assistant-main"
      header-class="assistant-chat-head"
      stage-class="assistant-stage"
      composer-class="assistant-composer"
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
        <el-input v-model="keyword" placeholder="搜索会话..." clearable />
      </template>

      <template #session-list>
        <div v-for="session in filteredSessions" :key="session.id">
          <CompactSessionListItem
            class="assistant-session-item"
            :title="session.title"
            :time="session.updatedAt"
            :active="selectedSessionId === session.id"
            @select="selectedSessionId = session.id"
          >
            <template #tools>
              <div class="assistant-session-item-tools">
                <el-button
                  text
                  class="qingchen-session-delete"
                  @click.stop="renameSession(session.id, session.title)"
                >
                  <el-icon><EditPen /></el-icon>
                </el-button>
                <el-button
                  text
                  class="qingchen-session-delete"
                  @click.stop="removeSession(session.id)"
                >
                  <el-icon><Delete /></el-icon>
                </el-button>
              </div>
            </template>
          </CompactSessionListItem>
        </div>

        <div v-if="!filteredSessions.length" class="assistant-empty-list qingchen-empty-hint">
          当前筛选条件下没有历史会话
        </div>
      </template>

      <template #title>
        <div class="assistant-header-title">
          <div class="assistant-header-logo">宁</div>
          <button
            type="button"
            class="assistant-status-dot-button"
            :class="`is-${assistantConnectionTone}`"
            :title="assistantConnectionTooltip"
            @click="openAssistantSettings"
          />
          <span class="assistant-connection-label">
            {{ currentAssistantModelLabel }}
          </span>
        </div>
      </template>

      <template #actions>
        <div class="assistant-header-actions">
          <div class="qingchen-modebar assistant-modebar">
            <button
              v-for="mode in assistantModes"
              :key="mode.value"
              type="button"
              class="qingchen-mode-tab"
              :class="{ active: assistantMode === mode.value }"
              @click="assistantMode = mode.value"
            >
              <el-icon><component :is="mode.icon" /></el-icon>
              <span>{{ mode.label }}</span>
            </button>
          </div>
        </div>
      </template>

      <template #stage>
        <div v-if="!visibleSessionItems.length" class="qingchen-empty-state">
          <div class="qingchen-template-grid">
            <button
              v-for="template in promptTemplates"
              :key="template.key"
              type="button"
              class="qingchen-template-card"
              @click="triggerTemplate(template)"
            >
              <div class="qingchen-template-icon">
                <el-icon><component :is="template.icon" /></el-icon>
              </div>
              <div class="qingchen-template-content">
                <div class="qingchen-template-title">{{ template.title }}</div>
                <div class="qingchen-template-desc">{{ template.desc }}</div>
              </div>
            </button>
          </div>
        </div>

        <div v-else ref="assistantThreadRef" class="qingchen-thread">
          <div
            v-for="item in visibleSessionItems"
            :key="item.id"
            class="qingchen-thread-item"
            :class="`is-${item.type}`"
          >
            <template v-if="item.type === 'user'">
              <div class="assistant-message-row qingchen-message-row is-user">
                <div class="qingchen-bubble-user assistant-user-bubble is-compact">
                  <MessageMetaHeader variant="user" title="管理员" :time="item.time" />
                  <div v-if="item.attachments?.length" class="qingchen-user-attachments">
                    <div
                      v-for="attachment in item.attachments"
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
                  <RichMessageContent
                    class="qingchen-bubble-text assistant-user-text assistant-user-rich"
                    :content="item.content"
                  />
                </div>
                <div class="assistant-message-avatar qingchen-message-avatar is-user" aria-label="用户消息">
                  <el-icon><UserFilled /></el-icon>
                </div>
              </div>
            </template>

            <template v-else>
              <div class="assistant-message-row qingchen-message-row is-answer">
                <div class="assistant-message-avatar qingchen-message-avatar is-answer" aria-label="宁唐助手回复">AI</div>
                <div class="qingchen-answer is-compact assistant-answer-card" :class="item.status ? `is-${item.status}` : ''">
                  <MessageMetaHeader
                    title="宁唐助手"
                    :time="item.time"
                    :inline-meta="true"
                    :meta-extra="modeLabel(currentSession.mode)"
                  />
                  <RichMessageContent
                    v-if="buildAssistantRichContent(item)"
                    class="qingchen-answer-summary assistant-answer-rich"
                    :content="buildAssistantRichContent(item)"
                  />
                  <div v-if="item.note" class="assistant-answer-note" :class="item.status ? `is-${item.status}` : ''">
                    <span v-if="item.status === 'pending'" class="widget-thinking-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                    <span>{{ item.note }}</span>
                  </div>
                </div>
              </div>
            </template>
          </div>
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
          :selected-model="settingsForm.model"
          :model-options="composerModelOptions"
          select-class="assistant-composer-select qingchen-composer-select"
          :attachments="composerAttachments"
          placeholder="描述问题，粘贴日志、截图或错误信息……"
          hint=""
          :rows="1"
          :sending="isSending"
          :action-disabled="isUploadingAttachments"
          @update:selected-model="handleAssistantModelSelect"
          @pick-image="openImagePicker"
          @pick-file="openFilePicker"
          @remove-attachment="removeAttachment"
          @keydown="onComposerKeydown"
          @send="sendPrompt"
        >
          <template #actions-extra>
            <el-popover
              v-model:visible="skillPopoverVisible"
              placement="top-start"
              trigger="click"
              :width="380"
              popper-class="assistant-skill-popover"
            >
              <template #reference>
                <button
                  type="button"
                  class="qingchen-composer-tool assistant-skill-trigger"
                  :disabled="isSending || isUploadingAttachments"
                >
                  <el-icon><Tools /></el-icon>
                  <span>快捷技能</span>
                </button>
              </template>

              <div class="assistant-skill-grid">
                <button
                  v-for="template in promptTemplates"
                  :key="template.key"
                  type="button"
                  class="assistant-skill-card"
                  @click="triggerTemplate(template, { autoSend: false, closePopover: true })"
                >
                  <span class="assistant-skill-card-title">{{ template.title }}</span>
                  <span class="assistant-skill-card-desc">{{ template.desc }}</span>
                </button>
              </div>
            </el-popover>
          </template>
        </ChatComposerPanel>
      </template>
    </ConversationShell>

    <el-dialog
      v-model="settingsVisible"
      title="宁唐助手 - 设置"
      width="820px"
      class="assistant-settings-dialog"
    >
      <el-tabs v-model="settingsTab">
        <el-tab-pane label="API 配置" name="api">
          <div class="assistant-api-form">
            <div class="assistant-api-row assistant-api-row-two">
              <el-form-item label="服务提供方" class="assistant-api-item assistant-api-inline-item">
                <el-select v-model="selectedProvider" @change="selectProvider">
                  <el-option
                    v-for="provider in assistantServiceOptions"
                    :key="provider.key"
                    :label="provider.label"
                    :value="provider.key"
                  />
                </el-select>
              </el-form-item>
              <el-form-item
                v-if="isCustomAssistantProvider"
                label="接口类型"
                class="assistant-api-item assistant-api-inline-item"
              >
                <el-select v-model="settingsForm.apiType">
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
                <el-input v-model="settingsForm.baseUrl" />
              </el-form-item>
            </div>

            <div class="assistant-api-row assistant-api-row-fetch">
              <el-form-item label="API KEY" class="assistant-api-item assistant-api-inline-item">
                <el-input v-model="settingsForm.apiKey" show-password />
              </el-form-item>
              <div class="assistant-api-action-slot">
                <el-button
                  class="channel-outline-button compact"
                  :loading="isFetchingAssistantModels"
                  @click="fetchAssistantModels"
                >
                  获取模型清单
                </el-button>
              </div>
            </div>

            <div class="assistant-api-row assistant-api-row-models">
              <el-form-item label="模型清单" class="assistant-api-item assistant-api-inline-item">
                <el-select
                  class="assistant-model-select"
                  v-model="assistantSelectedModels"
                  multiple
                  collapse-tags
                  collapse-tags-tooltip
                  placeholder="请选择模型"
                  @change="handleAssistantModelsChange"
                >
                  <el-option
                    v-for="model in assistantAvailableModels"
                    :key="model"
                    :label="model"
                    :value="model"
                  />
                </el-select>
              </el-form-item>
              <div class="assistant-api-action-slot">
                <el-button
                  class="channel-outline-button compact"
                  :loading="isTestingAssistantService"
                  @click="testAssistantService"
                >
                  模型服务测试
                </el-button>
              </div>
            </div>

            <div class="assistant-api-row">
              <div class="assistant-selected-models-block assistant-api-inline-item">
                <div class="assistant-selected-models-label">已选模型</div>
                <div class="assistant-selected-models-card">
                  <div v-if="assistantSelectedModels.length" class="assistant-selected-models">
                    <div
                      v-for="model in assistantSelectedModels"
                      :key="model"
                      class="assistant-selected-model"
                      :class="assistantModelStatusClass(model)"
                    >
                      <span>{{ model }}</span>
                      <button
                        type="button"
                        class="assistant-selected-model-remove"
                        @click="removeAssistantModel(model)"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  <div v-else class="assistant-selected-empty">尚未选择模型</div>
                </div>
              </div>
            </div>

            <div class="model-test-status" :class="`is-${assistantTestStatus}`">
              <span class="model-test-status-label">测试结果：</span>
              <span>{{ assistantTestMessage }}</span>
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane label="工具" name="tools">
          <div class="assistant-settings-stack">
            <div class="assistant-mode-setting-panel">
              <div class="assistant-settings-label">模式设置</div>
              <div class="assistant-mode-setting-row">
                <button
                  v-for="mode in assistantModes"
                  :key="mode.value"
                  type="button"
                  class="assistant-provider-chip"
                  :class="{ active: assistantMode === mode.value }"
                  @click="assistantMode = mode.value"
                >
                  {{ mode.label }}
                </button>
              </div>
              <div class="assistant-toggle-desc">{{ currentMode.description }}</div>
            </div>

            <div v-for="tool in toolItems" :key="tool.key" class="assistant-toggle-row">
              <div>
                <div class="assistant-toggle-title">{{ tool.title }}</div>
                <div class="assistant-toggle-desc">{{ tool.desc }}</div>
              </div>
              <el-switch v-model="tool.enabled" />
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane label="人设" name="persona">
          <div class="assistant-settings-stack">
            <el-form-item label="系统提示词">
              <el-input
                v-model="settingsForm.systemPrompt"
                type="textarea"
                :rows="6"
                resize="none"
              />
            </el-form-item>
            <el-form-item label="默认回复风格">
              <el-radio-group v-model="settingsForm.responseStyle">
                <el-radio-button label="简洁" value="brief" />
                <el-radio-button label="标准" value="standard" />
                <el-radio-button label="运维详细" value="ops" />
              </el-radio-group>
            </el-form-item>
          </div>
        </el-tab-pane>

        <el-tab-pane label="知识库" name="knowledge">
          <div class="assistant-settings-stack">
            <div v-for="item in knowledgeSources" :key="item.name" class="assistant-knowledge-row">
              <div>
                <div class="assistant-toggle-title">{{ item.name }}</div>
                <div class="assistant-toggle-desc">{{ item.path }}</div>
              </div>
              <span class="model-badge small muted">{{ item.type }}</span>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>

      <template #footer>
        <div class="model-dialog-footer-actions dialog-footer-right">
          <el-button class="model-dialog-cancel" @click="settingsVisible = false">取消</el-button>
          <el-button type="primary" @click="saveAssistantSettings">保存设置</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import ChatComposerPanel from '../components/ChatComposerPanel.vue';
import CompactSessionListItem from '../components/CompactSessionListItem.vue';
import ConversationShell from '../components/ConversationShell.vue';
import MessageMetaHeader from '../components/MessageMetaHeader.vue';
import RichMessageContent from '../components/RichMessageContent.vue';
import StatusSegmentsBar from '../components/StatusSegmentsBar.vue';
import {
  ChatLineSquare,
  Connection,
  Delete,
  Document,
  EditPen,
  FolderOpened,
  Lightning,
  Memo,
  Management,
  Monitor,
  Operation,
  PictureFilled,
  Plus,
  Promotion,
  Setting,
  Tools,
  UserFilled
} from '@element-plus/icons-vue';
import {
  getDefaultModelProviderOptions,
  modelApiTypeOptions
} from '../config/modelProviders';
import {
  fetchOpenClawAgents,
  fetchOpenClawConfig,
  fetchOpenClawDiagnostics,
  fetchOpenClawRuntime,
  fetchOpenClawSessions,
  fetchRemoteModelCatalog,
  sendRemoteModelMessage,
  testRemoteModelService,
  uploadAssistantFiles,
  type OpenClawAgentsResponse,
  type OpenClawConfigResponse,
  type OpenClawDiagnosticsResponse,
  type OpenClawRuntimeResponse,
  type OpenClawSessionsResponse
} from '../services/openclawLocalApi';

type AssistantMode = 'chat' | 'plan' | 'execute' | 'infinite';

type PromptTemplate = {
  key: string;
  title: string;
  desc: string;
  prompt: string;
  recommendedMode: AssistantMode;
  tools: Array<'terminal' | 'fileOps' | 'skills'>;
  icon: object;
};

type ToolStep = {
  id: string;
  label: string;
  detail: string;
  status: 'done' | 'running' | 'error';
  statusLabel: string;
};

type UserThreadItem = {
  id: string;
  type: 'user';
  content: string;
  time: string;
  attachments?: ComposerAttachment[];
};

type ToolThreadItem = {
  id: string;
  type: 'tools';
  title: string;
  meta: string;
  steps: ToolStep[];
};

type AnswerSection = {
  title: string;
  lines: string[];
};

type AnswerThreadItem = {
  id: string;
  type: 'answer';
  time: string;
  content: string;
  status?: 'pending' | 'error' | 'done';
  note?: string;
  summary?: string;
  sections?: AnswerSection[];
};

type ThreadItem = UserThreadItem | ToolThreadItem | AnswerThreadItem;

type AssistantSession = {
  id: string;
  title: string;
  preview: string;
  updatedAt: string;
  mode: AssistantMode;
  model: string;
  items: ThreadItem[];
};

type ComposerAttachment = {
  id: string;
  name: string;
  sizeLabel: string;
  mimeType: string;
  kind: 'image' | 'file';
  uploadId?: string;
  storedName?: string;
  storedPath?: string;
  extractedTextAvailable?: boolean;
  uploadStatus?: 'uploading' | 'stored' | 'error';
  errorMessage?: string;
};

type AssistantPromptFocus = {
  logs: boolean;
  gateway: boolean;
  config: boolean;
  agents: boolean;
  workspace: boolean;
  sessions: boolean;
  channels: boolean;
  models: boolean;
};

type AssistantDiagnosticSnapshot = {
  runtime?: OpenClawRuntimeResponse;
  config?: OpenClawConfigResponse;
  agents?: OpenClawAgentsResponse;
  sessions?: OpenClawSessionsResponse;
  diagnostics?: OpenClawDiagnosticsResponse;
  failures: string[];
  skipped: string[];
};

type AssistantRemoteMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

const assistantModes: { value: AssistantMode; label: string; description: string; icon: object }[] = [
  { value: 'chat', label: '聊天', description: '以问答形式回复，不展示执行链。', icon: ChatLineSquare },
  { value: 'plan', label: '规划', description: '先给出排查计划，再进入处理建议。', icon: Memo },
  { value: 'execute', label: '执行', description: '展示检查步骤、工具链和诊断结果。', icon: Lightning },
  { value: 'infinite', label: '无限', description: '保留多轮执行权限位，后续结合源码实现。', icon: Connection }
];

const promptTemplates: PromptTemplate[] = [
  {
    key: 'config',
    title: '检查配置',
    desc: '检查 Hermes 配置文件是否正确',
    prompt: [
      '请帮我检查 Hermes 的配置文件。',
      '',
      '具体操作：',
      '1. 先确认当前 Hermes 配置目录和系统环境信息。',
      '2. 检查 ~/.hermes/ 目录结构是否完整，重点关注 config.yaml、agents、logs、backups。',
      '3. 读取并分析核心配置文件，重点检查：',
      '   - models.providers 服务商配置是否完整，baseUrl 和 apiKey 格式是否合理。',
      '   - gateway 配置是否完整，port、mode、allowedOrigins 等关键字段是否存在。',
      '   - controlUi.allowedOrigins、消息渠道、Agent 关联等是否有明显错误。',
      '4. 汇总配置健康度，明确列出异常项、风险项和建议修复动作。',
      '5. 回复时只基于真实检查结果，不要假设未读取到的配置内容。'
    ].join('\n'),
    recommendedMode: 'execute',
    tools: ['fileOps'],
    icon: Tools
  },
  {
    key: 'gateway',
    title: '诊断 Gateway',
    desc: '诊断 Gateway 运行状态',
    prompt: [
      '请帮我诊断 Hermes Gateway 的运行状态。',
      '',
      '具体操作：',
      '1. 检查当前系统环境和 Hermes 运行目录。',
      '2. 检查 Gateway 相关进程是否存在，重点关注 hermes / gateway 进程状态。',
      '3. 检查端口 18794 是否已监听，以及是否存在端口冲突。',
      '4. 结合最近日志分析 ERROR、WARN、fail、timeout 等关键词。',
      '5. 输出诊断结论：进程状态、端口状态、日志结论。',
      '6. 如发现异常，再给出建议的修复顺序和验证步骤。'
    ].join('\n'),
    recommendedMode: 'execute',
    tools: ['terminal', 'fileOps'],
    icon: Monitor
  },
  {
    key: 'workspace',
    title: '浏览目录',
    desc: '浏览 Hermes 配置目录结构',
    prompt: [
      '请帮我浏览 Hermes 的配置目录结构。',
      '',
      '具体操作：',
      '1. 确认当前主目录和 ~/.hermes 的实际路径。',
      '2. 列出 ~/.hermes 根目录的主要文件夹和文件。',
      '3. 重点说明 agents、workspace、sessions、memory、logs、backups 的作用。',
      '4. 如果存在多个 Agent，请把主要 Agent 目录一并标出来。',
      '5. 输出时按"路径 + 用途 + 维护建议"三列整理。'
    ].join('\n'),
    recommendedMode: 'execute',
    tools: ['fileOps'],
    icon: FolderOpened
  },
  {
    key: 'workspace',
    title: '浏览目录',
    desc: '浏览 Hermes 配置目录结构',
    prompt: [
      '请帮我浏览 Hermes 的配置目录结构。',
      '',
      '具体操作：',
      '1. 确认当前主目录和 ~/.hermes 的实际路径。',
      '2. 列出 ~/.hermes 根目录的主要文件夹和文件。',
      '3. 重点说明 agents、workspace、sessions、memory、logs、backups 的作用。',
      '4. 如果存在多个 Agent，请把主要 Agent 目录一并标出来。',
      '5. 输出时按“路径 + 用途 + 维护建议”三列整理。'
    ].join('\n'),
    recommendedMode: 'execute',
    tools: ['fileOps'],
    icon: FolderOpened
  },
  {
    key: 'environment',
    title: '检查环境',
    desc: '核查本地运行环境与依赖',
    prompt: [
      '请帮我检查当前系统环境是否满足 Hermes 的运行要求。',
      '',
      '具体操作：',
      '1. 核查系统类型、架构、Java、Node、npm 等基础环境。',
      '2. 检查 Hermes 所需目录权限是否正常。',
      '3. 检查关键端口占用情况，重点关注 18794。',
      '4. 检查运行依赖和基础命令是否可用。',
      '5. 输出环境评估报告，每项标注通过 / 风险 / 失败，并给出建议。'
    ].join('\n'),
    recommendedMode: 'execute',
    tools: ['terminal'],
    icon: Operation
  },
  {
    key: 'logs',
    title: '分析日志',
    desc: '分析最近日志并定位问题',
    prompt: [
      '请帮我分析 Hermes 最近的日志，找出可能的问题。',
      '',
      '具体操作：',
      '1. 确认日志目录和最近活跃的日志文件。',
      '2. 重点查看 gateway、模型调用、消息渠道、会话处理相关日志。',
      '3. 搜索 ERROR、WARN、exception、timeout、SIGTERM、fail 等关键词。',
      '4. 按启动异常、模型鉴权失败、渠道异常、端口冲突四类归纳问题。',
      '5. 输出日志分析报告，并给出排查优先级和修复建议。'
    ].join('\n'),
    recommendedMode: 'execute',
    tools: ['terminal', 'fileOps'],
    icon: Memo
  },
  {
    key: 'repair',
    title: '一键修复',
    desc: '汇总常见问题的处理建议',
    prompt: [
      '请帮我检测并整理 Hermes 常见问题的修复建议。',
      '',
      '具体操作：',
      '1. 先检查配置文件、Gateway 状态、模型配置和运行环境。',
      '2. 找出当前最可能影响平台运行的异常项。',
      '3. 针对每个异常项给出修复动作，优先包含：',
      '   - Gateway 重启',
      '   - 服务重启',
      '   - 模型重测',
      '   - 升级前备份',
      '4. 不要直接假设已经修改成功，要把建议步骤、风险和回滚点说明清楚。',
      '5. 输出时按“问题 -> 修复动作 -> 验证方式”整理。'
    ].join('\n'),
    recommendedMode: 'execute',
    tools: ['terminal', 'fileOps'],
    icon: Lightning
  },
  {
    key: 'pr',
    title: 'PR 助手',
    desc: '整理修复说明与提交建议',
    prompt: [
      '我发现了一个问题，想提交 PR 来修复它。请帮我走一遍 PR 流程。',
      '',
      '具体操作：',
      '1. 先基于当前问题和上下文，梳理问题原因与影响范围。',
      '2. 如果已有改动，请帮我归纳核心修改点和风险点。',
      '3. 输出建议的提交说明、测试点和回归验证清单。',
      '4. 生成标准 PR 草稿，包含：标题、问题描述、修复方案、影响范围、测试建议。',
      '5. 如果信息还不够，再明确告诉我还缺什么，而不是自行假设。'
    ].join('\n'),
    recommendedMode: 'execute',
    tools: ['terminal', 'fileOps'],
    icon: Promotion
  },
  {
    key: 'skills',
    title: 'Skills 管理',
    desc: '梳理技能、安装与维护建议',
    prompt: [
      '请帮我管理和梳理当前 Skills。',
      '',
      '具体操作：',
      '1. 先盘点当前可用 Skills 和主要用途。',
      '2. 识别哪些 Skills 已安装、哪些缺依赖、哪些适合当前场景。',
      '3. 对缺依赖或适合补充的 Skills，给出安装建议和注意事项。',
      '4. 汇总 Skills 的使用边界、权限边界和维护建议。',
      '5. 回复时明确区分：已确认、待确认、建议补充。'
    ].join('\n'),
    recommendedMode: 'execute',
    tools: ['skills'],
    icon: Management
  }
];

const assistantServiceOptions = getDefaultModelProviderOptions([
  'bailian-coding-openai',
  'bailian-coding-anthropic',
  'minimax-coding-anthropic',
  'zhipu-coding-openai',
  'kimi-coding-anthropic',
  'custom-template'
]);
const defaultAssistantServiceOption = assistantServiceOptions[0];
const ASSISTANT_SETTINGS_STORAGE_KEY = 'nt-openclaw-assistant-settings';

const selectedProvider = ref(defaultAssistantServiceOption?.key ?? '');
const settingsVisible = ref(false);
const settingsTab = ref('api');
const skillPopoverVisible = ref(false);
const sessionPanelCollapsed = ref(false);
const keyword = ref('');
const draft = ref('');
const assistantAvailableModels = ref<string[]>([...(defaultAssistantServiceOption?.models ?? [])]);
const assistantSelectedModels = ref<string[]>(
  defaultAssistantServiceOption?.models[0] ? [defaultAssistantServiceOption.models[0]] : []
);
const assistantModelTestMap = ref<Record<string, 'success' | 'error' | 'idle'>>(
  Object.fromEntries(
    assistantSelectedModels.value.map((model) => [model, 'idle' as const])
  )
);
const isFetchingAssistantModels = ref(false);
const isTestingAssistantService = ref(false);
const assistantTestStatus = ref<'idle' | 'success' | 'error'>('idle');
const assistantTestMessage = ref('请先获取模型清单并测试模型服务。');
const assistantContextStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle');
const assistantContextMessage = ref('待补全助手配置');
const assistantContextUpdatedAt = ref('');
const assistantServiceStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle');
const assistantServiceMessage = ref('待获取模型清单并测试模型服务');
const assistantServiceUpdatedAt = ref('');
const assistantLastServiceAction = ref<'none' | 'fetch' | 'test'>('none');
const isSending = ref(false);
const isUploadingAttachments = ref(false);
const assistantThreadRef = ref<HTMLElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const imageInputRef = ref<HTMLInputElement | null>(null);
const composerAttachments = ref<ComposerAttachment[]>([]);
const assistantMode = ref<AssistantMode>('plan');
const selectedSessionId = ref('session-new');

const sessions = ref<AssistantSession[]>([
  {
    id: 'session-new',
    title: '新建会话',
    preview: '默认提示词模板',
    updatedAt: '刚刚',
    mode: 'plan',
    model: defaultAssistantServiceOption?.models[0] ?? '',
    items: []
  },
  {
    id: 'session-config',
    title: 'Hermes 配置检查',
    preview: '检查 gateway、models.providers、allowedOrigins',
    updatedAt: '今天 10:18',
    mode: 'plan',
    model: defaultAssistantServiceOption?.models[0] ?? '',
    items: [
      {
        id: 'user-config',
        type: 'user',
        content: '请帮我检查 Hermes 的配置文件。',
        time: '10:18'
      },
      {
        id: 'answer-config',
        type: 'answer',
        time: '10:18',
        content: [
          '已按 Hermes 原生结构整理配置检查项，重点围绕 `models.providers`、`gateway` 和控制台访问配置。',
          '',
          '## 优先检查',
          '- `models.providers` 中要确认 `baseUrl` 格式和 `apiKey` 是否存在。',
          '- `gateway.mode` 必须位于 `gateway` 对象内，默认端口为 `18794`。',
          '',
          '## 常见错误',
          '- `mode` 写在顶层而不是 `gateway` 下。',
          '- `controlUi.allowedOrigins` 未配置导致控制台访问异常。'
        ].join('\n'),
        status: 'done'
      }
    ]
  }
]);

const settingsForm = reactive({
  baseUrl: defaultAssistantServiceOption?.endpoint ?? '',
  apiType: defaultAssistantServiceOption?.apiType ?? 'openai',
  apiKey: '',
  model: defaultAssistantServiceOption?.models[0] ?? '',
  temperature: 0.3,
    systemPrompt:
    '你是宁唐助手，服务平台管理员，负责 Hermes 本地服务配置核查、日志诊断、运维巡检和修复建议。',
  responseStyle: 'standard'
});

const toolItems = reactive([
  { key: 'config', title: '读取配置', desc: '读取 ~/.hermes/config.yaml 与相关 agent 配置。', enabled: true },
  { key: 'service', title: '服务诊断', desc: '检查 Gateway、本地服务、端口监听和运行状态。', enabled: true },
  { key: 'logs', title: '日志分析', desc: '读取近期日志并输出故障摘要。', enabled: true },
  { key: 'command', title: '受控执行', desc: '预留命令执行权限，正式版需绑定权限策略。', enabled: false }
]);

const knowledgeSources = [
  { name: 'Hermes 主配置', path: '~/.hermes/config.yaml', type: '配置' },
  { name: 'Gateway 文档', path: 'docs/gateway/configuration-reference.md', type: '文档' },
  { name: 'Agent 概念说明', path: 'docs/concepts/agent.md', type: '文档' }
];

type AssistantSettingsSnapshot = {
  selectedProvider: string;
  baseUrl: string;
  apiType: 'openai' | 'anthropic' | 'dashscope';
  apiKey: string;
  availableModels: string[];
  selectedModels: string[];
  model: string;
  temperature: number;
  systemPrompt: string;
  responseStyle: 'brief' | 'standard' | 'ops';
  assistantMode: AssistantMode;
  verifiedAt: string;
  verifiedModels: string[];
  toolItems: Array<{ key: string; enabled: boolean }>;
};

const currentSession = computed(() => {
  return sessions.value.find((item) => item.id === selectedSessionId.value) ?? sessions.value[0];
});

const visibleSessionItems = computed(() =>
  (currentSession.value?.items ?? []).filter((item) => item.type !== 'tools')
);

const filteredSessions = computed(() => {
  const query = keyword.value.trim().toLowerCase();
  if (!query) {
    return sessions.value;
  }
  return sessions.value.filter((session) =>
    [session.title, session.preview, session.updatedAt, modeLabel(session.mode)]
      .join(' ')
      .toLowerCase()
      .includes(query)
  );
});

const currentProviderLabel = computed(() => {
  return (
    assistantServiceOptions.find((item) => item.key === selectedProvider.value)?.label || '未选择服务提供方'
  );
});

const currentAssistantModelLabel = computed(() => {
  return settingsForm.model || assistantSelectedModels.value[0] || '未选择模型';
});
const isCustomAssistantProvider = computed(() => selectedProvider.value === 'custom-template');

const currentMode = computed(() => {
  return assistantModes.find((item) => item.value === assistantMode.value) ?? assistantModes[0];
});

const composerModelOptions = computed(() => {
  return assistantSelectedModels.value.length ? assistantSelectedModels.value : assistantAvailableModels.value;
});
const assistantContextStatusLabel = computed(() => {
  if (assistantContextStatus.value === 'loading') {
    return '加载中';
  }
  if (assistantContextStatus.value === 'error') {
    return '失败';
  }
  if (assistantContextStatus.value === 'ready') {
    return '已就绪';
  }
  return '待加载';
});
const assistantContextStatusBadgeClass = computed(() => {
  if (assistantContextStatus.value === 'loading') {
    return 'warning';
  }
  if (assistantContextStatus.value === 'error') {
    return 'danger';
  }
  if (assistantContextStatus.value === 'ready') {
    return 'success';
  }
  return 'muted';
});
const assistantServiceStatusLabel = computed(() => {
  if (assistantServiceStatus.value === 'loading') {
    return '加载中';
  }
  if (assistantServiceStatus.value === 'error') {
    return '失败';
  }
  if (assistantServiceStatus.value === 'ready') {
    return '已就绪';
  }
  return '待加载';
});
const assistantServiceStatusBadgeClass = computed(() => {
  if (assistantServiceStatus.value === 'loading') {
    return 'warning';
  }
  if (assistantServiceStatus.value === 'error') {
    return 'danger';
  }
  if (assistantServiceStatus.value === 'ready') {
    return 'success';
  }
  return 'muted';
});
const assistantConnectionTone = computed(() => {
  if (assistantServiceStatus.value === 'ready') {
    return 'success';
  }
  if (assistantServiceStatus.value === 'error' || assistantContextStatus.value === 'error') {
    return 'danger';
  }
  if (assistantServiceStatus.value === 'loading' || assistantContextStatus.value === 'loading') {
    return 'warning';
  }
  return 'muted';
});
const assistantConnectionTooltip = computed(() => {
  if (assistantServiceStatus.value === 'ready') {
    return assistantServiceMessage.value || `模型服务已就绪：${currentAssistantModelLabel.value}`;
  }
  if (assistantServiceStatus.value === 'error') {
    return `模型服务异常：${assistantServiceMessage.value || '请打开设置检查'}`;
  }
  if (assistantContextStatus.value === 'error') {
    return `助手配置异常：${assistantContextMessage.value || '请打开设置检查'}`;
  }
  if (assistantServiceStatus.value === 'loading' || assistantContextStatus.value === 'loading') {
    return '模型服务检查中，点击打开设置';
  }
  return '模型服务待配置，点击打开设置';
});

function modeLabel(mode: AssistantMode) {
  return assistantModes.find((item) => item.value === mode)?.label ?? '聊天';
}

function markAssistantStatusTime() {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(new Date());
}

async function scrollAssistantThreadToBottom() {
  await nextTick();
  const stageEl = assistantThreadRef.value?.closest('.assistant-stage') as HTMLElement | null;
  if (!stageEl) {
    return;
  }
  stageEl.scrollTop = stageEl.scrollHeight;
}

function readAssistantSettingsSnapshot() {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(ASSISTANT_SETTINGS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<AssistantSettingsSnapshot>) : null;
  } catch {
    return null;
  }
}

function saveAssistantSettingsSnapshot() {
  if (typeof window === 'undefined') {
    return;
  }
  const payload: AssistantSettingsSnapshot = {
    selectedProvider: selectedProvider.value,
    baseUrl: settingsForm.baseUrl.trim(),
    apiType: settingsForm.apiType,
    apiKey: settingsForm.apiKey.trim(),
    availableModels: [...assistantAvailableModels.value],
    selectedModels: [...assistantSelectedModels.value],
    model: settingsForm.model,
    temperature: settingsForm.temperature,
    systemPrompt: settingsForm.systemPrompt,
    responseStyle: settingsForm.responseStyle as AssistantSettingsSnapshot['responseStyle'],
    assistantMode: assistantMode.value,
    verifiedAt: assistantServiceUpdatedAt.value || markAssistantStatusTime(),
    verifiedModels: [...assistantSelectedModels.value],
    toolItems: toolItems.map((item) => ({
      key: item.key,
      enabled: item.enabled
    }))
  };
  window.localStorage.setItem(ASSISTANT_SETTINGS_STORAGE_KEY, JSON.stringify(payload));
}

function loadAssistantSettingsSnapshot() {
  const snapshot = readAssistantSettingsSnapshot();
  if (!snapshot) {
    return;
  }

  const provider =
    assistantServiceOptions.find((item) => item.key === snapshot.selectedProvider) ??
    defaultAssistantServiceOption;

  if (!provider) {
    return;
  }

  selectedProvider.value = provider.key;
  settingsForm.baseUrl = snapshot.baseUrl?.trim() || provider.endpoint;
  settingsForm.apiType =
    provider.key === 'custom-template'
      ? snapshot.apiType ?? provider.apiType
      : provider.apiType;
  settingsForm.apiKey = snapshot.apiKey ?? '';

  const baseAvailableModels = snapshot.availableModels?.length
    ? snapshot.availableModels
    : provider.models;
  assistantAvailableModels.value = [...baseAvailableModels];

  const selectedModels = (snapshot.selectedModels ?? []).filter((model) =>
    assistantAvailableModels.value.includes(model)
  );
  assistantSelectedModels.value = selectedModels.length
    ? [...selectedModels]
    : provider.models[0]
      ? [provider.models[0]]
      : [];

  const restoredModel = snapshot.model?.trim() || assistantSelectedModels.value[0] || '';
  settingsForm.model =
    restoredModel && assistantAvailableModels.value.includes(restoredModel)
      ? restoredModel
      : assistantSelectedModels.value[0] || '';
  settingsForm.temperature =
    typeof snapshot.temperature === 'number' ? snapshot.temperature : settingsForm.temperature;
  settingsForm.systemPrompt = snapshot.systemPrompt?.trim() || settingsForm.systemPrompt;
  settingsForm.responseStyle =
    snapshot.responseStyle === 'brief' || snapshot.responseStyle === 'ops' || snapshot.responseStyle === 'standard'
      ? snapshot.responseStyle
      : 'standard';
  assistantMode.value = snapshot.assistantMode ?? assistantMode.value;

  const toolMap = new Map((snapshot.toolItems ?? []).map((item) => [item.key, item.enabled]));
  toolItems.forEach((item) => {
    if (toolMap.has(item.key)) {
      item.enabled = Boolean(toolMap.get(item.key));
    }
  });

  const verifiedModelSet = new Set(snapshot.verifiedModels ?? []);
  assistantModelTestMap.value = Object.fromEntries(
    assistantSelectedModels.value.map((model) => [
      model,
      verifiedModelSet.has(model) ? ('success' as const) : ('idle' as const)
    ])
  );
  assistantTestStatus.value = verifiedModelSet.size ? 'success' : 'idle';
  assistantTestMessage.value = verifiedModelSet.size
    ? '已加载已保存设置，正在校验当前模型服务。'
    : '已加载已保存设置，请测试模型服务。';
  evaluateAssistantContextStatus();
  assistantServiceStatus.value = verifiedModelSet.size ? 'loading' : 'idle';
  assistantServiceMessage.value = verifiedModelSet.size
    ? `已加载已保存设置，正在校验当前模型${snapshot.verifiedAt ? ` · 上次测试 ${snapshot.verifiedAt}` : ''}`
    : '已加载已保存设置，请测试模型服务。';
  assistantServiceUpdatedAt.value = markAssistantStatusTime();
}

function openAssistantSettings() {
  settingsTab.value = 'api';
  settingsVisible.value = true;
}

function hasCompleteAssistantConfig() {
  return Boolean(
    selectedProvider.value &&
    settingsForm.baseUrl.trim() &&
    settingsForm.apiKey.trim() &&
    assistantSelectedModels.value.length
  );
}

function isValidApiKeyForRequest(value: string) {
  const normalized = value.trim();
  if (!normalized) {
    return false;
  }
  return /^[\x20-\x7E]+$/.test(normalized);
}

function evaluateAssistantContextStatus() {
  if (!selectedProvider.value) {
    assistantContextStatus.value = 'idle';
    assistantContextMessage.value = '待选择服务提供方';
  } else if (!settingsForm.baseUrl.trim()) {
    assistantContextStatus.value = 'idle';
    assistantContextMessage.value = '待填写 API Base URL';
  } else if (!settingsForm.apiKey.trim()) {
    assistantContextStatus.value = 'idle';
    assistantContextMessage.value = '待填写 API Key';
  } else if (!assistantSelectedModels.value.length) {
    assistantContextStatus.value = 'idle';
    assistantContextMessage.value = '待选择至少 1 个模型';
  } else {
    assistantContextStatus.value = 'ready';
    assistantContextMessage.value = `${assistantServiceOptions.find((item) => item.key === selectedProvider.value)?.label ?? '当前服务'} 已配置，待测试模型服务`;
  }
  assistantContextUpdatedAt.value = markAssistantStatusTime();
}

function resetAssistantServiceStatus(message = '配置已变更，请重新获取模型清单并测试模型服务。') {
  assistantServiceStatus.value = 'idle';
  assistantServiceMessage.value = message;
  assistantServiceUpdatedAt.value = markAssistantStatusTime();
}

function updateAssistantStatusByCurrentModel() {
  const currentModel = settingsForm.model.trim();
  if (!currentModel) {
    resetAssistantServiceStatus('请先选择模型。');
    return;
  }
  const currentStatus = assistantModelTestMap.value[currentModel] ?? 'idle';
  if (currentStatus === 'success') {
    assistantServiceStatus.value = 'ready';
    assistantServiceMessage.value = `${currentModel} 已测试通过`;
    assistantServiceUpdatedAt.value = markAssistantStatusTime();
    assistantTestStatus.value = 'success';
    assistantTestMessage.value = `${currentModel} 已测试通过。`;
    return;
  }
  if (currentStatus === 'error') {
    assistantServiceStatus.value = 'error';
    assistantServiceMessage.value = `${currentModel} 测试失败，请重新测试模型服务`;
    assistantServiceUpdatedAt.value = markAssistantStatusTime();
    assistantTestStatus.value = 'error';
    assistantTestMessage.value = `${currentModel} 测试失败，请重新测试模型服务。`;
    return;
  }
  resetAssistantServiceStatus(`${currentModel} 待测试，请重新测试模型服务。`);
  assistantTestStatus.value = 'idle';
  assistantTestMessage.value = `${currentModel} 待测试，请重新测试模型服务。`;
}

function handleAssistantModelSelect(model: string) {
  settingsForm.model = model;
  updateAssistantStatusByCurrentModel();
}

async function verifyCurrentAssistantModelOnLoad() {
  if (
    !selectedProvider.value ||
    !settingsForm.baseUrl.trim() ||
    !settingsForm.apiKey.trim() ||
    !settingsForm.model.trim()
  ) {
    return;
  }
  if (!isValidApiKeyForRequest(settingsForm.apiKey)) {
    assistantServiceStatus.value = 'error';
    assistantServiceMessage.value = '当前 API Key 不合法，请重新保存配置';
    assistantServiceUpdatedAt.value = markAssistantStatusTime();
    return;
  }

  assistantServiceStatus.value = 'loading';
  assistantServiceMessage.value = `正在校验 ${settingsForm.model} 模型服务`;
  assistantServiceUpdatedAt.value = markAssistantStatusTime();

  try {
    const data = await testRemoteModelService({
      endpoint: settingsForm.baseUrl.trim(),
      apiType: settingsForm.apiType,
      apiKey: settingsForm.apiKey.trim(),
      models: [settingsForm.model.trim()]
    });
    assistantModelTestMap.value = {
      ...assistantModelTestMap.value,
      [settingsForm.model.trim()]: 'success'
    };
    assistantTestStatus.value = 'success';
    assistantTestMessage.value = data.message || `${settingsForm.model} 校验通过。`;
    assistantServiceStatus.value = 'ready';
    assistantServiceMessage.value = data.message || `${settingsForm.model} 校验通过`;
    assistantServiceUpdatedAt.value = markAssistantStatusTime();
  } catch (error) {
    assistantModelTestMap.value = {
      ...assistantModelTestMap.value,
      [settingsForm.model.trim()]: 'error'
    };
    assistantTestStatus.value = 'error';
    assistantTestMessage.value = error instanceof Error ? error.message : '模型服务校验失败。';
    assistantServiceStatus.value = 'error';
    assistantServiceMessage.value = assistantTestMessage.value;
    assistantServiceUpdatedAt.value = markAssistantStatusTime();
  }
}

function nowTime() {
  return new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

function createSession() {
  const id = `session-${Date.now()}`;
  sessions.value.unshift({
    id,
    title: '新建会话',
    preview: '默认提示词模板',
    updatedAt: '刚刚',
    mode: assistantMode.value,
    model: settingsForm.model || assistantSelectedModels.value[0] || '',
    items: []
  });
  selectedSessionId.value = id;
}

async function renameSession(id: string, currentTitle: string) {
  try {
    const { value } = await ElMessageBox.prompt('请输入新的会话名称', '重命名会话', {
      confirmButtonText: '保存',
      cancelButtonText: '取消',
      inputValue: currentTitle,
      inputPattern: /\S+/,
      inputErrorMessage: '会话名称不能为空'
    });
    const session = sessions.value.find((item) => item.id === id);
    if (!session) {
      return;
    }
    session.title = value.trim();
    ElMessage.success('会话已重命名。');
  } catch {
    // noop
  }
}

function removeSession(id: string) {
  if (sessions.value.length === 1) {
    ElMessage.warning('请至少保留一个会话。');
    return;
  }

  const targetIndex = sessions.value.findIndex((item) => item.id === id);
  if (targetIndex === -1) {
    return;
  }

  sessions.value.splice(targetIndex, 1);

  if (selectedSessionId.value === id) {
    selectedSessionId.value = sessions.value[0].id;
  }

  ElMessage.success('会话已删除。');
}

function shouldAutoSwitchTemplateMode(template: PromptTemplate) {
  return template.tools.length > 0 && assistantMode.value === 'chat';
}

async function triggerTemplate(
  template: PromptTemplate,
  options: { autoSend?: boolean; closePopover?: boolean } = {}
) {
  const { autoSend = false, closePopover = false } = options;
  const shouldAutoSwitch = shouldAutoSwitchTemplateMode(template);

  if (shouldAutoSwitch) {
    assistantMode.value = 'execute';
    ElMessage.info('该快捷技能需要检查能力，已自动切换到执行模式。');
  } else if (assistantMode.value !== template.recommendedMode) {
    assistantMode.value = template.recommendedMode;
  }

  draft.value = template.prompt;

  if (closePopover) {
    skillPopoverVisible.value = false;
  }

  if (autoSend) {
    await sendPrompt();
  }
}

function selectProvider(providerKey: string) {
  const option = assistantServiceOptions.find((item) => item.key === providerKey);
  if (!option) {
    return;
  }
  selectedProvider.value = providerKey;
  settingsForm.baseUrl = option.endpoint;
  settingsForm.apiType = option.apiType;
  assistantAvailableModels.value = [...option.models];
  assistantSelectedModels.value = option.models[0] ? [option.models[0]] : [];
  settingsForm.model = assistantSelectedModels.value[0] ?? '';
  assistantModelTestMap.value = Object.fromEntries(
    assistantSelectedModels.value.map((model) => [model, 'idle' as const])
  );
  assistantTestStatus.value = 'idle';
  assistantTestMessage.value = '服务已切换，请重新获取模型清单并测试模型服务。';
  assistantLastServiceAction.value = 'none';
  evaluateAssistantContextStatus();
  resetAssistantServiceStatus();
}

async function fetchAssistantModels() {
  if (!settingsForm.baseUrl.trim()) {
    ElMessage.warning('请先填写 API Base URL。');
    return;
  }
  if (!settingsForm.apiKey.trim()) {
    ElMessage.warning('请先填写 API Key 后再获取模型清单。');
    return;
  }
  if (!isValidApiKeyForRequest(settingsForm.apiKey)) {
    ElMessage.warning('API Key 不能为空，且不能包含中文或特殊占位符。');
    return;
  }

  isFetchingAssistantModels.value = true;
  assistantLastServiceAction.value = 'fetch';
  assistantTestStatus.value = 'idle';
  assistantTestMessage.value = '正在获取模型清单...';
  assistantContextStatus.value = 'loading';
  assistantContextMessage.value = '正在刷新模型提供方配置';
  assistantContextUpdatedAt.value = markAssistantStatusTime();
  assistantServiceStatus.value = 'loading';
  assistantServiceMessage.value = '正在获取模型清单';
  assistantServiceUpdatedAt.value = markAssistantStatusTime();

  try {
    const data = await fetchRemoteModelCatalog({
      endpoint: settingsForm.baseUrl.trim(),
      apiType: settingsForm.apiType,
      apiKey: settingsForm.apiKey.trim()
    });
    assistantAvailableModels.value = [...data.models];
    if (!assistantSelectedModels.value.length && assistantAvailableModels.value.length) {
      assistantSelectedModels.value = [assistantAvailableModels.value[0]];
    }
    assistantSelectedModels.value = assistantSelectedModels.value.filter((model) =>
      assistantAvailableModels.value.includes(model)
    );
    settingsForm.model = assistantSelectedModels.value[0] ?? '';
    assistantModelTestMap.value = Object.fromEntries(
      assistantSelectedModels.value.map((model) => [model, 'idle' as const])
    );
    evaluateAssistantContextStatus();
    assistantServiceStatus.value = 'idle';
    assistantTestMessage.value = data.models.length
      ? `已获取 ${data.models.length} 个模型，可继续测试模型服务。`
      : '未获取到模型，请检查服务地址或鉴权信息。';
    assistantServiceMessage.value = assistantTestMessage.value;
    assistantServiceUpdatedAt.value = markAssistantStatusTime();
    ElMessage.success(`模型清单已更新，共 ${data.models.length} 个模型。`);
  } catch (error) {
    assistantContextStatus.value = hasCompleteAssistantConfig() ? 'ready' : 'error';
    assistantContextMessage.value =
      error instanceof Error ? `配置可用，但获取模型失败：${error.message}` : '获取模型清单失败，请检查配置。';
    assistantContextUpdatedAt.value = markAssistantStatusTime();
    assistantServiceStatus.value = 'error';
    assistantTestStatus.value = 'error';
    assistantTestMessage.value = error instanceof Error ? error.message : '获取模型清单失败。';
    assistantServiceMessage.value = assistantTestMessage.value;
    assistantServiceUpdatedAt.value = markAssistantStatusTime();
    ElMessage.error(assistantTestMessage.value);
  } finally {
    isFetchingAssistantModels.value = false;
  }
}

async function testAssistantService() {
  if (!settingsForm.baseUrl.trim() || !settingsForm.apiKey.trim() || !assistantSelectedModels.value.length) {
    assistantTestStatus.value = 'error';
    assistantModelTestMap.value = Object.fromEntries(
      assistantSelectedModels.value.map((model) => [model, 'error' as const])
    );
    assistantTestMessage.value = '请先补全 API Base URL、API Key，并选择至少一个模型。';
    ElMessage.warning('请先补全 API Base URL、API Key，并选择至少一个模型。');
    return;
  }
  if (!isValidApiKeyForRequest(settingsForm.apiKey)) {
    assistantTestStatus.value = 'error';
    assistantTestMessage.value = 'API Key 不能为空，且不能包含中文或特殊占位符。';
    ElMessage.warning(assistantTestMessage.value);
    return;
  }

  isTestingAssistantService.value = true;
  assistantLastServiceAction.value = 'test';
  assistantTestStatus.value = 'idle';
  assistantTestMessage.value = '正在测试模型服务...';
  assistantServiceStatus.value = 'loading';
  assistantServiceMessage.value = `正在测试 ${assistantSelectedModels.value.join('、')} 的模型服务`;
  assistantServiceUpdatedAt.value = markAssistantStatusTime();

  try {
    const data = await testRemoteModelService({
      endpoint: settingsForm.baseUrl.trim(),
      apiType: settingsForm.apiType,
      apiKey: settingsForm.apiKey.trim(),
      models: [...assistantSelectedModels.value]
    });
    assistantTestStatus.value = 'success';
    assistantModelTestMap.value = Object.fromEntries(
      assistantSelectedModels.value.map((model) => [model, 'success' as const])
    );
    settingsForm.model = assistantSelectedModels.value[0] ?? '';
    assistantTestMessage.value = data.message || `模型服务测试通过：${assistantSelectedModels.value.join('、')} 可用。`;
    assistantServiceStatus.value = 'ready';
    assistantServiceMessage.value = assistantTestMessage.value;
    assistantServiceUpdatedAt.value = markAssistantStatusTime();
    ElMessage.success(data.message || '模型服务测试通过。');
  } catch (error) {
    assistantServiceStatus.value = 'error';
    assistantTestStatus.value = 'error';
    assistantModelTestMap.value = Object.fromEntries(
      assistantSelectedModels.value.map((model) => [model, 'error' as const])
    );
    assistantTestMessage.value = error instanceof Error ? error.message : '模型服务测试失败。';
    assistantServiceMessage.value = assistantTestMessage.value;
    assistantServiceUpdatedAt.value = markAssistantStatusTime();
    ElMessage.error(assistantTestMessage.value);
  } finally {
    isTestingAssistantService.value = false;
  }
}

function saveAssistantSettings() {
  if (assistantTestStatus.value !== 'success') {
    ElMessage.warning('请先测试模型服务，通过后再保存。');
    return;
  }
  saveAssistantSettingsSnapshot();
  settingsVisible.value = false;
  ElMessage.success('宁唐助手设置已保存。');
}

function handleAssistantModelsChange(models: string[]) {
  assistantSelectedModels.value = [...models];
  settingsForm.model = assistantSelectedModels.value[0] ?? '';
  assistantModelTestMap.value = Object.fromEntries(
    assistantSelectedModels.value.map((model) => [
      model,
      assistantModelTestMap.value[model] ?? ('idle' as const)
    ])
  );
  assistantTestStatus.value = 'idle';
  assistantTestMessage.value = '模型已更新，请重新测试模型服务。';
  evaluateAssistantContextStatus();
  updateAssistantStatusByCurrentModel();
}

function removeAssistantModel(model: string) {
  handleAssistantModelsChange(assistantSelectedModels.value.filter((item) => item !== model));
}

function assistantModelStatusClass(model: string) {
  const status = assistantModelTestMap.value[model] ?? 'idle';
  if (status === 'success') {
    return 'is-success';
  }
  if (status === 'error') {
    return 'is-error';
  }
  return '';
}

function formatFileSize(size: number) {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function openFilePicker() {
  fileInputRef.value?.click();
}

function openImagePicker() {
  imageInputRef.value?.click();
}

async function onFileChange(event: Event, kind: 'image' | 'file') {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  if (!files.length) {
    return;
  }

  const tempItems = files.map((file) => ({
    id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    name: file.name,
    sizeLabel: formatFileSize(file.size),
    mimeType: file.type,
    kind,
    uploadStatus: 'uploading' as const
  }));
  composerAttachments.value = [...composerAttachments.value, ...tempItems];
  input.value = '';

  isUploadingAttachments.value = true;
  try {
    const response = await uploadAssistantFiles({
      sessionId: currentSession.value.id,
      kind,
      files
    });
    const uploadedItems = response.items.map((item, index) => ({
      id: item.uploadId,
      uploadId: item.uploadId,
      name: item.name,
      sizeLabel: item.sizeLabel,
      mimeType: item.contentType,
      kind: item.kind,
      storedName: item.storedName,
      storedPath: item.storedPath,
      extractedTextAvailable: item.extractedTextAvailable,
      uploadStatus: 'stored' as const
    }));
    const tempIds = new Set(tempItems.map((item) => item.id));
    composerAttachments.value = [
      ...composerAttachments.value.filter((item) => !tempIds.has(item.id)),
      ...uploadedItems
    ];
    ElMessage.success(`已上传 ${uploadedItems.length} 个附件`);
  } catch (error) {
    const message = error instanceof Error ? error.message : '附件上传失败';
    const tempIds = new Set(tempItems.map((item) => item.id));
    composerAttachments.value = composerAttachments.value.filter((item) => !tempIds.has(item.id));
    ElMessage.error(message);
  } finally {
    isUploadingAttachments.value = false;
  }
}

function removeAttachment(id: string) {
  composerAttachments.value = composerAttachments.value.filter((item) => item.id !== id);
}

function detectAssistantFocus(prompt: string): AssistantPromptFocus {
  const source = prompt.toLowerCase();
  return {
    logs: /日志|log|warn|error|报错|失败/.test(source),
    gateway: /gateway|网关|端口|18789|rpc|控制台/.test(source),
    config: /配置|config|config\.yaml|providers|模型配置/.test(source),
    agents: /agent|智能体|子agent|子智能体|继承/.test(source),
    workspace: /workspace|目录|文件|备份|恢复|memory|记忆/.test(source),
    sessions: /会话|session|历史消息|聊天记录/.test(source),
    channels: /渠道|飞书|企业微信|钉钉|qq|微信/.test(source),
    models: /模型|provider|api key|base url|鉴权/.test(source)
  };
}

function isToolEnabled(key: string) {
  return toolItems.find((item) => item.key === key)?.enabled !== false;
}

function collectSkippedSources(focus: AssistantPromptFocus) {
  const skipped: string[] = [];
  if (!isToolEnabled('service')) {
    skipped.push('服务诊断已关闭，未读取本地运行状态');
  }
  if (!isToolEnabled('config')) {
    skipped.push('读取配置已关闭，未读取主配置与 Agent 配置');
  }
  if (focus.logs && !isToolEnabled('logs')) {
    skipped.push('日志分析已关闭，未读取运行输出与会话摘要');
  }
  if (focus.logs && isToolEnabled('logs')) {
    skipped.push('当前版本尚未直接读取 Hermes 日志文件，仅分析运行输出和会话摘要');
  }
  if (composerAttachments.value.length) {
    skipped.push(`已收到 ${composerAttachments.value.length} 个附件，但当前版本尚未解析附件内容`);
  }
  return skipped;
}

async function collectAssistantDiagnostics(focus: AssistantPromptFocus) {
  const snapshot: AssistantDiagnosticSnapshot = {
    failures: [],
    skipped: collectSkippedSources(focus)
  };

  const tasks: Array<Promise<void>> = [];

  if (isToolEnabled('service')) {
    tasks.push(
      fetchOpenClawRuntime()
        .then((payload) => {
          snapshot.runtime = payload;
        })
        .catch((error) => {
          snapshot.failures.push(`运行状态读取失败：${error instanceof Error ? error.message : '未知错误'}`);
        })
    );
  }

  if (isToolEnabled('config')) {
    tasks.push(
      fetchOpenClawConfig()
        .then((payload) => {
          snapshot.config = payload;
        })
        .catch((error) => {
          snapshot.failures.push(`主配置读取失败：${error instanceof Error ? error.message : '未知错误'}`);
        })
    );
    tasks.push(
      fetchOpenClawAgents()
        .then((payload) => {
          snapshot.agents = payload;
        })
        .catch((error) => {
          snapshot.failures.push(`Agent 配置读取失败：${error instanceof Error ? error.message : '未知错误'}`);
        })
    );
  }

  if (isToolEnabled('logs') || focus.sessions || focus.logs) {
    tasks.push(
      fetchOpenClawSessions()
        .then((payload) => {
          snapshot.sessions = payload;
        })
        .catch((error) => {
          snapshot.failures.push(`会话摘要读取失败：${error instanceof Error ? error.message : '未知错误'}`);
        })
    );
  }

  if (isToolEnabled('logs') || isToolEnabled('config') || focus.logs || focus.config || focus.gateway) {
    tasks.push(
      fetchOpenClawDiagnostics()
        .then((payload) => {
          snapshot.diagnostics = payload;
        })
        .catch((error) => {
          snapshot.failures.push(`诊断汇总读取失败：${error instanceof Error ? error.message : '未知错误'}`);
        })
    );
  }

  await Promise.all(tasks);
  return snapshot;
}

function buildAssistantToolSteps(snapshot: AssistantDiagnosticSnapshot, focus: AssistantPromptFocus): ToolStep[] {
  const steps: ToolStep[] = [];

  if (snapshot.runtime) {
    steps.push({
      id: 'runtime',
      label: '服务状态',
      detail: `${snapshot.runtime.service.name} ${snapshot.runtime.service.version} · ${snapshot.runtime.runtime.statusLabel}`,
      status: 'done',
      statusLabel: '完成'
    });
  } else if (isToolEnabled('service')) {
    steps.push({
      id: 'runtime',
      label: '服务状态',
      detail: snapshot.failures.find((item) => item.includes('运行状态')) ?? '运行状态读取失败',
      status: 'error',
      statusLabel: '失败'
    });
  }

  if (snapshot.config) {
    steps.push({
      id: 'config',
      label: '读取配置',
      detail: `${snapshot.config.path} · ${snapshot.config.summary.providers.length} 个模型提供方`,
      status: 'done',
      statusLabel: '完成'
    });
  } else if (isToolEnabled('config')) {
    steps.push({
      id: 'config',
      label: '读取配置',
      detail: snapshot.failures.find((item) => item.includes('主配置')) ?? '主配置读取失败',
      status: 'error',
      statusLabel: '失败'
    });
  }

  if (snapshot.agents) {
    steps.push({
      id: 'agents',
      label: 'Agent 比对',
      detail: `已读取 ${snapshot.agents.items.length} 个 Agent 配置`,
      status: 'done',
      statusLabel: '完成'
    });
  } else if (isToolEnabled('config')) {
    steps.push({
      id: 'agents',
      label: 'Agent 比对',
      detail: snapshot.failures.find((item) => item.includes('Agent 配置')) ?? 'Agent 配置读取失败',
      status: 'error',
      statusLabel: '失败'
    });
  }

  if (snapshot.diagnostics) {
    steps.push({
      id: 'validation',
      label: '配置校验',
      detail: snapshot.diagnostics.validation.valid
        ? `校验通过 · ${snapshot.diagnostics.validation.path}`
        : `校验失败 · ${snapshot.diagnostics.validation.error || '请检查配置项'}`,
      status: snapshot.diagnostics.validation.valid ? 'done' : 'error',
      statusLabel: snapshot.diagnostics.validation.valid ? '完成' : '失败'
    });
  }

  if (focus.logs || focus.sessions || snapshot.sessions) {
    if (snapshot.diagnostics?.recentLogs.available) {
      steps.push({
        id: 'logs',
        label: '近期日志',
        detail: `最近 ${snapshot.diagnostics.recentLogs.lineCount} 行，WARN ${snapshot.diagnostics.recentLogs.warnCount}，ERROR ${snapshot.diagnostics.recentLogs.errorCount}`,
        status:
          snapshot.diagnostics.recentLogs.errorCount > 0
            ? 'error'
            : snapshot.diagnostics.recentLogs.warnCount > 0
              ? 'running'
              : 'done',
        statusLabel:
          snapshot.diagnostics.recentLogs.errorCount > 0
            ? '异常'
            : snapshot.diagnostics.recentLogs.warnCount > 0
              ? '关注'
              : '完成'
      });
    } else if (focus.logs && snapshot.diagnostics) {
      steps.push({
        id: 'logs',
        label: '近期日志',
        detail: snapshot.diagnostics.recentLogs.error || '当前未读取到日志输出',
        status: 'error',
        statusLabel: '失败'
      });
    }

    if (snapshot.sessions) {
      steps.push({
        id: 'sessions',
        label: '会话摘要',
        detail: `已读取 ${snapshot.sessions.items.length} 条会话摘要`,
        status: 'done',
        statusLabel: '完成'
      });
    } else if (isToolEnabled('logs')) {
      steps.push({
        id: 'sessions',
        label: '会话摘要',
        detail: snapshot.failures.find((item) => item.includes('会话摘要')) ?? '会话摘要读取失败',
        status: 'error',
        statusLabel: '失败'
      });
    }
  }

  return steps;
}

function buildSection(title: string, lines: Array<string | undefined | false>) {
  const normalized = lines.filter((item): item is string => Boolean(item)).map((item) => item.trim()).filter(Boolean);
  return normalized.length ? { title, lines: normalized } : null;
}

function buildAssistantSummary(prompt: string, snapshot: AssistantDiagnosticSnapshot) {
  const focus = detectAssistantFocus(prompt);
  const parts: string[] = [];
  if (snapshot.runtime) {
    parts.push(`已读取本地服务状态，当前 ${snapshot.runtime.runtime.statusLabel}`);
  }
  if (snapshot.diagnostics) {
    parts.push(snapshot.diagnostics.validation.valid ? '配置校验已通过' : '配置校验未通过');
  }
  if (snapshot.config) {
    parts.push(`主配置已加载，包含 ${snapshot.config.summary.providers.length} 个模型提供方、${snapshot.config.summary.channels.length} 个渠道账号`);
  }
  if (snapshot.agents) {
    parts.push(`已识别 ${snapshot.agents.items.length} 个 Agent`);
  }
  if (snapshot.sessions && (focus.logs || focus.sessions)) {
    parts.push(`已读取 ${snapshot.sessions.items.length} 条会话摘要`);
  }
  if (!parts.length) {
    parts.push('本轮未读取到可用的本地 Hermes 数据');
  }
  if (snapshot.failures.length) {
    parts.push(`另有 ${snapshot.failures.length} 项数据读取失败`);
  }
  return `${parts.join('；')}。`;
}

function buildAssistantAnswerSections(prompt: string, snapshot: AssistantDiagnosticSnapshot): AnswerSection[] {
  const focus = detectAssistantFocus(prompt);
  const sections = [
    buildSection('本地服务', [
      snapshot.runtime
        ? `服务：${snapshot.runtime.service.name} ${snapshot.runtime.service.version}；端口：${snapshot.runtime.service.port}；状态：${snapshot.runtime.runtime.statusLabel}`
        : '',
      snapshot.runtime ? `探测：${snapshot.runtime.runtime.probeSummary}` : '',
      snapshot.runtime?.runtime.issues.length
        ? `风险：${snapshot.runtime.runtime.issues.join('；')}`
        : snapshot.runtime
          ? '风险：当前未发现运行期显式异常'
          : ''
    ]),
    buildSection('配置摘要', [
      snapshot.config
        ? `主配置：${snapshot.config.path}；模型提供方：${snapshot.config.summary.providers.length}；渠道账号：${snapshot.config.summary.channels.length}`
        : '',
      snapshot.diagnostics
        ? `配置校验：${snapshot.diagnostics.validation.valid ? '通过' : `失败（${snapshot.diagnostics.validation.error || '请检查配置项'}）`}`
        : '',
      snapshot.config?.summary.gateway
        ? `Gateway：bind=${String(snapshot.config.summary.gateway.bind ?? 'loopback')}；port=${String(snapshot.config.summary.gateway.port ?? '18789')}`
        : '',
      snapshot.config?.summary.agentDefaults
        ? `Agent 默认项：workspace=${String(snapshot.config.summary.agentDefaults.workspace ?? '-')}`
        : ''
    ]),
    buildSection('Agent 与会话', [
      snapshot.agents
        ? `Agent 数量：${snapshot.agents.items.length}；默认 Agent：${snapshot.agents.items.filter((item) => item.isDefault).map((item) => item.id).join('、') || '未标记'}`
        : '',
      snapshot.agents?.items.length
        ? `主模型：${snapshot.agents.items.map((item) => `${item.id}:${item.modelPrimary || '-'}`).slice(0, 4).join('；')}`
        : '',
      snapshot.sessions
        ? `会话摘要：${snapshot.sessions.items.length} 条；涉及用户 ${new Set(snapshot.sessions.items.map((item) => item.userId)).size} 个`
        : ''
    ]),
    buildSection('近期日志', [
      snapshot.diagnostics?.recentLogs.available
        ? `日志命令：${snapshot.diagnostics.recentLogs.command}；最近 ${snapshot.diagnostics.recentLogs.lineCount} 行`
        : '',
      snapshot.diagnostics?.recentLogs.available
        ? `日志统计：WARN ${snapshot.diagnostics.recentLogs.warnCount}；ERROR ${snapshot.diagnostics.recentLogs.errorCount}`
        : snapshot.diagnostics?.recentLogs.error
          ? `日志读取：${snapshot.diagnostics.recentLogs.error}`
          : '',
      snapshot.diagnostics?.recentLogs.lines.length
        ? `最近日志：${snapshot.diagnostics.recentLogs.lines.slice(-3).join(' | ')}`
        : ''
    ]),
    buildSection('主题判断', [
      focus.gateway ? '本轮问题重点偏向 Gateway / 端口 / RPC 探测。' : '',
      focus.config ? '本轮问题重点偏向主配置、模型提供方和控制台配置。' : '',
      focus.agents ? '本轮问题重点偏向 Agent 配置、继承关系和默认模型。' : '',
      focus.channels ? '本轮问题涉及消息渠道，但当前仅汇总主配置中的渠道账号摘要。' : '',
      focus.logs ? '当前版本已接入近期日志命令输出，但尚未直接按文件维度遍历全部日志目录。' : '',
      focus.workspace ? '工作区、记忆、备份恢复尚未直接读取目录文件，仅结合配置与 Agent 路径做判断。' : ''
    ]),
    buildSection('建议动作', [
      snapshot.runtime?.runtime.status === 'offline' ? '优先确认 Hermes Runtime 是否已启动，再继续检查 Gateway 与模型配置。' : '',
      snapshot.runtime?.runtime.status === 'warning' ? 'Gateway 已启动但 RPC 探测异常，建议先查看配置项与端口监听，再考虑重启 Gateway。' : '',
      snapshot.diagnostics && !snapshot.diagnostics.validation.valid
        ? `先修复配置校验错误：${snapshot.diagnostics.validation.error || '请检查 config.yaml'}`
        : '',
      snapshot.diagnostics?.recentLogs.errorCount
        ? '近期日志已有 ERROR，建议优先查看最近 20 行日志并结合 Gateway / 模型配置一起排查。'
        : '',
      snapshot.config && !snapshot.config.summary.providers.length ? '当前未检测到模型提供方配置，需先补充 models.providers。' : '',
      snapshot.failures.length ? `补齐失败项：${snapshot.failures.join('；')}` : '如需更深排查，下一步建议接入真实日志文件读取与配置校验命令。'
    ]),
    buildSection('当前限制', snapshot.skipped)
  ];

  return sections.filter((item): item is AnswerSection => Boolean(item));
}

function createFallbackAnswerSections(prompt: string, snapshot: AssistantDiagnosticSnapshot) {
  const sections = buildAssistantAnswerSections(prompt, snapshot);
  if (sections.length) {
    return sections;
  }

  return [
    {
      title: '本轮结论',
      lines: ['当前没有读取到可用的本地 Hermes 数据。', '请先确认本地 Hermes 配置可读、Runtime 可用，再继续诊断。']
    }
  ];
}

function updateSessionAfterSend(prompt: string, items: ThreadItem[]) {
  const session = currentSession.value;
  session.mode = assistantMode.value;
  session.model = settingsForm.model || assistantSelectedModels.value[0] || session.model;
  session.items = [...session.items, ...items];
  session.preview = prompt;
  session.updatedAt = `今天 ${nowTime()}`;

  if (session.title === '新建会话') {
    session.title = prompt.replace(/\s+/g, ' ').slice(0, 16);
  }
}

function buildAssistantRichContent(item: AnswerThreadItem) {
  if (item.content?.trim()) {
    return item.content.trim();
  }

  const blocks = [item.summary?.trim() || ''];
  (item.sections ?? []).forEach((section) => {
    blocks.push(`## ${section.title}`);
    section.lines.forEach((line) => {
      blocks.push(`- ${line}`);
    });
  });
  return blocks.filter(Boolean).join('\n\n');
}

function shouldInjectAssistantDiagnostics(mode: AssistantMode) {
  return mode === 'execute' || mode === 'infinite';
}

function buildAssistantAttachmentMarkdown(attachments: ComposerAttachment[]) {
  if (!attachments.length) {
    return '';
  }

  return [
    '## 本轮附件',
    ...attachments.map((item) => {
      const pathPart = item.storedPath ? ` · ${item.storedPath}` : '';
      const extractPart = item.extractedTextAvailable ? ' · 已提取文本' : '';
      return `- ${item.name} · ${item.sizeLabel} · ${item.kind === 'image' ? '图片' : '文件'}${extractPart}${pathPart}`;
    }),
    '- 文本附件优先按文件路径读取，图片附件按图片内容和文件路径共同理解。'
  ].join('\n');
}

function buildAssistantContextMarkdown(
  prompt: string,
  snapshot: AssistantDiagnosticSnapshot,
  attachments: ComposerAttachment[]
) {
  const summary = buildAssistantSummary(prompt, snapshot);
  const sections = createFallbackAnswerSections(prompt, snapshot);
  const attachmentMarkdown = buildAssistantAttachmentMarkdown(attachments);

  return [
    '# Hermes 本地巡检上下文',
    summary,
    '',
    ...sections.flatMap((section) => [`## ${section.title}`, ...section.lines.map((line) => `- ${line}`), '']),
    attachmentMarkdown
  ]
    .filter(Boolean)
    .join('\n');
}

function buildAssistantSystemPrompt() {
  const modeInstruction =
    assistantMode.value === 'chat'
      ? '你当前处于纯聊天模式，只基于对话历史和用户输入回答，不要假设你已经检查过本地 Hermes 环境。'
      : assistantMode.value === 'plan'
        ? '你当前处于规划模式，只输出排查思路、操作步骤和建议，不要声称你已经执行了检查或修改。'
        : assistantMode.value === 'execute'
          ? '你当前处于执行模式，如消息中提供了本地巡检上下文，请基于这些真实上下文给出检查结果、异常点和下一步动作。'
          : '你当前处于无限模式，可以连续推进分析，但仍然只能基于真实消息和提供的上下文作答，不要编造本地检查结果。';
  const styleInstruction =
    settingsForm.responseStyle === 'brief'
      ? '回复风格保持简洁、直接。'
      : settingsForm.responseStyle === 'ops'
        ? '回复风格偏运维详细，适合平台管理员操作。'
        : '回复风格保持标准、清晰。';

  return [settingsForm.systemPrompt.trim(), modeInstruction, styleInstruction, '你只能基于用户问题和提供的巡检上下文回答，不要臆造未检查到的本地事实。']
    .filter(Boolean)
    .join('\n\n');
}

function buildRemoteConversationMessages(
  prompt: string,
  snapshot: AssistantDiagnosticSnapshot | null,
  historyItems: ThreadItem[],
  attachments: ComposerAttachment[]
): AssistantRemoteMessage[] {
  const history: AssistantRemoteMessage[] = historyItems
    .flatMap<AssistantRemoteMessage>((item) => {
      if (item.type === 'user') {
        return {
          role: 'user',
          content: item.content
        };
      }
      if (item.type === 'answer') {
        return {
          role: 'assistant',
          content: buildAssistantRichContent(item)
        };
      }
      return [];
    })
    .filter((item: AssistantRemoteMessage) => item.content.trim().length > 0);

  const attachmentMarkdown = buildAssistantAttachmentMarkdown(attachments);
  const userMessage = snapshot
    ? [
        '以下是本轮本地巡检上下文，请结合这些上下文回答。',
        '',
        buildAssistantContextMarkdown(prompt, snapshot, attachments),
        '',
        '# 用户问题',
        prompt
      ].join('\n')
    : [
        attachmentMarkdown
          ? '以下是本轮附件信息，请结合附件信息和用户问题回答。'
          : '',
        attachmentMarkdown,
        prompt
      ]
        .filter(Boolean)
        .join('\n\n');

  return [
    {
      role: 'system' as const,
      content: buildAssistantSystemPrompt()
    },
    ...history,
    {
      role: 'user' as const,
      content: userMessage
    }
  ];
}

function replaceAnswerItem(sessionId: string, answerId: string, patch: Partial<AnswerThreadItem>) {
  const session = sessions.value.find((item) => item.id === sessionId);
  if (!session) {
    return;
  }
  const target = session.items.find(
    (item): item is AnswerThreadItem => item.type === 'answer' && item.id === answerId
  );
  if (!target) {
    return;
  }
  Object.assign(target, patch);
}

async function sendPrompt() {
  const value = draft.value.trim();
  if (!value && !composerAttachments.value.length) {
    ElMessage.warning('请先输入问题，或上传附件 / 图片。');
    return;
  }

  if (isUploadingAttachments.value) {
    ElMessage.warning('附件仍在上传中，请稍后再发送。');
    return;
  }

  if (!settingsForm.baseUrl.trim() || !settingsForm.apiKey.trim()) {
    ElMessage.warning('请先完成宁唐助手模型服务配置。');
    settingsVisible.value = true;
    settingsTab.value = 'api';
    return;
  }
  if (!isValidApiKeyForRequest(settingsForm.apiKey)) {
    ElMessage.warning('当前 API Key 不合法，请填写真实可用的 ASCII API Key。');
    settingsVisible.value = true;
    settingsTab.value = 'api';
    return;
  }

  if (!settingsForm.model.trim()) {
    ElMessage.warning('请先选择一个可用模型后再发送消息。');
    settingsVisible.value = true;
    settingsTab.value = 'api';
    return;
  }

  if (isSending.value) {
    return;
  }

  const effectivePrompt = value || `请结合我上传的 ${composerAttachments.value.length} 个附件继续处理。`;
  const currentModeValue = assistantMode.value;
  const shouldInjectDiagnostics = shouldInjectAssistantDiagnostics(currentModeValue);
  const focus = detectAssistantFocus(effectivePrompt);
  const requestTime = nowTime();
  const sessionId = currentSession.value.id;
  const answerId = `answer-${Date.now()}`;
  const attachmentSnapshot = composerAttachments.value.map((item) => ({ ...item }));
  const historySnapshot = currentSession.value.items.map((item) => ({ ...item })) as ThreadItem[];
  isSending.value = true;
  assistantServiceStatus.value = 'loading';
  assistantServiceMessage.value = `正在调用 ${settingsForm.model}`;
  assistantServiceUpdatedAt.value = markAssistantStatusTime();

  let snapshot: AssistantDiagnosticSnapshot | null = null;
  if (shouldInjectDiagnostics) {
    try {
      snapshot = await collectAssistantDiagnostics(focus);
    } catch (error) {
      isSending.value = false;
      assistantServiceStatus.value = 'error';
      assistantServiceMessage.value = error instanceof Error ? error.message : '本地巡检上下文采集失败';
      assistantServiceUpdatedAt.value = markAssistantStatusTime();
      ElMessage.error(assistantServiceMessage.value);
      return;
    }
  }

  const items: ThreadItem[] = [
    {
      id: `user-${Date.now()}`,
      type: 'user',
      content: value || '请查看我上传的附件并继续处理。',
      time: requestTime,
      attachments: attachmentSnapshot
    }
  ];

  items.push({
    id: answerId,
    type: 'answer',
    time: requestTime,
    content: '',
    status: 'pending',
    note: `正在调用 ${settingsForm.model}...`
  });

  updateSessionAfterSend(effectivePrompt, items);
  draft.value = '';
  composerAttachments.value = [];

  try {
    const response = await sendRemoteModelMessage({
      endpoint: settingsForm.baseUrl.trim(),
      apiType: settingsForm.apiType,
      apiKey: settingsForm.apiKey.trim(),
      model: settingsForm.model.trim(),
      temperature: settingsForm.temperature,
      messages: buildRemoteConversationMessages(
        effectivePrompt,
        snapshot,
        historySnapshot,
        attachmentSnapshot
      ),
      attachments: attachmentSnapshot
        .filter((item) => item.storedPath)
        .map((item) => ({
          name: item.name,
          kind: item.kind,
          contentType: item.mimeType,
          storedPath: item.storedPath || ''
        }))
    });

    replaceAnswerItem(sessionId, answerId, {
      content: response.content,
      status: 'done',
      note: ''
    });
    assistantServiceStatus.value = 'ready';
    assistantServiceMessage.value = `${response.model} 回复完成`;
    assistantServiceUpdatedAt.value = markAssistantStatusTime();
  } catch (error) {
    const message = error instanceof Error ? error.message : '模型调用失败';
    replaceAnswerItem(sessionId, answerId, {
      content: '',
      status: 'error',
      note: message
    });
    assistantServiceStatus.value = 'error';
    assistantServiceMessage.value = message;
    assistantServiceUpdatedAt.value = markAssistantStatusTime();
    ElMessage.error(message);
  } finally {
    isSending.value = false;
  }
}

function onComposerKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    void sendPrompt();
  }
}

async function retryAssistantStatus() {
  if (assistantLastServiceAction.value === 'fetch') {
    await fetchAssistantModels();
    return;
  }
  if (assistantLastServiceAction.value === 'test') {
    await testAssistantService();
    return;
  }
  evaluateAssistantContextStatus();
}

watch(
  () => [
    selectedProvider.value,
    settingsForm.apiType,
    settingsForm.baseUrl,
    settingsForm.apiKey,
    assistantSelectedModels.value.join('|')
  ],
  (_value, oldValue) => {
    evaluateAssistantContextStatus();
    if (
      oldValue &&
      !isFetchingAssistantModels.value &&
      !isTestingAssistantService.value &&
      (assistantServiceStatus.value === 'ready' || assistantServiceStatus.value === 'error')
    ) {
      resetAssistantServiceStatus('配置已变更，请重新获取模型清单并测试模型服务。');
    }
  },
  { immediate: true }
);

watch(
  () => selectedSessionId.value,
  () => {
    void scrollAssistantThreadToBottom();
  },
  { flush: 'post' }
);

watch(
  () =>
    visibleSessionItems.value.map((item) =>
      item.type === 'answer'
        ? `${item.id}:${item.status ?? ''}:${item.note ?? ''}:${item.content.length}`
        : `${item.id}:${item.type}:${item.content.length}`
    ),
  () => {
    void scrollAssistantThreadToBottom();
  },
  { flush: 'post' }
);

onMounted(() => {
  loadAssistantSettingsSnapshot();
  void verifyCurrentAssistantModelOnLoad();
  void scrollAssistantThreadToBottom();
});
</script>

<style scoped>
.assistant-workbench {
  height: calc(100vh - 118px);
  min-height: calc(100vh - 118px);
  overflow: hidden;
}

.assistant-console {
  height: 100%;
  min-height: 0;
}

.assistant-sidebar {
  background: color-mix(in srgb, var(--panel-bg) 98%, transparent);
}

.assistant-main {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background: color-mix(in srgb, var(--panel-bg) 98%, transparent);
}

.assistant-stage {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}

.assistant-composer {
  position: relative;
  z-index: 2;
  flex: 0 0 auto;
  margin-top: auto;
}

:deep(.assistant-stage .qingchen-empty-state) {
  align-items: flex-start;
  padding-top: 28px;
}

:deep(.assistant-stage .qingchen-template-grid) {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  width: min(700px, 100%);
}

:deep(.assistant-stage .qingchen-template-card) {
  gap: 8px;
  padding: 10px 12px;
  border-radius: 9px;
}

:deep(.assistant-stage .qingchen-template-icon) {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  font-size: 15px;
}

:deep(.assistant-stage .qingchen-template-title) {
  font-size: 12px;
  line-height: 1.25;
}

:deep(.assistant-stage .qingchen-template-desc) {
  margin-top: 2px;
  font-size: 10px;
  line-height: 1.35;
}

:deep(.assistant-sidebar-head),
:deep(.assistant-chat-head) {
  display: flex;
  align-items: center;
  flex: 0 0 44px;
  height: 44px !important;
  min-height: 44px !important;
  padding: 0 10px !important;
  background: color-mix(in srgb, var(--panel-bg) 97%, var(--panel-alt) 3%);
  box-sizing: border-box;
}

:deep(.assistant-sidebar-head) {
  border-bottom: 1px solid color-mix(in srgb, var(--line) 92%, transparent);
}

:deep(.assistant-chat-head) {
  gap: 8px;
  border-bottom: 1px solid color-mix(in srgb, var(--line) 92%, transparent);
  flex-wrap: nowrap;
  justify-content: space-between;
}

:deep(.assistant-chat-head .qingchen-chat-title) {
  flex: 1 1 auto;
  min-width: 0;
  height: 28px !important;
  min-height: 28px !important;
  gap: 8px;
  align-items: center;
  font-size: 14px;
  font-weight: 600;
}

:deep(.assistant-chat-head .qingchen-chat-actions) {
  flex: 0 0 auto;
  height: 28px !important;
  min-height: 28px !important;
  gap: 6px;
  flex-wrap: nowrap;
  align-items: center;
}

:deep(.assistant-chat-head .qingchen-session-toggle) {
  width: 28px;
  height: 28px;
  min-width: 28px;
  border-radius: 7px;
  font-size: 14px;
}

:deep(.assistant-sidebar-head .qingchen-session-heading) {
  font-size: 12px;
  line-height: 1;
}

:deep(.assistant-sidebar-head .el-button) {
  width: 24px;
  height: 24px;
  min-width: 24px;
  border-radius: 6px;
  font-size: 14px;
}

.assistant-header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 auto;
}

.assistant-connection-label {
  min-width: 0;
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
}

.assistant-header-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 7px;
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--panel-alt) 90%, transparent);
  color: var(--text);
  font-size: 11px;
  font-weight: 700;
  flex: 0 0 auto;
}

.assistant-status-dot-button {
  width: 11px;
  height: 11px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: var(--text-faint);
  box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 14%, transparent);
  color: var(--text-faint);
  cursor: pointer;
  flex: 0 0 auto;
}

.assistant-status-dot-button.is-success {
  background: #27a36a;
  color: #27a36a;
}

.assistant-status-dot-button.is-warning {
  background: #d59b1a;
  color: #d59b1a;
}

.assistant-status-dot-button.is-danger {
  background: #d85b5b;
  color: #d85b5b;
}

.assistant-status-dot-button.is-muted {
  background: #9aa4b5;
  color: #9aa4b5;
}

.assistant-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
  justify-content: flex-end;
}

.assistant-modebar {
  flex: 0 0 auto;
}

.assistant-modebar.qingchen-modebar {
  height: 28px;
  min-height: 28px;
  padding: 2px;
  border-radius: 8px;
}

.assistant-modebar :deep(.qingchen-mode-tab),
.assistant-modebar .qingchen-mode-tab {
  min-width: 66px;
  height: 24px;
  padding: 0 10px;
  border-radius: 6px;
  font-size: 12px;
  gap: 4px;
}

.assistant-session-item-tools {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.assistant-empty-list {
  padding: 10px 6px 2px;
}

.assistant-tool-card {
  width: min(760px, 100%);
}

.assistant-answer-card {
  width: min(820px, 100%);
  border-color: color-mix(in srgb, var(--line) 86%, var(--accent) 14%);
  background: color-mix(in srgb, var(--panel-alt) 94%, transparent);
  box-shadow: 0 12px 26px rgba(15, 23, 42, 0.08);
}

.assistant-answer-rich {
  margin-top: 8px;
}

.assistant-answer-rich,
.assistant-user-rich {
  font-size: 13px;
  line-height: 1.72;
  font-weight: 400;
  letter-spacing: 0;
}

.assistant-answer-rich :deep(p),
.assistant-answer-rich :deep(ul),
.assistant-answer-rich :deep(ol),
.assistant-answer-rich :deep(li),
.assistant-answer-rich :deep(blockquote),
.assistant-answer-rich :deep(pre),
.assistant-answer-rich :deep(code),
.assistant-user-rich :deep(p),
.assistant-user-rich :deep(ul),
.assistant-user-rich :deep(ol),
.assistant-user-rich :deep(li),
.assistant-user-rich :deep(blockquote),
.assistant-user-rich :deep(pre),
.assistant-user-rich :deep(code) {
  font-size: inherit;
  line-height: inherit;
}

.assistant-answer-card.is-error {
  border-color: color-mix(in srgb, var(--danger) 40%, var(--line));
}

.assistant-answer-note {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-subtle);
  font-size: 12px;
  line-height: 1.5;
}

.assistant-answer-note.is-error {
  color: var(--danger);
}

.widget-thinking-dots {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.widget-thinking-dots span {
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: currentColor;
  opacity: 0.35;
  animation: assistant-thinking-pulse 1s ease-in-out infinite;
}

.widget-thinking-dots span:nth-child(2) {
  animation-delay: 0.18s;
}

.widget-thinking-dots span:nth-child(3) {
  animation-delay: 0.36s;
}

@keyframes assistant-thinking-pulse {
  0%,
  80%,
  100% {
    opacity: 0.25;
    transform: translateY(0);
  }
  40% {
    opacity: 1;
    transform: translateY(-1px);
  }
}

.assistant-answer-rich :deep(h3),
.assistant-answer-rich :deep(h4) {
  margin-top: 14px;
}

.assistant-answer-rich :deep(h2),
.assistant-answer-rich :deep(h3),
.assistant-answer-rich :deep(h4),
.assistant-answer-rich :deep(h5),
.assistant-answer-rich :deep(h6),
.assistant-user-rich :deep(h2),
.assistant-user-rich :deep(h3),
.assistant-user-rich :deep(h4),
.assistant-user-rich :deep(h5),
.assistant-user-rich :deep(h6) {
  font-size: inherit;
  line-height: inherit;
  font-weight: 700;
}

.assistant-composer :deep(.qingchen-composer-header) {
  justify-content: flex-start;
  margin-bottom: 8px;
}

.assistant-composer :deep(.qingchen-composer-actions) {
  justify-content: flex-start;
  gap: 10px;
}

.assistant-skill-trigger {
  flex: 0 0 auto;
}

.assistant-skill-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.assistant-skill-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  width: 100%;
  min-height: 64px;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--accent) 12%, var(--line));
  border-radius: 10px;
  background: color-mix(in srgb, var(--panel-alt) 94%, transparent);
  color: var(--text);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    transform 0.18s ease;
}

.assistant-skill-card:hover {
  border-color: color-mix(in srgb, var(--accent) 26%, transparent);
  background: color-mix(in srgb, var(--accent) 8%, var(--panel-bg));
  transform: translateY(-1px);
}

.assistant-skill-card-title {
  font-size: 12px;
  font-weight: 700;
  line-height: 1.3;
}

.assistant-skill-card-desc {
  color: var(--text-subtle);
  font-size: 11px;
  line-height: 1.4;
}

.assistant-composer :deep(.qingchen-composer-hint.is-compact) {
  display: none;
}

.assistant-sidebar :deep(.conversation-shell-sidebar-top) {
  gap: 10px;
  padding: 8px 10px 0;
}

.assistant-sidebar :deep(.conversation-shell-sidebar-top .el-input__wrapper) {
  min-height: 34px;
  padding: 0 10px;
  border-radius: 10px;
}

.assistant-sidebar :deep(.qingchen-session-list) {
  padding: 8px 8px 10px;
  gap: 4px;
}

.assistant-session-item {
  width: 100%;
  text-align: left;
}

.assistant-session-item :deep(.qingchen-session-item-head) {
  align-items: flex-start;
}

.assistant-session-item :deep(.qingchen-session-item-main) {
  padding-right: 104px;
  gap: 0;
}

.assistant-session-item :deep(.qingchen-session-item-title) {
  line-height: 1.42;
}

.assistant-session-item :deep(.qingchen-session-item-subtitle) {
  display: none;
}

.assistant-session-item :deep(.qingchen-session-item-right) {
  width: auto;
  min-width: 92px;
  gap: 4px;
}

.assistant-session-item :deep(.qingchen-session-item-time) {
  min-width: auto;
  text-align: right;
  font-size: 12px;
  color: var(--text-faint);
}

.assistant-session-item :deep(.qingchen-session-item-tools) {
  opacity: 1;
  pointer-events: auto;
}

.assistant-session-item :deep(.qingchen-session-delete) {
  width: 22px;
  height: 22px;
  min-width: 22px;
  border-radius: 7px;
  color: var(--text-subtle);
}

.assistant-session-item :deep(.qingchen-session-delete:hover) {
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  color: var(--text);
}

.assistant-message-row.is-user {
  max-width: min(78%, 780px);
  margin-left: auto;
  gap: 10px;
}

.assistant-user-bubble.qingchen-bubble-user {
  max-width: min(72%, 700px);
  padding: 12px 14px 11px;
  border-radius: 14px 14px 6px 14px;
  border: 1px solid color-mix(in srgb, var(--accent) 18%, var(--line));
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--accent) 14%, var(--panel-alt)) 0%,
      color-mix(in srgb, var(--accent) 8%, var(--panel-bg)) 100%
    );
  color: var(--title);
  box-shadow: 0 10px 22px rgba(15, 23, 42, 0.12);
}

.assistant-user-bubble :deep(.qingchen-user-head) {
  margin-bottom: 8px;
  color: color-mix(in srgb, var(--title) 72%, var(--text-subtle));
}

.assistant-user-bubble .qingchen-user-attachments {
  margin-bottom: 10px;
}

.assistant-user-bubble .qingchen-user-attachment {
  background: color-mix(in srgb, var(--panel-bg) 48%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 14%, var(--line));
  color: var(--title);
}

.assistant-user-text {
  color: var(--title);
  font-size: 13px;
  line-height: 1.72;
}

.assistant-user-rich {
  margin-top: 0;
}

.assistant-user-rich :deep(p),
.assistant-user-rich :deep(ul),
.assistant-user-rich :deep(ol),
.assistant-user-rich :deep(pre),
.assistant-user-rich :deep(blockquote) {
  color: inherit;
}

.assistant-user-rich :deep(code) {
  background: color-mix(in srgb, var(--panel-bg) 62%, transparent);
}

.assistant-user-rich :deep(blockquote) {
  background: color-mix(in srgb, var(--panel-bg) 52%, transparent);
  border-left-color: color-mix(in srgb, var(--accent) 34%, transparent);
}

.assistant-message-avatar.is-user {
  box-shadow: 0 8px 18px rgba(92, 118, 235, 0.14);
}

:global(body[data-theme-mode='light']) .assistant-user-bubble.qingchen-bubble-user {
  border-color: #cdd9ea;
  background: linear-gradient(180deg, #f8fbff 0%, #eff4fd 100%);
  box-shadow: 0 10px 22px rgba(84, 112, 196, 0.1);
}

:global(body[data-theme-mode='light']) .assistant-user-bubble .qingchen-user-attachment {
  background: #fdfefe;
  border-color: #d7e0ec;
  color: #41526b;
}

:global(body[data-theme-mode='light']) .assistant-user-text {
  color: #1f2f45;
}

:global(body[data-theme-mode='light']) .assistant-user-rich :deep(code) {
  background: #e8eef8;
}

:global(body[data-theme-mode='light']) .assistant-user-rich :deep(blockquote) {
  background: #edf3fb;
  border-left-color: #9cb9df;
}

:global(body[data-theme-mode='light']) .assistant-answer-card {
  background: #f7f9fd;
  border-color: #d6deeb;
  box-shadow: 0 10px 24px rgba(18, 39, 71, 0.06);
}

:global(body[data-theme-mode='light']) .assistant-sidebar {
  background: #fbfcfe;
}

:global(body[data-theme-mode='light']) .assistant-main {
  background: #fbfcfe;
}

:global(.assistant-skill-popover) {
  padding: 10px !important;
  border-radius: 12px !important;
  border: 1px solid color-mix(in srgb, var(--accent) 12%, var(--line)) !important;
  background: color-mix(in srgb, var(--panel-bg) 98%, transparent) !important;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.18) !important;
}

:global(body[data-theme-mode='light'] .assistant-sidebar-head),
:global(body[data-theme-mode='light'] .assistant-chat-head) {
  background: #fbfcfe;
}

@media (max-width: 1280px) {
  :deep(.assistant-stage .qingchen-template-grid) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    width: min(560px, 100%);
  }

  .assistant-header-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 960px) {
  :deep(.assistant-stage .qingchen-template-grid) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: min(420px, 100%);
  }

  .assistant-connection-label {
    display: none;
  }
}
</style>
