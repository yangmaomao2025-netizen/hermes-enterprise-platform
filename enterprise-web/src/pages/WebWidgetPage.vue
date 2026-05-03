<template>
  <div class="widget-page">
    <div class="widget-layout">
      <section class="widget-host">
        <div class="widget-host-head">
          <div>
            <div class="widget-host-eyebrow">集成接入</div>
            <h1>独立 Web 消息窗</h1>
            <p>面向业务系统嵌入，支持用户登录或身份验证后直接拉起指定 Agent 会话，并可切换只读嵌入或管理员测试模式。</p>
          </div>

          <div class="widget-host-actions">
            <el-radio-group v-model="accessMode" size="small" class="widget-mode-switch">
              <el-radio-button label="readonly">只读嵌入</el-radio-button>
              <el-radio-button label="test">管理员测试</el-radio-button>
            </el-radio-group>
            <el-button class="channel-outline-button" @click="showWidget">打开消息窗</el-button>
            <el-button type="primary" @click="toggleFullscreen">
              {{ isFullscreen ? '退出全屏' : '全屏打开' }}
            </el-button>
          </div>
        </div>

        <div class="widget-host-grid">
          <div class="panel light widget-host-card">
            <div class="card-title">当前用户</div>
            <div class="widget-inline-info">
              <span>{{ resolvedUser.name }}</span>
              <span>{{ resolvedUser.email }}</span>
              <span>用户ID：{{ resolvedUser.id }}</span>
            </div>
          </div>

          <div class="panel light widget-host-card">
            <div class="card-title">接入参数</div>
            <div class="widget-inline-info">
              <span>token：{{ tokenPreview }}</span>
              <span>agentId：{{ selectedAgent.id }}</span>
              <span>sessionId：{{ currentSessionId || '自动分配' }}</span>
              <span>mode：{{ isFullscreen ? 'fullscreen' : 'widget' }}</span>
              <span>accessMode：{{ accessMode }}</span>
            </div>
          </div>

          <div class="panel light widget-host-card">
            <div class="card-title">接入策略</div>
            <div class="widget-inline-info">
              <span>{{ accessModeLabel }}</span>
              <span>{{ accessModeDescription }}</span>
              <span>{{ accessModeCapabilities }}</span>
            </div>
          </div>
        </div>

        <div class="widget-host-stage">
          <div class="widget-stage-note">
            <div class="status-name">设计原则</div>
            <div class="widget-stage-text">
              默认使用右下角悬浮消息窗，适合业务系统随时唤起；当用户需要长会话、多轮分析或附件处理时，可切换为全屏工作台。
            </div>
            <div class="widget-stage-tags">
              <span class="widget-stage-tag">默认 1/4 屏</span>
              <span class="widget-stage-tag">全屏切换</span>
              <span class="widget-stage-tag">Token 验证</span>
              <span class="widget-stage-tag">Agent 定向接入</span>
            </div>
          </div>
        </div>
      </section>

      <aside class="panel light widget-guide">
        <div class="card-title">集成接口</div>

        <div class="list-stack widget-guide-stack">
          <div class="soft-card light">
            <div class="status-name">推荐参数</div>
            <div class="widget-guide-lines">
              <div><span class="mono">token</span>：用户访问令牌</div>
              <div><span class="mono">userId</span>：平台用户标识</div>
              <div><span class="mono">agentId</span>：默认接入 Agent</div>
              <div><span class="mono">sessionId</span>：可选，直达已有会话</div>
              <div><span class="mono">mode</span>：<span class="mono">widget</span> / <span class="mono">fullscreen</span></div>
              <div><span class="mono">accessMode</span>：<span class="mono">readonly</span> / <span class="mono">test</span></div>
            </div>
          </div>

          <div class="soft-card light">
            <div class="status-name">URL 示例</div>
            <div class="widget-guide-code mono">
              /webchat/widget?token=nt_widget_token&userId={{ resolvedUser.id }}&agentId={{ selectedAgent.id }}&sessionId={{ currentSessionId || 'sess_xxx' }}&mode=widget&accessMode={{ accessMode }}
            </div>
          </div>

          <div class="soft-card light">
            <div class="status-name">嵌入方式</div>
            <div class="widget-guide-lines">
              <div>1. iframe 嵌入独立页面</div>
              <div>2. JS SDK 动态传入鉴权参数</div>
              <div>3. 点击业务按钮拉起悬浮消息窗</div>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <transition name="widget-fade">
      <section
        v-if="widgetVisible && !isMinimized"
        class="widget-window"
        data-testid="widget-window"
        :class="{
          'qingchen-compact-chat': true,
          'is-fullscreen': isFullscreen,
          'is-draggable': !isFullscreen && !isCompactViewport
        }"
        :style="widgetWindowStyle"
      >
        <header class="widget-window-head" @mousedown="startDragging">
          <div class="widget-window-brand">
            <div class="widget-window-logo">宁</div>
            <div class="widget-window-brand-copy">
              <template v-if="isFullscreen">
                <div class="widget-window-title-row">
                  <div class="widget-window-title">企业智能体服务平台 Hermes版</div>
                  <el-select
                    v-model="selectedAgentId"
                    data-testid="widget-agent-select"
                    class="widget-agent-select in-header"
                    :disabled="isReadonlyMode || isSending || isSwitchingModel || isSwitchingAgent"
                  >
                    <el-option
                      v-for="agent in availableAgents"
                      :key="agent.id"
                      :label="agent.name"
                      :value="agent.id"
                    />
                  </el-select>
                  <div class="widget-head-meta">
                    <div class="widget-auth-group">
                      <span class="widget-user-pill" :class="`is-${authStatus.tone}`">{{ resolvedUser.name }}</span>
                      <span class="widget-access-pill" :class="`is-${accessMode}`">{{ accessModeLabel }}</span>
                    </div>
                    <div class="widget-status-inline-group">
                      <div class="widget-status-inline-item">
                        <span class="widget-status-inline-label">用户鉴权</span>
                        <span class="model-badge small" :class="authLifecycleBadgeClass">{{ authLifecycleLabel }}</span>
                      </div>
                      <div class="widget-status-inline-item">
                        <span class="widget-status-inline-label">会话服务</span>
                        <span class="model-badge small" :class="sessionLifecycleBadgeClass">{{ sessionLifecycleLabel }}</span>
                      </div>
                      <div class="widget-status-inline-item">
                        <span class="widget-status-inline-label">实时连接</span>
                        <span class="model-badge small" :class="connectionLifecycleBadgeClass">{{ connectionLifecycleLabel }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </template>
              <template v-else>
                <div class="widget-window-compact-bar">
                  <el-select
                    v-model="selectedAgentId"
                    data-testid="widget-agent-select"
                    class="widget-agent-select in-header is-compact"
                    :disabled="isReadonlyMode || isSending || isSwitchingModel || isSwitchingAgent"
                  >
                    <el-option
                      v-for="agent in availableAgents"
                      :key="agent.id"
                      :label="agent.name"
                      :value="agent.id"
                    />
                  </el-select>
                  <span
                    class="widget-head-status-dot"
                    :class="`is-${sessionLifecycleBadgeClass}`"
                    :title="`会话服务：${sessionLifecycleLabel}｜实时连接：${connectionLifecycleLabel}`"
                    aria-label="会话服务状态"
                  />
                  <span
                    v-if="connectionLifecycleStatus !== 'idle'"
                    class="model-badge small widget-connection-compact-badge"
                    :class="connectionLifecycleBadgeClass"
                  >
                    {{ connectionLifecycleLabel }}
                  </span>
                </div>
              </template>
            </div>
          </div>

          <div class="widget-window-head-actions">
            <button
              v-if="!isFullscreen"
              type="button"
              class="widget-icon-button"
              data-testid="widget-create-session"
              :disabled="isReadonlyMode || isSending || isSwitchingModel || isSwitchingAgent"
              title="新建会话"
              @click="createSession"
            >
              <el-icon><Plus /></el-icon>
            </button>
            <button
              v-if="isFullscreen"
              type="button"
              class="widget-icon-button"
              data-testid="widget-copy-link"
              :disabled="!currentSessionId"
              title="复制会话链接"
              @click="copySessionLink"
            >
              <el-icon><CopyDocument /></el-icon>
            </button>
            <button
              type="button"
              class="widget-icon-button"
              data-testid="widget-open-upload-list"
              :disabled="!currentSessionUploadItems.length"
              title="查看会话文件"
              @click="openSessionUploadList"
            >
              <el-icon><Tickets /></el-icon>
            </button>
            <button type="button" class="widget-icon-button" data-testid="widget-toggle-fullscreen" @click="toggleFullscreen" :title="isFullscreen ? '退出全屏' : '全屏'">
              <el-icon>
                <ScaleToOriginal v-if="isFullscreen" />
                <FullScreen v-else />
              </el-icon>
            </button>
            <button type="button" class="widget-icon-button" @click="minimizeWidget" title="最小化">
              <el-icon><Close /></el-icon>
            </button>
          </div>
        </header>

        <div v-if="shouldShowConnectionStrip" class="widget-connection-strip" :class="`is-${connectionLifecycleBadgeClass}`">
          <div class="widget-connection-strip-main">
            <span class="widget-head-status-dot" :class="`is-${connectionLifecycleBadgeClass}`" aria-hidden="true" />
            <div class="widget-connection-strip-copy">
              <div class="widget-connection-strip-headline">
                <span class="widget-connection-strip-label">{{ connectionStripSummaryTitle }}</span>
                <span v-if="shouldShowTaskProgressCard" class="widget-task-progress-status" :class="`is-${connectionLifecycleBadgeClass}`">
                  <span class="widget-task-progress-status-dot" aria-hidden="true" />
                  <span>{{ connectionLifecycleLabel }}</span>
                </span>
              </div>
            </div>
          </div>
          <div v-if="shouldShowTaskProgressCard" class="widget-connection-strip-progress">
            <div class="widget-task-progress-section widget-task-progress-checklist">
              <div class="widget-task-progress-steps">
                <div
                  v-for="step in taskProgressSteps"
                  :key="step.key"
                  class="widget-task-progress-step"
                  :class="`is-${step.state}`"
                >
                  <span class="widget-task-progress-dot" aria-hidden="true" />
                  <span class="widget-task-progress-step-label">{{ step.label }}</span>
                </div>
              </div>
            </div>
          </div>
          <div class="widget-connection-strip-actions">
            <button
              v-if="canStopFollowing"
              type="button"
              class="widget-message-action widget-connection-action"
              data-testid="widget-stop-follow-button"
              @click="stopFollowingCurrentTask"
            >
              <span>停止跟随</span>
            </button>
            <button
              v-if="currentSessionId"
              type="button"
              class="widget-message-action widget-connection-action"
              :disabled="isRefreshingCurrentSession || isRefreshingSessionList"
              @click="triggerManualSync"
            >
              <el-icon><RefreshRight /></el-icon>
              <span>{{ isRefreshingCurrentSession || isRefreshingSessionList ? '同步中' : '重新同步' }}</span>
            </button>
            <span class="widget-connection-strip-time">最新更新 {{ connectionLifecycleUpdatedAt || '--' }}</span>
          </div>
        </div>

        <ConversationShell
          v-if="isFullscreen"
          panel-class="widget-window-body"
          sidebar-class="widget-window-sidebar"
          main-class="widget-window-main"
          stage-class="widget-thread"
          composer-class="widget-composer"
          :embedded="true"
          :show-header="false"
          sidebar-width="232px"
        >
          <template #sidebar-header>
            <div class="qingchen-session-heading">会话列表</div>
            <el-button text data-testid="widget-create-session" :disabled="isReadonlyMode || isSending || isSwitchingModel || isSwitchingAgent" @click="createSession">
              <el-icon><Plus /></el-icon>
            </el-button>
          </template>

          <template #sidebarTop>
            <el-input v-model="sessionKeyword" class="widget-sidebar-search-field" placeholder="搜索会话..." clearable />
          </template>

          <template #session-list>
            <div v-for="session in filteredSessions" :key="session.id">
              <CompactSessionListItem
                class="widget-session-item"
                :data-testid="`widget-session-${session.id}`"
                :title="buildSessionDisplayTitle(session)"
                :subtitle="buildSessionPreview(session.lastMessagePreview)"
                :time="formatSessionListTime(session.updatedAt)"
                :active="currentSessionId === session.id"
                @select="currentSessionId = session.id"
              >
                <template #tools>
                  <div v-if="!isReadonlyMode" class="widget-session-item-tools">
                    <el-button
                      text
                      class="widget-session-tool qingchen-session-delete"
                      :data-testid="`widget-session-rename-${session.id}`"
                      :disabled="isSending || isSwitchingModel || isSwitchingAgent"
                      @click.stop="renameSession(session.id, session.title)"
                    >
                      <el-icon><EditPen /></el-icon>
                    </el-button>
                    <el-button
                      text
                      class="widget-session-tool qingchen-session-delete"
                      :data-testid="`widget-session-delete-${session.id}`"
                      :disabled="isSending || isSwitchingModel || isSwitchingAgent"
                      @click.stop="removeSession(session.id)"
                    >
                      <el-icon><Delete /></el-icon>
                    </el-button>
                  </div>
                </template>
              </CompactSessionListItem>
            </div>

            <div v-if="!filteredSessions.length" class="widget-session-empty qingchen-empty-hint">
              当前筛选条件下没有历史会话
            </div>

            <div v-else-if="hasMoreSessions || isLoadingMoreSessions" class="widget-session-pagination">
              <el-button
                class="channel-outline-button compact widget-session-more-button"
                data-testid="widget-load-more-sessions"
                :loading="isLoadingMoreSessions"
                :disabled="isLoadingMoreSessions"
                @click="loadMoreSessions"
              >
                {{ isLoadingMoreSessions ? '加载中...' : '继续加载' }}
              </el-button>
              <span class="widget-session-pagination-count">已显示 {{ filteredSessions.length }} 条</span>
            </div>
          </template>

          <template #stage>
            <div v-if="shouldShowThreadSyncBanner" class="widget-thread-sync-banner">
              <span class="widget-thinking-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span>{{ threadSyncBannerMessage }}</span>
            </div>
            <template v-if="currentSession">
              <div
                v-for="(message, messageIndex) in currentSession.messages"
                :key="message.id"
                class="widget-message"
                :data-testid="`widget-message-${message.role}`"
                :class="[
                  message.role === 'user' ? 'is-user' : 'is-assistant',
                  message.uiState ? `is-${message.uiState}` : '',
                  isAwayHighlightedMessage(message.id) ? 'is-away-highlight' : ''
                ]"
              >
                <template v-if="message.role === 'user'">
                  <div class="widget-message-row qingchen-message-row is-user">
                    <div class="widget-user-bubble qingchen-bubble-user is-compact">
                      <MessageMetaHeader variant="user" :title="resolvedUser.name" :time="message.time" />
                      <div v-if="isAwayHighlightedMessage(message.id)" class="widget-away-badge">{{ awayNoticeLabel }}</div>
                      <div v-if="message.uploads?.length" class="widget-bubble-uploads qingchen-user-attachments">
                        <div
                          v-for="upload in message.uploads"
                          :key="upload.id"
                          class="widget-bubble-upload qingchen-user-attachment"
                          :class="`is-${upload.kind}`"
                        >
                          <el-icon v-if="upload.kind === 'image'"><PictureFilled /></el-icon>
                          <el-icon v-else><Paperclip /></el-icon>
                          <span>{{ upload.name }}</span>
                        </div>
                      </div>
                      <div class="widget-bubble-text qingchen-bubble-text">{{ message.content }}</div>
                    </div>

                    <div class="widget-avatar qingchen-message-avatar is-user" aria-label="用户消息">
                      <el-icon><UserFilled /></el-icon>
                    </div>
                  </div>
                </template>

                <template v-else>
                  <div class="widget-message-row qingchen-message-row is-assistant">
                    <div class="widget-avatar qingchen-message-avatar is-assistant">AI</div>

                    <div class="widget-answer qingchen-answer is-compact" :class="message.uiState ? `is-${message.uiState}` : ''">
                      <MessageMetaHeader
                        :title="selectedAgent.name"
                        :time="message.time"
                        :inline-meta="true"
                        :meta-extra="isFullscreen && currentSessionId ? `会话ID：${currentSessionId}` : ''"
                      >
                        <template #actions>
                          <button
                            v-if="message.content && message.uiState !== 'error' && message.uiState !== 'pending'"
                            type="button"
                            class="widget-meta-action"
                            title="复制回复"
                            @click="copyAssistantMessage(message.content)"
                          >
                            <el-icon><CopyDocument /></el-icon>
                          </button>
                        </template>
                      </MessageMetaHeader>
                      <div v-if="isAwayHighlightedMessage(message.id)" class="widget-away-badge">{{ awayNoticeLabel }}</div>
                      <RichMessageContent
                        v-if="message.content"
                        class="widget-bubble-text qingchen-answer-summary"
                        :content="message.content"
                      />
                      <div
                        v-if="resolveMessageNote(message)"
                        class="widget-message-note"
                        :class="message.uiState ? `is-${message.uiState}` : ''"
                      >
                        <span v-if="message.uiState === 'pending'" class="widget-thinking-dots" aria-hidden="true">
                          <span />
                          <span />
                          <span />
                        </span>
                        <span>{{ resolveMessageNote(message) }}</span>
                      </div>
                      <div v-if="message.uploads?.length" class="widget-bubble-uploads">
                        <div
                          v-for="upload in message.uploads"
                          :key="upload.id"
                          class="widget-bubble-upload"
                          :class="`is-${upload.kind}`"
                        >
                          <el-icon v-if="upload.kind === 'image'"><PictureFilled /></el-icon>
                          <el-icon v-else><Paperclip /></el-icon>
                          <span>{{ upload.name }}</span>
                        </div>
                      </div>
                      <div v-if="message.uiState !== 'pending'" class="widget-message-actions">
                        <button
                          v-for="action in resolveAssistantErrorActions(message)"
                          :key="`${message.id}-${action.key}`"
                          type="button"
                          class="widget-message-action"
                          :disabled="isSending"
                          @click="handleAssistantErrorAction(action.key, messageIndex)"
                        >
                          <el-icon><RefreshRight /></el-icon>
                          <span>{{ action.label }}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </template>
            <div v-else class="widget-session-empty widget-thread-empty qingchen-empty-hint">
              输入消息开始新会话
            </div>
            <div v-if="shouldShowNewMessagesPrompt" class="widget-new-messages-prompt">
              <button type="button" class="widget-new-messages-button" @click="jumpToLatestMessages">
                {{ newMessagesPromptLabel }}
              </button>
            </div>
          </template>

          <template #composer>
            <input
              ref="attachmentInputRef"
              data-testid="widget-file-input"
              class="widget-hidden-input qingchen-hidden-input"
              type="file"
              multiple
              @change="handleAttachmentSelect"
            />
            <input
              ref="imageInputRef"
              data-testid="widget-image-input"
              class="widget-hidden-input qingchen-hidden-input"
              type="file"
              accept="image/*"
              multiple
              @change="handleImageSelect"
            />
            <ChatComposerPanel
              v-model="draft"
              title=""
              :selected-model="selectedModel"
              :model-options="modelOptions"
              :show-model-select="modelOptions.length > 1"
              :model-select-disabled="isSwitchingModel || isSwitchingAgent"
              select-class="widget-model-select qingchen-composer-select"
              :attachments="composerAttachmentsForTurn"
              attachment-summary-label="本轮发送"
              :placeholder="isReadonlyMode ? '当前为只读嵌入模式，不支持发送消息' : '请输入消息...'"
              :rows="1"
              :disabled="isReadonlyMode"
              :input-disabled="isReadonlyMode"
              :tools-disabled="false"
              :action-disabled="isSwitchingModel || isSwitchingAgent"
              :sending="isSending"
              :file-icon="Paperclip"
              :image-button-label="isFullscreen ? '上传图片' : '图片'"
              :file-button-label="isFullscreen ? '上传附件' : '附件'"
              @update:selected-model="handleSelectedModelChange"
              @pick-image="openImagePicker"
              @pick-file="openAttachmentPicker"
              @remove-attachment="removePendingUpload"
              @keydown="onComposerKeydown"
              @send="sendPrompt"
            >
              <template #actions-extra>
                <button
                  v-if="hasComposerAttachmentsForTurn"
                  type="button"
                  class="widget-message-action widget-composer-clear-action"
                  :disabled="isReadonlyMode || isSending || isSwitchingModel || isSwitchingAgent"
                  @click="clearComposerAttachmentsForTurn"
                >
                  清空
                </button>
              </template>
            </ChatComposerPanel>
          </template>
        </ConversationShell>

        <div v-else class="widget-window-body">
          <section class="widget-window-main">
            <div ref="threadViewportRef" class="widget-thread qingchen-thread" data-testid="widget-thread">
              <div v-if="shouldShowThreadSyncBanner" class="widget-thread-sync-banner">
                <span class="widget-thinking-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                <span>{{ threadSyncBannerMessage }}</span>
              </div>
              <template v-if="currentSession">
                <div
                  v-for="(message, messageIndex) in currentSession.messages"
                  :key="message.id"
                  class="widget-message"
                  :data-testid="`widget-message-${message.role}`"
                  :class="[
                    message.role === 'user' ? 'is-user' : 'is-assistant',
                    message.uiState ? `is-${message.uiState}` : '',
                    isAwayHighlightedMessage(message.id) ? 'is-away-highlight' : ''
                  ]"
                >
                  <template v-if="message.role === 'user'">
                    <div class="widget-message-row qingchen-message-row is-user">
                      <div class="widget-user-bubble qingchen-bubble-user is-compact">
                        <MessageMetaHeader variant="user" :title="resolvedUser.name" :time="message.time" />
                        <div v-if="isAwayHighlightedMessage(message.id)" class="widget-away-badge">{{ awayNoticeLabel }}</div>
                        <div v-if="message.uploads?.length" class="widget-bubble-uploads qingchen-user-attachments">
                          <div
                            v-for="upload in message.uploads"
                            :key="upload.id"
                            class="widget-bubble-upload qingchen-user-attachment"
                            :class="`is-${upload.kind}`"
                          >
                            <el-icon v-if="upload.kind === 'image'"><PictureFilled /></el-icon>
                            <el-icon v-else><Paperclip /></el-icon>
                            <span>{{ upload.name }}</span>
                          </div>
                        </div>
                        <div class="widget-bubble-text qingchen-bubble-text">{{ message.content }}</div>
                      </div>

                      <div class="widget-avatar qingchen-message-avatar is-user" aria-label="用户消息">
                        <el-icon><UserFilled /></el-icon>
                      </div>
                    </div>
                  </template>

                  <template v-else>
                    <div class="widget-message-row qingchen-message-row is-assistant">
                      <div class="widget-avatar qingchen-message-avatar is-assistant">AI</div>

                      <div class="widget-answer qingchen-answer is-compact" :class="message.uiState ? `is-${message.uiState}` : ''">
                        <MessageMetaHeader
                          :title="selectedAgent.name"
                          :time="message.time"
                          :inline-meta="true"
                          :meta-extra="isFullscreen && currentSessionId ? `会话ID：${currentSessionId}` : ''"
                        >
                          <template #actions>
                            <button
                              v-if="message.content && message.uiState !== 'error' && message.uiState !== 'pending'"
                              type="button"
                              class="widget-meta-action"
                              title="复制回复"
                              @click="copyAssistantMessage(message.content)"
                            >
                              <el-icon><CopyDocument /></el-icon>
                            </button>
                          </template>
                        </MessageMetaHeader>
                        <div v-if="isAwayHighlightedMessage(message.id)" class="widget-away-badge">{{ awayNoticeLabel }}</div>
                        <RichMessageContent
                          v-if="message.content"
                          class="widget-bubble-text qingchen-answer-summary"
                          :content="message.content"
                        />
                        <div
                          v-if="resolveMessageNote(message)"
                          class="widget-message-note"
                          :class="message.uiState ? `is-${message.uiState}` : ''"
                        >
                          <span v-if="message.uiState === 'pending'" class="widget-thinking-dots" aria-hidden="true">
                            <span />
                            <span />
                            <span />
                          </span>
                          <span>{{ resolveMessageNote(message) }}</span>
                        </div>
                        <div v-if="message.uploads?.length" class="widget-bubble-uploads">
                          <div
                            v-for="upload in message.uploads"
                            :key="upload.id"
                            class="widget-bubble-upload"
                            :class="`is-${upload.kind}`"
                          >
                            <el-icon v-if="upload.kind === 'image'"><PictureFilled /></el-icon>
                            <el-icon v-else><Paperclip /></el-icon>
                            <span>{{ upload.name }}</span>
                          </div>
                        </div>
                        <div v-if="message.uiState !== 'pending'" class="widget-message-actions">
                          <button
                            v-for="action in resolveAssistantErrorActions(message)"
                            :key="`${message.id}-${action.key}`"
                            type="button"
                            class="widget-message-action"
                            :disabled="isSending"
                            @click="handleAssistantErrorAction(action.key, messageIndex)"
                          >
                            <el-icon><RefreshRight /></el-icon>
                            <span>{{ action.label }}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </template>
                </div>
              </template>
              <div v-else class="widget-session-empty widget-thread-empty qingchen-empty-hint">
                输入消息开始新会话
              </div>
              <div v-if="shouldShowNewMessagesPrompt" class="widget-new-messages-prompt">
                <button type="button" class="widget-new-messages-button" @click="jumpToLatestMessages">
                  {{ newMessagesPromptLabel }}
                </button>
              </div>
            </div>

            <footer class="widget-composer qingchen-composer is-compact">
              <input
                ref="attachmentInputRef"
                data-testid="widget-file-input"
                class="widget-hidden-input qingchen-hidden-input"
                type="file"
                multiple
                @change="handleAttachmentSelect"
              />
              <input
                ref="imageInputRef"
                data-testid="widget-image-input"
                class="widget-hidden-input qingchen-hidden-input"
                type="file"
                accept="image/*"
                multiple
                @change="handleImageSelect"
              />
              <ChatComposerPanel
                v-model="draft"
                title=""
                :selected-model="selectedModel"
                :model-options="modelOptions"
                :show-model-select="modelOptions.length > 1"
                :model-select-disabled="isSwitchingModel || isSwitchingAgent"
                select-class="widget-model-select qingchen-composer-select"
                :attachments="composerAttachmentsForTurn"
                attachment-summary-label="本轮发送"
                :placeholder="isReadonlyMode ? '当前为只读嵌入模式，不支持发送消息' : '请输入消息...'"
                :rows="1"
                :disabled="isReadonlyMode"
                :input-disabled="isReadonlyMode"
                :tools-disabled="false"
                :action-disabled="isSwitchingModel || isSwitchingAgent"
                :sending="isSending"
                :file-icon="Paperclip"
                :image-button-label="isFullscreen ? '上传图片' : '图片'"
                :file-button-label="isFullscreen ? '上传附件' : '附件'"
                @update:selected-model="handleSelectedModelChange"
                @pick-image="openImagePicker"
                @pick-file="openAttachmentPicker"
                @remove-attachment="removePendingUpload"
                @keydown="onComposerKeydown"
                @send="sendPrompt"
              >
                <template #actions-extra>
                  <button
                    v-if="hasComposerAttachmentsForTurn"
                    type="button"
                    class="widget-message-action widget-composer-clear-action"
                    :disabled="isReadonlyMode || isSending || isSwitchingModel || isSwitchingAgent"
                    @click="clearComposerAttachmentsForTurn"
                  >
                    清空
                  </button>
                </template>
              </ChatComposerPanel>
            </footer>
          </section>
        </div>

        <el-dialog
          v-model="uploadListVisible"
          title="会话文件"
          width="560px"
          append-to-body
          class="widget-upload-list-dialog"
        >
          <div v-if="currentSessionUploadItems.length" class="widget-upload-list" data-testid="widget-upload-list">
            <button
              v-for="upload in currentSessionUploadItems"
              :key="upload.id"
              type="button"
              class="widget-upload-list-item"
              :data-testid="`widget-upload-item-${upload.id}`"
              @click="selectUploadFromList(upload)"
            >
              <span class="widget-upload-list-icon">
                <el-icon v-if="upload.kind === 'image'"><PictureFilled /></el-icon>
                <el-icon v-else><Paperclip /></el-icon>
              </span>
              <span class="widget-upload-list-main">
                <span class="widget-upload-list-title">{{ upload.name }}</span>
                <span class="widget-upload-list-meta">
                  {{ upload.sizeLabel || upload.contentType || (upload.kind === 'image' ? '图片' : '文件') }}
                </span>
              </span>
            </button>
          </div>
          <div v-else class="widget-upload-preview-empty">当前会话还没有可查看的已上传文件。</div>
        </el-dialog>

        <el-dialog
          v-model="uploadPreviewVisible"
          title="已上传文件"
          width="560px"
          append-to-body
          class="widget-upload-preview-dialog"
        >
          <template v-if="selectedUploadPreview">
            <div class="widget-upload-preview-meta" data-testid="widget-upload-preview-meta">
              <div><span>文件名：</span><strong>{{ selectedUploadPreview.name }}</strong></div>
              <div v-if="selectedUploadPreview.storedName"><span>落盘名：</span>{{ selectedUploadPreview.storedName }}</div>
              <div v-if="selectedUploadPreview.contentType"><span>类型：</span>{{ selectedUploadPreview.contentType }}</div>
              <div v-if="selectedUploadPreview.sizeLabel"><span>大小：</span>{{ selectedUploadPreview.sizeLabel }}</div>
              <div v-if="selectedUploadPreview.storedPath" class="mono"><span>路径：</span>{{ selectedUploadPreview.storedPath }}</div>
            </div>
            <div v-if="selectedUploadPreviewUrl" class="widget-upload-preview-body" data-testid="widget-upload-preview-body">
              <img
                v-if="selectedUploadIsImage"
                :src="selectedUploadPreviewUrl"
                :alt="selectedUploadPreview.name"
                data-testid="widget-upload-preview-image"
                class="widget-upload-preview-image"
              />
              <iframe
                v-else-if="selectedUploadIsPdf"
                :src="selectedUploadPreviewUrl"
                title="PDF 预览"
                data-testid="widget-upload-preview-pdf"
                class="widget-upload-preview-iframe"
              />
              <div v-else-if="selectedUploadIsOffice" class="widget-upload-preview-office" :data-testid="`widget-upload-preview-office-${selectedUploadPreviewOfficeKind}`">
                <div class="widget-upload-preview-office-icon">{{ selectedUploadPreviewOfficeAbbr }}</div>
                <div class="widget-upload-preview-office-copy">
                  <strong>{{ selectedUploadPreviewOfficeLabel }}预览</strong>
                  <span>浏览器不做内嵌渲染，已提供文件信息，可直接新窗口查看或复制路径交给智能体处理。</span>
                </div>
              </div>
              <div v-else class="widget-upload-preview-empty">
                当前文件不做内嵌预览，可新窗口查看或复制路径。
              </div>
            </div>
          </template>
          <template #footer>
            <div class="widget-upload-preview-actions">
              <button type="button" class="widget-message-action" @click="copyUploadPath">复制路径</button>
              <button type="button" class="widget-message-action" :disabled="!selectedUploadPreviewUrl" @click="openUploadInNewTab">新窗口查看</button>
            </div>
          </template>
        </el-dialog>

        <template v-if="!isFullscreen && !isCompactViewport">
          <div class="widget-resize-handle is-n" @mousedown.stop.prevent="startResizing('n', $event)" />
          <div class="widget-resize-handle is-s" @mousedown.stop.prevent="startResizing('s', $event)" />
          <div class="widget-resize-handle is-e" @mousedown.stop.prevent="startResizing('e', $event)" />
          <div class="widget-resize-handle is-w" @mousedown.stop.prevent="startResizing('w', $event)" />
          <div class="widget-resize-handle is-ne" @mousedown.stop.prevent="startResizing('ne', $event)" />
          <div class="widget-resize-handle is-nw" @mousedown.stop.prevent="startResizing('nw', $event)" />
          <div class="widget-resize-handle is-se" @mousedown.stop.prevent="startResizing('se', $event)" />
          <div class="widget-resize-handle is-sw" @mousedown.stop.prevent="startResizing('sw', $event)" />
        </template>
      </section>
    </transition>

    <transition name="widget-fade">
      <button
        v-if="widgetVisible && isMinimized"
        type="button"
        class="widget-orb"
        :style="widgetOrbStyle"
        @mousedown.stop.prevent="startOrbDragging"
        @click="handleOrbClick"
      >
        <span class="widget-orb-core">宁</span>
        <span class="widget-orb-label">智慧球</span>
      </button>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Close,
  CopyDocument,
  Delete,
  EditPen,
  FullScreen,
  Paperclip,
  PictureFilled,
  Plus,
  RefreshRight,
  ScaleToOriginal,
  Tickets,
  UserFilled
} from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import ChatComposerPanel from '../components/ChatComposerPanel.vue';
import CompactSessionListItem from '../components/CompactSessionListItem.vue';
import ConversationShell from '../components/ConversationShell.vue';
import MessageMetaHeader from '../components/MessageMetaHeader.vue';
import RichMessageContent from '../components/RichMessageContent.vue';
import { buildLocalUploadFileUrl } from '../services/openclawLocalApi';
import type {
  WidgetAccessMode,
  WidgetAgentOption,
  WidgetAuthStatus,
  WidgetMessage,
  WidgetModelOption,
  WidgetModelsResponse,
  WidgetSendStreamChunkPayload,
  WidgetSendStreamDonePayload,
  WidgetSendStreamStartPayload,
  WidgetSendStreamStatusPayload,
  WidgetSessionSummary,
  WidgetUploadItem,
  WidgetUploadReference,
  WidgetUserProfile
} from '../services/webWidgetApi';
import {
  createWidgetSession,
  deleteWidgetSession,
  deleteWidgetUpload,
  exchangeWidgetToken,
  getWidgetSessionMessages,
  listWidgetUploads,
  listWidgetAgentModels,
  listWidgetSessions,
  renameWidgetSession,
  resolvePreferredWidgetModel,
  setRecentWidgetModel,
  streamWidgetMessage,
  uploadWidgetFiles
} from '../services/webWidgetApi';

interface PendingUpload extends WidgetUploadReference {
  sizeLabel?: string;
}

interface UploadPreviewItem extends WidgetUploadReference {
  sizeLabel?: string;
  referencedInMessages?: boolean;
}

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

type WidgetUiMessageState = 'pending' | 'error';

interface DisplayWidgetMessage extends WidgetMessage {
  uiState?: WidgetUiMessageState;
  note?: string;
  errorCode?: string;
}

interface WidgetRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface OrbPosition {
  x: number;
  y: number;
}

const SESSION_PAGE_SIZE = 20;
const WIDGET_VIEW_CACHE_KEY = 'nt-openclaw-web-widget-view-cache';
const STREAM_CHUNK_FLUSH_MS = 48;
const ACTIVE_SESSION_POLL_MS = 6500;
const ACTIVE_SESSION_FAST_POLL_MS = 2500;
const SESSION_LIST_POLL_MS = 12000;
const SESSION_LIST_FAST_POLL_MS = 6000;
const STREAM_ACTIVITY_GRACE_MS = 3500;
const STREAM_RECOVERY_GRACE_MS = 120000;
const PENDING_PROGRESS_TICK_MS = 1000;

interface WidgetViewCacheState {
  token: string;
  userId: string;
  agentId: string;
  accessMode: WidgetAccessMode;
  resolvedUser: WidgetUserProfile;
  authStatus: WidgetAuthStatus;
  availableAgents: WidgetAgentOption[];
  sessions: WidgetSessionSummary[];
  currentSessionId: string;
  sessionMessages: DisplayWidgetMessage[];
  persistedSessionUploads: UploadPreviewItem[];
  queuedSessionUploadIds: Record<string, string[]>;
  autoAttachedSessionUploadIds: Record<string, string[]>;
  modelOptions: WidgetModelOption[];
  selectedModel: string;
  cachedAt: string;
}

const route = useRoute();
const router = useRouter();

const widgetVisible = ref(true);
const isMinimized = ref(false);
const draft = ref('');
const sessionKeyword = ref('');
const currentSessionId = ref('');
const sessionNextCursor = ref<string | null>(null);
const isLoadingMoreSessions = ref(false);
const selectedModel = ref('');
const pendingUploads = ref<PendingUpload[]>([]);
const persistedSessionUploads = ref<UploadPreviewItem[]>([]);
const queuedSessionUploadIds = ref<Record<string, string[]>>({});
const autoAttachedSessionUploadIds = ref<Record<string, string[]>>({});
const activeSendingContent = ref('');
const uploadListVisible = ref(false);
const uploadPreviewVisible = ref(false);
const selectedUploadPreview = ref<UploadPreviewItem | null>(null);
const attachmentInputRef = ref<HTMLInputElement>();
const imageInputRef = ref<HTMLInputElement>();
const threadViewportRef = ref<HTMLElement>();
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1440);
const viewportHeight = ref(typeof window !== 'undefined' ? window.innerHeight : 900);
const widgetRect = ref<WidgetRect>(createDefaultWidgetRect());
const orbPosition = ref<OrbPosition | null>(null);
const suppressOrbClick = ref(false);
const widgetTokenValue = ref('');
const isReady = ref(false);
const isInitializing = ref(false);
const isSending = ref(false);
const isSwitchingModel = ref(false);
const isSwitchingAgent = ref(false);
const documentVisible = ref(typeof document === 'undefined' ? true : !document.hidden);
const isThreadNearBottom = ref(true);
const pendingNewMessageCount = ref(0);
const manualFollowPaused = ref(false);
const recentAwayMessageIds = ref<string[]>([]);
const awaySinceAt = ref('');
const pendingStartedAt = ref<number | null>(null);
const pendingElapsedSeconds = ref(0);
const lastStreamActivityAt = ref(0);
const streamRecoveryUntil = ref(0);
const isRefreshingCurrentSession = ref(false);
const isRefreshingSessionList = ref(false);
let sendingStageOneTimer: number | null = null;
let sendingStageTwoTimer: number | null = null;
let sessionKeywordTimer: number | null = null;
let streamChunkFlushTimer: number | null = null;
let activeSessionRefreshTimer: number | null = null;
let sessionListRefreshTimer: number | null = null;
let pendingProgressTimer: number | null = null;
let pendingStreamChunkMessageId = '';
let pendingStreamChunkContent = '';
let scrollThreadRafId: number | null = null;
let lastTrackedSessionId = '';
let currentStreamAbortController: AbortController | null = null;
let sessionMessagesRequestSerial = 0;
let sessionUploadsRequestSerial = 0;
let agentContextRequestSerial = 0;
const skipSessionWatch = ref(false);
const authLifecycleStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle');
const authLifecycleMessage = ref('等待校验访问身份');
const authLifecycleUpdatedAt = ref('');
const sessionLifecycleStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle');
const sessionLifecycleMessage = ref('等待加载会话服务');
const sessionLifecycleUpdatedAt = ref('');
const connectionLifecycleStatus = ref<'idle' | 'streaming' | 'syncing' | 'completed' | 'error'>('idle');
const connectionLifecycleMessage = ref('等待建立实时连接');
const connectionLifecycleUpdatedAt = ref('');
const connectionLifecyclePhase = ref('idle');
const resolvedUser = ref<WidgetUserProfile>({
  id: 'user-2',
  name: '产品演示账号',
  email: 'demo@ningtang.health'
});
const availableAgents = ref<WidgetAgentOption[]>([]);
const sessions = ref<WidgetSessionSummary[]>([]);
const sessionMessages = ref<DisplayWidgetMessage[]>([]);
const optimisticSessionId = ref('');
const optimisticMessages = ref<DisplayWidgetMessage[]>([]);
const modelOptions = ref<WidgetModelOption[]>([]);
const allowModelSwitch = ref(true);
const authStatus = ref<WidgetAuthStatus>({
  code: 'pending',
  label: '待登录',
  tone: 'danger'
});

const token = ref(typeof route.query.token === 'string' ? route.query.token : 'nt_widget_token');
const currentUserId = ref(typeof route.query.userId === 'string' ? route.query.userId : 'user-2');
const selectedAgentId = ref(typeof route.query.agentId === 'string' ? route.query.agentId : 'main');
const routeSessionId = ref(typeof route.query.sessionId === 'string' ? route.query.sessionId : '');
const accessMode = ref<WidgetAccessMode>(
  typeof route.query.accessMode === 'string' && route.query.accessMode === 'readonly'
    ? 'readonly'
    : 'test'
);
const isFullscreen = ref((typeof route.query.mode === 'string' ? route.query.mode : 'widget') === 'fullscreen');
const isReadonlyMode = computed(() => accessMode.value === 'readonly');
const accessModeLabel = computed(() => (isReadonlyMode.value ? '只读嵌入' : '管理员测试'));
const accessModeDescription = computed(() =>
  isReadonlyMode.value ? '仅查看历史会话，不允许修改或发送' : '允许发送消息、上传附件与维护会话'
);
const accessModeCapabilities = computed(() =>
  isReadonlyMode.value ? '适合门户嵌入、业务查询、结果回看' : '适合运维验证、管理员巡检、联调测试'
);
const unavailableModelCount = computed(
  () => modelOptions.value.filter((item) => item.enabled === false).length
);

const selectedAgent = computed<WidgetAgentOption>(() => {
  return (
    availableAgents.value.find((item) => item.id === selectedAgentId.value) ??
    availableAgents.value[0] ?? {
      id: selectedAgentId.value || 'main',
      name: '未选择 Agent',
      enabled: true
    }
  );
});

function resolveAgentLabel(agentId: string) {
  return availableAgents.value.find((item) => item.id === agentId)?.name ?? agentId;
}

const hasMoreSessions = computed(() => !!sessionNextCursor.value);

const filteredSessions = computed(() =>
  sessions.value.filter(
    (item) =>
      item.userId === resolvedUser.value.id &&
      item.agentId === selectedAgentId.value &&
      (!sessionKeyword.value ||
        item.title.includes(sessionKeyword.value) ||
        item.lastMessagePreview.includes(sessionKeyword.value))
  )
);

const activeSessionSummary = computed(
  () => filteredSessions.value.find((item) => item.id === currentSessionId.value) ?? filteredSessions.value[0]
);

const currentSessionMessages = computed<DisplayWidgetMessage[]>(() => {
  const summary = activeSessionSummary.value;
  if (!optimisticMessages.value.length) {
    return sessionMessages.value;
  }
  if (!summary) {
    return optimisticMessages.value;
  }
  if (optimisticSessionId.value && optimisticSessionId.value !== summary.id) {
    return sessionMessages.value;
  }

  const optimisticUserMessage = optimisticMessages.value.find((message) => message.role === 'user');
  const optimisticAssistantMessage = optimisticMessages.value.find((message) => message.role === 'assistant');
  const nextMessages = [...sessionMessages.value];

  if (
    optimisticUserMessage &&
    !hasUserMessageForContent(sessionMessages.value, optimisticUserMessage.content || '')
  ) {
    nextMessages.push(optimisticUserMessage);
  }

  if (
    optimisticAssistantMessage &&
    !hasAssistantMessageAfterUserContent(sessionMessages.value, optimisticUserMessage?.content || '')
  ) {
    nextMessages.push(optimisticAssistantMessage);
  }

  return nextMessages;
});

const currentSession = computed(() => {
  const summary = activeSessionSummary.value;
  if (summary) {
    return {
      ...summary,
      messages: currentSessionMessages.value
    };
  }
  if (!optimisticMessages.value.length) {
    return undefined;
  }
  const firstUserMessage = optimisticMessages.value.find((item) => item.role === 'user');
  return {
    id: optimisticSessionId.value || 'widget-pending-session',
    userId: resolvedUser.value.id,
    agentId: selectedAgentId.value,
    title: firstUserMessage?.content?.slice(0, 16) || '新会话',
    updatedAt: new Date().toISOString(),
    model: selectedModel.value || '默认模型',
    lastMessagePreview: firstUserMessage?.content || '',
    messages: optimisticMessages.value
  };
});

const hasPendingAssistantMessage = computed(() =>
  currentSessionMessages.value.some((message) => message.role === 'assistant' && message.uiState === 'pending')
);

const hasActiveFollowWindow = computed(() => {
  pendingElapsedSeconds.value;
  return streamRecoveryUntil.value > Date.now();
});

const shouldShowThreadSyncBanner = computed(
  () => Boolean(currentSession.value) && (isSending.value || hasPendingAssistantMessage.value || hasActiveFollowWindow.value)
);

const threadSyncBannerMessage = computed(() => {
  if (manualFollowPaused.value && hasPendingAssistantMessage.value) {
    return '已停止实时跟随，任务可能仍在后台继续，可点击重新同步查看结果';
  }
  if (isSending.value || hasPendingAssistantMessage.value) {
    if (pendingElapsedSeconds.value >= 45) {
      return `任务仍在继续，已运行 ${pendingElapsedSeconds.value} 秒，界面会自动同步新结果`;
    }
    if (pendingElapsedSeconds.value >= 8) {
      return `正在分析中，已运行 ${pendingElapsedSeconds.value} 秒，长任务会持续自动同步`;
    }
    return '正在处理中，界面会自动同步新结果';
  }
  if (hasActiveFollowWindow.value) {
    return '正在同步后续输出，新的多轮消息会自动显示';
  }
  return '';
});

const currentSessionUploadItems = computed<UploadPreviewItem[]>(() => {
  const items = new Map<string, UploadPreviewItem>();

  const appendItem = (upload: WidgetUploadReference | PendingUpload) => {
    if (!upload?.id) {
      return;
    }
    const current = items.get(upload.id);
    items.set(upload.id, {
      ...(current ?? {}),
      ...upload
    });
  };

  for (const upload of persistedSessionUploads.value) {
    appendItem(upload);
  }

  for (const message of currentSession.value?.messages ?? []) {
    for (const upload of message.uploads ?? []) {
      appendItem(upload);
    }
  }

  for (const upload of pendingUploads.value) {
    appendItem(upload);
  }

  return Array.from(items.values());
});

const sessionUploadsReadyForSend = computed<UploadPreviewItem[]>(() => {
  const referencedUploadIds = new Set<string>();
  const queuedUploadIds = new Set(queuedSessionUploadIds.value[currentSessionId.value] ?? []);
  const consumedUploadIds = new Set(autoAttachedSessionUploadIds.value[currentSessionId.value] ?? []);

  for (const message of sessionMessages.value) {
    for (const upload of message.uploads ?? []) {
      if (upload?.id) {
        referencedUploadIds.add(upload.id);
      }
    }
  }

  return persistedSessionUploads.value.filter(
    (upload) =>
      upload?.id &&
      queuedUploadIds.has(upload.id) &&
      !upload.referencedInMessages &&
      !referencedUploadIds.has(upload.id) &&
      !consumedUploadIds.has(upload.id)
  );
});
const composerAttachmentsForTurn = computed(() => {
  const items = new Map<
    string,
    { id: string; kind: 'image' | 'file'; name: string; sizeLabel?: string; storedPath?: string; sourceLabel?: string }
  >();

  for (const item of pendingUploads.value) {
    items.set(item.id, {
      id: item.id,
      kind: item.kind,
      name: item.name,
      sizeLabel: item.sizeLabel,
      storedPath: item.storedPath,
      sourceLabel: '新上传'
    });
  }

  for (const item of sessionUploadsReadyForSend.value) {
    if (items.has(item.id)) {
      const current = items.get(item.id);
      items.set(item.id, {
        ...current!,
        sourceLabel: current?.sourceLabel || '新上传'
      });
      continue;
    }
    items.set(item.id, {
      id: item.id,
      kind: item.kind,
      name: item.name,
      sizeLabel: item.sizeLabel,
      storedPath: item.storedPath,
      sourceLabel: '会话'
    });
  }

  return Array.from(items.values());
});
const hasComposerAttachmentsForTurn = computed(
  () => pendingUploads.value.length > 0 || sessionUploadsReadyForSend.value.length > 0
);

const selectedUploadPreviewUrl = computed(() => {
  const storedPath = selectedUploadPreview.value?.storedPath;
  return storedPath ? buildLocalUploadFileUrl(storedPath) : '';
});

const selectedUploadIsImage = computed(() => {
  const item = selectedUploadPreview.value;
  if (!item) {
    return false;
  }
  return item.kind === 'image' || (item.contentType ?? '').startsWith('image/');
});

function resolveUploadPreviewExtension(item: UploadPreviewItem | null) {
  if (!item) {
    return '';
  }
  const source = item.name || item.storedName || '';
  const match = source.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] ?? '';
}

const selectedUploadPreviewExtension = computed(() => resolveUploadPreviewExtension(selectedUploadPreview.value));

const selectedUploadIsPdf = computed(() => {
  const item = selectedUploadPreview.value;
  if (!item) {
    return false;
  }
  return (item.contentType ?? '').includes('pdf') || selectedUploadPreviewExtension.value === 'pdf';
});

const selectedUploadPreviewOfficeKind = computed<'docx' | 'xlsx' | 'pptx' | ''>(() => {
  const extension = selectedUploadPreviewExtension.value;
  if (extension === 'doc' || extension === 'docx') {
    return 'docx';
  }
  if (extension === 'xls' || extension === 'xlsx' || extension === 'csv') {
    return 'xlsx';
  }
  if (extension === 'ppt' || extension === 'pptx') {
    return 'pptx';
  }
  return '';
});

const selectedUploadIsOffice = computed(() => Boolean(selectedUploadPreviewOfficeKind.value));

const selectedUploadPreviewOfficeLabel = computed(() => {
  if (selectedUploadPreviewOfficeKind.value === 'docx') {
    return 'Word / 文档';
  }
  if (selectedUploadPreviewOfficeKind.value === 'xlsx') {
    return 'Excel / 表格';
  }
  if (selectedUploadPreviewOfficeKind.value === 'pptx') {
    return 'PPT / 演示文稿';
  }
  return 'Office 文档';
});

const selectedUploadPreviewOfficeAbbr = computed(() => {
  if (selectedUploadPreviewOfficeKind.value === 'docx') {
    return 'DOC';
  }
  if (selectedUploadPreviewOfficeKind.value === 'xlsx') {
    return 'XLS';
  }
  if (selectedUploadPreviewOfficeKind.value === 'pptx') {
    return 'PPT';
  }
  return 'FILE';
});

const tokenPreview = computed(() =>
  token.value ? `${token.value.slice(0, 10)}...` : '未提供'
);

const isCompactViewport = computed(() => viewportWidth.value <= 960);
const authLifecycleLabel = computed(() => {
  if (authLifecycleStatus.value === 'loading') {
    return '加载中';
  }
  if (authLifecycleStatus.value === 'error') {
    return '失败';
  }
  if (authLifecycleStatus.value === 'ready') {
    return '已就绪';
  }
  return '待加载';
});
const authLifecycleBadgeClass = computed(() => {
  if (authLifecycleStatus.value === 'loading') {
    return 'warning';
  }
  if (authLifecycleStatus.value === 'error') {
    return 'danger';
  }
  if (authLifecycleStatus.value === 'ready') {
    return 'success';
  }
  return 'muted';
});
const sessionLifecycleLabel = computed(() => {
  if (sessionLifecycleStatus.value === 'loading') {
    return '加载中';
  }
  if (sessionLifecycleStatus.value === 'error') {
    return '失败';
  }
  if (sessionLifecycleStatus.value === 'ready') {
    return '已就绪';
  }
  return '待加载';
});
const sessionLifecycleBadgeClass = computed(() => {
  if (sessionLifecycleStatus.value === 'loading') {
    return 'warning';
  }
  if (sessionLifecycleStatus.value === 'error') {
    return 'danger';
  }
  if (sessionLifecycleStatus.value === 'ready') {
    return 'success';
  }
  return 'muted';
});
const connectionLifecycleLabel = computed(() => {
  if (connectionLifecycleStatus.value === 'streaming') {
    return '实时中';
  }
  if (connectionLifecycleStatus.value === 'syncing') {
    return '自动同步';
  }
  if (connectionLifecycleStatus.value === 'completed') {
    return '已完成';
  }
  if (connectionLifecycleStatus.value === 'error') {
    return '异常';
  }
  return '待命';
});
const connectionLifecycleBadgeClass = computed(() => {
  if (connectionLifecycleStatus.value === 'streaming') {
    return 'success';
  }
  if (connectionLifecycleStatus.value === 'syncing') {
    return 'warning';
  }
  if (connectionLifecycleStatus.value === 'error') {
    return 'danger';
  }
  if (connectionLifecycleStatus.value === 'completed') {
    return 'success';
  }
  return 'muted';
});
const shouldShowConnectionStrip = computed(
  () => connectionLifecycleStatus.value !== 'idle' || isSending.value || hasPendingAssistantMessage.value
);
const canStopFollowing = computed(
  () => !manualFollowPaused.value && (connectionLifecycleStatus.value === 'streaming' || connectionLifecycleStatus.value === 'syncing' || isSending.value)
);
const shouldShowTaskProgressCard = computed(
  () => Boolean(currentSession.value) && (shouldShowConnectionStrip.value || shouldShowThreadSyncBanner.value)
);
const connectionStripSummaryTitle = computed(() => {
  if (connectionLifecycleStatus.value === 'error') {
    return '本轮处理异常';
  }
  if (manualFollowPaused.value && hasPendingAssistantMessage.value) {
    return '已停止实时跟随';
  }
  if (isSending.value || hasPendingAssistantMessage.value) {
    return pendingElapsedSeconds.value > 0 ? `正在分析，已运行 ${pendingElapsedSeconds.value} 秒` : '正在分析中';
  }
  if (connectionLifecycleStatus.value === 'syncing' || hasActiveFollowWindow.value) {
    return '正在同步最新结果';
  }
  if (connectionLifecycleStatus.value === 'completed') {
    return '已同步最新结果';
  }
  return `实时连接 ${connectionLifecycleLabel.value}`;
});
const shouldShowNewMessagesPrompt = computed(() => pendingNewMessageCount.value > 0 && !isThreadNearBottom.value);
const newMessagesPromptLabel = computed(() =>
  pendingNewMessageCount.value > 1 ? `有 ${pendingNewMessageCount.value} 条新消息，点击查看` : '有新消息，点击查看'
);
const awayNoticeLabel = computed(() => (awaySinceAt.value ? `离开期间新增内容 ${awaySinceAt.value}` : '离开期间新增内容'));
const taskProgressSteps = computed(() => {
  const phase = connectionLifecyclePhase.value;
  const status = connectionLifecycleStatus.value;

  const steps = [
    {
      key: 'prepare',
      label: '准备上下文',
      description: '校验会话、模型和附件',
      state: 'upcoming' as 'done' | 'active' | 'upcoming' | 'error'
    },
    {
      key: 'wait',
      label: '等待模型',
      description: '已建立连接，等待模型开始输出',
      state: 'upcoming' as 'done' | 'active' | 'upcoming' | 'error'
    },
    {
      key: 'receive',
      label: '接收输出',
      description: '实时接收回复内容',
      state: 'upcoming' as 'done' | 'active' | 'upcoming' | 'error'
    },
    {
      key: 'finalize',
      label: '写入结果',
      description: '整理结果并同步到会话',
      state: 'upcoming' as 'done' | 'active' | 'upcoming' | 'error'
    }
  ];

  if (status === 'error') {
    const activeIndex = phase === 'syncing' ? 3 : phase === 'receiving' ? 2 : phase === 'waiting_model' ? 1 : 0;
    steps.forEach((step, index) => {
      if (index < activeIndex) {
        step.state = 'done';
      } else if (index === activeIndex) {
        step.state = 'error';
      }
    });
    return steps;
  }

  if (status === 'completed') {
    steps.forEach((step) => {
      step.state = 'done';
    });
    return steps;
  }

  let activeIndex = 0;
  if (phase === 'waiting_model' || phase === 'start') {
    activeIndex = 1;
  } else if (phase === 'receiving') {
    activeIndex = 2;
  } else if (phase === 'finalizing' || phase === 'syncing') {
    activeIndex = 3;
  } else if (phase === 'connecting' || phase === 'preparing' || phase === 'idle') {
    activeIndex = 0;
  }

  steps.forEach((step, index) => {
    if (index < activeIndex) {
      step.state = 'done';
    } else if (index === activeIndex) {
      step.state = 'active';
    }
  });

  return steps;
});
const widgetWindowStyle = computed(() => {
  if (isFullscreen.value || isCompactViewport.value) {
    return undefined;
  }
  return {
    left: `${widgetRect.value.x}px`,
    top: `${widgetRect.value.y}px`,
    width: `${widgetRect.value.width}px`,
    height: `${widgetRect.value.height}px`,
    right: 'auto',
    bottom: 'auto'
  };
});

const widgetOrbStyle = computed(() => {
  const size = 68;

  if (isCompactViewport.value || isFullscreen.value) {
    return {
      right: '16px',
      bottom: '16px',
      left: 'auto',
      top: 'auto'
    };
  }

  const left = orbPosition.value
    ? clamp(orbPosition.value.x, 16, viewportWidth.value - size - 16)
    : clamp(widgetRect.value.x + widgetRect.value.width - size, 16, viewportWidth.value - size - 16);
  const top = orbPosition.value
    ? clamp(orbPosition.value.y, 16, viewportHeight.value - size - 16)
    : clamp(widgetRect.value.y + widgetRect.value.height - size, 16, viewportHeight.value - size - 16);

  return {
    left: `${left}px`,
    top: `${top}px`,
    right: 'auto',
    bottom: 'auto'
  };
});

watch(
  () => filteredSessions.value.map((item) => item.id).join('|'),
  () => {
    if (!filteredSessions.value.some((item) => item.id === currentSessionId.value)) {
      currentSessionId.value =
        filteredSessions.value.find((item) => item.id === routeSessionId.value)?.id ??
        filteredSessions.value[0]?.id ??
        '';
    }
    if (!filteredSessions.value.length) {
      sessionMessages.value = [];
    }
  },
  { immediate: true }
);

watch(
  () =>
    [
      selectedAgentId.value,
      currentSessionId.value,
      isFullscreen.value,
      currentUserId.value,
      token.value,
      accessMode.value
    ].join('|'),
  () => {
    syncWidgetQuery();
  }
);

watch(selectedModel, (value) => {
  if (!value || !selectedAgentId.value) {
    return;
  }
  if (!allowModelSwitch.value) {
    return;
  }
  setRecentWidgetModel(selectedAgentId.value, value);
});

watch(
  () => ({
    token: token.value,
    userId: currentUserId.value,
    agentId: selectedAgentId.value,
    accessMode: accessMode.value,
    resolvedUser: resolvedUser.value,
    authStatus: authStatus.value,
    availableAgents: availableAgents.value,
    sessions: sessions.value,
      currentSessionId: currentSessionId.value,
      sessionMessages: sessionMessages.value,
      persistedSessionUploads: persistedSessionUploads.value,
      queuedSessionUploadIds: queuedSessionUploadIds.value,
      autoAttachedSessionUploadIds: autoAttachedSessionUploadIds.value,
      modelOptions: modelOptions.value,
      selectedModel: selectedModel.value
    }),
  () => {
    persistWidgetViewCache();
  },
  { deep: true }
);

watch(selectedAgentId, async (value, oldValue) => {
  if (!isReady.value || !value || value === oldValue) {
    return;
  }
  resetFollowIndicators();
  resetConnectionLifecycle();
  isSwitchingAgent.value = true;
  sessionNextCursor.value = null;
  skipSessionWatch.value = true;
  currentSessionId.value = '';
  skipSessionWatch.value = false;
  sessions.value = [];
  sessionMessages.value = [];
  persistedSessionUploads.value = [];
  pendingUploads.value = [];
  resetOptimisticMessages();
  modelOptions.value = [];
  selectedModel.value = '';
  allowModelSwitch.value = false;
  sessionLifecycleStatus.value = 'loading';
  sessionLifecycleMessage.value = `正在切换到 ${resolveAgentLabel(value)}，请稍候`;
  sessionLifecycleUpdatedAt.value = markStatusTime();
  try {
    await loadAgentContext(value);
  } catch (error) {
    ElMessage.warning(resolveWidgetError(error));
  } finally {
    if (selectedAgentId.value === value) {
      isSwitchingAgent.value = false;
    }
  }
});

watch(
  () => sessionKeyword.value.trim(),
  (value, oldValue) => {
    if (!isReady.value || value === oldValue) {
      return;
    }
    clearSessionKeywordTimer();
    sessionKeywordTimer = window.setTimeout(() => {
      void reloadSessionList(selectedAgentId.value, currentSessionId.value || undefined);
    }, 220);
  }
);

watch(isFullscreen, (value) => {
  if (!value) {
    widgetRect.value = normalizeWidgetRect(widgetRect.value);
  }
});

function createDefaultWidgetRect(): WidgetRect {
  const width = clamp(viewportWidth.value * 0.28, 420, 520);
  const height = clamp(viewportHeight.value * 0.76, 560, 760);
  return normalizeWidgetRect({
    x: viewportWidth.value - width - 24,
    y: viewportHeight.value - height - 24,
    width,
    height
  });
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function normalizeWidgetRect(rect: WidgetRect): WidgetRect {
  const edgePadding = 16;
  const minWidth = Math.min(420, Math.max(360, viewportWidth.value - edgePadding * 2));
  const minHeight = Math.min(520, Math.max(420, viewportHeight.value - edgePadding * 2));
  const maxWidth = Math.max(minWidth, viewportWidth.value - edgePadding * 2);
  const maxHeight = Math.max(minHeight, viewportHeight.value - edgePadding * 2);
  const width = clamp(rect.width, minWidth, maxWidth);
  const height = clamp(rect.height, minHeight, maxHeight);
  const x = clamp(rect.x, edgePadding, Math.max(edgePadding, viewportWidth.value - width - edgePadding));
  const y = clamp(rect.y, edgePadding, Math.max(edgePadding, viewportHeight.value - height - edgePadding));
  return { x, y, width, height };
}

function readWidgetViewCache() {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(WIDGET_VIEW_CACHE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as WidgetViewCacheState;
  } catch {
    return null;
  }
}

function persistWidgetViewCache() {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const payload: WidgetViewCacheState = {
      token: token.value,
      userId: currentUserId.value,
      agentId: selectedAgentId.value,
      accessMode: accessMode.value,
      resolvedUser: resolvedUser.value,
      authStatus: authStatus.value,
      availableAgents: availableAgents.value,
      sessions: sessions.value,
      currentSessionId: currentSessionId.value,
      sessionMessages: sessionMessages.value,
      persistedSessionUploads: persistedSessionUploads.value,
      queuedSessionUploadIds: queuedSessionUploadIds.value,
      autoAttachedSessionUploadIds: autoAttachedSessionUploadIds.value,
      modelOptions: modelOptions.value,
      selectedModel: selectedModel.value,
      cachedAt: markStatusTime()
    };
    window.sessionStorage.setItem(WIDGET_VIEW_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore cache write failures.
  }
}

function restoreCachedWidgetView() {
  const cache = readWidgetViewCache();
  if (!cache) {
    return;
  }
  if (
    cache.token !== token.value ||
    cache.userId !== currentUserId.value ||
    cache.accessMode !== accessMode.value
  ) {
    return;
  }

  resolvedUser.value = cache.resolvedUser;
  authStatus.value = cache.authStatus;
  availableAgents.value = cache.availableAgents;
  sessions.value = cache.sessions;
  sessionMessages.value = cache.sessionMessages;
  persistedSessionUploads.value = cache.persistedSessionUploads;
  queuedSessionUploadIds.value = cache.queuedSessionUploadIds ?? {};
  autoAttachedSessionUploadIds.value = cache.autoAttachedSessionUploadIds ?? {};
  modelOptions.value = cache.modelOptions;
  selectedModel.value = cache.selectedModel;
  selectedAgentId.value = route.query.agentId?.toString() || cache.agentId || selectedAgentId.value;
  currentSessionId.value = routeSessionId.value || cache.currentSessionId;
  reconcileSessionUploadState(currentSessionId.value, sessionMessages.value, persistedSessionUploads.value);
  authLifecycleStatus.value = 'ready';
  authLifecycleMessage.value = '已恢复本地缓存，正在同步登录与权限';
  authLifecycleUpdatedAt.value = cache.cachedAt;
  sessionLifecycleStatus.value = cache.sessions.length ? 'ready' : 'idle';
  sessionLifecycleMessage.value = cache.sessions.length
    ? '已恢复本地会话缓存，正在同步最新内容'
    : '等待同步最新会话';
  sessionLifecycleUpdatedAt.value = cache.cachedAt;
}

function toggleFullscreen() {
  isMinimized.value = false;
  isFullscreen.value = !isFullscreen.value;
  widgetVisible.value = true;
}

function syncWidgetQuery() {
  const nextQuery = {
    ...route.query,
    token: token.value || undefined,
    userId: currentUserId.value || undefined,
    agentId: selectedAgentId.value || undefined,
    sessionId: currentSessionId.value || undefined,
    mode: isFullscreen.value ? 'fullscreen' : 'widget',
    accessMode: accessMode.value
  };
  router.replace({
    path: route.path,
    query: nextQuery
  });
}

function buildCurrentWidgetLink() {
  const search = new URLSearchParams();
  if (token.value) {
    search.set('token', token.value);
  }
  if (currentUserId.value) {
    search.set('userId', currentUserId.value);
  }
  if (selectedAgentId.value) {
    search.set('agentId', selectedAgentId.value);
  }
  if (currentSessionId.value) {
    search.set('sessionId', currentSessionId.value);
  }
  search.set('mode', isFullscreen.value ? 'fullscreen' : 'widget');
  search.set('accessMode', accessMode.value);
  return `${window.location.origin}/webchat/widget?${search.toString()}`;
}

async function copySessionLink() {
  if (!currentSessionId.value) {
    return;
  }
  const link = buildCurrentWidgetLink();
  try {
    await navigator.clipboard.writeText(link);
    ElMessage.success('会话链接已复制');
  } catch {
    ElMessage.warning('复制失败，请手动复制地址栏链接');
  }
}

async function copyAssistantMessage(content: string) {
  if (!content.trim()) {
    return;
  }
  try {
    await navigator.clipboard.writeText(content);
    ElMessage.success('回复内容已复制');
  } catch {
    ElMessage.warning('复制失败，请稍后重试');
  }
}

function openSessionUploadList() {
  if (!currentSessionUploadItems.value.length) {
    ElMessage.warning('当前会话没有可查看的已上传文件');
    return;
  }
  uploadListVisible.value = true;
}

function selectUploadFromList(upload: UploadPreviewItem) {
  uploadListVisible.value = false;
  selectedUploadPreview.value = { ...upload };
  uploadPreviewVisible.value = true;
}

async function copyUploadPath() {
  const path = selectedUploadPreview.value?.storedPath?.trim();
  if (!path) {
    ElMessage.warning('当前文件没有可复制的落盘路径');
    return;
  }
  try {
    await navigator.clipboard.writeText(path);
    ElMessage.success('文件路径已复制');
  } catch {
    ElMessage.warning('复制失败，请稍后重试');
  }
}

function openUploadInNewTab() {
  if (!selectedUploadPreviewUrl.value) {
    ElMessage.warning('当前文件暂不支持打开');
    return;
  }
  window.open(selectedUploadPreviewUrl.value, '_blank', 'noopener,noreferrer');
}

function mergeSessionSummaries(existing: WidgetSessionSummary[], incoming: WidgetSessionSummary[]) {
  const seen = new Set(existing.map((item) => item.id));
  return [...existing, ...incoming.filter((item) => !seen.has(item.id))];
}

function resolveSessionKeyword() {
  return sessionKeyword.value.trim();
}

function resolvePreferredSessionId(preferredSessionId?: string) {
  return preferredSessionId || routeSessionId.value || currentSessionId.value || undefined;
}

function resolveActiveSessionId(candidates: WidgetSessionSummary[], preferredSessionId?: string) {
  return (
    candidates.find((item) => item.id === preferredSessionId)?.id ??
    candidates.find((item) => item.id === routeSessionId.value)?.id ??
    candidates.find((item) => item.id === currentSessionId.value)?.id ??
    candidates[0]?.id ??
    ''
  );
}

async function fetchSessionSummaries(
  agentId: string,
  options?: {
    append?: boolean;
    cursor?: string | null;
    keyword?: string;
    preferredSessionId?: string;
  }
) {
  const normalizedKeyword = options?.keyword?.trim() ?? resolveSessionKeyword();
  const response = await listWidgetSessions(widgetTokenValue.value, {
    agentId,
    keyword: normalizedKeyword || undefined,
    cursor: options?.cursor || undefined,
    limit: SESSION_PAGE_SIZE,
    sessionId: normalizedKeyword ? undefined : resolvePreferredSessionId(options?.preferredSessionId)
  });

  sessionNextCursor.value = response.nextCursor;
  sessions.value = options?.append ? mergeSessionSummaries(sessions.value, response.items) : response.items;
  return response;
}

async function reloadSessionList(
  agentId: string,
  preferredSessionId?: string,
  options?: {
    background?: boolean;
  }
) {
  if (!widgetTokenValue.value || !agentId) {
    return;
  }

  if (!options?.background) {
    sessionLifecycleStatus.value = 'loading';
    sessionLifecycleMessage.value = `正在加载 ${selectedAgent.value.name} 的会话列表`;
    sessionLifecycleUpdatedAt.value = markStatusTime();
  }

  const response = await fetchSessionSummaries(agentId, {
    preferredSessionId
  });
  const nextSessionId = resolveActiveSessionId(sessions.value, preferredSessionId);

  if (!nextSessionId) {
    skipSessionWatch.value = true;
    currentSessionId.value = '';
    skipSessionWatch.value = false;
    sessionMessages.value = [];
    persistedSessionUploads.value = [];
  } else if (nextSessionId !== currentSessionId.value) {
    skipSessionWatch.value = true;
    currentSessionId.value = nextSessionId;
    skipSessionWatch.value = false;
    void loadSessionMessages(nextSessionId, {
      background: options?.background
    });
    void loadSessionUploads(nextSessionId, {
      background: options?.background
    });
  }

  if (!options?.background) {
    sessionLifecycleStatus.value = 'ready';
    sessionLifecycleMessage.value = sessions.value.length
      ? `已加载 ${sessions.value.length} 条会话${response.nextCursor ? '，可继续加载更多' : ''}`
      : '当前筛选条件下暂无历史会话';
    sessionLifecycleUpdatedAt.value = markStatusTime();
  }
}

async function loadMoreSessions() {
  if (!widgetTokenValue.value || !selectedAgentId.value || !sessionNextCursor.value || isLoadingMoreSessions.value) {
    return;
  }
  isLoadingMoreSessions.value = true;
  try {
    const response = await fetchSessionSummaries(selectedAgentId.value, {
      append: true,
      cursor: sessionNextCursor.value
    });
    sessionLifecycleStatus.value = 'ready';
    sessionLifecycleMessage.value = `已加载 ${sessions.value.length} 条会话${response.nextCursor ? '，可继续加载更多' : ''}`;
    sessionLifecycleUpdatedAt.value = markStatusTime();
  } catch (error) {
    ElMessage.warning(resolveWidgetError(error));
  } finally {
    isLoadingMoreSessions.value = false;
  }
}

function markStatusTime() {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(new Date());
}

function buildMessageTime() {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(new Date());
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

function mapUploadItemToPreview(item: WidgetUploadItem): UploadPreviewItem {
  return {
    id: item.uploadId,
    name: item.name,
    kind: item.kind,
    sizeLabel: item.size > 0 ? formatFileSize(item.size) : undefined,
    storedName: item.storedName,
    storedPath: item.storedPath,
    contentType: item.contentType,
    status: item.status,
    referencedInMessages: item.referencedInMessages
  };
}

function buildSessionUpdatedAtLabel() {
  return `今天 ${buildMessageTime()}`;
}

function buildOptimisticSessionId() {
  return currentSessionId.value || `widget-pending-${Date.now()}`;
}

function isGeneratedSessionTitle(title: string) {
  return title.trim() === '新建会话' || title.trim().startsWith('新建会话 ');
}

function buildSessionTitleFromFirstTurn(content: string, uploads: Array<{ name: string }>, fallbackTitle: string) {
  const trimmed = content.trim();
  if (trimmed) {
    return trimmed.slice(0, 26);
  }
  const uploadName = uploads[0]?.name?.trim();
  if (uploadName) {
    return uploadName.slice(0, 26);
  }
  return fallbackTitle;
}

function normalizeAssistantPreviewContent(content: string) {
  let cleaned = content.replace(/\r\n/g, '\n');
  const internalToolPattern = /<\|?tool[_a-z0-9|]*|tool[_a-z0-9]*begin|tool[_a-z0-9]*end|toolcallargumentbegin|toolcallssectionbegin/i;
  const hasInternalTools = internalToolPattern.test(cleaned);
  const hasInternalFailure =
    /continue where you left off|previous model attempt failed|i don't see any previous context|no response from hermes/i.test(
      cleaned
    );

  if (hasInternalTools) {
    const markerIndex = cleaned.search(internalToolPattern);
    cleaned = markerIndex >= 0 ? cleaned.slice(0, markerIndex) : cleaned;
  }

  cleaned = cleaned.replace(/continue where you left off\.[\s\S]*$/i, '').trim();

  if (!cleaned && (hasInternalTools || hasInternalFailure)) {
    return '本轮模型执行异常，请重试或重新同步';
  }

  if (hasInternalFailure) {
    return '本轮模型执行异常，请重试或重新同步';
  }

  return cleaned;
}

function buildSessionPreview(content: string) {
  const normalized = normalizeAssistantPreviewContent(content).replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return '暂无消息';
  }
  return normalized.slice(0, 34);
}

function buildSessionDisplayTitle(session: WidgetSessionSummary) {
  const title = session.title.trim();
  const preview = buildSessionPreview(session.lastMessagePreview);
  const normalizedTitle = title.replace(/(\.\.\.|…+)$/, '').trim();
  const hasEllipsisTitle = /(\.\.\.|…+)$/.test(title);

  if (!normalizedTitle) {
    return preview === '暂无消息' ? '新建会话' : preview.slice(0, 26);
  }

  if (!hasEllipsisTitle) {
    return title;
  }

  if (!preview || preview === '暂无消息') {
    return title;
  }

  if (preview.startsWith(normalizedTitle)) {
    return preview.slice(0, 26);
  }

  return `${normalizedTitle} ${preview}`.slice(0, 26);
}

function formatSessionListTime(value: string) {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.replace(/^\d{4}-/, '');
  }

  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const timeText = new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date);

  if (sameDay) {
    return timeText;
  }

  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}-${day}`;
}

function resolveAssistantBadgeClass(message: DisplayWidgetMessage) {
  if (message.uiState === 'error') {
    return 'danger';
  }
  if (message.uiState === 'pending') {
    return 'warning';
  }
  return 'success';
}

function resolveAssistantBadgeLabel(message: DisplayWidgetMessage, sessionModel: string) {
  const baseModel = selectedModel.value || sessionModel || '默认模型';
  if (message.uiState === 'error') {
    return `失败 · ${baseModel}`;
  }
  return sessionModel || baseModel;
}

function resolveSessionModelSelection(sessionModel: string, availableOptions: WidgetModelOption[]) {
  if (
    selectedModel.value &&
    availableOptions.some((item) => item.value === selectedModel.value && item.enabled !== false)
  ) {
    return selectedModel.value;
  }
  if (sessionModel && availableOptions.some((item) => item.value === sessionModel && item.enabled !== false)) {
    return sessionModel;
  }
  return resolvePreferredWidgetModel(selectedAgentId.value, availableOptions, sessionModel);
}

function getThreadViewportElement() {
  return (
    threadViewportRef.value ??
    ((document.querySelector('.widget-window .widget-thread') as HTMLElement | null) || undefined)
  );
}

function updateThreadViewportState() {
  const viewport = getThreadViewportElement();
  if (!viewport) {
    isThreadNearBottom.value = true;
    return;
  }
  const distanceToBottom = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
  isThreadNearBottom.value = distanceToBottom <= 120;
  if (isThreadNearBottom.value && documentVisible.value) {
    resetFollowIndicators(false);
  }
}

function handleThreadViewportScroll() {
  updateThreadViewportState();
}

async function bindThreadViewportListeners() {
  await nextTick();
  const viewport = getThreadViewportElement();
  if (!viewport) {
    return;
  }
  viewport.removeEventListener('scroll', handleThreadViewportScroll);
  viewport.addEventListener('scroll', handleThreadViewportScroll, { passive: true });
  updateThreadViewportState();
}

function unbindThreadViewportListeners() {
  const viewport = getThreadViewportElement();
  viewport?.removeEventListener('scroll', handleThreadViewportScroll);
}

function updateConnectionLifecycle(
  status: 'idle' | 'streaming' | 'syncing' | 'completed' | 'error',
  message: string,
  phase = connectionLifecyclePhase.value
) {
  connectionLifecycleStatus.value = status;
  connectionLifecycleMessage.value = message;
  connectionLifecyclePhase.value = phase;
  connectionLifecycleUpdatedAt.value = markStatusTime();
}

function resetConnectionLifecycle() {
  connectionLifecycleStatus.value = 'idle';
  connectionLifecycleMessage.value = '等待建立实时连接';
  connectionLifecycleUpdatedAt.value = '';
  connectionLifecyclePhase.value = 'idle';
}

function resetFollowIndicators(resumeFollowing = true) {
  pendingNewMessageCount.value = 0;
  recentAwayMessageIds.value = [];
  awaySinceAt.value = '';
  if (resumeFollowing) {
    manualFollowPaused.value = false;
  }
}

async function jumpToLatestMessages() {
  resetFollowIndicators();
  await scrollThreadToBottom(true);
  updateThreadViewportState();
}

async function triggerManualSync() {
  manualFollowPaused.value = false;
  if (!currentSessionId.value) {
    return;
  }
  updateConnectionLifecycle('syncing', '正在手动同步当前会话结果', 'syncing');
  try {
    await Promise.all([refreshCurrentSessionInBackground({ force: true }), refreshSessionListInBackground({ force: true })]);
  } finally {
    syncBackgroundRefreshTimers();
  }
}

function stopFollowingCurrentTask() {
  manualFollowPaused.value = true;
  streamRecoveryUntil.value = 0;
  flushPendingStreamChunk(false);
  keepStreamingResponsePending('已停止实时跟随，可稍后手动同步结果');
  currentStreamAbortController?.abort();
  currentStreamAbortController = null;
  isSending.value = false;
  clearSendingTimers();
  clearPendingStreamChunkState();
  updateConnectionLifecycle('completed', '已停止实时跟随，任务可能仍在后台继续，可稍后手动同步', 'paused');
  syncPendingProgressTimer();
  syncBackgroundRefreshTimers();
}

function isAwayHighlightedMessage(messageId: string) {
  return recentAwayMessageIds.value.includes(messageId);
}

function markMessagesAsUnread(messageIds: string[]) {
  const uniqueMessageIds = Array.from(new Set(messageIds.filter(Boolean)));
  if (!uniqueMessageIds.length) {
    return;
  }
  updateThreadViewportState();
  if (documentVisible.value && isThreadNearBottom.value) {
    resetFollowIndicators(false);
    return;
  }
  const unseenIncomingMessageIds = uniqueMessageIds.filter((id) => !recentAwayMessageIds.value.includes(id));
  if (!unseenIncomingMessageIds.length) {
    return;
  }
  recentAwayMessageIds.value = [...recentAwayMessageIds.value, ...unseenIncomingMessageIds];
  awaySinceAt.value ||= markStatusTime();
  pendingNewMessageCount.value += unseenIncomingMessageIds.length;
}

function buildIncomingMessageTrackingKey(message: DisplayWidgetMessage) {
  const uploadKey = (message.uploads ?? [])
    .map((upload) => upload.id || upload.name || '')
    .join(',');
  const normalizedContent = (message.content || '').replace(/\s+/g, ' ').trim();
  return [message.role, message.time || '', normalizedContent, uploadKey].join('|');
}

function assistantMessageReceivedNewVisibleOutput(previousMessage: DisplayWidgetMessage, nextMessage: DisplayWidgetMessage) {
  if (previousMessage.role !== 'assistant' || nextMessage.role !== 'assistant') {
    return false;
  }
  const previousContent = (previousMessage.content || '').replace(/\s+/g, ' ').trim();
  const nextContent = (nextMessage.content || '').replace(/\s+/g, ' ').trim();
  if (nextContent.length > previousContent.length) {
    return true;
  }
  return previousMessage.uiState === 'pending' && nextMessage.uiState !== 'pending' && Boolean(nextContent);
}

function trackIncomingSessionMessages(previousMessages: DisplayWidgetMessage[], nextMessages: DisplayWidgetMessage[]) {
  if (!previousMessages.length) {
    return;
  }

  const previousMessageCounts = new Map<string, number>();
  for (const message of previousMessages) {
    if (message.uiState === 'pending') {
      continue;
    }
    const key = buildIncomingMessageTrackingKey(message);
    previousMessageCounts.set(key, (previousMessageCounts.get(key) ?? 0) + 1);
  }

  const previousMessagesById = new Map<string, DisplayWidgetMessage>();
  for (const message of previousMessages) {
    if (message.id) {
      previousMessagesById.set(message.id, message);
    }
  }

  const incomingMessageIds: string[] = [];
  for (const message of nextMessages) {
    const key = buildIncomingMessageTrackingKey(message);
    const remaining = previousMessageCounts.get(key) ?? 0;
    if (remaining > 0) {
      previousMessageCounts.set(key, remaining - 1);
      continue;
    }
    incomingMessageIds.push(message.id || key);
  }

  for (const message of nextMessages) {
    if (!message.id) {
      continue;
    }
    const previousMessage = previousMessagesById.get(message.id);
    if (!previousMessage) {
      continue;
    }
    if (assistantMessageReceivedNewVisibleOutput(previousMessage, message)) {
      incomingMessageIds.push(message.id);
    }
  }

  if (!incomingMessageIds.length) {
    return;
  }

  markMessagesAsUnread(incomingMessageIds);
}

function isAbortError(error: unknown) {
  return error instanceof DOMException
    ? error.name === 'AbortError'
    : error instanceof Error && /abort/i.test(error.name || error.message);
}

function applyStreamStatusPayload(payload: WidgetSendStreamStatusPayload, fallbackStatus?: 'streaming' | 'syncing') {
  const phase = payload.phase || 'streaming';
  const message = payload.message?.trim() || '任务仍在处理中';
  const elapsed = payload.elapsedSeconds && payload.elapsedSeconds > 0 ? `，已运行 ${payload.elapsedSeconds} 秒` : '';

  if (phase === 'finalizing') {
    updateConnectionLifecycle('streaming', `${message}${elapsed}`, phase);
    return;
  }
  if (phase === 'waiting_model' || phase === 'receiving' || phase === 'preparing') {
    updateConnectionLifecycle('streaming', `${message}${elapsed}`, phase);
    return;
  }
  if (phase === 'syncing') {
    updateConnectionLifecycle('syncing', `${message}${elapsed}`, phase);
    return;
  }
  updateConnectionLifecycle(fallbackStatus ?? 'streaming', `${message}${elapsed}`, phase);
}

function getPendingProgressNote(fallback = '请稍后') {
  if (
    fallback.includes('已停止实时跟随') ||
    fallback.includes('自动同步') ||
    fallback.includes('手动同步')
  ) {
    return fallback;
  }
  if (pendingElapsedSeconds.value >= 45) {
    return `任务仍在继续，已运行 ${pendingElapsedSeconds.value} 秒，界面会自动同步新结果`;
  }
  if (pendingElapsedSeconds.value >= 18) {
    return `正在整理结果，已运行 ${pendingElapsedSeconds.value} 秒，请稍候`;
  }
  if (pendingElapsedSeconds.value >= 8) {
    return `正在生成结果，已运行 ${pendingElapsedSeconds.value} 秒，请稍候`;
  }
  if (pendingElapsedSeconds.value >= 3) {
    return `正在分析中，已运行 ${pendingElapsedSeconds.value} 秒`;
  }
  return fallback === '请稍后' ? '正在发送给模型...' : fallback;
}

function resolveMessageNote(message: DisplayWidgetMessage) {
  if (message.uiState === 'pending') {
    return getPendingProgressNote(message.note || '请稍后');
  }
  return message.note || '';
}

function updatePendingElapsed() {
  if (pendingStartedAt.value === null) {
    pendingElapsedSeconds.value = 0;
    return;
  }
  pendingElapsedSeconds.value = Math.max(1, Math.floor((Date.now() - pendingStartedAt.value) / 1000));
}

function touchPendingProgress(extendRecoveryWindow = true) {
  const now = Date.now();
  if (pendingStartedAt.value === null) {
    pendingStartedAt.value = now;
  }
  updatePendingElapsed();
  lastStreamActivityAt.value = now;
  if (extendRecoveryWindow) {
    streamRecoveryUntil.value = now + STREAM_RECOVERY_GRACE_MS;
  }
}

function resetPendingProgress() {
  pendingStartedAt.value = null;
  pendingElapsedSeconds.value = 0;
  lastStreamActivityAt.value = 0;
  streamRecoveryUntil.value = 0;
}

function syncPendingProgressTimer() {
  const shouldTrack = isSending.value || hasPendingAssistantMessage.value || streamRecoveryUntil.value > Date.now();

  if (!shouldTrack) {
    if (pendingProgressTimer !== null) {
      window.clearInterval(pendingProgressTimer);
      pendingProgressTimer = null;
    }
    if (!isSending.value && !hasPendingAssistantMessage.value) {
      resetPendingProgress();
    }
    return;
  }

  if (pendingStartedAt.value === null) {
    pendingStartedAt.value = Date.now();
  }
  updatePendingElapsed();
  if (pendingProgressTimer !== null) {
    return;
  }

  pendingProgressTimer = window.setInterval(() => {
    const shouldContinue = isSending.value || hasPendingAssistantMessage.value || streamRecoveryUntil.value > Date.now();
    if (!shouldContinue) {
      if (pendingProgressTimer !== null) {
        window.clearInterval(pendingProgressTimer);
        pendingProgressTimer = null;
      }
      if (!isSending.value && !hasPendingAssistantMessage.value) {
        resetPendingProgress();
      }
      return;
    }
    updatePendingElapsed();
  }, PENDING_PROGRESS_TICK_MS);
}

function canBackgroundSync() {
  return (
    isReady.value &&
    widgetVisible.value &&
    documentVisible.value &&
    !manualFollowPaused.value &&
    Boolean(widgetTokenValue.value) &&
    Boolean(selectedAgentId.value)
  );
}

function shouldUseFastSessionPolling() {
  return isSending.value || hasPendingAssistantMessage.value || streamRecoveryUntil.value > Date.now();
}

function clearActiveSessionRefreshTimer() {
  if (activeSessionRefreshTimer !== null) {
    window.clearTimeout(activeSessionRefreshTimer);
    activeSessionRefreshTimer = null;
  }
}

function clearSessionListRefreshTimer() {
  if (sessionListRefreshTimer !== null) {
    window.clearTimeout(sessionListRefreshTimer);
    sessionListRefreshTimer = null;
  }
}

function syncBackgroundRefreshTimers() {
  clearActiveSessionRefreshTimer();
  clearSessionListRefreshTimer();

  if (!canBackgroundSync()) {
    return;
  }

  const currentSessionDelay = shouldUseFastSessionPolling()
    ? ACTIVE_SESSION_FAST_POLL_MS
    : ACTIVE_SESSION_POLL_MS;
  const sessionListDelay = shouldUseFastSessionPolling() ? SESSION_LIST_FAST_POLL_MS : SESSION_LIST_POLL_MS;

  if (currentSessionId.value) {
    activeSessionRefreshTimer = window.setTimeout(async () => {
      activeSessionRefreshTimer = null;
      await refreshCurrentSessionInBackground();
      syncBackgroundRefreshTimers();
    }, currentSessionDelay);
  }

  sessionListRefreshTimer = window.setTimeout(async () => {
    sessionListRefreshTimer = null;
    await refreshSessionListInBackground();
    syncBackgroundRefreshTimers();
  }, sessionListDelay);
}

function resetOptimisticMessages() {
  optimisticSessionId.value = '';
  optimisticMessages.value = [];
}

function upsertSessionSummary(summary: WidgetSessionSummary) {
  sessions.value = [summary, ...sessions.value.filter((item) => item.id !== summary.id)];
}

function updateOptimisticAssistantState(uiState: WidgetUiMessageState, content: string, note?: string) {
  optimisticMessages.value = optimisticMessages.value.map((message) =>
    message.id === 'widget-optimistic-assistant'
      ? {
          ...message,
          uiState,
          content,
          note: content ? undefined : note
        }
      : message
  );
}

function patchSessionSummary(
  sessionId: string,
  patch: Partial<Pick<WidgetSessionSummary, 'updatedAt' | 'lastMessagePreview' | 'model' | 'title'>>
) {
  sessions.value = sessions.value.map((item) =>
    item.id === sessionId
      ? {
          ...item,
          ...patch
        }
      : item
  );
}

function markSessionUploadsQueued(sessionId: string, uploadIds: string[]) {
  if (!sessionId || !uploadIds.length) {
    return;
  }
  queuedSessionUploadIds.value = {
    ...queuedSessionUploadIds.value,
    [sessionId]: Array.from(new Set([...(queuedSessionUploadIds.value[sessionId] ?? []), ...uploadIds.filter(Boolean)]))
  };
}

function clearQueuedSessionUploads(sessionId: string, uploadIds?: string[]) {
  if (!sessionId || !queuedSessionUploadIds.value[sessionId]) {
    return;
  }
  if (!uploadIds?.length) {
    const nextState = {
      ...queuedSessionUploadIds.value
    };
    delete nextState[sessionId];
    queuedSessionUploadIds.value = nextState;
    return;
  }
  const nextIds = (queuedSessionUploadIds.value[sessionId] ?? []).filter((id) => !uploadIds.includes(id));
  if (!nextIds.length) {
    const nextState = {
      ...queuedSessionUploadIds.value
    };
    delete nextState[sessionId];
    queuedSessionUploadIds.value = nextState;
    return;
  }
  queuedSessionUploadIds.value = {
    ...queuedSessionUploadIds.value,
    [sessionId]: nextIds
  };
}

function markSessionUploadsAutoAttached(sessionId: string, uploadIds: string[]) {
  if (!sessionId || !uploadIds.length) {
    return;
  }
  autoAttachedSessionUploadIds.value = {
    ...autoAttachedSessionUploadIds.value,
    [sessionId]: Array.from(
      new Set([...(autoAttachedSessionUploadIds.value[sessionId] ?? []), ...uploadIds.filter(Boolean)])
    )
  };
}

function clearSessionAutoAttachedUploads(sessionId: string) {
  if (!sessionId || !autoAttachedSessionUploadIds.value[sessionId]) {
    return;
  }
  const nextState = {
    ...autoAttachedSessionUploadIds.value
  };
  delete nextState[sessionId];
  autoAttachedSessionUploadIds.value = nextState;
}

function collectReferencedUploadIds(messages: DisplayWidgetMessage[]) {
  const ids = new Set<string>();
  for (const message of messages) {
    for (const upload of message.uploads ?? []) {
      if (upload?.id) {
        ids.add(upload.id);
      }
    }
  }
  return ids;
}

function reconcileSessionUploadState(
  sessionId: string,
  messages: DisplayWidgetMessage[],
  uploads: UploadPreviewItem[] = persistedSessionUploads.value
) {
  if (!sessionId) {
    return;
  }
  const referencedUploadIds = collectReferencedUploadIds(messages);
  for (const upload of uploads) {
    if (upload?.id && upload.referencedInMessages) {
      referencedUploadIds.add(upload.id);
    }
  }
  if (!referencedUploadIds.size) {
    return;
  }
  const resolvedIds = Array.from(referencedUploadIds);
  clearQueuedSessionUploads(sessionId, resolvedIds);
  markSessionUploadsAutoAttached(sessionId, resolvedIds);
}

async function scrollThreadToBottom(force = false) {
  await nextTick();
  const viewport = getThreadViewportElement();
  if (!viewport) {
    return;
  }
  const distanceToBottom = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
  if (!force && distanceToBottom > 120) {
    return;
  }
  viewport.scrollTop = viewport.scrollHeight;
  updateThreadViewportState();
}

function scheduleScrollThreadToBottom(force = false) {
  if (scrollThreadRafId !== null) {
    window.cancelAnimationFrame(scrollThreadRafId);
  }
  scrollThreadRafId = window.requestAnimationFrame(() => {
    scrollThreadRafId = null;
    void scrollThreadToBottom(force);
  });
}

function clearPendingStreamChunkState() {
  if (streamChunkFlushTimer !== null) {
    window.clearTimeout(streamChunkFlushTimer);
    streamChunkFlushTimer = null;
  }
  pendingStreamChunkMessageId = '';
  pendingStreamChunkContent = '';
}

function flushPendingStreamChunk(forceScroll = false) {
  if (!pendingStreamChunkMessageId || !pendingStreamChunkContent) {
    clearPendingStreamChunkState();
    return;
  }

  const targetMessageId = pendingStreamChunkMessageId;
  const nextChunk = pendingStreamChunkContent;
  clearPendingStreamChunkState();

  let nextAssistantContent = '';
  sessionMessages.value = sessionMessages.value.map((message) =>
    message.id === targetMessageId
      ? {
          ...message,
          content: (() => {
            nextAssistantContent = `${message.content || ''}${nextChunk}`;
            return nextAssistantContent;
          })(),
          uiState: 'pending',
          note: nextAssistantContent ? undefined : getPendingProgressNote('请稍后')
        }
      : message
  );

  if (nextAssistantContent && currentSessionId.value) {
    patchSessionSummary(currentSessionId.value, {
      updatedAt: buildSessionUpdatedAtLabel(),
      lastMessagePreview: buildSessionPreview(nextAssistantContent)
    });
  }

  if (nextAssistantContent) {
    markMessagesAsUnread([targetMessageId]);
  }

  scheduleScrollThreadToBottom(forceScroll);
}

function queueStreamingAssistantChunk(data: WidgetSendStreamChunkPayload) {
  if (!data.content) {
    return;
  }

  if (
    pendingStreamChunkMessageId &&
    pendingStreamChunkMessageId !== data.messageId &&
    pendingStreamChunkContent
  ) {
    flushPendingStreamChunk(false);
  }

  pendingStreamChunkMessageId = data.messageId;
  pendingStreamChunkContent += data.content;

  if (streamChunkFlushTimer !== null) {
    return;
  }

  streamChunkFlushTimer = window.setTimeout(() => {
    flushPendingStreamChunk(false);
  }, STREAM_CHUNK_FLUSH_MS);
}

function showWidget() {
  widgetVisible.value = true;
  isMinimized.value = false;
}

function minimizeWidget() {
  if (!isCompactViewport.value && !isFullscreen.value) {
    orbPosition.value = {
      x: clamp(widgetRect.value.x + widgetRect.value.width - 68, 16, viewportWidth.value - 84),
      y: clamp(widgetRect.value.y + widgetRect.value.height - 68, 16, viewportHeight.value - 84)
    };
  }
  isMinimized.value = true;
}

function restoreWidget() {
  isMinimized.value = false;
  widgetVisible.value = true;
}

const activeInteraction = {
  mode: '' as '' | 'drag' | 'resize' | 'orb',
  direction: '' as '' | ResizeDirection,
  originX: 0,
  originY: 0,
  startRect: { x: 0, y: 0, width: 0, height: 0 } as WidgetRect,
  startOrb: { x: 0, y: 0 } as OrbPosition
};

function startDragging(event: MouseEvent) {
  if (isFullscreen.value || isCompactViewport.value || event.button !== 0) {
    return;
  }
  const target = event.target as HTMLElement | null;
  if (target?.closest('.widget-icon-button, .widget-resize-handle')) {
    return;
  }
  activeInteraction.mode = 'drag';
  activeInteraction.direction = '';
  activeInteraction.originX = event.clientX;
  activeInteraction.originY = event.clientY;
  activeInteraction.startRect = { ...widgetRect.value };
  bindPointerEvents();
  event.preventDefault();
}

function startResizing(direction: ResizeDirection, event: MouseEvent) {
  if (isFullscreen.value || isCompactViewport.value || event.button !== 0) {
    return;
  }
  activeInteraction.mode = 'resize';
  activeInteraction.direction = direction;
  activeInteraction.originX = event.clientX;
  activeInteraction.originY = event.clientY;
  activeInteraction.startRect = { ...widgetRect.value };
  bindPointerEvents();
}

function startOrbDragging(event: MouseEvent) {
  if (event.button !== 0) {
    return;
  }
  suppressOrbClick.value = false;
  activeInteraction.mode = 'orb';
  activeInteraction.direction = '';
  activeInteraction.originX = event.clientX;
  activeInteraction.originY = event.clientY;
  activeInteraction.startOrb = {
    x: orbPosition.value?.x ?? clamp(widgetRect.value.x + widgetRect.value.width - 68, 16, viewportWidth.value - 84),
    y: orbPosition.value?.y ?? clamp(widgetRect.value.y + widgetRect.value.height - 68, 16, viewportHeight.value - 84)
  };
  bindPointerEvents();
}

function bindPointerEvents() {
  window.addEventListener('mousemove', handlePointerMove);
  window.addEventListener('mouseup', stopPointerInteraction);
}

function handlePointerMove(event: MouseEvent) {
  if (activeInteraction.mode === 'drag') {
    const nextRect = normalizeWidgetRect({
      ...activeInteraction.startRect,
      x: activeInteraction.startRect.x + (event.clientX - activeInteraction.originX),
      y: activeInteraction.startRect.y + (event.clientY - activeInteraction.originY)
    });
    widgetRect.value = nextRect;
    return;
  }

  if (activeInteraction.mode === 'orb') {
    const deltaX = event.clientX - activeInteraction.originX;
    const deltaY = event.clientY - activeInteraction.originY;
    if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
      suppressOrbClick.value = true;
    }
    orbPosition.value = {
      x: clamp(activeInteraction.startOrb.x + deltaX, 16, viewportWidth.value - 84),
      y: clamp(activeInteraction.startOrb.y + deltaY, 16, viewportHeight.value - 84)
    };
    return;
  }

  if (activeInteraction.mode === 'resize') {
    const deltaX = event.clientX - activeInteraction.originX;
    const deltaY = event.clientY - activeInteraction.originY;
    const nextRect = { ...activeInteraction.startRect };

    if (activeInteraction.direction.includes('e')) {
      nextRect.width = activeInteraction.startRect.width + deltaX;
    }
    if (activeInteraction.direction.includes('s')) {
      nextRect.height = activeInteraction.startRect.height + deltaY;
    }
    if (activeInteraction.direction.includes('w')) {
      nextRect.width = activeInteraction.startRect.width - deltaX;
      nextRect.x = activeInteraction.startRect.x + deltaX;
    }
    if (activeInteraction.direction.includes('n')) {
      nextRect.height = activeInteraction.startRect.height - deltaY;
      nextRect.y = activeInteraction.startRect.y + deltaY;
    }

    widgetRect.value = normalizeWidgetRect(nextRect);
  }
}

function stopPointerInteraction() {
  activeInteraction.mode = '';
  activeInteraction.direction = '';
  window.removeEventListener('mousemove', handlePointerMove);
  window.removeEventListener('mouseup', stopPointerInteraction);
}

function handleOrbClick() {
  if (suppressOrbClick.value) {
    suppressOrbClick.value = false;
    return;
  }
  restoreWidget();
}

function openAttachmentPicker() {
  if (isReadonlyMode.value) {
    ElMessage.warning('当前为只读嵌入模式，不支持上传附件');
    return;
  }
  if (!selectedAgentId.value) {
    ElMessage.warning('请先选择 Agent');
    return;
  }
  attachmentInputRef.value?.click();
}

function openImagePicker() {
  if (isReadonlyMode.value) {
    ElMessage.warning('当前为只读嵌入模式，不支持上传图片');
    return;
  }
  if (!selectedAgentId.value) {
    ElMessage.warning('请先选择 Agent');
    return;
  }
  imageInputRef.value?.click();
}

async function appendPendingUploads(files: FileList | null, kind: PendingUpload['kind']) {
  if (!files?.length || !widgetTokenValue.value || !selectedAgentId.value) {
    return;
  }
  const uploaded = await uploadWidgetFiles(widgetTokenValue.value, {
    agentId: selectedAgentId.value,
    sessionId: currentSessionId.value || undefined,
    files: Array.from(files),
    kind
  });
  if (currentSessionId.value) {
    markSessionUploadsQueued(
      currentSessionId.value,
      uploaded.map((item) => item.uploadId).filter((item): item is string => Boolean(item))
    );
  }
  pendingUploads.value = [
    ...pendingUploads.value,
    ...uploaded.map((item) => ({
      id: item.uploadId,
      name: item.name,
      kind: item.kind,
      sizeLabel: `${formatFileSize(item.size)} · 已落盘`,
      storedName: item.storedName,
      storedPath: item.storedPath,
      status: item.status
    }))
  ];
}

async function handleAttachmentSelect(event: Event) {
  const input = event.target as HTMLInputElement;
  await appendPendingUploads(input.files, 'file');
  input.value = '';
}

async function handleImageSelect(event: Event) {
  const input = event.target as HTMLInputElement;
  await appendPendingUploads(input.files, 'image');
  input.value = '';
}

async function removePendingUpload(uploadId: string) {
  if (isReadonlyMode.value) {
    return;
  }
  const isDraftUpload = pendingUploads.value.some((item) => item.id === uploadId);
  const isQueuedSessionUpload = sessionUploadsReadyForSend.value.some((item) => item.id === uploadId);

  if (isQueuedSessionUpload && currentSessionId.value) {
    clearQueuedSessionUploads(currentSessionId.value, [uploadId]);
  }
  if (!isDraftUpload) {
    return;
  }
  if (widgetTokenValue.value) {
    await deleteWidgetUpload(widgetTokenValue.value, uploadId);
  }
  if (currentSessionId.value) {
    clearQueuedSessionUploads(currentSessionId.value, [uploadId]);
  }
  pendingUploads.value = pendingUploads.value.filter((item) => item.id !== uploadId);
}

async function clearComposerAttachmentsForTurn() {
  if (isReadonlyMode.value) {
    return;
  }
  const draftUploadIds = pendingUploads.value.map((item) => item.id).filter(Boolean);
  const queuedSessionUploadIdsForTurn = sessionUploadsReadyForSend.value.map((item) => item.id).filter(Boolean);

  if (widgetTokenValue.value && draftUploadIds.length) {
    await Promise.all(draftUploadIds.map((uploadId) => deleteWidgetUpload(widgetTokenValue.value as string, uploadId)));
  }
  if (currentSessionId.value && (draftUploadIds.length || queuedSessionUploadIdsForTurn.length)) {
    clearQueuedSessionUploads(currentSessionId.value, [...draftUploadIds, ...queuedSessionUploadIdsForTurn]);
  }
  pendingUploads.value = [];
}

async function createSession() {
  if (isReadonlyMode.value) {
    ElMessage.warning('当前为只读嵌入模式，不支持新建会话');
    return;
  }
  if (!widgetTokenValue.value || !selectedAgentId.value) {
    ElMessage.warning('请先完成页面初始化');
    return;
  }
  const created = await createWidgetSession(widgetTokenValue.value, {
    agentId: selectedAgentId.value,
    title: '新建会话'
  });
  upsertSessionSummary(created);
  resetOptimisticMessages();
  persistedSessionUploads.value = [];
  skipSessionWatch.value = true;
  currentSessionId.value = created.id;
  skipSessionWatch.value = false;
  sessionMessages.value = [];
  sessionLifecycleStatus.value = 'loading';
  sessionLifecycleMessage.value = `已创建新会话，正在加载 ${created.title}`;
  sessionLifecycleUpdatedAt.value = markStatusTime();
  void loadSessionMessages(created.id);
  widgetVisible.value = true;
  ElMessage.success('会话已创建');
}

async function ensureCurrentSessionForSend() {
  if (currentSessionId.value) {
    return currentSessionId.value;
  }
  if (!widgetTokenValue.value || !selectedAgentId.value) {
    return '';
  }

  sessionLifecycleStatus.value = 'loading';
  sessionLifecycleMessage.value = `正在为 ${resolveAgentLabel(selectedAgentId.value)} 创建新会话`;
  sessionLifecycleUpdatedAt.value = markStatusTime();

  const created = await createWidgetSession(widgetTokenValue.value, {
    agentId: selectedAgentId.value,
    title: '新建会话'
  });

  upsertSessionSummary(created);
  return created.id;
}

async function removeSession(id: string) {
  if (isReadonlyMode.value) {
    ElMessage.warning('当前为只读嵌入模式，不支持删除会话');
    return;
  }
  if (!widgetTokenValue.value) {
    return;
  }
  await deleteWidgetSession(widgetTokenValue.value, id);
  clearQueuedSessionUploads(id);
  clearSessionAutoAttachedUploads(id);
  const remainingSessions = sessions.value.filter((item) => item.id !== id);
  sessions.value = remainingSessions;
  if (currentSessionId.value === id) {
    skipSessionWatch.value = true;
    currentSessionId.value = remainingSessions[0]?.id ?? '';
    skipSessionWatch.value = false;
    if (!currentSessionId.value) {
      sessionMessages.value = [];
      persistedSessionUploads.value = [];
    } else {
      void Promise.all([
        loadSessionMessages(currentSessionId.value),
        loadSessionUploads(currentSessionId.value)
      ]);
    }
  }
  void reloadSessionList(selectedAgentId.value, currentSessionId.value || undefined);
  ElMessage.success('会话已删除');
}

async function renameSession(id: string, currentTitle: string) {
  if (isReadonlyMode.value) {
    ElMessage.warning('当前为只读嵌入模式，不支持重命名会话');
    return;
  }
  try {
    const { value } = await ElMessageBox.prompt('请输入新的会话名称', '重命名会话', {
      inputValue: currentTitle,
      confirmButtonText: '保存',
      cancelButtonText: '取消'
    });
    if (!widgetTokenValue.value) {
      return;
    }
    const summary = await renameWidgetSession(widgetTokenValue.value, id, {
      title: value?.trim() || currentTitle
    });
    upsertSessionSummary(summary);
    ElMessage.success('会话名称已更新');
  } catch {
    // User cancelled the rename action.
  }
}

function startStreamingResponseLocally(
  response: WidgetSendStreamStartPayload,
  content: string,
  uploads: Array<{ id: string; name: string; kind: PendingUpload['kind'] }>
) {
  const previousSessionId = currentSessionId.value;
  const existingSummary = sessions.value.find((item) => item.id === response.sessionId);
  const fallbackTitle = existingSummary?.title || currentSession.value?.title || '新建会话';
  const nextTitle = isGeneratedSessionTitle(fallbackTitle)
    ? buildSessionTitleFromFirstTurn(content, uploads, fallbackTitle)
    : fallbackTitle;
  const summary: WidgetSessionSummary = {
    id: response.sessionId,
    userId: resolvedUser.value.id,
    agentId: selectedAgentId.value,
    title: nextTitle,
    updatedAt: buildSessionUpdatedAtLabel(),
    model: selectedModel.value || response.model || existingSummary?.model || currentSession.value?.model || '',
    lastMessagePreview: '正在生成回复...',
    nativeSession: existingSummary?.nativeSession ?? null
  };

  upsertSessionSummary(summary);

  const stagedAssistantMessage: DisplayWidgetMessage = {
    ...response.assistantMessage,
    content: '',
    uiState: 'pending',
    note: getPendingProgressNote('请稍后')
  };

  const nextMessages =
    previousSessionId === response.sessionId
      ? [...sessionMessages.value, response.userMessage, stagedAssistantMessage]
      : [response.userMessage, stagedAssistantMessage];

  resetOptimisticMessages();
  skipSessionWatch.value = true;
  currentSessionId.value = response.sessionId;
  skipSessionWatch.value = false;
  sessionMessages.value = nextMessages;
  sessionLifecycleStatus.value = 'ready';
  sessionLifecycleMessage.value = `已连接 Hermes，正在输出 ${selectedModel.value || response.model || '默认模型'} 的回复`;
  sessionLifecycleUpdatedAt.value = markStatusTime();
  scheduleScrollThreadToBottom(true);
}

function appendStreamingAssistantChunk(data: WidgetSendStreamChunkPayload) {
  queueStreamingAssistantChunk(data);
}

function completeStreamingResponse(data: WidgetSendStreamDonePayload) {
  flushPendingStreamChunk(false);
  streamRecoveryUntil.value = 0;
  updateConnectionLifecycle('completed', '实时输出已完成，会话内容已更新', 'completed');
  upsertSessionSummary(data.summary);
  sessionMessages.value = sessionMessages.value.map((message) =>
    message.id === data.assistantMessage.id
      ? {
          ...data.assistantMessage
        }
      : message
  );
  if (data.assistantMessage?.id && data.assistantMessage.content?.trim()) {
    markMessagesAsUnread([data.assistantMessage.id]);
  }
  selectedModel.value = resolveSessionModelSelection(data.summary.model, modelOptions.value);
  sessionLifecycleStatus.value = 'ready';
  sessionLifecycleMessage.value = '消息已发送，会话内容已更新';
  sessionLifecycleUpdatedAt.value = markStatusTime();
  void loadSessionUploads(data.summary.id);
  scheduleScrollThreadToBottom();
}

function markStreamingResponseError(message: string, errorCode = '') {
  optimisticMessages.value = optimisticMessages.value.map((item) =>
    item.role === 'assistant'
      ? {
          ...item,
          uiState: 'error',
          content: message,
          note: '本次消息未写入会话，请检查后重新发送',
          errorCode
        }
      : item
  );
  let marked = false;
  sessionMessages.value = sessionMessages.value.map((item) => {
    if (marked || item.role !== 'assistant' || item.uiState !== 'pending') {
      return item;
    }
    marked = true;
    return {
      ...item,
      uiState: 'error',
      content: item.content || message,
      note: message,
      errorCode
    };
  });
  if (currentSessionId.value) {
    patchSessionSummary(currentSessionId.value, {
      updatedAt: buildSessionUpdatedAtLabel(),
      lastMessagePreview: buildSessionPreview(message)
    });
  }
}

async function handleSelectedModelChange(nextModel: string) {
  if (!nextModel || nextModel === selectedModel.value) {
    return;
  }
  selectedModel.value = nextModel;
  setRecentWidgetModel(selectedAgentId.value, nextModel);
  sessionLifecycleStatus.value = 'ready';
  sessionLifecycleMessage.value = currentSessionId.value
    ? `已选择 ${nextModel}，下一条消息将按该模型尝试发送`
    : `新会话将默认尝试使用 ${nextModel}`;
  sessionLifecycleUpdatedAt.value = markStatusTime();
}

function onComposerKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey) {
    return;
  }
}

function isRecoverableStreamingError(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }
  const errorCode = error.message.includes('::') ? error.message.slice(0, error.message.indexOf('::')) : error.message;
  return [
    'WIDGET_REQUEST_TIMEOUT',
    'WIDGET_GATEWAY_TIMEOUT',
    'WIDGET_STREAM_FAILED',
    'TypeError'
  ].includes(errorCode) || /network|fetch/i.test(error.message);
}

function keepStreamingResponsePending(note?: string) {
  const nextNote = getPendingProgressNote(note || '连接暂时中断，正在自动同步后续结果');
  optimisticMessages.value = optimisticMessages.value.map((item) =>
    item.role === 'assistant'
      ? {
          ...item,
          uiState: 'pending',
          note: nextNote
        }
      : item
  );

  let marked = false;
  sessionMessages.value = sessionMessages.value.map((item) => {
    if (marked || item.role !== 'assistant' || item.uiState !== 'pending') {
      return item;
    }
    marked = true;
    return {
      ...item,
      note: nextNote
    };
  });
}

async function sendPrompt() {
  if (isSending.value) {
    return;
  }
  if (isReadonlyMode.value) {
    ElMessage.warning('当前为只读嵌入模式，不支持发送消息');
    return;
  }
  if (isSwitchingModel.value) {
    ElMessage.warning('模型切换尚未完成，请稍后再发送');
    return;
  }
  if (!draft.value.trim() && !pendingUploads.value.length && !sessionUploadsReadyForSend.value.length) {
    ElMessage.warning('请输入消息或上传内容');
    return;
  }
  if (!widgetTokenValue.value || !selectedAgentId.value) {
    ElMessage.warning('请先完成页面初始化');
    return;
  }
  const content = draft.value.trim();
  activeSendingContent.value = content;
  resetFollowIndicators();
  const uploadMap = new Map<string, { id: string; name: string; kind: PendingUpload['kind'] }>();
  for (const item of pendingUploads.value) {
    uploadMap.set(item.id, {
      id: item.id,
      name: item.name,
      kind: item.kind
    });
  }
  for (const item of sessionUploadsReadyForSend.value) {
    if (!item?.id || uploadMap.has(item.id)) {
      continue;
    }
    uploadMap.set(item.id, {
      id: item.id,
      name: item.name,
      kind: item.kind
    });
  }
  const uploads = Array.from(uploadMap.values());
  const sentUploadIds = uploads.map((item) => item.id).filter((item): item is string => Boolean(item));
  isSending.value = true;
  updateConnectionLifecycle('streaming', '正在建立实时连接', 'connecting');
  touchPendingProgress();
  syncPendingProgressTimer();
  syncBackgroundRefreshTimers();
  clearSendingTimers();
  sendingStageOneTimer = window.setTimeout(() => {
    if (!isSending.value) {
      return;
    }
    updateOptimisticAssistantState(
      'pending',
      '',
      getPendingProgressNote('请稍后')
    );
    sessionLifecycleMessage.value = `Hermes 正在处理 ${selectedModel.value || '默认模型'} 请求，当前响应偏慢`;
    sessionLifecycleUpdatedAt.value = markStatusTime();
  }, 8000);
  sendingStageTwoTimer = window.setTimeout(() => {
    if (!isSending.value) {
      return;
    }
    updateOptimisticAssistantState(
      'pending',
      '',
      getPendingProgressNote('请稍后')
    );
    sessionLifecycleStatus.value = 'ready';
    sessionLifecycleMessage.value = `正在等待 ${selectedModel.value || '默认模型'} 完成回退或响应`;
    sessionLifecycleUpdatedAt.value = markStatusTime();
  }, 45000);
  let startedSessionId = '';
  let streamCompleted = false;
  const streamAbortController = new AbortController();
  currentStreamAbortController = streamAbortController;
  try {
    const ensuredSessionId = await ensureCurrentSessionForSend();
    if (!ensuredSessionId) {
      throw new Error('SESSION_NOT_FOUND::当前无法创建会话，请稍后重试');
    }
    optimisticSessionId.value = ensuredSessionId;
    optimisticMessages.value = [
      {
        id: 'widget-optimistic-user',
        role: 'user',
        content: content || '已上传附件',
        time: buildMessageTime(),
        uploads
      },
      {
        id: 'widget-optimistic-assistant',
        role: 'assistant',
        content: '',
        time: buildMessageTime(),
        note: getPendingProgressNote('请稍后'),
        uiState: 'pending'
      }
    ];
    await scrollThreadToBottom(true);
    sessionLifecycleStatus.value = 'ready';
    sessionLifecycleMessage.value = `正在调用 ${selectedModel.value || '默认模型'} 发送消息，切换模型时可能需要数秒`;
    sessionLifecycleUpdatedAt.value = markStatusTime();
    draft.value = '';
    pendingUploads.value = [];
    clearPendingStreamChunkState();
    markSessionUploadsAutoAttached(ensuredSessionId, sentUploadIds);
    const streamResult = await streamWidgetMessage(
      widgetTokenValue.value,
      {
        sessionId: ensuredSessionId,
        agentId: selectedAgentId.value,
        model: selectedModel.value || undefined,
        content,
        uploads: uploads.map((item) => ({
          uploadId: item.id,
          kind: item.kind
        })),
        stream: true
      },
      {
        onStart: (data) => {
          startedSessionId = data.sessionId;
          clearQueuedSessionUploads(data.sessionId || ensuredSessionId, sentUploadIds);
          markSessionUploadsAutoAttached(data.sessionId || ensuredSessionId, sentUploadIds);
          touchPendingProgress();
          updateConnectionLifecycle('streaming', '实时连接已建立，正在等待模型输出', 'start');
          startStreamingResponseLocally(data, content, uploads);
        },
        onProgress: (data) => {
          applyStreamStatusPayload(data, 'streaming');
        },
        onHeartbeat: (data) => {
          applyStreamStatusPayload(data, 'streaming');
        },
        onChunk: (data) => {
          touchPendingProgress();
          updateConnectionLifecycle('streaming', '正在接收模型输出', 'receiving');
          appendStreamingAssistantChunk(data);
        },
        onDone: (data) => {
          streamCompleted = true;
          completeStreamingResponse(data);
        }
      },
      {
        signal: streamAbortController.signal
      }
    );

    if (!streamCompleted && !streamResult) {
      const fallbackSessionId = startedSessionId || currentSessionId.value;
      if (fallbackSessionId) {
        await Promise.all([
          loadSessionMessages(fallbackSessionId, {
            background: true
          }),
          loadSessionUploads(fallbackSessionId, {
            background: true
          })
        ]);
        if (hasPendingAssistantMessage.value) {
          keepStreamingResponsePending('流式连接已结束，正在自动同步后续结果');
          touchPendingProgress();
          updateConnectionLifecycle('syncing', '实时连接已结束，正在自动同步后续结果', 'syncing');
          sessionLifecycleStatus.value = 'ready';
          sessionLifecycleMessage.value = '流式连接已结束，正在自动同步后续结果';
          sessionLifecycleUpdatedAt.value = markStatusTime();
          syncPendingProgressTimer();
          syncBackgroundRefreshTimers();
        } else {
          updateConnectionLifecycle('completed', '实时输出已完成，会话结果已同步', 'completed');
          sessionLifecycleStatus.value = 'ready';
          sessionLifecycleMessage.value = '已同步最新会话结果';
          sessionLifecycleUpdatedAt.value = markStatusTime();
        }
      }
    }
  } catch (error) {
    if (manualFollowPaused.value && isAbortError(error)) {
      return;
    }
    const fallbackSessionId = startedSessionId || currentSessionId.value;
    if (fallbackSessionId) {
      const recovered = await recoverSessionAfterStreamFailure(fallbackSessionId, content);
      if (recovered) {
        return;
      }
      if (isRecoverableStreamingError(error)) {
        keepStreamingResponsePending();
        touchPendingProgress();
        updateConnectionLifecycle('syncing', '实时连接暂时中断，已切换为自动同步', 'syncing');
        sessionLifecycleStatus.value = 'ready';
        sessionLifecycleMessage.value = '连接暂时中断，任务仍可能继续，界面会自动同步后续结果';
        sessionLifecycleUpdatedAt.value = markStatusTime();
        void refreshCurrentSessionInBackground();
        syncPendingProgressTimer();
        syncBackgroundRefreshTimers();
        return;
      }
    }
    flushPendingStreamChunk(false);
    const message = resolveWidgetError(error);
    markStreamingResponseError(message, resolveWidgetErrorCode(error));
    updateConnectionLifecycle('error', message, 'error');
    sessionLifecycleStatus.value = 'error';
    sessionLifecycleMessage.value = message;
    sessionLifecycleUpdatedAt.value = markStatusTime();
    ElMessage.error(message);
  } finally {
    if (currentStreamAbortController === streamAbortController) {
      currentStreamAbortController = null;
    }
    activeSendingContent.value = '';
    isSending.value = false;
    clearSendingTimers();
    clearPendingStreamChunkState();
    syncPendingProgressTimer();
    syncBackgroundRefreshTimers();
  }
}

async function recoverSessionAfterStreamFailure(sessionId: string, expectedUserContent: string) {
  try {
    await Promise.all([
      loadSessionMessages(sessionId, {
        background: true
      }),
      loadSessionUploads(sessionId, {
        background: true
      })
    ]);
    const lastUserMessage = [...sessionMessages.value].reverse().find((message) => message.role === 'user');
    const lastAssistantMessage = [...sessionMessages.value].reverse().find((message) => message.role === 'assistant');
    if (
      lastUserMessage?.content?.trim() === expectedUserContent.trim() &&
      lastAssistantMessage?.content?.trim() &&
      lastAssistantMessage.uiState !== 'pending'
    ) {
      flushPendingStreamChunk(false);
      streamRecoveryUntil.value = 0;
      updateConnectionLifecycle('completed', '实时连接中断后已自动同步最新会话结果', 'completed');
      sessionLifecycleStatus.value = 'ready';
      sessionLifecycleMessage.value = '流式连接中断，已自动同步最新会话结果';
      sessionLifecycleUpdatedAt.value = markStatusTime();
      syncPendingProgressTimer();
      syncBackgroundRefreshTimers();
      scheduleScrollThreadToBottom();
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

async function retryMessageAt(messageIndex: number) {
  if (isSending.value) {
    return;
  }
  const messages = currentSession.value?.messages ?? [];
  for (let index = messageIndex - 1; index >= 0; index -= 1) {
    const candidate = messages[index];
    if (candidate.role !== 'user') {
      continue;
    }
    if (candidate.uploads?.length) {
      ElMessage.warning('历史附件暂不支持一键重发，请重新上传后发送');
      return;
    }
    draft.value = candidate.content;
    await sendPrompt();
    return;
  }
  ElMessage.warning('未找到可重发的上一条用户消息');
}

function resolveAssistantErrorActions(message: DisplayWidgetMessage) {
  if (message.uiState !== 'error') {
    return [] as Array<{ key: 'sync' | 'retry'; label: string }>;
  }
  const actions: Array<{ key: 'sync' | 'retry'; label: string }> = [];
  if (
    [
      'WIDGET_REQUEST_TIMEOUT',
      'WIDGET_GATEWAY_TIMEOUT',
      'WIDGET_GATEWAY_WS_FAILED',
      'WIDGET_GATEWAY_WS_CLOSED',
      'WIDGET_STREAM_FAILED',
      'TypeError'
    ].includes(message.errorCode || '')
  ) {
    actions.push({
      key: 'sync',
      label: '重新同步本轮'
    });
  }
  if (
    [
      'WIDGET_GATEWAY_CONTEXT_LOST',
      'WIDGET_GATEWAY_EMPTY_RESPONSE',
      'WIDGET_GATEWAY_CHAT_ERROR',
      'SESSION_NOT_FOUND'
    ].includes(message.errorCode || '') ||
    !actions.length
  ) {
    actions.push({
      key: 'retry',
      label: '重发上一条'
    });
  }
  return actions;
}

async function handleAssistantErrorAction(action: 'sync' | 'retry', messageIndex: number) {
  if (action === 'sync') {
    await triggerManualSync();
    return;
  }
  await retryMessageAt(messageIndex);
}

watch(currentSessionId, async (value, oldValue) => {
  resetFollowIndicators();
  lastTrackedSessionId = value || '';
  if (!isReady.value || !value || value === oldValue || skipSessionWatch.value) {
    if (!value) {
      sessionMessages.value = [];
      persistedSessionUploads.value = [];
    }
    return;
  }
  try {
    await Promise.all([loadSessionMessages(value), loadSessionUploads(value)]);
  } catch (error) {
    ElMessage.warning(resolveWidgetError(error));
  }
});

watch(
  () =>
    [
      isReady.value,
      widgetVisible.value,
      documentVisible.value,
      currentSessionId.value,
      selectedAgentId.value,
      isSending.value,
      hasPendingAssistantMessage.value
    ].join('|'),
  () => {
    syncPendingProgressTimer();
    syncBackgroundRefreshTimers();
  },
  { immediate: true }
);

watch(
  () => [widgetVisible.value, isMinimized.value, isFullscreen.value, currentSessionId.value].join('|'),
  () => {
    void bindThreadViewportListeners();
    if (widgetVisible.value && !isMinimized.value && currentSessionId.value) {
      scheduleScrollThreadToBottom(true);
    }
  },
  { immediate: true }
);

function handleDocumentVisibilityChange() {
  documentVisible.value = !document.hidden;
  syncBackgroundRefreshTimers();
  if (documentVisible.value) {
    void refreshSessionListInBackground();
    void refreshCurrentSessionInBackground();
  }
}

async function initializeWidget() {
  isReady.value = false;
  isInitializing.value = true;
  resetFollowIndicators();
  resetConnectionLifecycle();
  widgetTokenValue.value = '';
  authLifecycleStatus.value = 'loading';
  authLifecycleMessage.value = '正在校验用户访问身份与可用 Agent';
  authLifecycleUpdatedAt.value = '';
  sessionLifecycleStatus.value = 'idle';
  sessionLifecycleMessage.value = '等待鉴权完成后加载会话服务';
  sessionLifecycleUpdatedAt.value = '';
  try {
    const result = await exchangeWidgetToken({
      token: token.value,
      userId: currentUserId.value,
      agentId: selectedAgentId.value,
      mode: isFullscreen.value ? 'fullscreen' : 'widget',
      accessMode: accessMode.value,
      sourceApp: 'prototype-widget',
      clientNonce: `${Date.now()}`
    });
    widgetTokenValue.value = result.widgetToken;
    resolvedUser.value = result.user;
    authStatus.value = result.authStatus;
    accessMode.value = result.accessMode;
    availableAgents.value = result.availableAgents;
    selectedAgentId.value = result.defaultAgentId;
    modelOptions.value = result.modelOptions;
    selectedModel.value = resolvePreferredWidgetModel(result.defaultAgentId, result.modelOptions);
    authLifecycleStatus.value = 'ready';
    authLifecycleMessage.value = `已识别 ${result.user.name}，可访问 ${result.availableAgents.length} 个 Agent`;
    authLifecycleUpdatedAt.value = markStatusTime();
    isReady.value = true;
    void loadAgentContext(selectedAgentId.value, undefined, {
      agentId: result.defaultAgentId,
      allowModelSwitch: result.modelOptions.length > 1,
      defaultModel: result.modelOptions[0]?.value ?? '',
      items: result.modelOptions
    }).catch(() => {
      // loadAgentContext already updates status and surfaces the error.
    });
  } catch (error) {
    authLifecycleStatus.value = 'error';
    authLifecycleMessage.value = resolveWidgetError(error);
    authLifecycleUpdatedAt.value = markStatusTime();
    sessionLifecycleStatus.value = 'idle';
    sessionLifecycleMessage.value = '等待用户鉴权恢复后再加载';
    sessionLifecycleUpdatedAt.value = '';
    ElMessage.error(resolveWidgetError(error));
  } finally {
    isInitializing.value = false;
  }
}

async function loadAgentContext(
  agentId: string,
  preferredSessionId?: string,
  initialModelsResponse?: WidgetModelsResponse
) {
  const requestSerial = ++agentContextRequestSerial;
  const agentLabel = resolveAgentLabel(agentId);
  if (!widgetTokenValue.value || !agentId) {
    resetFollowIndicators();
    sessions.value = [];
    sessionMessages.value = [];
    persistedSessionUploads.value = [];
    resetOptimisticMessages();
    resetConnectionLifecycle();
    modelOptions.value = [];
    selectedModel.value = '';
    allowModelSwitch.value = false;
    isSwitchingAgent.value = false;
    sessionLifecycleStatus.value = 'idle';
    sessionLifecycleMessage.value = '请选择 Agent 后加载会话服务';
    sessionLifecycleUpdatedAt.value = '';
    return;
  }
  sessionLifecycleStatus.value = 'loading';
  sessionLifecycleMessage.value = `正在加载 ${agentLabel} 的会话与模型`;
  try {
    const previousSessionId = currentSessionId.value;
    const sessionsPromise = fetchSessionSummaries(agentId, {
      preferredSessionId
    });
    const modelsResponse =
      initialModelsResponse ?? (await listWidgetAgentModels(widgetTokenValue.value, agentId));
    const sessionsResponse = await sessionsPromise;
    if (requestSerial !== agentContextRequestSerial || selectedAgentId.value !== agentId) {
      return;
    }
    allowModelSwitch.value = modelsResponse.allowModelSwitch;
    modelOptions.value = modelsResponse.items;
    selectedModel.value = resolvePreferredWidgetModel(agentId, modelsResponse.items, modelsResponse.defaultModel);

    const nextSessionId = resolveActiveSessionId(sessions.value, preferredSessionId);
    const preserveCurrentView =
      nextSessionId !== '' &&
      nextSessionId === previousSessionId &&
      (sessionMessages.value.length > 0 || persistedSessionUploads.value.length > 0);

    skipSessionWatch.value = true;
    currentSessionId.value = nextSessionId;
    skipSessionWatch.value = false;

    if (nextSessionId) {
      if (!preserveCurrentView) {
        sessionMessages.value = [];
        persistedSessionUploads.value = [];
        sessionLifecycleStatus.value = 'loading';
        sessionLifecycleMessage.value = `会话列表已就绪，正在加载 ${agentLabel} 的最新会话`;
      } else {
        sessionLifecycleStatus.value = 'ready';
        sessionLifecycleMessage.value = `已展示本地缓存，正在同步 ${agentLabel} 的最新会话`;
      }
      sessionLifecycleUpdatedAt.value = markStatusTime();
      void loadSessionMessages(nextSessionId);
      void loadSessionUploads(nextSessionId);
    } else {
      sessionMessages.value = [];
      persistedSessionUploads.value = [];
      selectedModel.value = resolvePreferredWidgetModel(agentId, modelsResponse.items, modelsResponse.defaultModel);
    }
    sessionLifecycleStatus.value = 'ready';
    sessionLifecycleMessage.value = sessions.value.length
      ? `已加载 ${sessions.value.length} 条会话${sessionsResponse.nextCursor ? '，可继续加载更多' : ''}`
      : '已完成初始化，当前 Agent 下暂无历史会话';
    sessionLifecycleUpdatedAt.value = markStatusTime();
  } catch (error) {
    if (requestSerial !== agentContextRequestSerial || selectedAgentId.value !== agentId) {
      return;
    }
    sessionLifecycleStatus.value = 'error';
    sessionLifecycleMessage.value = resolveWidgetError(error);
    sessionLifecycleUpdatedAt.value = markStatusTime();
    ElMessage.error(resolveWidgetError(error));
    throw error;
  } finally {
    if (requestSerial === agentContextRequestSerial && selectedAgentId.value === agentId) {
      isSwitchingAgent.value = false;
    }
  }
}

function buildMessageSnapshotSignature(messages: DisplayWidgetMessage[]) {
  return messages
    .map((message) => `${message.id}:${message.role}:${message.content}:${message.uiState ?? ''}:${message.note ?? ''}`)
    .join('|');
}

function findLastPendingAssistant(messages: DisplayWidgetMessage[]) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const candidate = messages[index];
    if (candidate.role === 'assistant' && candidate.uiState === 'pending') {
      return {
        message: candidate,
        index
      };
    }
  }
  return null;
}

function hasVisibleAssistantOutput(message?: DisplayWidgetMessage | null) {
  return message?.role === 'assistant' && Boolean(message.content?.trim());
}

function normalizePendingAssistantMessage(message: DisplayWidgetMessage) {
  return {
    ...message,
    uiState: 'pending' as const,
    note: message.content?.trim() ? undefined : getPendingProgressNote(message.note || '请稍后')
  };
}

function mergeBackgroundSessionMessages(nextMessages: DisplayWidgetMessage[]) {
  const localPending = findLastPendingAssistant(sessionMessages.value);
  if (!localPending) {
    return nextMessages;
  }
  const normalizedLocalPending = normalizePendingAssistantMessage(localPending.message);

  const remotePendingIndex = nextMessages.findIndex((message) => message.id === localPending.message.id);
  if (remotePendingIndex >= 0) {
    const remotePending = nextMessages[remotePendingIndex];
    if (
      hasVisibleAssistantOutput(remotePending) &&
      remotePending.content.length >= localPending.message.content.length
    ) {
      return nextMessages;
    }
    return nextMessages.map((message, index) =>
      index === remotePendingIndex
        ? {
            ...normalizedLocalPending,
            time: message.time || normalizedLocalPending.time,
            uploads: message.uploads?.length ? message.uploads : normalizedLocalPending.uploads
          }
        : message
    );
  }

  const precedingUser = [...sessionMessages.value.slice(0, localPending.index)]
    .reverse()
    .find((message) => message.role === 'user');
  if (!precedingUser) {
    return nextMessages;
  }

  const remoteUserIndex = nextMessages.findIndex(
    (message) =>
      message.id === precedingUser.id ||
      (message.role === 'user' && (message.content || '').trim() === (precedingUser.content || '').trim())
  );
  if (remoteUserIndex < 0) {
    return [...nextMessages, precedingUser, normalizedLocalPending];
  }

  const remoteAssistantAfterUserIndex = nextMessages.findIndex(
    (message, index) => index > remoteUserIndex && message.role === 'assistant'
  );
  if (remoteAssistantAfterUserIndex < 0) {
    return [...nextMessages, normalizedLocalPending];
  }

  const remoteAssistantAfterUser = nextMessages[remoteAssistantAfterUserIndex];
  if (hasVisibleAssistantOutput(remoteAssistantAfterUser)) {
    return nextMessages;
  }

  return nextMessages.map((message, index) => (index === remoteAssistantAfterUserIndex ? normalizedLocalPending : message));
}

function hasCompletedAssistantReplyForUserContent(messages: DisplayWidgetMessage[], userContent: string) {
  const normalizedUserContent = userContent.trim();
  if (!normalizedUserContent) {
    return false;
  }

  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const candidate = messages[index];
    if (candidate.role !== 'user') {
      continue;
    }
    if ((candidate.content || '').trim() !== normalizedUserContent) {
      continue;
    }
    return messages
      .slice(index + 1)
      .some((message) => message.role === 'assistant' && Boolean(message.content?.trim()) && message.uiState !== 'pending');
  }

  return false;
}

function hasUserMessageForContent(messages: DisplayWidgetMessage[], userContent: string) {
  const normalizedUserContent = userContent.trim();
  if (!normalizedUserContent) {
    return false;
  }
  return messages.some((message) => message.role === 'user' && (message.content || '').trim() === normalizedUserContent);
}

function hasAssistantMessageAfterUserContent(messages: DisplayWidgetMessage[], userContent: string) {
  const normalizedUserContent = userContent.trim();
  if (!normalizedUserContent) {
    return false;
  }

  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const candidate = messages[index];
    if (candidate.role !== 'user') {
      continue;
    }
    if ((candidate.content || '').trim() !== normalizedUserContent) {
      continue;
    }
    return messages.slice(index + 1).some((message) => message.role === 'assistant');
  }

  return false;
}

async function loadSessionMessages(
  sessionId: string,
  options?: {
    background?: boolean;
  }
) {
  if (!widgetTokenValue.value || !sessionId) {
    sessionMessages.value = [];
    return;
  }
  const requestSerial = ++sessionMessagesRequestSerial;
  try {
    const detail = await getWidgetSessionMessages(widgetTokenValue.value, sessionId);
    if (requestSerial !== sessionMessagesRequestSerial || currentSessionId.value !== sessionId) {
      return;
    }
    const previousMessages = sessionMessages.value;
    const shouldPreserveLocalInFlightMessages =
      sessionId === currentSessionId.value && (options?.background || isSending.value || hasPendingAssistantMessage.value);
    const nextMessages = shouldPreserveLocalInFlightMessages ? mergeBackgroundSessionMessages(detail.messages) : detail.messages;
    const changed = buildMessageSnapshotSignature(previousMessages) !== buildMessageSnapshotSignature(nextMessages);
    sessionMessages.value = nextMessages;
    reconcileSessionUploadState(sessionId, nextMessages);
    if (
      options?.background &&
      isSending.value &&
      currentStreamAbortController &&
      sessionId === currentSessionId.value &&
      hasCompletedAssistantReplyForUserContent(nextMessages, activeSendingContent.value)
    ) {
      currentStreamAbortController.abort();
    }
    if (optimisticSessionId.value === sessionId) {
      const optimisticUserMessage = optimisticMessages.value.find((message) => message.role === 'user');
      const remoteHasCompletedOptimisticReply = optimisticUserMessage
        ? hasCompletedAssistantReplyForUserContent(nextMessages, optimisticUserMessage.content || '')
        : true;
      if (remoteHasCompletedOptimisticReply) {
        resetOptimisticMessages();
      }
    }
    selectedModel.value = resolveSessionModelSelection(detail.session.model, modelOptions.value);
    if (!options?.background) {
      sessionLifecycleStatus.value = 'ready';
      sessionLifecycleMessage.value = `会话消息已加载，共 ${detail.messages.length} 条消息`;
      sessionLifecycleUpdatedAt.value = markStatusTime();
    } else if (changed) {
      if (hasPendingAssistantMessage.value || streamRecoveryUntil.value > Date.now()) {
        updateConnectionLifecycle('syncing', '已自动同步最新输出，仍在继续跟进后续结果', 'syncing');
      } else if (connectionLifecycleStatus.value === 'syncing' || connectionLifecycleStatus.value === 'streaming') {
        updateConnectionLifecycle('completed', '自动同步已完成，已收到最新会话结果', 'completed');
      }
      sessionLifecycleStatus.value = 'ready';
      sessionLifecycleMessage.value = hasPendingAssistantMessage.value ? '已自动同步最新输出' : '已自动同步最新消息';
      sessionLifecycleUpdatedAt.value = markStatusTime();
      trackIncomingSessionMessages(previousMessages, nextMessages);
    }
    if (!options?.background) {
      scheduleScrollThreadToBottom(true);
    } else if (changed && documentVisible.value && isThreadNearBottom.value) {
      scheduleScrollThreadToBottom();
    }
  } catch (error) {
    if (requestSerial !== sessionMessagesRequestSerial) {
      return;
    }
    if (!options?.background) {
      sessionLifecycleStatus.value = 'error';
      sessionLifecycleMessage.value = resolveWidgetError(error);
      sessionLifecycleUpdatedAt.value = markStatusTime();
      ElMessage.error(resolveWidgetError(error));
    }
    throw error;
  }
}

function buildUploadSnapshotSignature(items: UploadPreviewItem[]) {
  return items
    .map((item) => `${item.id}:${item.status ?? ''}:${item.storedPath ?? ''}:${item.referencedInMessages ? '1' : '0'}`)
    .join('|');
}

async function loadSessionUploads(
  sessionId: string,
  options?: {
    background?: boolean;
  }
) {
  if (!widgetTokenValue.value || !sessionId || !selectedAgentId.value) {
    persistedSessionUploads.value = [];
    return;
  }
  const requestSerial = ++sessionUploadsRequestSerial;
  try {
    const items = await listWidgetUploads(widgetTokenValue.value, {
      agentId: selectedAgentId.value,
      sessionId
    });
    if (requestSerial !== sessionUploadsRequestSerial || currentSessionId.value !== sessionId) {
      return;
    }
    const nextItems = items.map(mapUploadItemToPreview);
    const changed = buildUploadSnapshotSignature(persistedSessionUploads.value) !== buildUploadSnapshotSignature(nextItems);
    persistedSessionUploads.value = nextItems;
    reconcileSessionUploadState(sessionId, sessionMessages.value, nextItems);
    if (options?.background && changed) {
      sessionLifecycleStatus.value = 'ready';
      sessionLifecycleMessage.value = '会话附件已自动同步';
      sessionLifecycleUpdatedAt.value = markStatusTime();
    }
  } catch {
    if (requestSerial !== sessionUploadsRequestSerial) {
      return;
    }
    if (!options?.background) {
      persistedSessionUploads.value = [];
    }
  }
}

async function refreshCurrentSessionInBackground(
  options?: {
    force?: boolean;
  }
) {
  if ((!options?.force && !canBackgroundSync()) || !currentSessionId.value || isRefreshingCurrentSession.value) {
    return;
  }

  if (
    !options?.force &&
    hasPendingAssistantMessage.value &&
    lastStreamActivityAt.value > 0 &&
    Date.now() - lastStreamActivityAt.value < STREAM_ACTIVITY_GRACE_MS
  ) {
    return;
  }

  const sessionId = currentSessionId.value;
  isRefreshingCurrentSession.value = true;
  if (streamRecoveryUntil.value > Date.now() && connectionLifecycleStatus.value !== 'streaming') {
    updateConnectionLifecycle('syncing', '实时连接已切换为自动同步，正在跟进后续结果', 'syncing');
  }
  try {
    await Promise.all([
      loadSessionMessages(sessionId, {
        background: true
      }),
      loadSessionUploads(sessionId, {
        background: true
      })
    ]);
  } catch {
    // Background sync should stay quiet and retry on the next tick.
  } finally {
    isRefreshingCurrentSession.value = false;
  }
}

async function refreshSessionListInBackground(
  options?: {
    force?: boolean;
  }
) {
  if ((!options?.force && !canBackgroundSync()) || isRefreshingSessionList.value) {
    return;
  }

  isRefreshingSessionList.value = true;
  try {
    await reloadSessionList(selectedAgentId.value, currentSessionId.value || undefined, {
      background: true
    });
  } catch {
    // Background sync should stay quiet and retry on the next tick.
  } finally {
    isRefreshingSessionList.value = false;
  }
}

async function retryInitializeWidget() {
  await initializeWidget();
}

function resolveWidgetErrorCode(error: unknown) {
  if (!(error instanceof Error)) {
    return '';
  }
  const separatorIndex = error.message.indexOf('::');
  return separatorIndex >= 0 ? error.message.slice(0, separatorIndex) : error.message;
}

function resolveWidgetError(error: unknown) {
  if (error instanceof Error) {
    if (
      error.name === 'TypeError' ||
      /failed to fetch|load failed|networkerror|network request failed/i.test(error.message)
    ) {
      return '消息窗后端不可达，请先启动 127.0.0.1:18793 服务后重试';
    }
    const separatorIndex = error.message.indexOf('::');
    const errorCode = resolveWidgetErrorCode(error);
    const errorDetail = separatorIndex >= 0 ? error.message.slice(separatorIndex + 2).trim() : '';
    if (errorCode === 'WIDGET_TOKEN_EXPIRED') {
      return '登录状态已过期，请刷新页面重试';
    }
    if (errorCode === 'SESSION_NOT_FOUND') {
      return '会话不存在，请重新选择会话';
    }
    if (errorCode === 'SESSION_SCOPE_CONFLICT') {
      return errorDetail || '当前会话不属于所选 Agent，请重新加载后再发送';
    }
    if (errorCode === 'UPLOAD_SCOPE_CONFLICT') {
      return errorDetail || '上传内容不属于所选 Agent，请重新上传后再发送';
    }
    if (errorCode === 'WIDGET_GATEWAY_UNAVAILABLE') {
      return 'Hermes Gateway 未运行或不可达，请先启动 18794 服务';
    }
    if (errorCode === 'WIDGET_GATEWAY_RESPONSES_DISABLED') {
      return 'Hermes Gateway 未开启 /v1/responses，请检查网关配置';
    }
    if (errorCode === 'WIDGET_GATEWAY_AUTH_MISSING') {
      return 'Hermes Gateway 鉴权信息缺失，请检查 config.yaml';
    }
    if (errorCode === 'WIDGET_GATEWAY_SCOPE_WRITE_REQUIRED') {
      return 'Hermes 当前 gateway token 缺少 operator.write 权限，文本消息可用，但附件和图片透传会被 18794 拒绝';
    }
    if (errorCode === 'WIDGET_GATEWAY_TIMEOUT') {
      return '本次模型请求超时，Hermes 未在预期时间内返回结果';
    }
    if (errorCode === 'WIDGET_GATEWAY_WS_FAILED' || errorCode === 'WIDGET_GATEWAY_WS_CLOSED') {
      return 'Hermes Gateway 会话连接失败，请检查 18794 服务和控制台来源配置';
    }
    if (errorCode === 'WIDGET_GATEWAY_CHAT_ERROR') {
      return errorDetail || 'Hermes 会话执行失败，请查看 Gateway 日志后重试';
    }
    if (errorCode === 'WIDGET_GATEWAY_CONTEXT_LOST') {
      return errorDetail || '本轮模型未能正确延续当前会话上下文，请重试或重新同步';
    }
    if (errorCode === 'WIDGET_GATEWAY_EMPTY_RESPONSE') {
      return '模型本轮没有返回可用文本，平台已尝试兜底读取会话结果；请稍后重试';
    }
    if (errorCode === 'WIDGET_REQUEST_TIMEOUT') {
      return '消息窗等待 Hermes 返回超时，本次尝试未完成';
    }
    if (errorCode === 'WIDGET_UPLOAD_FORWARDING_UNSUPPORTED') {
      return '当前运行中的后端还是旧版本，请重启 18793 服务后重试';
    }
    if (errorDetail) {
      return errorDetail;
    }
  }
  return '操作失败，请稍后重试';
}

function clearSendingTimers() {
  if (sendingStageOneTimer !== null) {
    window.clearTimeout(sendingStageOneTimer);
    sendingStageOneTimer = null;
  }
  if (sendingStageTwoTimer !== null) {
    window.clearTimeout(sendingStageTwoTimer);
    sendingStageTwoTimer = null;
  }
}

function clearSessionKeywordTimer() {
  if (sessionKeywordTimer !== null) {
    window.clearTimeout(sessionKeywordTimer);
    sessionKeywordTimer = null;
  }
}

function handleViewportResize() {
  viewportWidth.value = window.innerWidth;
  viewportHeight.value = window.innerHeight;
  widgetRect.value = normalizeWidgetRect(widgetRect.value);
  if (orbPosition.value) {
    orbPosition.value = {
      x: clamp(orbPosition.value.x, 16, viewportWidth.value - 84),
      y: clamp(orbPosition.value.y, 16, viewportHeight.value - 84)
    };
  }
}

onMounted(() => {
  widgetRect.value = createDefaultWidgetRect();
  window.addEventListener('resize', handleViewportResize);
  document.addEventListener('visibilitychange', handleDocumentVisibilityChange);
  restoreCachedWidgetView();
  void initializeWidget();
  void bindThreadViewportListeners();
});

onBeforeUnmount(() => {
  clearSendingTimers();
  clearSessionKeywordTimer();
  clearPendingStreamChunkState();
  currentStreamAbortController?.abort();
  currentStreamAbortController = null;
  clearActiveSessionRefreshTimer();
  clearSessionListRefreshTimer();
  if (pendingProgressTimer !== null) {
    window.clearInterval(pendingProgressTimer);
    pendingProgressTimer = null;
  }
  if (scrollThreadRafId !== null) {
    window.cancelAnimationFrame(scrollThreadRafId);
    scrollThreadRafId = null;
  }
  unbindThreadViewportListeners();
  stopPointerInteraction();
  window.removeEventListener('resize', handleViewportResize);
  document.removeEventListener('visibilitychange', handleDocumentVisibilityChange);
});
</script>

<style scoped>
.widget-page {
  min-height: 100vh;
  padding: 24px;
  background:
    radial-gradient(circle at top left, color-mix(in srgb, var(--accent) 10%, transparent), transparent 30%),
    linear-gradient(180deg, color-mix(in srgb, var(--shell-bg) 94%, #10141c 6%), var(--shell-bg));
}

.widget-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) 340px;
  gap: 18px;
  min-height: calc(100vh - 48px);
}

.widget-host {
  padding: 24px;
  border-radius: 16px;
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--panel-bg) 98%, transparent);
}

.widget-host-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
}

.widget-host-eyebrow {
  color: var(--muted);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.widget-host-head h1 {
  margin: 8px 0 0;
  color: var(--title);
  font-size: 30px;
  line-height: 1.2;
}

.widget-host-head p {
  margin: 10px 0 0;
  color: var(--muted);
  font-size: 14px;
}

.widget-host-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.widget-mode-switch {
  flex: 0 0 auto;
}

.widget-host-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 20px;
}

.widget-host-card {
  padding: 16px 18px;
}

.widget-inline-info {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-top: 12px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.6;
}

.widget-host-stage {
  min-height: 420px;
  margin-top: 18px;
  padding: 22px;
  border-radius: 14px;
  border: 1px dashed color-mix(in srgb, var(--line) 90%, transparent);
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--panel-alt) 82%, transparent), transparent),
    color-mix(in srgb, var(--panel-bg) 90%, transparent);
}

.widget-stage-note {
  width: min(460px, 100%);
  padding: 18px;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--panel-bg) 98%, transparent);
}

.widget-stage-text {
  margin-top: 10px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.7;
}

.widget-stage-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.widget-stage-tag {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--panel-alt) 86%, transparent);
  color: var(--title);
  font-size: 12px;
  font-weight: 600;
}

.widget-guide {
  padding: 18px;
}

.widget-guide-stack {
  margin-top: 14px;
}

.widget-guide-lines {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.6;
}

.widget-guide-code {
  margin-top: 10px;
  color: var(--title);
  font-size: 12px;
  line-height: 1.8;
  word-break: break-all;
}

.widget-window {
  position: fixed;
  right: 24px;
  bottom: 24px;
  width: clamp(420px, 26vw, 520px);
  height: min(76vh, 760px);
  display: flex;
  flex-direction: column;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--panel-bg);
  box-shadow: 0 24px 56px rgba(6, 10, 18, 0.34);
  overflow: hidden;
  z-index: 40;
}

.widget-window.is-fullscreen {
  inset: 16px;
  width: auto;
  height: auto;
}

.widget-window-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--line);
  background: color-mix(in srgb, var(--panel-alt) 94%, transparent);
}

.widget-window.is-draggable .widget-window-head {
  cursor: move;
  user-select: none;
}

.widget-window-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1 1 auto;
  min-width: 0;
}

.widget-window-logo {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: linear-gradient(135deg, #6f7cf4, #5a68dc);
  color: #ffffff;
  font-size: 15px;
  font-weight: 700;
}

.widget-window-brand-copy {
  flex: 1 1 auto;
  min-width: 0;
}

.widget-window-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  min-width: 0;
}

.widget-window-title-row.is-compact {
  justify-content: space-between;
  gap: 8px;
}

.widget-window-title {
  color: var(--title);
  font-size: 15px;
  font-weight: 700;
  white-space: nowrap;
}

.widget-window-compact-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 0;
}

.widget-connection-compact-badge {
  flex-shrink: 0;
}

.widget-head-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--muted) 72%, transparent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--panel-alt) 94%, transparent);
  flex-shrink: 0;
}

.widget-head-status-dot.is-success {
  background: color-mix(in srgb, var(--green) 90%, white 10%);
}

.widget-head-status-dot.is-warning {
  background: #e7c07c;
}

.widget-head-status-dot.is-danger {
  background: #ea9aa3;
}

.widget-window-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.widget-connection-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 12px;
  padding: 8px 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--line) 88%, transparent);
  background: color-mix(in srgb, var(--panel-alt) 90%, transparent);
  overflow: hidden;
}

.widget-connection-strip-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: nowrap;
  gap: 8px;
  margin-left: auto;
  flex-shrink: 0;
}

.widget-connection-action {
  min-height: 26px;
  padding: 0 8px;
}

.widget-connection-strip.is-success {
  background: color-mix(in srgb, var(--panel-alt) 90%, transparent);
}

.widget-connection-strip.is-warning {
  background: color-mix(in srgb, #4f3d1f 14%, var(--panel-alt));
}

.widget-connection-strip.is-danger {
  background: color-mix(in srgb, #6f2430 14%, var(--panel-alt));
}

.widget-connection-strip-main {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 0 0 auto;
  justify-content: flex-start;
}

.widget-connection-strip-copy {
  display: flex;
  align-items: center;
  min-width: 0;
  flex: 0 0 auto;
}

.widget-connection-strip-headline {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.widget-connection-strip-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
}

.widget-connection-strip-label {
  color: var(--title);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.widget-connection-strip-time {
  color: var(--muted);
  font-size: 11px;
  white-space: nowrap;
}

.widget-task-progress-card {
  padding: 10px 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--line) 88%, transparent);
  background: color-mix(in srgb, var(--panel-alt) 90%, transparent);
}

.widget-task-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.widget-task-progress-section {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 8px;
  min-width: 0;
}

.widget-task-progress-title {
  color: var(--title);
  font-size: 14px;
  font-weight: 700;
  white-space: nowrap;
}

.widget-task-progress-status {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--line) 84%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 72%, transparent);
  color: var(--title);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.widget-task-progress-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--muted) 76%, transparent);
}

.widget-task-progress-status.is-success .widget-task-progress-status-dot {
  background: color-mix(in srgb, var(--green) 88%, white 12%);
}

.widget-task-progress-status.is-warning .widget-task-progress-status-dot {
  background: #e7c07c;
}

.widget-task-progress-status.is-danger .widget-task-progress-status-dot {
  background: #ea9aa3;
}

.widget-task-progress-checklist {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.widget-task-progress-meta {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  margin-left: auto;
  color: var(--muted);
  font-size: 11px;
  white-space: nowrap;
}

.widget-task-progress-steps {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
}

.widget-task-progress-step {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-shrink: 0;
}

.widget-task-progress-dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  flex-shrink: 0;
  background: color-mix(in srgb, var(--muted) 70%, transparent);
}

.widget-task-progress-step.is-done .widget-task-progress-dot {
  background: color-mix(in srgb, var(--green) 88%, white 12%);
}

.widget-task-progress-step.is-active .widget-task-progress-dot {
  background: color-mix(in srgb, var(--accent) 84%, white 16%);
}

.widget-task-progress-step.is-error .widget-task-progress-dot {
  background: #ea9aa3;
}

.widget-task-progress-step-label {
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.widget-icon-button {
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 7px;
  border: 1px solid color-mix(in srgb, var(--accent) 14%, var(--line));
  background: color-mix(in srgb, var(--panel-alt) 94%, #111722 6%);
  color: color-mix(in srgb, var(--text-strong) 92%, #d7e2f2 8%);
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease, color 0.16s ease;
}

.widget-icon-button:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--accent) 24%, var(--line));
  background: color-mix(in srgb, var(--panel-alt) 88%, #171f2b 12%);
  color: var(--title);
}

.widget-auth-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}

.widget-head-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  min-width: 0;
}

.widget-status-inline-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}

.widget-status-inline-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  min-height: 28px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid color-mix(in srgb, var(--line) 88%, transparent);
  background: color-mix(in srgb, var(--panel-alt) 88%, #151c27 12%);
}

.widget-session-inline-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.widget-status-inline-label {
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.widget-status-inline-item :deep(.model-badge.small) {
  min-height: 22px;
  padding: 0 8px;
  border-radius: 5px;
  font-size: 11px;
}

.widget-window-head-actions .widget-icon-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.widget-composer.qingchen-composer.is-compact {
  margin-top: 12px;
  padding: 10px 12px 12px;
  border-top-color: color-mix(in srgb, var(--line) 82%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 94%, var(--panel-alt) 6%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-header) {
  margin-bottom: 8px;
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-actions) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto auto;
  gap: 8px;
  width: 100%;
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-tool) {
  min-width: 72px;
  height: 34px;
  padding: 0 10px;
  border-radius: 7px;
  justify-content: center;
  border-color: color-mix(in srgb, var(--line) 90%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 90%, var(--panel-alt) 10%);
  color: color-mix(in srgb, var(--muted) 76%, #d7deeb 24%);
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-files.is-compact) {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  min-width: 0;
  overflow: hidden;
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-attachment-sections) {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  min-width: 0;
  overflow: hidden;
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-section-label) {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  min-height: 20px;
  padding: 0 6px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  font-size: 12px !important;
  font-weight: 600;
  line-height: 1.2;
  font-family: inherit;
  letter-spacing: 0;
  white-space: nowrap;
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-attachment-sections .qingchen-composer-file.is-compact) {
  flex: 1 1 0;
  min-width: 0;
  max-width: 100%;
  gap: 6px;
  padding-right: 6px;
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-file-name) {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-file-size) {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 96px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-file-source) {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  min-height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-alt) 92%, var(--panel-bg) 8%);
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-file.is-compact) {
  border-radius: 7px;
  border-color: color-mix(in srgb, var(--line) 86%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 88%, var(--panel-alt) 12%);
}

.widget-composer-clear-action {
  min-width: 64px;
  min-height: 32px;
  padding: 0 10px;
  white-space: nowrap;
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-bar.is-compact) {
  gap: 8px;
  padding: 8px 10px;
  border-radius: 9px;
  border: 1px solid color-mix(in srgb, var(--line) 90%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 98%, var(--panel-alt) 2%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
}

.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__wrapper) {
  min-height: 34px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--line) 90%, transparent) !important;
  background: color-mix(in srgb, var(--panel-bg) 90%, var(--panel-alt) 10%) !important;
  box-shadow: none !important;
}

.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select) {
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

.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__selected-item),
.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__placeholder),
.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__caret) {
  color: var(--title) !important;
}

.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select.is-disabled .el-select__wrapper),
.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__wrapper.is-disabled) {
  background: color-mix(in srgb, var(--panel-alt) 90%, #141b26 10%) !important;
  border-color: color-mix(in srgb, var(--line) 86%, transparent) !important;
  box-shadow: none !important;
  cursor: not-allowed;
  opacity: 1 !important;
}

.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select.is-disabled .el-select__selected-item),
.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select.is-disabled .el-select__placeholder),
.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select.is-disabled .el-select__caret),
.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__wrapper.is-disabled .el-select__selected-item),
.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__wrapper.is-disabled .el-select__placeholder),
.widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__wrapper.is-disabled .el-select__caret) {
  color: color-mix(in srgb, var(--muted) 90%, #bcc8da 10%);
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-prefix.is-compact) {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--panel-alt) 78%, var(--panel-bg) 22%);
  border: 1px solid color-mix(in srgb, var(--line) 90%, transparent);
  color: var(--muted);
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-field .el-textarea__inner) {
  min-height: 32px !important;
  padding: 2px 0;
  background: transparent !important;
  color: var(--title);
  caret-color: color-mix(in srgb, var(--accent) 80%, white 20%);
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-field .el-textarea__inner::placeholder) {
  color: color-mix(in srgb, var(--muted) 86%, #a7b4c8 14%);
}

.widget-composer.qingchen-composer.is-compact :deep(.qingchen-send-button.is-compact) {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  box-shadow: 0 8px 18px rgba(86, 104, 235, 0.2);
}

:deep(.widget-window-main .qingchen-chat-stage.widget-thread) {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 16px 40px;
}

:deep(.widget-window-main .widget-composer.qingchen-composer.is-compact) {
  margin-top: 12px;
}

.widget-user-pill {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 11px;
  border-radius: 6px;
  border: 1px solid color-mix(in srgb, var(--accent) 14%, var(--line));
  font-size: 13px;
  font-weight: 600;
}

.widget-access-pill {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 11px;
  border-radius: 6px;
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--panel-bg) 92%, transparent);
  color: var(--text-strong);
  font-size: 12px;
  font-weight: 600;
}

.widget-access-pill.is-readonly {
  border-color: rgba(214, 148, 22, 0.34);
  background: rgba(214, 148, 22, 0.12);
  color: #d9b26a;
}

.widget-access-pill.is-test {
  border-color: rgba(61, 136, 223, 0.34);
  background: rgba(61, 136, 223, 0.12);
  color: #8bb6ec;
}

.widget-user-pill.is-success {
  background: color-mix(in srgb, var(--green) 14%, transparent);
  border-color: color-mix(in srgb, var(--green) 28%, transparent);
  color: color-mix(in srgb, var(--green) 86%, white 14%);
}

.widget-user-pill.is-warning {
  background: rgba(222, 171, 91, 0.12);
  border-color: rgba(222, 171, 91, 0.28);
  color: #e7c07c;
}

.widget-user-pill.is-danger {
  background: rgba(208, 90, 100, 0.12);
  border-color: rgba(208, 90, 100, 0.3);
  color: #ea9aa3;
}

.widget-agent-select {
  width: 190px;
  flex: 0 0 auto;
}

.widget-agent-select.in-header {
  width: 176px;
}

.widget-window:not(.is-fullscreen) .widget-window-head {
  align-items: center;
  padding: 8px 10px;
}

.widget-window:not(.is-fullscreen) .widget-window-brand {
  align-items: center;
  gap: 8px;
}

.widget-window:not(.is-fullscreen) .widget-window-logo {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  font-size: 14px;
}

.widget-window:not(.is-fullscreen) .widget-window-title {
  font-size: 14px;
}

.widget-window:not(.is-fullscreen) .widget-window-brand-copy {
  display: flex;
  align-items: center;
}

.widget-window:not(.is-fullscreen) .widget-window-head-actions {
  gap: 6px;
}

.widget-window:not(.is-fullscreen) .widget-icon-button {
  width: 30px;
  height: 30px;
  border-radius: 7px;
}

.widget-agent-select.in-header.is-compact {
  width: 142px;
}

.widget-window:not(.is-fullscreen) .widget-agent-select.in-header.is-compact :deep(.el-select__wrapper) {
  min-height: 28px;
  padding: 0 8px;
  border-radius: 7px;
}

.widget-agent-select :deep(.el-select__wrapper),
.widget-sidebar-search-field :deep(.el-input__wrapper) {
  min-height: 30px;
  border-radius: 7px;
}

.widget-agent-select :deep(.el-select__wrapper) {
  background: color-mix(in srgb, var(--panel-alt) 92%, #111722 8%);
  border: 1px solid color-mix(in srgb, var(--line) 88%, transparent);
  box-shadow: none;
}

.widget-agent-select :deep(.el-select__placeholder),
.widget-agent-select :deep(.el-select__selected-item),
.widget-agent-select :deep(.el-select__caret) {
  color: var(--text-strong);
}

.widget-sidebar-search-field {
  width: 100%;
}

.widget-sidebar-search-field :deep(.el-input__wrapper) {
  padding: 0 10px;
  background: color-mix(in srgb, var(--panel-bg) 90%, #0f141d 10%);
  border: 1px solid color-mix(in srgb, var(--line) 88%, transparent);
  box-shadow: none;
}

.widget-sidebar-search-field :deep(.el-input__inner) {
  font-size: 12px;
}

.widget-window-body {
  display: grid;
  grid-template-columns: 232px 1fr;
  min-height: 0;
  flex: 1;
}

.widget-window:not(.is-fullscreen) .widget-window-body {
  grid-template-columns: 1fr;
}

.widget-window-sidebar.qingchen-session-panel {
  gap: 0;
  background: color-mix(in srgb, var(--panel-alt) 92%, transparent);
  border-right: 1px solid var(--line);
}

.widget-sidebar-head {
  min-height: 48px;
  padding: 0 12px;
}

.widget-session-list {
  min-height: 0;
}

.widget-session-item {
  width: 100%;
  text-align: left;
  cursor: pointer;
}

.widget-session-item :deep(.qingchen-session-item-head) {
  position: relative;
}

.widget-session-item :deep(.qingchen-session-item-right) {
  top: 0;
  right: 0;
  width: 100%;
  justify-content: flex-end;
}

.widget-session-item-tools {
  position: absolute;
  top: 0;
  right: 0;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  z-index: 1;
}

.widget-session-item :deep(.qingchen-session-item-time) {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  min-width: 64px;
  text-align: right;
}

.widget-session-empty {
  min-height: 140px;
  font-size: 12px;
}

.widget-session-pagination {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 6px 0 2px;
}

.widget-session-more-button {
  min-width: 104px;
}

.widget-session-pagination-count {
  color: var(--muted);
  font-size: 11px;
}

.widget-window-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  min-height: 0;
}

.widget-thread.qingchen-thread {
  flex: 1;
  min-height: 0;
  overflow: auto;
  width: 100%;
  margin: 0;
  padding: 16px 16px 36px;
  background: var(--panel-bg);
  gap: 14px;
}

.widget-thread-sync-banner {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--accent) 16%, var(--line));
  border-radius: 12px;
  background: color-mix(in srgb, var(--panel-alt) 92%, var(--panel-bg) 8%);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}

.widget-message {
  display: block;
}

.widget-message.is-away-highlight .widget-answer.qingchen-answer,
.widget-message.is-away-highlight .widget-user-bubble.qingchen-bubble-user {
  border-color: color-mix(in srgb, var(--accent) 42%, var(--line));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 14%, transparent), 0 12px 26px rgba(8, 12, 20, 0.12);
}

.widget-away-badge {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  margin-top: 8px;
  padding: 0 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 14%, var(--panel-bg));
  color: var(--title);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
}

.widget-new-messages-prompt {
  position: sticky;
  bottom: 10px;
  display: flex;
  justify-content: center;
  padding-top: 8px;
  z-index: 2;
}

.widget-new-messages-button {
  min-height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--accent) 24%, var(--line));
  background: color-mix(in srgb, var(--panel-bg) 94%, transparent);
  box-shadow: 0 10px 24px rgba(8, 12, 20, 0.18);
  color: var(--title);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;
}

.widget-new-messages-button:hover {
  border-color: color-mix(in srgb, var(--accent) 34%, var(--line));
  background: color-mix(in srgb, var(--panel-bg) 98%, transparent);
  transform: translateY(-1px);
}

.widget-message-row.is-user,
.widget-message.is-user {
  justify-content: flex-end;
}

.widget-message-row.is-assistant,
.widget-message.is-assistant {
  justify-content: flex-start;
}

.widget-user-bubble.qingchen-bubble-user {
  width: fit-content;
  min-width: min(168px, calc(100% - 56px));
  max-width: min(54%, 500px);
  padding: 13px 17px;
  border-radius: 18px 18px 10px 18px;
  background: linear-gradient(180deg, #dbe9ff 0%, #c8dbff 100%);
  border: 1px solid #bfd4ff;
  color: #22324d;
  box-shadow: 0 10px 24px rgba(124, 156, 215, 0.18);
}

.widget-bubble-text {
  color: var(--title);
  font-size: 13px;
  line-height: 1.72;
}

.widget-user-bubble.qingchen-bubble-user .qingchen-user-head {
  gap: 12px;
  margin-bottom: 10px;
  color: #5f7398;
}

.widget-user-bubble.qingchen-bubble-user .qingchen-user-attachments {
  gap: 6px;
  margin-bottom: 10px;
  max-width: 100%;
}

.widget-user-bubble.qingchen-bubble-user .qingchen-user-attachment {
  max-width: 100%;
  min-height: 32px;
  padding: 0 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.42);
  border: 1px solid rgba(151, 179, 232, 0.6);
  color: #31476d;
}

.widget-user-bubble.qingchen-bubble-user .qingchen-user-attachment span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.widget-user-bubble.qingchen-bubble-user .widget-bubble-text {
  color: #22324d;
}

.widget-answer.qingchen-answer {
  width: fit-content;
  min-width: min(220px, calc(100% - 56px));
  max-width: min(58%, 620px);
  padding: 14px 16px;
  transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
}

.widget-answer.qingchen-answer :deep(.rich-message-content) {
  max-width: 100%;
}

.widget-answer.qingchen-answer .widget-bubble-uploads,
.widget-answer.qingchen-answer .widget-message-actions,
.widget-answer.qingchen-answer .widget-message-note {
  max-width: 100%;
}

.widget-answer.qingchen-answer.is-pending {
  border-color: color-mix(in srgb, var(--line) 82%, var(--accent) 18%);
  background: color-mix(in srgb, var(--panel-alt) 92%, var(--panel-bg) 8%);
  box-shadow: none;
}

.widget-answer.qingchen-answer.is-error {
  border-color: rgba(200, 94, 94, 0.42);
  background: color-mix(in srgb, #7a2525 16%, var(--panel-alt));
}

.widget-message-note {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}

.widget-message-note.is-pending {
  color: var(--muted);
}

.widget-message-note.is-error {
  color: #e0a6a6;
}

.widget-message-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}

.widget-meta-action {
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 7px;
  border: 1px solid color-mix(in srgb, var(--accent) 14%, var(--line));
  background: color-mix(in srgb, var(--panel-bg) 94%, transparent);
  color: var(--muted);
  cursor: pointer;
  transition: border-color 0.16s ease, color 0.16s ease, background 0.16s ease;
}

.widget-meta-action:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--accent) 26%, var(--line));
  color: var(--text-strong);
}

.widget-message-action {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid color-mix(in srgb, var(--accent) 14%, var(--line));
  background: color-mix(in srgb, var(--panel-bg) 94%, transparent);
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.16s ease, color 0.16s ease, background 0.16s ease;
}

.widget-message-action:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--accent) 26%, var(--line));
  color: var(--text-strong);
}

.widget-message-action:disabled {
  opacity: 0.52;
  cursor: not-allowed;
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
  opacity: 0.28;
  animation: widget-thinking-pulse 1.15s ease-in-out infinite;
}

.widget-thinking-dots span:nth-child(2) {
  animation-delay: 0.16s;
}

.widget-thinking-dots span:nth-child(3) {
  animation-delay: 0.32s;
}

@keyframes widget-thinking-pulse {
  0%,
  80%,
  100% {
    transform: translateY(0);
    opacity: 0.28;
  }

  40% {
    transform: translateY(-2px);
    opacity: 0.88;
  }
}

.widget-resize-handle {
  position: absolute;
  z-index: 5;
}

.widget-resize-handle.is-n,
.widget-resize-handle.is-s {
  left: 14px;
  right: 14px;
  height: 10px;
}

.widget-resize-handle.is-n {
  top: -4px;
  cursor: ns-resize;
}

.widget-resize-handle.is-s {
  bottom: -4px;
  cursor: ns-resize;
}

.widget-resize-handle.is-e,
.widget-resize-handle.is-w {
  top: 14px;
  bottom: 14px;
  width: 10px;
}

.widget-resize-handle.is-e {
  right: -4px;
  cursor: ew-resize;
}

.widget-resize-handle.is-w {
  left: -4px;
  cursor: ew-resize;
}

.widget-resize-handle.is-ne,
.widget-resize-handle.is-nw,
.widget-resize-handle.is-se,
.widget-resize-handle.is-sw {
  width: 16px;
  height: 16px;
}

.widget-resize-handle.is-ne {
  top: -4px;
  right: -4px;
  cursor: nesw-resize;
}

.widget-resize-handle.is-nw {
  top: -4px;
  left: -4px;
  cursor: nwse-resize;
}

.widget-resize-handle.is-se {
  right: -4px;
  bottom: -4px;
  cursor: nwse-resize;
}

.widget-resize-handle.is-se::after {
  content: '';
  position: absolute;
  right: 5px;
  bottom: 5px;
  width: 10px;
  height: 10px;
  border-right: 2px solid rgba(151, 164, 185, 0.6);
  border-bottom: 2px solid rgba(151, 164, 185, 0.6);
  border-bottom-right-radius: 2px;
}

.widget-resize-handle.is-sw {
  left: -4px;
  bottom: -4px;
  cursor: nesw-resize;
}

.widget-bubble-uploads {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.widget-bubble-upload {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--accent) 14%, var(--line));
  background: color-mix(in srgb, var(--panel-alt) 90%, transparent);
  color: var(--text-strong);
  font-size: 12px;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease, color 0.16s ease;
}

.widget-bubble-upload:hover {
  border-color: color-mix(in srgb, var(--accent) 26%, var(--line));
  background: color-mix(in srgb, var(--panel-alt) 82%, transparent);
}

.widget-bubble-upload.is-image {
  border-color: rgba(77, 138, 220, 0.42);
}

.widget-bubble-upload.is-file {
  border-color: rgba(88, 171, 120, 0.34);
}

.widget-user-bubble .widget-bubble-upload {
  background: rgba(255, 255, 255, 0.18);
  border-color: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}

.widget-upload-preview-meta {
  display: grid;
  gap: 10px;
  color: var(--text-strong);
  font-size: 13px;
  line-height: 1.6;
}

.widget-upload-list {
  display: grid;
  gap: 10px;
}

.widget-upload-list-item {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 12px;
  align-items: center;
  width: 100%;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--line) 88%, transparent);
  background: color-mix(in srgb, var(--panel-alt) 90%, transparent);
  color: var(--text-strong);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease;
}

.widget-upload-list-item:hover {
  border-color: color-mix(in srgb, var(--accent) 24%, var(--line));
  background: color-mix(in srgb, var(--panel-alt) 82%, transparent);
}

.widget-upload-list-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--line) 86%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 92%, transparent);
}

.widget-upload-list-main {
  min-width: 0;
  display: grid;
  gap: 4px;
}

.widget-upload-list-title {
  color: var(--title);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.45;
  word-break: break-all;
}

.widget-upload-list-meta {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.4;
}

.widget-upload-preview-meta span {
  color: var(--muted);
}

.widget-upload-preview-body {
  margin-top: 14px;
  padding: 14px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--line) 88%, transparent);
  background: color-mix(in srgb, var(--panel-alt) 90%, transparent);
}

.widget-upload-preview-image {
  display: block;
  max-width: 100%;
  max-height: 420px;
  margin: 0 auto;
  border-radius: 8px;
}

.widget-upload-preview-iframe {
  display: block;
  width: 100%;
  min-height: 420px;
  border: 0;
  border-radius: 8px;
  background: #ffffff;
}

.widget-upload-preview-office {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  gap: 14px;
  align-items: center;
}

.widget-upload-preview-office-icon {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 26%, var(--line));
  color: var(--title);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.widget-upload-preview-office-copy {
  display: grid;
  gap: 6px;
  color: var(--text-strong);
  font-size: 13px;
  line-height: 1.6;
}

.widget-upload-preview-office-copy span {
  color: var(--muted);
}

.widget-upload-preview-empty {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.7;
}

.widget-upload-preview-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.widget-orb {
  position: fixed;
  left: auto;
  top: auto;
  right: 24px;
  bottom: 24px;
  padding: 0;
  appearance: none;
  -webkit-appearance: none;
  width: 68px;
  height: 68px;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  border: 1px solid rgba(56, 72, 98, 0.92);
  border-radius: 999px;
  background: linear-gradient(180deg, #1f2938, #171e29);
  box-shadow: 0 18px 38px rgba(8, 12, 20, 0.34);
  color: #f5f7fb;
  cursor: grab;
  z-index: 41;
}

.widget-orb:active {
  cursor: grabbing;
}

.widget-orb-core {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 999px;
  background: linear-gradient(180deg, #d76772, #b94d5b);
  color: #fff7f8;
  font-size: 15px;
  font-weight: 700;
}

.widget-orb-label {
  font-size: 11px;
  line-height: 1;
  letter-spacing: 0.02em;
}

.widget-fade-enter-active,
.widget-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.widget-fade-enter-from,
.widget-fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

body[data-theme-mode='light'] .widget-host,
body[data-theme-mode='light'] .widget-window,
body[data-theme-mode='light'] .widget-stage-note {
  background: #ffffff;
  border-color: #d9e1ed;
}

body[data-theme-mode='light'] .widget-host-stage,
body[data-theme-mode='light'] .widget-stage-tag,
body[data-theme-mode='light'] .widget-guide .soft-card {
  background: #f7f9fd;
  border-color: #d9e1ed;
}

body[data-theme-mode='light'] .widget-window {
  border-color: #d6deeb;
  background: #ffffff;
  box-shadow: 0 22px 52px rgba(26, 43, 67, 0.14);
}

body[data-theme-mode='light'] .widget-window-head,
body[data-theme-mode='light'] .widget-window-sidebar.qingchen-session-panel {
  background: #f7f9fd;
  border-color: #d6deeb;
}

body[data-theme-mode='light'] .widget-thread.qingchen-thread {
  background: #ffffff;
}

body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__wrapper) {
  background: #ffffff !important;
  border-color: #ccd8e7 !important;
}

body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select) {
  --el-fill-color-blank: #ffffff;
  --el-fill-color-light: #f4f7fb;
  --el-disabled-bg-color: #f4f7fb;
  --el-disabled-text-color: #7a8ba1;
  --el-text-color-placeholder: #8a98ab;
  --el-text-color-regular: #243246;
  --el-border-color: #ccd8e7;
  --el-border-color-hover: #b3c6e0;
}

body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__selected-item),
body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__placeholder),
body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__caret) {
  color: #243246 !important;
}

body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select.is-disabled .el-select__wrapper),
body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__wrapper.is-disabled) {
  background: #f4f7fb !important;
  border-color: #d6deeb !important;
  opacity: 1 !important;
}

body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select.is-disabled .el-select__selected-item),
body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select.is-disabled .el-select__placeholder),
body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select.is-disabled .el-select__caret),
body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__wrapper.is-disabled .el-select__selected-item),
body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__wrapper.is-disabled .el-select__placeholder),
body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.widget-model-select .el-select__wrapper.is-disabled .el-select__caret) {
  color: #7a8ba1;
}

body[data-theme-mode='light'] .widget-window-title,
body[data-theme-mode='light'] .widget-bubble-text {
  color: #1f2f46;
}

body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact {
  background: #eef3f9;
  border-top-color: #d6deeb;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.7);
}

body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-tool) {
  background: #ffffff;
  border-color: #ccd8e7;
  color: #62738c;
}

body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-tool:hover) {
  border-color: #aebfda;
  color: #24364f;
}

body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-file.is-compact) {
  background: #ffffff;
  border-color: #d6deeb;
}

body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-bar.is-compact) {
  background: #ffffff;
  border-color: #ccd8e7;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.86);
}

body[data-theme-mode='light'] .widget-composer.qingchen-composer.is-compact :deep(.qingchen-composer-prefix.is-compact) {
  background: #f3f6fb;
  border-color: #d4dfec;
  color: #6d7d95;
}

body[data-theme-mode='light'] .qingchen-answer-head,
body[data-theme-mode='light'] .widget-session-empty {
  color: #74839a;
}

body[data-theme-mode='light'] .widget-bubble-upload.is-image {
  background: #eef4ff;
  border-color: #bfd0ee;
}

body[data-theme-mode='light'] .widget-bubble-upload.is-file {
  background: #eef8f2;
  border-color: #bedfc9;
}

body[data-theme-mode='light'] .widget-user-pill.is-success {
  background: #eef8f2;
  border-color: #bedfc9;
  color: #1f8a52;
}

body[data-theme-mode='light'] .widget-user-pill.is-warning {
  background: #fff7ea;
  border-color: #ebd1a1;
  color: #9f6a16;
}

body[data-theme-mode='light'] .widget-user-pill.is-danger {
  background: #fff1f3;
  border-color: #e2b2ba;
  color: #b54655;
}

body[data-theme-mode='light'] .widget-access-pill {
  background: #ffffff;
  border-color: #ccd7e6;
  color: #20314a;
}

body[data-theme-mode='light'] .widget-access-pill.is-readonly {
  background: #fff7ea;
  border-color: #ebd1a1;
  color: #9f6a16;
}

body[data-theme-mode='light'] .widget-access-pill.is-test {
  background: #eef4ff;
  border-color: #bfd0ee;
  color: #245aa7;
}

body[data-theme-mode='light'] .widget-status-inline-item {
  border-color: #d6deeb;
  background: #ffffff;
}

body[data-theme-mode='light'] .widget-connection-strip {
  background: #f7f9fd;
  border-color: #d6deeb;
}

body[data-theme-mode='light'] .widget-connection-strip.is-warning {
  background: #fff8ec;
}

body[data-theme-mode='light'] .widget-connection-strip.is-danger {
  background: #fff4f6;
}

body[data-theme-mode='light'] .widget-connection-strip-label {
  color: #20314a;
}

body[data-theme-mode='light'] .widget-connection-strip-time {
  color: #6f8097;
}

body[data-theme-mode='light'] .widget-new-messages-button {
  background: #ffffff;
  border-color: #bfd0ee;
  color: #20314a;
}

body[data-theme-mode='light'] .widget-message.is-away-highlight .widget-answer.qingchen-answer,
body[data-theme-mode='light'] .widget-message.is-away-highlight .widget-user-bubble.qingchen-bubble-user {
  border-color: #bfd0ee;
  box-shadow: 0 0 0 1px rgba(84, 121, 199, 0.12), 0 12px 26px rgba(32, 49, 74, 0.08);
}

body[data-theme-mode='light'] .widget-away-badge {
  background: #eef4ff;
  color: #20314a;
}

body[data-theme-mode='light'] .widget-task-progress-card {
  background: #f8fbff;
  border-color: #d6deeb;
}

body[data-theme-mode='light'] .widget-task-progress-title,
body[data-theme-mode='light'] .widget-task-progress-step-label {
  color: #20314a;
}

body[data-theme-mode='light'] .widget-task-progress-meta,
body[data-theme-mode='light'] .widget-task-progress-step-label {
  color: #6f8097;
}

body[data-theme-mode='light'] .widget-task-progress-status {
  background: #ffffff;
  border-color: #d6deeb;
}

body[data-theme-mode='light'] .widget-task-progress-status.is-success {
  border-color: #bedfc9;
  color: #1f8a52;
}

body[data-theme-mode='light'] .widget-task-progress-status.is-warning {
  border-color: #ebd1a1;
  color: #9f6a16;
}

body[data-theme-mode='light'] .widget-task-progress-status.is-danger {
  border-color: #e2b2ba;
  color: #b54655;
}

body[data-theme-mode='light'] .widget-icon-button {
  background: #ffffff;
  border-color: #ccd7e6;
  color: #20314a;
}

body[data-theme-mode='light'] .widget-agent-select :deep(.el-select__wrapper),
body[data-theme-mode='light'] .widget-sidebar-search-field :deep(.el-input__wrapper) {
  background: #ffffff;
  border-color: #ccd7e6;
}

body[data-theme-mode='light'] .widget-bubble-upload {
  background: #ffffff;
  border-color: #ccd7e6;
  color: #20314a;
}

body[data-theme-mode='light'] .widget-upload-preview-body {
  background: #f8fbff;
  border-color: #d6deeb;
}

body[data-theme-mode='light'] .widget-upload-list-item {
  background: #ffffff;
  border-color: #d6deeb;
}

body[data-theme-mode='light'] .widget-upload-list-icon {
  background: #f8fbff;
  border-color: #d6deeb;
}

body[data-theme-mode='light'] .widget-user-bubble.qingchen-bubble-user {
  background: linear-gradient(180deg, #dceaff 0%, #cadcff 100%);
  border-color: #c1d5fb;
  box-shadow: 0 10px 22px rgba(129, 158, 215, 0.16);
}

body[data-theme-mode='light'] .widget-answer.qingchen-answer {
  background: #f7f9fd;
  border-color: #d6deeb;
}

body[data-theme-mode='light'] .widget-answer.qingchen-answer.is-pending {
  border-color: #d6deeb;
  background: #f8fafd;
  box-shadow: none;
}

body[data-theme-mode='light'] .widget-answer.qingchen-answer.is-error {
  border-color: #e4c1c7;
  background: #fff6f7;
}

body[data-theme-mode='light'] .widget-thread-sync-banner {
  background: #f8fbff;
  border-color: #d6deeb;
  color: #6f8097;
}

body[data-theme-mode='light'] .widget-message-note {
  color: #6f8097;
}

body[data-theme-mode='light'] .widget-message-note.is-pending {
  color: #6f8097;
}

body[data-theme-mode='light'] .widget-message-note.is-error {
  color: #af4f5d;
}

body[data-theme-mode='light'] .widget-message-action {
  background: #ffffff;
  border-color: #d6deeb;
  color: #6f8097;
}

body[data-theme-mode='light'] .widget-meta-action {
  background: #ffffff;
  border-color: #d6deeb;
  color: #6f8097;
}

body[data-theme-mode='light'] .widget-message-action:hover:not(:disabled) {
  border-color: #bfd0ee;
  color: #20314a;
}

body[data-theme-mode='light'] .widget-meta-action:hover:not(:disabled) {
  border-color: #bfd0ee;
  color: #20314a;
}

body[data-theme-mode='light'] .widget-user-bubble .widget-bubble-upload {
  background: rgba(255, 255, 255, 0.24);
  border-color: rgba(255, 255, 255, 0.34);
}

body[data-theme-mode='light'] .widget-orb {
  border-color: #d4ddea;
  background: linear-gradient(180deg, #ffffff, #f4f7fb);
  box-shadow: 0 16px 34px rgba(31, 47, 70, 0.14);
  color: #20314a;
}

body[data-theme-mode='light'] .widget-resize-handle.is-se::after {
  border-right-color: rgba(92, 110, 138, 0.52);
  border-bottom-color: rgba(92, 110, 138, 0.52);
}

@media (max-width: 1180px) {
  .widget-task-progress-head {
    flex-wrap: wrap;
  }

  .widget-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 960px) {
  .widget-page {
    padding: 14px;
  }

  .widget-host-head,
  .widget-host-actions,
  .widget-window-title-row,
  .widget-task-progress-head {
    align-items: stretch;
    flex-direction: column;
  }

  .widget-agent-select.in-header {
    width: 100%;
  }

  .widget-host-grid {
    grid-template-columns: 1fr;
  }

  .widget-window {
    right: 14px;
    left: 14px;
    bottom: 14px;
    width: auto;
    height: min(78vh, 760px);
  }

  .widget-task-progress-checklist {
    width: 100%;
  }

  .widget-task-progress-steps {
    flex-wrap: wrap;
    overflow: visible;
  }

  .widget-task-progress-meta {
    margin-left: 0;
  }

  .widget-window.is-fullscreen {
    inset: 10px;
  }
}
</style>
