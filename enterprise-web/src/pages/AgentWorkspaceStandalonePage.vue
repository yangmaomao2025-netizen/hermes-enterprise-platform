<template>
  <div :class="['agent-workspace-page', `agent-workspace-theme-${resolvedThemeMode}`]">
    <div class="agent-workspace-shell">
      <header class="agent-workspace-topbar panel light">
        <div class="agent-workspace-topbar-main">
          <span class="agent-workspace-topbar-title">智能体工作台</span>
          <div class="agent-workspace-topbar-meta">
            <span class="agent-workspace-topbar-meta-item">当前智能体：{{ currentRun?.agent || '-' }}</span>
            <span class="agent-workspace-topbar-meta-item">当前任务：{{ currentRun?.title || '-' }}</span>
            <span class="agent-workspace-topbar-meta-item">当前状态：{{ currentRun ? statusLabel(currentRun.status) : '-' }}</span>
          </div>
        </div>
        <div class="agent-workspace-topbar-actions">
          <button
            type="button"
            class="agent-workspace-topbar-icon-button"
            title="工作台配置"
            aria-label="工作台配置"
            @click="workspaceConfigDialogVisible = true"
          >
            <el-icon><Setting /></el-icon>
          </button>
          <button
            type="button"
            class="agent-workspace-pane-toggle"
            :class="{ active: rightSidebarVisible }"
            :title="rightSidebarVisible ? '隐藏右栏' : '显示右栏'"
            :aria-label="rightSidebarVisible ? '隐藏右栏' : '显示右栏'"
            @click="rightSidebarVisible = !rightSidebarVisible"
          >
            <el-icon>
              <Fold v-if="rightSidebarVisible" />
              <Expand v-else />
            </el-icon>
          </button>
          <el-button v-if="pageMode === 'artifact_edit'" @click="closeEditorMode">返回工作台</el-button>
        </div>
      </header>

      <div class="agent-workspace-layout" :class="{ 'is-right-hidden': !rightSidebarVisible }">
        <aside class="agent-workspace-left">
          <section class="panel light agent-workspace-panel agent-workspace-function-panel">
            <div class="agent-workspace-panel-head">
              <span>常用智能体</span>
              <div class="agent-workspace-panel-head-actions">
                <button
                  type="button"
                  class="agent-workspace-panel-icon-button"
                  title="新建智能体任务"
                  aria-label="新建智能体任务"
                  @click="launchAgentDialogVisible = true"
                >
                  <el-icon><Plus /></el-icon>
                </button>
              </div>
            </div>

            <div class="agent-workspace-function-groups agent-workspace-common-agent-list">
              <button
                v-for="agent in commonAgentCards"
                :key="agent.id"
                type="button"
                class="agent-workspace-agent-card"
                @click="quickStartAgentCard(agent)"
              >
                <span class="agent-workspace-agent-card-name">{{ agent.agent }}</span>
                <span class="agent-workspace-agent-card-summary">{{ agent.summary }}</span>
                <span class="agent-workspace-agent-card-meta">
                  <span>{{ agent.primaryTemplate.name }}</span>
                  <span>{{ agent.templates.length }} 项能力</span>
                </span>
              </button>

              <div v-if="!commonAgentCards.length" class="agent-workspace-empty-copy">
                暂无常用智能体，请点右上角设置添加。
              </div>
            </div>
          </section>

          <section class="panel light agent-workspace-panel agent-workspace-history-panel">
            <div class="agent-workspace-panel-head">
              <span>历史任务</span>
            </div>

            <div class="agent-workspace-history-list">
              <div class="agent-workspace-history-group">
                <div class="agent-workspace-history-group-title">一次性任务</div>
                <button
                  v-for="run in filteredOneOffRuns"
                  :key="run.id"
                  type="button"
                  class="agent-workspace-history-item"
                  :class="{ active: currentRun?.id === run.id }"
                  @click="selectRun(run.id)"
                >
                  <div class="agent-workspace-history-item-main">
                    <div class="agent-workspace-history-title">{{ run.title }}</div>
                    <div class="agent-workspace-history-sub">
                      {{ statusLabel(run.status) }} / {{ run.updatedAt }}
                    </div>
                    <div v-if="run.definitionSummary" class="agent-workspace-history-scope">
                      {{ run.definitionSummary }}
                    </div>
                  </div>
                  <div class="agent-workspace-history-actions">
                    <span class="agent-workspace-history-action">继续处理</span>
                    <span class="agent-workspace-history-action">再执行</span>
                  </div>
                </button>

                <div v-if="!filteredOneOffRuns.length" class="agent-workspace-empty-copy">
                  暂无匹配的一次性任务
                </div>
              </div>

              <div class="agent-workspace-history-group">
                <div class="agent-workspace-history-group-title">周期任务</div>
                <div
                  v-for="definition in filteredRecurringDefinitions"
                  :key="definition.id"
                  class="agent-workspace-recurring-card"
                >
                  <button
                    type="button"
                    class="agent-workspace-history-item recurring"
                    :class="{ active: currentRun?.id === definition.id }"
                    @click="selectRun(definition.id)"
                  >
                    <div class="agent-workspace-history-item-main">
                      <div class="agent-workspace-history-title">{{ definition.title }}</div>
                      <div class="agent-workspace-history-sub">
                        {{ definition.enabled ? '已启用' : '已暂停' }} / 下次执行：{{ definition.nextRunAt || '-' }}
                      </div>
                      <div v-if="definition.definitionSummary" class="agent-workspace-history-scope">
                        {{ definition.definitionSummary }}
                      </div>
                    </div>
                    <div class="agent-workspace-history-actions">
                      <span class="agent-workspace-history-action">编辑配置</span>
                      <span class="agent-workspace-history-action">{{ definition.enabled ? '暂停' : '启用' }}</span>
                    </div>
                  </button>

                  <div class="agent-workspace-run-history">
                    <div
                      v-for="item in definition.runHistory"
                      :key="item.id"
                      class="agent-workspace-run-history-item"
                    >
                      <span>{{ item.time }}</span>
                      <span>{{ item.result }}</span>
                    </div>
                  </div>
                </div>

                <div v-if="!filteredRecurringDefinitions.length" class="agent-workspace-empty-copy">
                  暂无匹配的周期任务
                </div>
              </div>
            </div>
          </section>
        </aside>

        <section class="agent-workspace-center panel light">
          <template v-if="pageMode === 'workspace'">
            <header class="agent-workspace-center-head">
              <div class="agent-workspace-center-head-main">
                <div class="agent-workspace-center-title">对话窗</div>
              </div>
              <div v-if="shouldShowWorkspaceWidgetContext" class="agent-workspace-center-context">
                <div class="agent-workspace-openclaw-context-main">
                  <div class="agent-workspace-openclaw-context-field">
                    <span class="agent-workspace-openclaw-context-field-label">用户</span>
                    <span class="agent-workspace-openclaw-user-pill" :title="workspaceWidgetUserLabel">
                      {{ workspaceWidgetDisplayUserLabel }}
                    </span>
                  </div>
                  <div class="agent-workspace-openclaw-context-field">
                    <span class="agent-workspace-openclaw-context-field-label">Agent</span>
                    <el-select
                      :model-value="currentWorkspaceWidgetAgentId"
                      class="agent-workspace-openclaw-select"
                      placeholder="选择 Hermes 智能体"
                      :disabled="!workspaceWidgetAuthorizedAgents.length"
                      @update:model-value="setCurrentRunWidgetAgent(String($event ?? ''))"
                    >
                      <el-option
                        v-for="agent in workspaceWidgetAuthorizedAgents"
                        :key="agent.id"
                        :label="agent.name"
                        :value="agent.id"
                        :disabled="agent.enabled === false"
                      />
                    </el-select>
                  </div>
                </div>
                <div class="agent-workspace-openclaw-status-group">
                  <div class="agent-workspace-openclaw-status-item" :title="workspaceWidgetAuthLifecycleMessage">
                    <span class="agent-workspace-openclaw-status-label">用户鉴权</span>
                    <span class="model-badge small" :class="workspaceWidgetAuthLifecycleBadgeClass">
                      {{ workspaceWidgetAuthLifecycleLabel }}
                    </span>
                  </div>
                  <div class="agent-workspace-openclaw-status-item" :title="workspaceWidgetSessionLifecycleMessage">
                    <span class="agent-workspace-openclaw-status-label">会话服务</span>
                    <span class="model-badge small" :class="workspaceWidgetSessionLifecycleBadgeClass">
                      {{ workspaceWidgetSessionLifecycleLabel }}
                    </span>
                  </div>
                  <div
                    class="agent-workspace-openclaw-status-item"
                    :title="[workspaceWidgetConnectionLifecycleMessage, workspaceWidgetConnectionLifecycleUpdatedAt ? `最新更新 ${workspaceWidgetConnectionLifecycleUpdatedAt}` : ''].filter(Boolean).join(' ｜ ')"
                  >
                    <span class="agent-workspace-openclaw-status-label">实时连接</span>
                    <span class="model-badge small" :class="workspaceWidgetConnectionLifecycleBadgeClass">
                      {{ workspaceWidgetConnectionLifecycleLabel }}
                    </span>
                  </div>
                </div>
              </div>
              <div v-else class="agent-workspace-center-meta">
                <span>本地原型模式</span>
              </div>
            </header>

            <div v-if="workspaceContextBannerMessage" class="agent-workspace-context-banner">
              {{ workspaceContextBannerMessage }}
            </div>

            <div ref="centerStageRef" class="agent-workspace-center-stage">
              <div
                v-if="currentClinicalEffectiveness && currentRun?.status === 'waiting_input' && clinicalGuideSteps.length"
                class="agent-workspace-task-strip"
              >
                <div class="agent-workspace-task-strip-head">
                  <span class="agent-workspace-task-strip-title">任务步骤条</span>
                  <span v-if="currentClinicalGuideStep" class="agent-workspace-task-strip-copy">
                    当前：{{ currentClinicalGuideStep.title }}
                  </span>
                </div>
                <div class="agent-workspace-task-strip-track">
                  <button
                    v-for="step in clinicalGuideSteps"
                    :key="`center-strip-${step.id}`"
                    type="button"
                    class="agent-workspace-task-strip-item"
                    :class="`is-${step.state}`"
                    @click="applyGuidePrompt(step.prompt)"
                  >
                    <span class="agent-workspace-task-strip-index">{{ step.index + 1 }}</span>
                    <span class="agent-workspace-task-strip-label">{{ step.compact }}</span>
                  </button>
                </div>
              </div>

              <div
                v-if="currentStatisticsAnalysis && currentRun?.status === 'waiting_input' && statisticsGuideSteps.length"
                class="agent-workspace-task-strip"
              >
                <div class="agent-workspace-task-strip-head">
                  <span class="agent-workspace-task-strip-title">任务步骤条</span>
                  <span v-if="currentStatisticsGuideStep" class="agent-workspace-task-strip-copy">
                    当前：{{ currentStatisticsGuideStep.title }}
                  </span>
                </div>
                <div class="agent-workspace-task-strip-track">
                  <button
                    v-for="step in statisticsGuideSteps"
                    :key="`center-strip-${step.id}`"
                    type="button"
                    class="agent-workspace-task-strip-item"
                    :class="`is-${step.state}`"
                    @click="applyGuidePrompt(step.prompt)"
                  >
                    <span class="agent-workspace-task-strip-index">{{ step.index + 1 }}</span>
                    <span class="agent-workspace-task-strip-label">{{ step.compact }}</span>
                  </button>
                </div>
              </div>

              <div
                v-if="currentRun && currentRun.status !== 'waiting_input' && currentRun.steps.length"
                class="agent-workspace-task-strip"
              >
                <div class="agent-workspace-task-strip-head">
                  <span class="agent-workspace-task-strip-title">任务步骤条</span>
                  <span class="agent-workspace-task-strip-copy">
                    当前：{{ currentRun.steps.find((item) => item.status === 'running')?.title || statusLabel(currentRun.status) }}
                  </span>
                </div>
                <div class="agent-workspace-task-strip-track">
                  <div
                    v-for="(step, index) in currentRun.steps"
                    :key="`center-strip-step-${step.id}`"
                    class="agent-workspace-task-strip-item is-static"
                    :class="`is-${step.status}`"
                  >
                    <span class="agent-workspace-task-strip-index">{{ index + 1 }}</span>
                    <span class="agent-workspace-task-strip-label">{{ step.title }}</span>
                  </div>
                </div>
              </div>

              <div
                v-if="currentClinicalEffectiveness && currentRun?.status === 'waiting_input' && clinicalGuideSteps.length && currentClinicalGuideStep"
                class="agent-workspace-clinical-guide"
              >
                <div class="agent-workspace-clinical-guide-head">
                  <div class="agent-workspace-hot-summary-title">任务引导</div>
                  <div class="agent-workspace-clinical-guide-current">
                    <strong>{{ currentClinicalGuideStep.index + 1 }}/{{ clinicalGuideSteps.length }}</strong>
                    <span>{{ currentClinicalGuideStep.compact }}</span>
                  </div>
                </div>

                <div class="agent-workspace-clinical-guide-track">
                  <button
                    v-for="step in clinicalGuideSteps"
                    :key="step.id"
                    type="button"
                    class="agent-workspace-clinical-guide-step"
                    :class="`is-${step.state}`"
                    @click="applyGuidePrompt(step.prompt)"
                  >
                    <span class="agent-workspace-clinical-guide-step-index">{{ step.index + 1 }}</span>
                    <span class="agent-workspace-clinical-guide-step-main">
                      <span>{{ step.compact }}</span>
                    </span>
                  </button>
                </div>
              </div>
              <div
                v-if="currentStatisticsAnalysis && currentRun?.status !== 'waiting_input'"
                class="agent-workspace-stat-summary"
              >
                <div class="agent-workspace-stat-summary-main">
                  <div class="agent-workspace-stat-summary-title">科研统计任务摘要</div>
                  <div class="agent-workspace-stat-summary-copy">{{ currentStatisticsAnalysis.summary }}</div>
                  <div class="agent-workspace-stat-chip-row">
                    <span class="agent-workspace-stat-chip is-primary">{{ currentStatisticsAnalysis.diseaseName }}</span>
                    <span class="agent-workspace-stat-chip">{{ currentStatisticsAnalysis.datasetName }}</span>
                    <span class="agent-workspace-stat-chip">{{ currentStatisticsAnalysis.currentStage }}</span>
                    <span class="agent-workspace-stat-chip">{{ currentStatisticsAnalysis.deliveryLabel }}</span>
                  </div>
                  <div class="agent-workspace-stat-chip-row">
                    <span
                      v-for="method in currentStatisticsAnalysis.recommendedMethods.slice(0, 4)"
                      :key="method"
                      class="agent-workspace-stat-chip is-soft"
                    >
                      {{ method }}
                    </span>
                    <span
                      v-for="deliverable in currentStatisticsAnalysis.deliverables.slice(0, 2)"
                      :key="deliverable"
                      class="agent-workspace-stat-chip"
                    >
                      {{ deliverable }}
                    </span>
                  </div>
                  <div class="agent-workspace-stat-delta">{{ currentStatisticsAnalysis.deltaSummary }}</div>
                </div>

                <div class="agent-workspace-stat-metric-grid">
                  <div
                    v-for="metric in currentStatisticsAnalysis.metrics"
                    :key="metric.id"
                    class="agent-workspace-hot-metric-card"
                    :class="`tone-${metric.tone}`"
                  >
                    <div class="agent-workspace-hot-metric-label">{{ metric.label }}</div>
                    <div class="agent-workspace-hot-metric-value">{{ metric.value }}</div>
                  </div>
                </div>
              </div>

              <div
                v-if="currentStatisticsAnalysis?.chartCards.length && currentRun?.status !== 'waiting_input'"
                class="agent-workspace-stat-chart-grid"
              >
                <div
                  v-for="chart in currentStatisticsAnalysis.chartCards"
                  :key="chart.id"
                  class="agent-workspace-stat-chart-card"
                  :class="{ active: activeStatisticsChart?.id === chart.id }"
                  @click="selectStatisticsChart(chart.id)"
                >
                  <div class="agent-workspace-stat-chart-head">
                    <span class="agent-workspace-stat-chart-title">{{ chart.title }}</span>
                    <span class="agent-workspace-stat-chart-type">{{ chart.chartType }}</span>
                  </div>
                  <div class="agent-workspace-stat-chart-summary">{{ chart.summary }}</div>
                  <div class="agent-workspace-stat-chip-row">
                    <span class="agent-workspace-stat-chip">{{ chart.figureLabel }}</span>
                    <span class="agent-workspace-stat-chip is-soft">{{ chart.styleLabel }}</span>
                  </div>
                </div>
              </div>

              <div v-if="currentHotTracking" class="agent-workspace-hot-summary">
                <div class="agent-workspace-hot-summary-main">
                  <div class="agent-workspace-hot-summary-title">中医科研任务摘要</div>
                  <div class="agent-workspace-hot-summary-copy">{{ currentHotTracking.summary }}</div>
                  <div class="agent-workspace-hot-scope-list">
                    <span class="agent-workspace-hot-scope-chip is-primary">{{ currentHotTracking.goalLabel }}</span>
                    <span class="agent-workspace-hot-scope-chip">{{ currentHotTracking.timeRange }}</span>
                    <span
                      v-for="scope in currentHotTracking.scopeChips"
                      :key="scope"
                      class="agent-workspace-hot-scope-chip"
                    >
                      {{ scope }}
                    </span>
                  </div>
                  <div class="agent-workspace-hot-scope-list">
                    <span
                      v-for="source in currentHotTracking.sourceLabels"
                      :key="source"
                      class="agent-workspace-hot-scope-chip"
                    >
                      {{ source }}
                    </span>
                    <span
                      v-for="focus in currentHotTracking.focusQuestions.slice(0, 2)"
                      :key="focus"
                      class="agent-workspace-hot-scope-chip is-soft"
                    >
                      {{ focus }}
                    </span>
                  </div>
                  <div class="agent-workspace-hot-delta">{{ currentHotTracking.deltaSummary }}</div>
                </div>

                <div class="agent-workspace-hot-metric-grid">
                  <div
                    v-for="metric in currentHotTracking.metrics"
                    :key="metric.id"
                    class="agent-workspace-hot-metric-card"
                    :class="`tone-${metric.tone}`"
                  >
                    <div class="agent-workspace-hot-metric-label">{{ metric.label }}</div>
                    <div class="agent-workspace-hot-metric-value">{{ metric.value }}</div>
                  </div>
                </div>
              </div>

              <div v-if="currentHotTracking?.signals.length" class="agent-workspace-hot-topics">
                <div
                  v-for="signal in currentHotTracking.signals"
                  :key="signal.id"
                  class="agent-workspace-hot-topic-card"
                  :class="{ active: activeHotSignal?.id === signal.id }"
                  @click="selectHotSignal(signal.id)"
                >
                  <div class="agent-workspace-hot-topic-head">
                    <span class="agent-workspace-hot-topic-title">{{ signal.title }}</span>
                    <span class="agent-workspace-hot-topic-trend" :class="`is-${signal.valueTone}`">{{ signal.valueLabel }}</span>
                  </div>
                  <div class="agent-workspace-hot-topic-summary">{{ signal.summary }}</div>
                  <div class="agent-workspace-hot-scope-list">
                    <span
                      v-for="tag in signal.tags"
                      :key="`${signal.id}-${tag}`"
                      class="agent-workspace-hot-scope-chip"
                    >
                      {{ tag }}
                    </span>
                  </div>
                  <div class="agent-workspace-hot-topic-meta">
                    <span>{{ signal.source }}</span>
                    <span>{{ signal.publishedAt }}</span>
                  </div>
                </div>
              </div>

              <div v-if="currentRun" class="agent-workspace-thread agent-workspace-log-thread qingchen-thread">
                <div
                  v-for="message in currentThreadMessages"
                  :key="message.id"
                  class="qingchen-thread-item"
                  :class="[
                    message.role === 'user' ? 'is-user' : 'is-assistant',
                    message.role === 'system' ? 'is-system' : 'is-normal'
                  ]"
                >
                  <template v-if="message.role === 'user'">
                    <div class="qingchen-message-row is-user">
                      <div class="qingchen-bubble-user is-compact agent-workspace-user-bubble">
                        <MessageMetaHeader variant="user" :title="workspaceConversationUserLabel" :time="message.time" />
                        <div v-if="message.attachments.length" class="qingchen-user-attachments">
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
                        <RichMessageContent class="qingchen-bubble-text" :content="message.content" />
                      </div>
                      <div class="qingchen-message-avatar agent-workspace-message-avatar is-user">
                        <el-icon><UserFilled /></el-icon>
                      </div>
                    </div>
                  </template>

                  <template v-else>
                    <div class="qingchen-message-row is-assistant">
                      <div
                        class="qingchen-message-avatar is-assistant agent-workspace-message-avatar"
                        :class="message.role === 'system' ? 'is-system' : 'is-ai'"
                      >
                        {{ message.role === 'system' ? '系统' : 'AI' }}
                      </div>
                      <div
                        class="qingchen-answer is-compact agent-workspace-answer"
                        :class="message.role === 'system' ? 'is-system' : 'is-ai'"
                      >
                        <MessageMetaHeader
                          :title="message.role === 'system' ? '系统提示' : workspaceConversationAgentLabel"
                          :time="message.time"
                          :inline-meta="true"
                          :meta-extra="message.role === 'system' ? '' : workspaceConversationMetaExtra"
                          :badge-label="message.guideStep ? '任务引导' : message.role === 'system' ? '系统' : workspaceWidgetSelectedModelLabel"
                          :badge-class="message.guideStep ? 'warning agent-workspace-guide-badge' : message.role === 'system' ? 'warning' : 'success'"
                        />
                        <template v-if="message.guideStep">
                          <div class="agent-workspace-clinical-message-card">
                            <div class="agent-workspace-clinical-message-title">{{ message.guideStep.title }}</div>
                            <div class="agent-workspace-clinical-message-copy">{{ message.guideStep.prompt }}</div>

                            <div class="agent-workspace-clinical-guide-tools">
                              <el-button
                                v-if="message.guideStep.allowUpload"
                                size="small"
                                type="primary"
                                @click="fileInputRef?.click()"
                              >
                                上传资料
                              </el-button>
                              <el-button
                                size="small"
                                @click="applyGuidePrompt(message.guideStep.prompt)"
                              >
                                带入输入框
                              </el-button>
                            </div>

                            <div v-if="message.guideStep.options.length" class="agent-workspace-clinical-guide-section">
                              <div class="agent-workspace-clinical-guide-section-label">可选动作</div>
                              <div class="agent-workspace-clinical-guide-chip-row">
                                <button
                                  v-for="option in message.guideStep.options"
                                  :key="`${message.guideStep.id}-${option.label}`"
                                  type="button"
                                  class="agent-workspace-clinical-guide-chip"
                                  @click="appendComposerPreset(option.payload)"
                                >
                                  {{ option.label }}
                                </button>
                              </div>
                            </div>

                            <div v-if="message.guideStep.keywords.length" class="agent-workspace-clinical-guide-section">
                              <div class="agent-workspace-clinical-guide-section-label">本步需确认</div>
                              <button
                                type="button"
                                class="agent-workspace-clinical-guide-summary"
                                @click="appendComposerPreset(`本步需确认：${message.guideStep.keywords.join('、')}`)"
                              >
                                {{ message.guideStep.keywords.join('、') }}
                              </button>
                            </div>
                          </div>
                        </template>
                        <RichMessageContent v-else class="qingchen-answer-summary" :content="message.content" />
                      </div>
                    </div>
                  </template>
                </div>
              </div>

              <div v-else class="agent-workspace-empty-state">
                请从左侧选择一个任务，或从智能体功能区点击新任务入口。
              </div>
            </div>

            <footer class="agent-workspace-composer-wrap">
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
                accept="image/*"
                multiple
                class="qingchen-hidden-input"
                @change="onFileChange($event, 'image')"
              />

              <ChatComposerPanel
                class="agent-workspace-composer-panel"
                title=""
                :model-value="composerText"
                :selected-model="selectedModel"
                :model-options="composerModelOptions"
                :attachments="composerAttachments"
                attachment-summary-label="本轮将发送"
                :placeholder="composerPlaceholder"
                :disabled="!currentRun"
                :input-disabled="composerDisabled"
                :tools-disabled="composerDisabled"
                :action-disabled="composerSendDisabled"
                :sending="composerSending"
                :show-model-select="showComposerModelSelect"
                @update:modelValue="composerText = $event"
                @update:selectedModel="selectedModel = $event"
                @pick-file="fileInputRef?.click()"
                @pick-image="imageInputRef?.click()"
                @remove-attachment="removeAttachment"
                @send="sendComposerMessage"
              />
            </footer>
          </template>

          <template v-else>
            <header class="agent-workspace-center-head">
              <div class="agent-workspace-center-title">成果物编辑模式</div>
              <div class="agent-workspace-center-meta">
                <span>{{ activeArtifact?.name || '-' }}</span>
                <span v-if="activeArtifact">版本 v{{ activeArtifact.version }}</span>
              </div>
            </header>

            <div class="agent-workspace-editor-stage">
              <div class="agent-workspace-editor-toolbar">
                <span class="agent-workspace-editor-chip">在线 Office 编辑区（原型）</span>
                <div class="agent-workspace-editor-actions">
                  <el-button @click="closeEditorMode">返回工作台</el-button>
                  <el-button type="primary" @click="saveArtifactDraft">保存</el-button>
                </div>
              </div>

              <el-input
                v-model="artifactDraft"
                type="textarea"
                resize="none"
                :rows="22"
                class="agent-workspace-editor-input"
              />
            </div>
          </template>
        </section>

        <aside v-if="rightSidebarVisible" class="agent-workspace-right">
          <template v-if="pageMode === 'workspace'">
            <section class="panel light agent-workspace-panel agent-workspace-steps-panel">
              <div class="agent-workspace-panel-head">
                <span>任务步骤栏</span>
              </div>

              <div v-if="currentRun" class="agent-workspace-step-list">
                <div
                  v-if="currentClinicalEffectiveness && currentRun.status === 'waiting_input' && clinicalGuideSteps.length"
                  class="agent-workspace-clinical-guide-sidebar"
                >
                  <div class="agent-workspace-hot-side-title">任务引导</div>
                  <div class="agent-workspace-clinical-guide-sidebar-list">
                    <button
                      v-for="step in clinicalGuideSteps"
                      :key="`sidebar-${step.id}`"
                      type="button"
                      class="agent-workspace-clinical-guide-sidebar-item"
                      :class="`is-${step.state}`"
                      @click="applyGuidePrompt(step.prompt)"
                    >
                      <span class="agent-workspace-clinical-guide-step-index">{{ step.index + 1 }}</span>
                      <span class="agent-workspace-clinical-guide-sidebar-main">
                        <strong>{{ step.title }}</strong>
                        <span>{{ step.summary }}</span>
                      </span>
                    </button>
                  </div>
                </div>

                <div
                  v-if="currentStatisticsAnalysis && currentRun.status === 'waiting_input' && statisticsGuideSteps.length"
                  class="agent-workspace-stat-guide-sidebar"
                >
                  <div class="agent-workspace-hot-side-title">当前问题</div>
                  <div class="agent-workspace-stat-guide-sidebar-current">
                    <strong>{{ currentStatisticsGuideStep?.title }}</strong>
                    <span>{{ currentStatisticsGuideStep?.summary }}</span>
                    <span v-if="nextStatisticsGuideStep" class="agent-workspace-stat-guide-sidebar-next">
                      下一步：{{ nextStatisticsGuideStep.title }}
                    </span>
                  </div>
                  <div class="agent-workspace-stat-guide-sidebar-progress">
                    <button
                      v-for="step in statisticsGuideSteps"
                      :key="`sidebar-${step.id}`"
                      type="button"
                      class="agent-workspace-stat-guide-sidebar-item"
                      :class="`is-${step.state}`"
                      @click="applyGuidePrompt(step.prompt)"
                    >
                      <span class="agent-workspace-stat-guide-sidebar-index">{{ step.index + 1 }}</span>
                      <span class="agent-workspace-stat-guide-sidebar-label">
                        <strong>{{ step.compact }}</strong>
                      </span>
                    </button>
                  </div>
                </div>

                <div
                  v-if="currentHotTracking && !hasWaitingGuide"
                  class="agent-workspace-hot-side-overview"
                >
                  <div class="agent-workspace-hot-side-title">科研指标</div>
                  <div class="agent-workspace-hot-side-grid">
                    <div
                      v-for="metric in currentHotTracking.metrics"
                      :key="metric.id"
                      class="agent-workspace-hot-side-card"
                      :class="`tone-${metric.tone}`"
                    >
                      <span>{{ metric.label }}</span>
                      <strong>{{ metric.value }}</strong>
                    </div>
                  </div>
                </div>

                <div
                  v-if="currentStatisticsAnalysis && !hasWaitingGuide"
                  class="agent-workspace-hot-side-overview"
                >
                  <div class="agent-workspace-hot-side-title">统计指标</div>
                  <div class="agent-workspace-hot-side-grid">
                    <div
                      v-for="metric in currentStatisticsAnalysis.metrics"
                      :key="metric.id"
                      class="agent-workspace-hot-side-card"
                      :class="`tone-${metric.tone}`"
                    >
                      <span>{{ metric.label }}</span>
                      <strong>{{ metric.value }}</strong>
                    </div>
                  </div>
                </div>

                <template v-if="!hasWaitingGuide">
                  <div
                    v-for="(step, index) in currentRun.steps"
                    :key="step.id"
                    class="agent-workspace-step-item"
                    :class="`is-${step.status}`"
                  >
                    <div class="agent-workspace-step-index">{{ index + 1 }}</div>
                    <div class="agent-workspace-step-main">
                      <div class="agent-workspace-step-title">{{ step.title }}</div>
                      <div v-if="!currentClinicalEffectiveness" class="agent-workspace-step-detail">{{ step.detail }}</div>
                      <div v-if="!currentClinicalEffectiveness && step.metrics?.length" class="agent-workspace-step-metrics">
                        <span
                          v-for="metric in step.metrics"
                          :key="`${step.id}-${metric.label}`"
                          class="agent-workspace-step-metric-chip"
                        >
                          {{ metric.label }} {{ metric.value }}
                        </span>
                      </div>
                    </div>
                    <div class="agent-workspace-step-status">{{ stepStatusLabel(step.status) }}</div>
                  </div>
                </template>
              </div>

              <div v-else class="agent-workspace-empty-copy">任务启动后，这里显示执行步骤。</div>
            </section>

            <section class="panel light agent-workspace-panel agent-workspace-artifacts-panel">
              <div class="agent-workspace-panel-head">
                <span>成果物</span>
              </div>

              <div v-if="currentRun?.artifacts.length" class="agent-workspace-artifact-list">
                <div v-if="currentHotTracking" class="agent-workspace-hot-artifact-overview">
                  <div class="agent-workspace-hot-artifact-head">
                    <span>洞察聚焦</span>
                    <span>{{ currentHotTracking.deliveryLabel }}</span>
                  </div>
                  <div v-if="activeHotSignal" class="agent-workspace-hot-artifact-topic">
                    <div class="agent-workspace-hot-artifact-topic-title">{{ activeHotSignal.title }}</div>
                    <div class="agent-workspace-hot-artifact-topic-copy">{{ activeHotSignal.researchUse }}</div>
                  </div>
                </div>

                <div v-if="currentStatisticsAnalysis" class="agent-workspace-hot-artifact-overview">
                  <div class="agent-workspace-hot-artifact-head">
                    <span>图表聚焦</span>
                    <span>{{ currentStatisticsAnalysis.deliveryLabel }}</span>
                  </div>
                  <div v-if="activeStatisticsChart" class="agent-workspace-hot-artifact-topic">
                    <div class="agent-workspace-hot-artifact-topic-title">{{ activeStatisticsChart.title }}</div>
                    <div class="agent-workspace-hot-artifact-topic-copy">{{ activeStatisticsChart.scientificRationale }}</div>
                  </div>
                </div>

                <div
                  v-for="artifact in currentRun.artifacts"
                  :key="artifact.id"
                  class="agent-workspace-artifact-item"
                >
                  <div class="agent-workspace-artifact-main">
                    <div class="agent-workspace-artifact-title">{{ artifact.name }}</div>
                    <div class="agent-workspace-artifact-meta">
                      {{ artifact.type.toUpperCase() }} | 已生成 | {{ artifact.updatedAt }}
                    </div>
                  </div>
                  <div class="agent-workspace-artifact-actions">
                    <el-button text @click="openArtifact(artifact)">{{ artifact.editable ? '打开编辑' : '查看' }}</el-button>
                    <el-button text @click="downloadArtifact(artifact)">下载</el-button>
                  </div>
                </div>
              </div>

              <div v-else class="agent-workspace-empty-copy">成果物会在执行完成后出现在这里。</div>
            </section>
          </template>

          <template v-else>
            <section class="panel light agent-workspace-panel agent-workspace-artifact-info-panel">
              <div class="agent-workspace-panel-head">
                <span>成果物信息</span>
              </div>

              <div v-if="activeArtifact" class="agent-workspace-info-list">
                <div class="agent-workspace-info-row"><span>名称</span><span>{{ activeArtifact.name }}</span></div>
                <div class="agent-workspace-info-row"><span>类型</span><span>{{ activeArtifact.type.toUpperCase() }}</span></div>
                <div class="agent-workspace-info-row"><span>版本</span><span>v{{ activeArtifact.version }}</span></div>
                <div class="agent-workspace-info-row"><span>更新时间</span><span>{{ activeArtifact.updatedAt }}</span></div>
              </div>
            </section>

            <section class="panel light agent-workspace-panel agent-workspace-artifact-info-panel">
              <div class="agent-workspace-panel-head">
                <span>版本与操作</span>
              </div>

              <div class="agent-workspace-action-list">
                <button type="button" class="agent-workspace-side-action" @click="saveArtifactDraft">保存当前版本</button>
                <button type="button" class="agent-workspace-side-action">导出文档</button>
                <button type="button" class="agent-workspace-side-action" @click="closeEditorMode">返回运行工作台</button>
              </div>
            </section>
          </template>
        </aside>

      </div>
    </div>

    <el-dialog v-model="taskDialogVisible" width="640px" :title="`新建任务：${dialogTemplate?.name || ''}`">
      <div v-if="dialogTemplate" class="agent-workspace-dialog">
        <el-form label-position="top">
          <el-form-item label="任务标题">
            <el-input v-model="dialogForm.title" placeholder="请输入任务标题" />
          </el-form-item>

          <el-form-item label="任务说明">
            <el-input
              v-model="dialogForm.description"
              type="textarea"
              :rows="3"
              placeholder="补充任务范围、关注渠道或执行说明"
            />
          </el-form-item>

          <template v-if="dialogTemplate && isHotTrackingTemplate(dialogTemplate.id)">
            <div class="agent-workspace-dialog-grid">
              <el-form-item label="目标类型">
                <el-select v-model="dialogForm.tcmGoalType" placeholder="请选择目标类型">
                  <el-option
                    v-for="item in tcmGoalTypeOptions"
                    :key="item"
                    :label="item"
                    :value="item"
                  />
                </el-select>
              </el-form-item>

              <el-form-item label="时间窗口">
                <el-select v-model="dialogForm.tcmTimeWindow" placeholder="请选择时间窗口">
                  <el-option
                    v-for="item in tcmTimeWindowOptions"
                    :key="item"
                    :label="item"
                    :value="item"
                  />
                </el-select>
              </el-form-item>
            </div>

            <div class="agent-workspace-dialog-grid">
              <el-form-item label="病种标签">
                <el-input v-model="dialogForm.tcmDiseaseTags" placeholder="例如：失眠，肥胖，糖尿病肾病" />
              </el-form-item>

              <el-form-item label="干预方式">
                <el-input v-model="dialogForm.tcmInterventionTags" placeholder="例如：针刺，方药，中西医结合" />
              </el-form-item>
            </div>

            <div class="agent-workspace-dialog-grid">
              <el-form-item label="方法学标签">
                <el-input v-model="dialogForm.tcmMethodTags" placeholder="例如：真实世界研究，Meta，多中心研究" />
              </el-form-item>

              <el-form-item label="输出模板">
                <el-select v-model="dialogForm.hotTemplate" placeholder="请选择输出模板">
                  <el-option
                    v-for="item in hotTemplateOptions"
                    :key="item"
                    :label="item"
                    :value="item"
                  />
                </el-select>
              </el-form-item>
            </div>

            <el-form-item label="信号来源">
              <el-checkbox-group v-model="dialogForm.tcmSourceTypes" class="agent-workspace-dialog-checks">
                <el-checkbox
                  v-for="item in tcmSourceTypeOptions"
                  :key="item"
                  :label="item"
                >
                  {{ item }}
                </el-checkbox>
              </el-checkbox-group>
            </el-form-item>

            <el-form-item label="重点问题">
              <el-input
                v-model="dialogForm.tcmFocusQuestionsText"
                type="textarea"
                :rows="3"
                placeholder="每行一个问题，例如：哪些方向适合转成院内课题"
              />
            </el-form-item>

            <el-form-item label="排除词">
              <el-input
                v-model="dialogForm.hotExcludeKeywords"
                placeholder="多个词用中文逗号分隔，例如：招聘，抽奖，搬运"
              />
            </el-form-item>
          </template>

          <template v-else-if="dialogTemplate && isClinicalTemplate(dialogTemplate.id)">
            <div class="agent-workspace-dialog-grid">
              <el-form-item label="病种">
                <el-input v-model="dialogForm.clinicalDiseaseName" placeholder="例如：特应性皮炎" />
              </el-form-item>

              <el-form-item label="研究类型">
                <el-select v-model="dialogForm.clinicalStudyType" placeholder="请选择研究类型">
                  <el-option
                    v-for="item in clinicalStudyTypeOptions"
                    :key="item"
                    :label="item"
                    :value="item"
                  />
                </el-select>
              </el-form-item>
            </div>

            <div class="agent-workspace-dialog-grid">
              <el-form-item label="数据集名称">
                <el-input v-model="dialogForm.clinicalDatasetName" placeholder="例如：特应性皮炎临床观察数据.csv" />
              </el-form-item>

              <el-form-item label="数据时间窗">
                <el-input v-model="dialogForm.clinicalDataWindow" placeholder="例如：2023-01 至 2026-03" />
              </el-form-item>
            </div>

            <el-form-item label="暴露定义">
              <el-input
                v-model="dialogForm.clinicalExposureRule"
                type="textarea"
                :rows="2"
                placeholder="例如：按纳入条件筛选研究样本"
              />
            </el-form-item>

            <div class="agent-workspace-dialog-grid">
              <el-form-item label="诊断纳入规则">
                <el-input v-model="dialogForm.clinicalDiagnosisInclusion" placeholder="例如：包含皮炎或湿疹" />
              </el-form-item>

              <el-form-item label="诊断排除规则">
                <el-input v-model="dialogForm.clinicalDiagnosisExclusion" placeholder="例如：排除肿瘤或癌" />
              </el-form-item>
            </div>

            <div class="agent-workspace-dialog-grid">
              <el-form-item label="基线定义">
                <el-input v-model="dialogForm.clinicalBaselineRule" placeholder="例如：基线=首次评估" />
              </el-form-item>

              <el-form-item label="终点定义">
                <el-input v-model="dialogForm.clinicalEndpointRule" placeholder="例如：终点=治疗8周后评估" />
              </el-form-item>
            </div>

            <div class="agent-workspace-dialog-grid">
              <el-form-item label="主要终点">
                <el-input v-model="dialogForm.clinicalPrimaryEndpoint" placeholder="例如：有效/无效人数比例" />
              </el-form-item>

              <el-form-item label="缺失值策略">
                <el-input v-model="dialogForm.clinicalMissingStrategy" placeholder="例如：主分析严格完整病例；次要终点成对可用样本" />
              </el-form-item>
            </div>

            <div class="agent-workspace-dialog-grid">
              <el-form-item label="次要终点">
                <el-input v-model="dialogForm.clinicalSecondaryEndpoints" placeholder="多个项用中文逗号分隔" />
              </el-form-item>

              <el-form-item label="安全性指标">
                <el-input v-model="dialogForm.clinicalSafetyMetrics" placeholder="多个项用中文逗号分隔" />
              </el-form-item>
            </div>

            <div class="agent-workspace-dialog-grid">
              <el-form-item label="亚组维度">
                <el-input v-model="dialogForm.clinicalSubgroups" placeholder="例如：年龄段，性别，用药时长" />
              </el-form-item>

              <el-form-item label="输出章节">
                <el-checkbox-group v-model="dialogForm.clinicalOutputSections" class="agent-workspace-dialog-checks">
                  <el-checkbox
                    v-for="item in clinicalOutputSectionOptions"
                    :key="item"
                    :label="item"
                  >
                    {{ item }}
                  </el-checkbox>
                </el-checkbox-group>
              </el-form-item>
            </div>

            <el-form-item label="待确认事项">
              <el-input
                v-model="dialogForm.clinicalPendingItemsText"
                type="textarea"
                :rows="3"
                placeholder="每行一个待确认问题，例如：EASI 字段到底对应哪一列"
              />
            </el-form-item>
          </template>

          <el-form-item label="固定资料">
            <div class="agent-workspace-dialog-files">
              <el-button @click="dialogFileInputRef?.click()">上传附件</el-button>
              <input
                ref="dialogFileInputRef"
                type="file"
                multiple
                class="qingchen-hidden-input"
                @change="onDialogFileChange"
              />
              <div v-if="dialogFiles.length" class="agent-workspace-dialog-file-list">
                <span
                  v-for="file in dialogFiles"
                  :key="file.id"
                  class="agent-workspace-dialog-file-chip"
                >
                  {{ file.name }}
                </span>
              </div>
            </div>
          </el-form-item>

          <el-form-item label="输出要求">
            <el-input
              v-model="dialogForm.outputRequirements"
              type="textarea"
              :rows="3"
              placeholder="说明输出格式、重点字段或交付要求"
            />
          </el-form-item>

          <el-form-item label="启动方式">
            <el-radio-group v-model="dialogForm.taskKind">
              <el-radio label="one_off">立即执行</el-radio>
              <el-radio label="recurring">保存为周期任务</el-radio>
            </el-radio-group>
          </el-form-item>

          <template v-if="dialogForm.taskKind === 'recurring'">
            <el-form-item label="执行周期">
              <el-input v-model="dialogForm.schedule" placeholder="例如：每天 09:00" />
            </el-form-item>

            <el-form-item label="是否启用">
              <el-switch v-model="dialogForm.enabled" />
            </el-form-item>
          </template>
        </el-form>
      </div>

      <template #footer>
        <el-button @click="taskDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmCreateTask">确认创建</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="previewDialogVisible" width="720px" :title="previewArtifact?.name || '成果物预览'">
      <el-input
        v-if="previewArtifact"
        :model-value="previewArtifact.content"
        type="textarea"
        :rows="18"
        resize="none"
        readonly
      />
    </el-dialog>

    <el-dialog v-model="workspaceConfigDialogVisible" width="760px" title="工作台配置">
      <div class="agent-workspace-config-dialog">
        <section class="agent-workspace-config-section">
          <div class="agent-workspace-config-section-head">
            <div class="agent-workspace-config-section-title">界面风格</div>
            <div class="agent-workspace-config-section-copy">所有界面显示偏好统一从这里设置。</div>
          </div>
          <div class="agent-workspace-theme-switch" aria-label="风格切换">
            <button
              v-for="item in themeModes"
              :key="item.value"
              type="button"
              class="agent-workspace-theme-button"
              :class="{ active: state.themeMode === item.value }"
              @click="setThemeMode(item.value)"
            >
              {{ item.label }}
            </button>
          </div>
        </section>

        <section class="agent-workspace-config-section">
          <div class="agent-workspace-config-section-head">
            <div class="agent-workspace-config-section-title">布局偏好</div>
            <div class="agent-workspace-config-section-copy">右栏的显示状态也从这里统一管理，刷新页面后继续沿用。</div>
          </div>
          <div class="agent-workspace-config-toggle-row">
            <div class="agent-workspace-config-toggle-copy">
              <span class="agent-workspace-config-toggle-label">默认展开右栏</span>
              <span class="agent-workspace-config-toggle-note">打开后会保留成果物与任务摘要面板的展开状态。</span>
            </div>
            <el-switch v-model="rightSidebarVisible" />
          </div>
        </section>

        <section class="agent-workspace-config-section">
          <div class="agent-workspace-config-section-head">
            <div class="agent-workspace-config-section-title">常用智能体</div>
            <div class="agent-workspace-config-section-copy">左侧“常用智能体”卡片区只展示这里勾选的条目。</div>
          </div>
          <div class="agent-workspace-agent-picker">
            <button
              v-for="agent in agentCatalog"
              :key="agent.id"
              type="button"
              class="agent-workspace-agent-picker-card"
              :class="{ active: isCommonAgent(agent.id) }"
              @click="toggleCommonAgent(agent.id)"
            >
              <span class="agent-workspace-agent-picker-name">{{ agent.agent }}</span>
              <span class="agent-workspace-agent-picker-summary">{{ agent.summary }}</span>
              <span class="agent-workspace-agent-picker-meta">
                <span>{{ agent.primaryTemplate.name }}</span>
                <span>{{ agent.templates.length }} 项能力</span>
              </span>
              <span
                class="agent-workspace-agent-picker-action"
                :class="{ remove: isCommonAgent(agent.id) }"
              >
                {{ isCommonAgent(agent.id) ? '- 移出常用' : '+ 加入常用' }}
              </span>
            </button>
          </div>
        </section>
      </div>
    </el-dialog>

    <el-dialog v-model="launchAgentDialogVisible" width="760px" title="新建智能体任务">
      <div class="agent-workspace-agent-picker">
        <button
          v-for="agent in agentCatalog"
          :key="agent.id"
          type="button"
          class="agent-workspace-agent-picker-card is-launch"
          @click="quickStartAgentCard(agent)"
        >
          <span class="agent-workspace-agent-picker-name">{{ agent.agent }}</span>
          <span class="agent-workspace-agent-picker-summary">{{ agent.summary }}</span>
          <span class="agent-workspace-agent-picker-meta">
            <span>{{ agent.primaryTemplate.name }}</span>
            <span>点击进入任务引导对话</span>
          </span>
        </button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Document, Expand, Fold, PictureFilled, Plus, Setting, UserFilled } from '@element-plus/icons-vue'
import ChatComposerPanel from '../components/ChatComposerPanel.vue'
import MessageMetaHeader from '../components/MessageMetaHeader.vue'
import RichMessageContent from '../components/RichMessageContent.vue'
import { usePrototypeStore } from '../mock/store'
import {
  createWidgetSession,
  exchangeWidgetToken,
  getWidgetBootstrap,
  getWidgetSessionMessages,
  listWidgetAgentModels,
  resolvePreferredWidgetModel,
  setRecentWidgetModel,
  streamWidgetMessage,
  uploadWidgetFiles,
  type WidgetAuthStatus,
  type WidgetAgentOption,
  type WidgetModelOption,
  type WidgetUserProfile
} from '../services/webWidgetApi'
import { fetchPlatformUsers } from '../services/openclawLocalApi'
import {
  appendWorkspaceMessage,
  createWorkspaceRun,
  fetchWorkspaceAgents,
  fetchWorkspaceArtifactDetail,
  fetchWorkspaceRunDetail,
  fetchWorkspaceRuns,
  saveWorkspaceArtifactDraft as saveWorkspaceArtifactDraftRemote,
  uploadWorkspaceAttachments,
  workspaceArtifactDownloadUrl,
  type WorkspaceAgentItem,
  type WorkspaceArtifactDetailResponse,
  type WorkspaceMessageItem,
  type WorkspaceRunDetailResponse,
  type WorkspaceRunListItem,
  type WorkspaceScenarioPayload,
  type WorkspaceStepItem
} from '../services/workspaceApi'

type TaskKind = 'one_off' | 'recurring'
type RunStatus = 'running' | 'waiting_input' | 'success' | 'canceled'
type StepStatus = 'pending' | 'running' | 'waiting_input' | 'success'
type WorkspaceLifecycleStatus = 'idle' | 'loading' | 'ready' | 'error'
type WorkspaceConnectionLifecycleStatus = 'idle' | 'streaming' | 'syncing' | 'completed' | 'error'
type AttachmentKind = 'image' | 'file'
type ArtifactType = 'word' | 'excel' | 'ppt' | 'pdf' | 'text' | 'file'
type PageMode = 'workspace' | 'artifact_edit'
type WidgetAttachmentKind = 'image' | 'file'
type ComposerModelOption = string | WidgetModelOption

type TaskTemplate = {
  id: string
  agent: string
  name: string
  summary: string
  taskKinds: string[]
}

type AgentCatalogItem = {
  id: string
  agent: string
  summary: string
  primaryTemplate: TaskTemplate
  templates: TaskTemplate[]
}

type AttachmentItem = {
  id: string
  kind: AttachmentKind
  name: string
  sizeLabel?: string
  sourceLabel?: string
  file?: File
  remoteAttachmentId?: string
}

type StepMetric = {
  label: string
  value: string
}

type ClinicalGuideOption = {
  label: string
  payload: string
}

type ClinicalGuideStep = {
  id: string
  title: string
  compact: string
  summary: string
  prompt: string
  allowUpload: boolean
  options: ClinicalGuideOption[]
  keywords: string[]
  pendingItems: string[]
  index: number
  state: 'done' | 'active' | 'pending'
}

type ClinicalGuideStepDefinition = Omit<ClinicalGuideStep, 'index' | 'state'>
type StatisticsGuideStep = ClinicalGuideStep
type StatisticsGuideStepDefinition = ClinicalGuideStepDefinition

type MessageItem = {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  time: string
  attachments: AttachmentItem[]
  guideStep?: ClinicalGuideStep | StatisticsGuideStep
}

type StepItem = {
  id: string
  title: string
  detail: string
  status: StepStatus
  metrics?: StepMetric[]
}

type ArtifactItem = {
  id: string
  name: string
  type: ArtifactType
  editable: boolean
  version: number
  updatedAt: string
  content: string
  status?: string
  downloadUrl?: string
  previewUrl?: string
}

type WorkspaceWidgetSessionBinding = {
  sessionId: string
  widgetAgentId: string
}

type RunHistoryItem = {
  id: string
  time: string
  result: string
}

type HotMetricTone = 'blue' | 'green' | 'orange' | 'violet'

type HotTrackingMetric = {
  id: string
  label: string
  value: string
  tone: HotMetricTone
}

type HotTrackingTopic = {
  id: string
  title: string
  summary: string
  trendLabel: string
  trendTone: 'new' | 'up' | 'steady' | 'down'
  heat: string
  channels: string[]
}

type HotTrackingSignal = {
  id: string
  typeLabel: string
  title: string
  summary: string
  source: string
  publishedAt: string
  tags: string[]
  valueLabel: string
  valueTone: 'warm' | 'sage' | 'muted'
  researchUse: string
}

type HotTrackingSource = {
  id: string
  channel: string
  title: string
  heat: string
  publishedAt: string
}

type HotTrackingData = {
  topic: string
  goalLabel: string
  timeRange: string
  diseaseTags: string[]
  interventionTags: string[]
  methodTags: string[]
  sourceTypes: string[]
  scopeChips: string[]
  sourceLabels: string[]
  focusQuestions: string[]
  excludeKeywords: string[]
  templateLabel: string
  deliveryLabel: string
  summary: string
  deltaSummary: string
  metrics: HotTrackingMetric[]
  topics: HotTrackingTopic[]
  signals: HotTrackingSignal[]
  sources: HotTrackingSource[]
}

type ClinicalEffectivenessMetric = {
  id: string
  label: string
  value: string
  tone: HotMetricTone
}

type ClinicalFocusCard = {
  id: string
  title: string
  summary: string
  tags: string[]
  valueLabel: string
  valueTone: 'warm' | 'sage' | 'muted'
  researchUse: string
}

type ClinicalEffectivenessData = {
  diseaseName: string
  datasetName: string
  studyType: string
  dataWindow: string
  primaryEndpoint: string
  exposureRule: string
  baselineRule: string
  endpointRule: string
  inclusionRules: string[]
  exclusionRules: string[]
  outcomeMeasures: string[]
  safetyMeasures: string[]
  subgroupDimensions: string[]
  outputSections: string[]
  pendingItems: string[]
  missingStrategy: string
  deliveryLabel: string
  summary: string
  deltaSummary: string
  metrics: ClinicalEffectivenessMetric[]
  focusCards: ClinicalFocusCard[]
}

type StatisticsAnalysisMetric = {
  id: string
  label: string
  value: string
  tone: HotMetricTone
}

type StatisticsChartCard = {
  id: string
  title: string
  chartType: string
  summary: string
  scientificRationale: string
  figureLabel: string
  styleLabel: string
}

type StatisticsAnalysisData = {
  projectName: string
  datasetName: string
  diseaseName: string
  studyGoal: string
  primaryQuestion: string
  currentStage: string
  dataScope: string
  recommendedMethods: string[]
  recommendedCharts: string[]
  notRecommendedYet: string[]
  pendingItems: string[]
  deliverables: string[]
  deliveryLabel: string
  summary: string
  deltaSummary: string
  metrics: StatisticsAnalysisMetric[]
  chartCards: StatisticsChartCard[]
}

type RunItem = {
  id: string
  templateId: string
  agentId?: string
  entryId?: string
  agent: string
  title: string
  taskKind: TaskKind
  status: RunStatus
  updatedAt: string
  enabled?: boolean
  nextRunAt?: string
  runHistory: RunHistoryItem[]
  messages: MessageItem[]
  steps: StepItem[]
  artifacts: ArtifactItem[]
  definitionSummary?: string
  scenarioType?: 'hot_tracking' | 'clinical_effectiveness' | 'statistics_analysis'
  hotTracking?: HotTrackingData
  clinicalEffectiveness?: ClinicalEffectivenessData
  statisticsAnalysis?: StatisticsAnalysisData
  scenarioSummary?: Record<string, unknown>
  remoteBacked?: boolean
  detailLoaded?: boolean
}

type RemoteGuideStepSeed = Partial<Omit<ClinicalGuideStep, 'index' | 'state' | 'options' | 'keywords' | 'pendingItems'>> & {
  id?: string
  options?: ClinicalGuideOption[]
  keywords?: string[]
  pendingItems?: string[]
}

const taskTemplates: TaskTemplate[] = [
  {
    id: 'statistics-analysis',
    agent: '科研统计分析智能体',
    name: '生成统计推荐、图表与科研交付物',
    summary: '识别真实世界数据适合的统计分析，联动图表、中文论文稿和答辩PPT',
    taskKinds: ['一次性', '周期性']
  },
  {
    id: 'statistics-refresh',
    agent: '科研统计分析智能体',
    name: '科研统计交付刷新',
    summary: '按固定模板刷新图表、汇报稿与导出材料，适合月度科研汇报',
    taskKinds: ['周期性']
  },
  {
    id: 'clinical-effectiveness',
    agent: '临床有效性分析',
    name: '生成疗效与安全性统计结果',
    summary: '完成有效/无效分组、疗效终点、安全性和亚组分析',
    taskKinds: ['一次性', '周期性']
  },
  {
    id: 'hot-track',
    agent: '中医科研热点智能体',
    name: '中医科研热点追踪',
    summary: '围绕病种、干预和方法学追踪科研升温方向，输出简报与选题线索',
    taskKinds: ['一次性', '周期性']
  },
  {
    id: 'weekly-report',
    agent: '中医科研热点智能体',
    name: '科研热点快报',
    summary: '按固定模板输出中医科研热点快报与变化摘要',
    taskKinds: ['周期性']
  }
]

const fallbackModelOptions = ['OpenClaw Planner', 'Qwen Max', 'DeepSeek Chat']
const clinicalStudyTypeOptions = ['真实世界回顾性临床有效性分析', '回顾性队列', '真实世界研究', '前瞻性队列']
const clinicalOutputSectionOptions = ['描述性分析', '临床有效性分析', '安全性分析', '偏倚与局限性分析', '临床价值判断', '结论与建议']
const tcmGoalTypeOptions = ['选题发现', '申报跟踪', '综述准备', '竞对观察']
const tcmSourceTypeOptions = ['论文', '基金', '政策', '指南/共识', '临床注册']
const tcmTimeWindowOptions = ['近 30 天', '近 90 天', '近 180 天', '近 1 年']
const hotTemplateOptions = ['科研热点摘要 + 证据表', '科研热点周报', '选题线索池 + 证据明细']
const themeModes = [
  { value: 'system', label: '随系统' },
  { value: 'dark', label: '深色' },
  { value: 'light', label: '浅色' }
] as const
const WORKSPACE_COMMON_AGENTS_KEY = 'nt-openclaw-workspace-common-agents'
const WORKSPACE_RIGHT_SIDEBAR_VISIBLE_KEY = 'nt-openclaw-workspace-right-sidebar-visible'
const WORKSPACE_WIDGET_TOKEN_SEED = 'nt_workspace_token'
const WORKSPACE_WIDGET_SOURCE_APP = 'agent-workspace'
const WORKSPACE_WIDGET_SESSION_BINDINGS_KEY = 'nt-openclaw-workspace-widget-bindings'
const WORKSPACE_WIDGET_AGENT_ID_MAP: Record<string, string> = {
  statistics_analysis: 'main',
  clinical_effectiveness: 'main'
}
const { state, setThemeMode } = usePrototypeStore()

const resolvedThemeMode = computed(() => {
  if (state.themeMode !== 'system') {
    return state.themeMode
  }
  if (typeof window === 'undefined') {
    return 'dark'
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
})

const pageMode = ref<PageMode>('workspace')
const rightSidebarVisible = ref(loadWorkspaceRightSidebarVisible())
const historyKeyword = ref('')
const selectedModel = ref(fallbackModelOptions[0])
const composerText = ref('')
const composerAttachments = ref<AttachmentItem[]>([])
const workspaceWidgetToken = ref('')
const workspaceWidgetResolvedUser = ref<WidgetUserProfile | null>(null)
const workspaceWidgetAuthStatus = ref<WidgetAuthStatus>({
  code: 'pending',
  label: '待校验',
  tone: 'warning'
})
const workspaceWidgetAuthorizedAgents = ref<WidgetAgentOption[]>([])
const workspaceWidgetModelOptionsByAgent = ref<Record<string, WidgetModelOption[]>>({})
const workspaceWidgetDefaultAgentId = ref('')
const workspaceWidgetContextReady = ref(false)
const workspaceWidgetContextError = ref('')
const workspaceWidgetSendingRunId = ref('')
const workspaceWidgetAuthLifecycleStatus = ref<WorkspaceLifecycleStatus>('idle')
const workspaceWidgetAuthLifecycleMessage = ref('等待识别平台用户')
const workspaceWidgetSessionLifecycleStatus = ref<WorkspaceLifecycleStatus>('idle')
const workspaceWidgetSessionLifecycleMessage = ref('等待加载会话服务')
const workspaceWidgetConnectionLifecycleStatus = ref<WorkspaceConnectionLifecycleStatus>('idle')
const workspaceWidgetConnectionLifecycleMessage = ref('等待建立实时连接')
const workspaceWidgetConnectionLifecycleUpdatedAt = ref('')
const workspaceWidgetSessionBindings = ref<Record<string, WorkspaceWidgetSessionBinding>>(loadWorkspaceWidgetSessionBindings())
const currentRunId = ref('')
const workspaceAgents = ref<WorkspaceAgentItem[]>([])
const workspaceBootstrapped = ref(false)
const workspaceLoadError = ref('')
const workspaceBusy = ref(false)
const activeArtifactId = ref('')
const artifactDraft = ref('')
const taskDialogVisible = ref(false)
const previewDialogVisible = ref(false)
const workspaceConfigDialogVisible = ref(false)
const launchAgentDialogVisible = ref(false)
const dialogTemplate = ref<TaskTemplate | null>(null)
const previewArtifactId = ref('')
const fileInputRef = ref<HTMLInputElement | null>(null)
const imageInputRef = ref<HTMLInputElement | null>(null)
const centerStageRef = ref<HTMLDivElement | null>(null)
const dialogFileInputRef = ref<HTMLInputElement | null>(null)
const dialogFiles = ref<AttachmentItem[]>([])
const commonAgentIds = ref<string[]>(loadWorkspaceCommonAgentIds())

const dialogForm = ref({
  title: '',
  description: '',
  outputRequirements: '',
  taskKind: 'one_off' as TaskKind,
  schedule: '每天 09:00',
  enabled: true,
  tcmGoalType: tcmGoalTypeOptions[0],
  tcmDiseaseTags: '失眠',
  tcmInterventionTags: '针刺',
  tcmMethodTags: '真实世界研究',
  tcmTimeWindow: tcmTimeWindowOptions[1],
  tcmSourceTypes: ['论文', '基金', '政策'],
  tcmFocusQuestionsText: '近 90 天最明显升温的研究主题是什么\n哪些方向适合转化成院内课题或青年基金切口\n近期是否出现新的方法学趋势',
  clinicalDiseaseName: '特应性皮炎',
  clinicalStudyType: clinicalStudyTypeOptions[0],
  clinicalDatasetName: '特应性皮炎临床观察数据.csv',
  clinicalDataWindow: '2023-01 至 2026-03',
  clinicalExposureRule: '按纳入条件筛选研究样本',
  clinicalDiagnosisInclusion: '诊断符合特应性皮炎\n具备基线与终点评估记录',
  clinicalDiagnosisExclusion: '关键终点指标缺失\n不满足研究周期要求',
  clinicalBaselineRule: '用户输入的基线访视时间点',
  clinicalEndpointRule: '用户输入的研究终点访视时间点',
  clinicalPrimaryEndpoint: '有效/无效人数比例',
  clinicalSecondaryEndpoints: 'EASI评分，体表面积，瘙痒视觉模拟评分，皮肤病生活质量指数，IgE，嗜酸性粒细胞百分比，中医证候评分变化',
  clinicalSafetyMetrics: '血常规，肝功能，肾功能',
  clinicalSubgroups: '年龄段，性别，用药时长',
  clinicalMissingStrategy: '主分析采用严格完整病例；次要终点采用成对可用样本',
  clinicalOutputSections: ['描述性分析', '临床有效性分析', '安全性分析', '偏倚与局限性分析', '临床价值判断', '结论与建议'],
  clinicalPendingItemsText: '请上传 csv 数据源\n请填写研究基线与终点\n请确认疗效/安全性指标与清洗方案',
  hotExcludeKeywords: '招聘，抽奖',
  hotTemplate: hotTemplateOptions[0]
})

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

function loadWorkspaceWidgetSessionBindings(): Record<string, WorkspaceWidgetSessionBinding> {
  if (typeof window === 'undefined') {
    return {}
  }
  try {
    const raw = window.localStorage.getItem(WORKSPACE_WIDGET_SESSION_BINDINGS_KEY)
    if (!raw) {
      return {}
    }
    const parsed = JSON.parse(raw) as Record<string, WorkspaceWidgetSessionBinding>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function loadWorkspaceCommonAgentIds() {
  const defaultIds = ['科研统计分析智能体', '临床有效性分析', '中医科研热点智能体']
  if (typeof window === 'undefined') {
    return defaultIds
  }
  try {
    const raw = window.localStorage.getItem(WORKSPACE_COMMON_AGENTS_KEY)
    if (!raw) {
      return defaultIds
    }
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) {
      return defaultIds
    }
    const nextIds = parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    return nextIds.length ? nextIds : defaultIds
  } catch {
    return defaultIds
  }
}

function loadWorkspaceRightSidebarVisible() {
  if (typeof window === 'undefined') {
    return false
  }
  const raw = window.localStorage.getItem(WORKSPACE_RIGHT_SIDEBAR_VISIBLE_KEY)
  if (raw === null) {
    return false
  }
  return raw === '1'
}

function persistWorkspaceWidgetSessionBindings() {
  if (typeof window === 'undefined') {
    return
  }
  window.localStorage.setItem(
    WORKSPACE_WIDGET_SESSION_BINDINGS_KEY,
    JSON.stringify(workspaceWidgetSessionBindings.value)
  )
}

async function resolveWorkspacePlatformUser() {
  const normalizedEmail = state.currentUser.email.trim().toLowerCase()
  const normalizedName = state.currentUser.name.trim().toLowerCase()

  try {
    const payload = await fetchPlatformUsers()
    const matched =
      payload.items.find((item) => item.email.trim().toLowerCase() === normalizedEmail) ??
      payload.items.find((item) => item.name.trim().toLowerCase() === normalizedName) ??
      payload.items[0]

    if (matched) {
      return {
        id: matched.id,
        name: matched.name,
        email: matched.email
      } satisfies WidgetUserProfile
    }
  } catch {
    // fall through to local fallback
  }

  if (normalizedEmail === 'admin@ningtang.health') {
    return {
      id: 'user-1',
      name: '系统管理员',
      email: 'admin@ningtang.health'
    } satisfies WidgetUserProfile
  }

  return {
    id: 'user-2',
    name: state.currentUser.name || '产品演示账号',
    email: state.currentUser.email || 'demo@ningtang.health'
  } satisfies WidgetUserProfile
}

watch(
  commonAgentIds,
  (value) => {
    if (typeof window === 'undefined') {
      return
    }
    window.localStorage.setItem(WORKSPACE_COMMON_AGENTS_KEY, JSON.stringify(value))
  },
  { deep: true }
)

watch(rightSidebarVisible, (value) => {
  if (typeof window === 'undefined') {
    return
  }
  window.localStorage.setItem(WORKSPACE_RIGHT_SIDEBAR_VISIBLE_KEY, value ? '1' : '0')
})

function nowLabel() {
  return new Date().toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function nowTime() {
  return new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function markWorkspaceStatusTime() {
  return nowTime()
}

function setWorkspaceSessionLifecycle(status: WorkspaceLifecycleStatus, message: string) {
  workspaceWidgetSessionLifecycleStatus.value = status
  workspaceWidgetSessionLifecycleMessage.value = message
}

function setWorkspaceConnectionLifecycle(status: WorkspaceConnectionLifecycleStatus, message: string) {
  workspaceWidgetConnectionLifecycleStatus.value = status
  workspaceWidgetConnectionLifecycleMessage.value = message
  workspaceWidgetConnectionLifecycleUpdatedAt.value = markWorkspaceStatusTime()
}

function resetWorkspaceConnectionLifecycle() {
  workspaceWidgetConnectionLifecycleStatus.value = 'idle'
  workspaceWidgetConnectionLifecycleMessage.value = '等待建立实时连接'
  workspaceWidgetConnectionLifecycleUpdatedAt.value = ''
}

function formatFileSize(size: number) {
  if (size >= 1024 * 1024) {
    return `${(size / 1024 / 1024).toFixed(1)} MB`
  }
  if (size >= 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`
  }
  return `${size} B`
}

function formatDateTimeLabel(value?: string | null) {
  if (!value) {
    return ''
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function formatMessageTimeLabel(value?: string | null) {
  if (!value) {
    return nowTime()
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function toTemplateTaskKinds(taskKinds: string[]) {
  return taskKinds.map((item) => {
    if (item === 'one_off') {
      return '一次性'
    }
    if (item === 'recurring') {
      return '周期性'
    }
    return item
  })
}

function normalizeArtifactType(type?: string | null): ArtifactType {
  if (type === 'word' || type === 'excel' || type === 'ppt' || type === 'pdf' || type === 'text' || type === 'file') {
    return type
  }
  return 'file'
}

function getScenarioSummaryNumber(summary: Record<string, unknown> | undefined, key: string) {
  if (!summary) {
    return null
  }
  const value = summary[key]
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function getRemoteGuideStepSeeds(summary: Record<string, unknown> | undefined) {
  if (!summary) {
    return []
  }
  const value = summary.guideSteps
  if (!Array.isArray(value)) {
    return []
  }
  return value.filter((item): item is RemoteGuideStepSeed => Boolean(item) && typeof item === 'object')
}

function buildClinicalGuideDefinitions(): ClinicalGuideStepDefinition[] {
  return [
    {
      id: 'clinical-guide-upload-csv',
      title: '上传 CSV 数据源',
      compact: 'CSV数据源',
      summary: '上传原始 csv 与字段说明',
      prompt: '请上传临床观察 csv 数据源；如果另有字段字典、变量说明或编码表，也可以一起上传。我会先识别患者ID、访视时间、EASI、体表面积、瘙痒视觉模拟评分、皮肤病生活质量指数、IgE、嗜酸性粒细胞百分比和中医证候评分等字段。',
      allowUpload: true,
      options: [
        { label: '数据源：原始随访CSV', payload: '输入数据源：上传原始随访 csv。' },
        { label: '附字段字典', payload: '补充资料：同时上传字段字典/变量说明。' },
        { label: '先做字段识别', payload: '请先完成字段识别，并列出需要我确认的字段映射。' }
      ],
      keywords: ['患者ID列', '访视时间列', 'EASI列', '检验指标列'],
      pendingItems: ['请上传 csv 数据源', '请确认是否附带字段说明', '请标记患者ID与访视时间列']
    },
    {
      id: 'clinical-guide-inclusion',
      title: '数据处理与纳入条件',
      compact: '纳入条件',
      summary: '确认纳入条件与分析对象',
      prompt: '请补充纳入条件。我会按你的规则筛选分析对象，例如诊断范围、年龄范围、治疗阶段、是否需要完整基线与终点记录。',
      allowUpload: false,
      options: [
        { label: '仅纳入特应性皮炎', payload: '纳入条件：仅纳入特应性皮炎患者。' },
        { label: '要求完整随访', payload: '纳入条件：仅保留同时具备基线和终点评估的病例。' },
        { label: '排除关键缺失', payload: '排除规则：剔除关键终点指标缺失病例。' }
      ],
      keywords: ['诊断条件', '年龄条件', '治疗阶段', '排除规则'],
      pendingItems: ['请明确纳入条件', '请说明是否要求完整基线与终点记录', '请补充需要排除的病例规则']
    },
    {
      id: 'clinical-guide-window',
      title: '研究周期与时间点',
      compact: '终点/基线',
      summary: '填写研究基线与终点窗口',
      prompt: '请填写研究基线与研究终点。可以直接写基线定义、终点定义或访视窗口，例如“基线=首次评估”“终点=治疗4周后最近一次评估”。',
      allowUpload: false,
      options: [
        { label: '基线：首次评估', payload: '研究周期：基线=首次评估。' },
        { label: '终点：4周', payload: '研究周期：终点=治疗4周后评估。' },
        { label: '终点：8周', payload: '研究周期：终点=治疗8周后评估。' }
      ],
      keywords: ['基线定义', '终点定义', '访视窗口', '时间单位'],
      pendingItems: ['请填写研究基线', '请填写研究终点', '请说明访视窗口口径']
    },
    {
      id: 'clinical-guide-grouping',
      title: '患者分组规则',
      compact: '患者分组',
      summary: '确认有效组与无效组口径',
      prompt: '患者分组默认按“终点 EASI 较基线 EASI 下降 >= 50%”定义有效组，其余为无效组。若你需要补充例外规则，也可以直接写在输入框。',
      allowUpload: false,
      options: [
        { label: '按 EASI50 分组', payload: '患者分组：按 EASI50 口径分组。' },
        { label: '有效组 >=50%', payload: '有效组：终点 EASI 较基线下降 >= 50%。' },
        { label: '无效组=其他', payload: '无效组：其他病例。' }
      ],
      keywords: ['分组口径', 'EASI50', '有效组', '无效组'],
      pendingItems: ['请确认有效组定义', '请确认无效组定义', '如有特殊分组例外请补充说明']
    },
    {
      id: 'clinical-guide-efficacy',
      title: '疗效终点',
      compact: '疗效终点',
      summary: '选择主要与次要疗效指标',
      prompt: '请确认主要疗效终点和次要疗效终点。主要终点默认关注有效/无效人数比例；次要终点可从 EASI评分、体表面积、瘙痒视觉模拟评分、皮肤病生活质量指数、IgE、嗜酸性粒细胞百分比、中医证候评分变化中选择。',
      allowUpload: false,
      options: [
        { label: '主要：有效/无效比例', payload: '主要疗效终点：有效/无效人数比例。' },
        { label: '次要：EASI+体表面积', payload: '次要疗效终点：EASI评分、体表面积。' },
        { label: '次要：VAS+DLQI', payload: '次要疗效终点：瘙痒视觉模拟评分、皮肤病生活质量指数。' },
        { label: '次要：IgE+嗜酸细胞%', payload: '次要疗效终点：IgE、嗜酸性粒细胞百分比。' }
      ],
      keywords: ['EASI评分', '体表面积', '瘙痒VAS', 'DLQI', 'IgE', '嗜酸性粒细胞%', '中医证候评分变化'],
      pendingItems: ['请确认主要疗效终点', '请勾选次要疗效终点', '请说明是否纳入中医证候评分变化']
    },
    {
      id: 'clinical-guide-safety',
      title: '安全性指标',
      compact: '安全指标',
      summary: '确认安全性评价指标',
      prompt: '请确认安全性评价指标。默认支持血常规、肝功能、肾功能，也可以补充异常判定阈值或重点观察项目。',
      allowUpload: false,
      options: [
        { label: '血常规', payload: '安全性评价指标：血常规。' },
        { label: '肝功能', payload: '安全性评价指标：肝功能。' },
        { label: '肾功能', payload: '安全性评价指标：肾功能。' }
      ],
      keywords: ['异常阈值', '血常规', '肝功能', '肾功能'],
      pendingItems: ['请确认安全性评价指标', '请说明是否有异常判定阈值', '请补充重点观察的安全性项目']
    },
    {
      id: 'clinical-guide-subgroup',
      title: '亚组分析',
      compact: '亚组分析',
      summary: '选择年龄、性别与用药时长',
      prompt: '请配置亚组分析维度。年龄段支持 0<年龄<=18、18<年龄<=70、年龄>70；性别支持男/女；用药时长支持4周或8周。',
      allowUpload: false,
      options: [
        { label: '年龄段', payload: '亚组分析：年龄段=0<年龄<=18、18<年龄<=70、年龄>70。' },
        { label: '性别', payload: '亚组分析：性别=男、女。' },
        { label: '用药时长', payload: '亚组分析：用药时长=4周、8周。' }
      ],
      keywords: ['年龄段', '性别', '用药时长', '4周', '8周'],
      pendingItems: ['请勾选年龄段亚组', '请勾选性别亚组', '请勾选用药时长亚组']
    },
    {
      id: 'clinical-guide-cleaning',
      title: '数据清洗方案',
      compact: '清洗方案',
      summary: '补充缺失值与清洗策略',
      prompt: '请说明缺失值处理和数据清洗方案，例如剔除、插补、保留成对样本、异常值截断或人工复核规则。',
      allowUpload: false,
      options: [
        { label: '缺失值：剔除', payload: '数据清洗：剔除关键终点缺失病例。' },
        { label: '缺失值：成对样本', payload: '数据清洗：次要终点保留成对可用样本。' },
        { label: '异常值：人工复核', payload: '数据清洗：异常值进入人工复核。' }
      ],
      keywords: ['缺失值处理', '异常值规则', '重复记录', '单位统一'],
      pendingItems: ['请填写缺失值处理方案', '请说明异常值处理规则', '请说明是否需要去重与单位统一']
    },
    {
      id: 'clinical-guide-output-content',
      title: '图表与输出内容',
      compact: '图表/输出',
      summary: '勾选图表与输出章节',
      prompt: '请勾选需要输出的图表和内容章节。我建议保留有效/无效人数柱状图、比例饼图，以及 EASI评分、体表面积、瘙痒视觉模拟评分、皮肤病生活质量指数、IgE、嗜酸性粒细胞百分比、中医证候评分的分组柱状图；输出内容可选择描述性分析、临床有效性分析、安全性分析、偏倚与局限性分析、临床价值判断、结论与建议。',
      allowUpload: false,
      options: [
        { label: '图表：人数柱状图', payload: '推荐图表：有效/无效人数柱状图。' },
        { label: '图表：比例饼图', payload: '推荐图表：有效/无效比例饼图。' },
        { label: '章节：临床有效性分析', payload: '输出内容：临床有效性分析。' },
        { label: '章节：安全性分析', payload: '输出内容：安全性分析。' }
      ],
      keywords: ['描述性分析', '偏倚与局限性', '临床价值判断', '结论与建议', '人数柱状图', '比例饼图'],
      pendingItems: ['请勾选推荐图表', '请勾选输出内容章节', '请确认是否需要偏倚与局限性分析']
    },
    {
      id: 'clinical-guide-template',
      title: '输出格式与模板',
      compact: '模板格式',
      summary: '上传模板或确认默认格式',
      prompt: '最后一步，请上传输出模板文件。如果你有固定 Word、Excel 或 PPT 模板，我会按模板结构生成最终成果物；没有也可以直接回复“用默认模板”。',
      allowUpload: true,
      options: [
        { label: '默认模板', payload: '输出格式：使用默认模板。' },
        { label: 'Word 模板', payload: '输出格式：按 Word 模板生成。' },
        { label: 'Excel 模板', payload: '输出格式：按 Excel 模板生成。' },
        { label: 'PPT 模板', payload: '输出格式：按 PPT 模板生成。' }
      ],
      keywords: ['报告模板', '结果表模板', '图表包模板', '默认模板'],
      pendingItems: ['请上传模板文件或确认默认模板', '请说明希望生成的交付格式', '模板确认后即可启动分析']
    }
  ]
}

function buildClinicalGuidePendingItems(turn: number) {
  const definitions = buildClinicalGuideDefinitions()
  if (!definitions.length) {
    return []
  }
  const index = Math.min(Math.max(turn, 0), definitions.length - 1)
  return definitions[index]?.pendingItems.slice() ?? []
}

function buildClinicalGuideStepsForTurn(turn: number): ClinicalGuideStep[] {
  const definitions = buildClinicalGuideDefinitions()
  const activeIndex = Math.min(turn, Math.max(definitions.length - 1, 0))
  return definitions.map((step, index) => ({
    ...step,
    index,
    state: index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'pending'
  }))
}

function getClinicalGuideStepForTurn(turn: number) {
  const steps = buildClinicalGuideStepsForTurn(turn)
  return steps.find((step) => step.state === 'active') ?? null
}

function buildClinicalGuideMessage(turn: number, time = nowTime()): MessageItem | null {
  const step = getClinicalGuideStepForTurn(turn)
  if (!step) {
    return null
  }
  return {
    id: uid('guide'),
    role: 'assistant',
    content: step.prompt,
    time,
    attachments: [],
    guideStep: step
  }
}

function buildStatisticsGuideDefinitions(): StatisticsGuideStepDefinition[] {
  return [
    {
      id: 'statistics-guide-upload-data',
      title: '上传数据与字段说明',
      compact: '数据源',
      summary: '先接收原始数据和字段说明',
      prompt: '先上传数据文件。若有字段字典、变量说明或编码表，也可以一起上传；我会先完成字段识别和主题归类。',
      allowUpload: true,
      options: [
        { label: '上传数据', payload: '数据源：上传原始 Excel/CSV 数据。' },
        { label: '附字段字典', payload: '补充资料：同时上传字段字典/变量说明。' },
        { label: '先识别字段', payload: '请先完成字段识别，并列出需要我确认的变量映射。' }
      ],
      keywords: ['原始数据文件', '字段字典', '变量说明', '编码表'],
      pendingItems: ['请上传原始数据或字段字典', '请确认是否有变量说明', '请说明是否已有固定模板']
    },
    {
      id: 'statistics-guide-research-goal',
      title: '研究方向与核心问题',
      compact: '研究方向',
      summary: '基于上传数据，确认这次优先回答哪类科研问题',
      prompt: '我会先基于你上传的数据做一轮基本情况分析，然后请你确认本次更想聚焦哪类研究方向，例如“基础特征画像”“分组差异比较”“影响因素探索”或“论文成稿与汇报交付”。',
      allowUpload: false,
      options: [
        { label: '基础特征画像', payload: '研究方向：先做基础特征画像与描述性统计。' },
        { label: '分组差异比较', payload: '研究方向：重点做分组差异比较。' },
        { label: '影响因素探索', payload: '研究方向：重点探索影响因素与关键关联。' },
        { label: '论文成稿导向', payload: '研究方向：以论文成稿与汇报交付为主。' }
      ],
      keywords: ['研究方向', '主要结局', '分组口径', '论文/汇报用途'],
      pendingItems: ['请确认研究方向', '请说明主要结局或重点问题', '请确认更偏论文还是汇报输出']
    },
    {
      id: 'statistics-guide-variable-scope',
      title: '变量范围与分析主题',
      compact: '变量范围',
      summary: '确认这次要覆盖哪些变量模块',
      prompt: '请确认本次分析范围。默认推荐覆盖人口学、年龄、共病/证候、检查部位、化验异常和药物结构；如有分期、随访或疗效字段，也可以补充。',
      allowUpload: false,
      options: [
        { label: '人口学+年龄', payload: '变量范围：人口学、年龄分层。' },
        { label: '共病+证候', payload: '变量范围：共病/证候频次。' },
        { label: '化验+用药', payload: '变量范围：化验异常、药物结构。' }
      ],
      keywords: ['人口学', '共病/证候', '检查部位', '化验异常', '药物结构'],
      pendingItems: ['请确认分析变量范围', '请说明是否包含疗效/随访字段', '请确认优先分析的主题模块']
    },
    {
      id: 'statistics-guide-method-boundary',
      title: '统计边界与方法预期',
      compact: '统计边界',
      summary: '确认本轮做描述性还是推断性分析',
      prompt: '请确认本轮统计边界。若当前没有分组、分期或随访字段，我会优先采用描述性统计、Top-N 频数分析和异常率分析，并明确暂不建议的方法。',
      allowUpload: false,
      options: [
        { label: '优先描述性统计', payload: '统计边界：本轮优先做描述性统计和结构化图表。' },
        { label: '暂不做回归', payload: '统计边界：暂不开展回归/因果推断。' },
        { label: '列出限制项', payload: '请在结果中明确列出当前不建议直接开展的统计分析。' }
      ],
      keywords: ['描述性统计', '推断性分析', '回归模型', '限制条件'],
      pendingItems: ['请确认本轮统计边界', '请说明是否需要列出不建议方法', '请说明后续是否计划补充分组/随访字段']
    },
    {
      id: 'statistics-guide-chart-style',
      title: '图表组合与视觉风格',
      compact: '图表风格',
      summary: '确认图表组合和视觉风格',
      prompt: '请确认图表风格。当前默认采用 SCI 附图风，并使用“环形图、分层柱状图、棒棒糖图、排名点图、堆叠条形图/热力图、Treemap、桑基图”这套组合。',
      allowUpload: false,
      options: [
        { label: '采用 SCI 附图风', payload: '图表风格：采用 SCI 论文附图风。' },
        { label: '保留桑基图', payload: '图表组合：总流程页保留桑基图。' },
        { label: '适配汇报稿', payload: '图表用途：优先适配科研汇报稿与答辩页。' }
      ],
      keywords: ['SCI 附图风', '桑基图', 'Treemap', '科研汇报稿'],
      pendingItems: ['请确认图表组合', '请确认是否采用 SCI 附图风', '请说明图表优先面向论文还是汇报']
    },
    {
      id: 'statistics-guide-delivery',
      title: '交付清单与表达口径',
      compact: '交付清单',
      summary: '确认最终要输出哪些材料',
      prompt: '请确认最终交付清单。默认可输出“统计推荐与图表说明、中文期刊稿、科研汇报稿、中文论文答辩版PPT”；如果只要其中一部分，直接说明即可。',
      allowUpload: false,
      options: [
        { label: '中文期刊稿', payload: '交付清单：生成中文期刊稿。' },
        { label: '科研汇报稿', payload: '交付清单：生成科研汇报稿 Word。' },
        { label: '答辩版 PPT', payload: '交付清单：生成中文论文答辩版 PPT。' }
      ],
      keywords: ['中文期刊稿', '科研汇报稿', '答辩PPT', '图表说明'],
      pendingItems: ['请确认最终交付清单', '请说明更偏投稿还是答辩汇报', '请确认是否需要 Word 与 PPT 同步输出']
    },
    {
      id: 'statistics-guide-template',
      title: '模板与导出方式',
      compact: '导出模板',
      summary: '上传模板或确认使用默认模板',
      prompt: '最后一步，请确认导出模板。若有固定 Word/PPT 模板可直接上传；若没有，回复“使用默认科研模板”即可，我会按当前科研汇报风格生成。',
      allowUpload: true,
      options: [
        { label: '默认科研模板', payload: '模板：使用默认科研汇报模板。' },
        { label: '上传 Word 模板', payload: '模板：我会上传 Word 模板。' },
        { label: '上传 PPT 模板', payload: '模板：我会上传 PPT 模板。' }
      ],
      keywords: ['Word 模板', 'PPT 模板', '默认科研模板', '导出方式'],
      pendingItems: ['请上传模板文件或确认默认模板', '请确认导出格式', '模板确认后即可启动正式生成']
    }
  ]
}

function buildStatisticsGuidePendingItems(turn: number) {
  const definitions = buildStatisticsGuideDefinitions()
  if (!definitions.length) {
    return []
  }
  const index = Math.min(Math.max(turn, 0), definitions.length - 1)
  return definitions[index]?.pendingItems.slice() ?? []
}

function buildStatisticsGuideStepsForTurn(turn: number): StatisticsGuideStep[] {
  const definitions = buildStatisticsGuideDefinitions()
  const activeIndex = Math.min(turn, Math.max(definitions.length - 1, 0))
  return definitions.map((step, index) => ({
    ...step,
    index,
    state: index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'pending'
  }))
}

function getStatisticsGuideStepForTurn(turn: number) {
  const steps = buildStatisticsGuideStepsForTurn(turn)
  return steps.find((step) => step.state === 'active') ?? null
}

function decorateStatisticsGuideStep(
  step: StatisticsGuideStep,
  statisticsAnalysis?: StatisticsAnalysisData | null
) {
  if (!statisticsAnalysis || step.id !== 'statistics-guide-research-goal') {
    return step
  }

  const datasetName = statisticsAnalysis.datasetName || '已上传数据'
  const diseaseName = statisticsAnalysis.diseaseName === '待确认病种' ? '当前数据对应病种' : statisticsAnalysis.diseaseName
  return {
    ...step,
    title: '研究方向与核心问题',
    summary: `已收到 ${datasetName}，先完成一轮数据基本情况分析，再确认这次优先回答哪类研究问题。`,
    prompt: [
      `已收到数据文件《${datasetName}》。`,
      '',
      '我先做一轮数据基本情况分析：',
      `- 当前数据已进入科研统计工作流，可先按 ${diseaseName} 方向组织分析`,
      '- 第一轮建议先看数据结构、变量主题、是否存在分组/结局字段',
      '- 如果你还有字段字典、分组规则或主要结局定义，也可以继续补充',
      '',
      '第二个问题：这次更想聚焦哪个研究方向？'
    ].join('\n'),
    options: [
      { label: '基础特征画像', payload: '研究方向：先做基础特征画像与描述性统计。' },
      { label: '分组差异比较', payload: '研究方向：重点做分组差异比较。' },
      { label: '影响因素探索', payload: '研究方向：重点探索影响因素与关键关联。' },
      { label: '论文成稿导向', payload: '研究方向：以论文成稿与汇报交付为主。' }
    ],
    keywords: ['研究方向', '主要结局', '分组口径', '论文/汇报用途'],
    pendingItems: ['请确认研究方向', '请说明主要结局或重点问题', '请确认更偏论文还是汇报输出']
  } satisfies StatisticsGuideStep
}

function buildStatisticsGuideMessage(
  turn: number,
  statisticsAnalysis?: StatisticsAnalysisData | null,
  time = nowTime()
): MessageItem | null {
  const step = getStatisticsGuideStepForTurn(turn)
  if (!step) {
    return null
  }
  const displayStep = decorateStatisticsGuideStep(step, statisticsAnalysis)
  return {
    id: uid('statistics-guide'),
    role: 'assistant',
    content: displayStep.prompt,
    time,
    attachments: [],
    guideStep: displayStep
  }
}

function mergeGuideStepDefinitions(
  localDefinitions: ClinicalGuideStepDefinition[],
  remoteSeeds: RemoteGuideStepSeed[],
  completedTurn: number
): ClinicalGuideStep[] {
  const localById = new Map(localDefinitions.map((item) => [item.id, item]))
  const baseDefinitions = remoteSeeds.length
    ? remoteSeeds.map((seed, index) => {
        const fallback = (seed.id ? localById.get(seed.id) : undefined) ?? localDefinitions[index]
        return {
          id: seed.id || fallback?.id || `remote-guide-${index + 1}`,
          title: seed.title || fallback?.title || `步骤 ${index + 1}`,
          compact: seed.compact || fallback?.compact || `步骤${index + 1}`,
          summary: seed.summary || fallback?.summary || '',
          prompt: seed.prompt || fallback?.prompt || '',
          allowUpload: typeof seed.allowUpload === 'boolean' ? seed.allowUpload : fallback?.allowUpload || false,
          options: Array.isArray(seed.options) && seed.options.length ? seed.options : fallback?.options || [],
          keywords: Array.isArray(seed.keywords) && seed.keywords.length ? seed.keywords : fallback?.keywords || [],
          pendingItems:
            Array.isArray(seed.pendingItems) && seed.pendingItems.length ? seed.pendingItems : fallback?.pendingItems || []
        } satisfies ClinicalGuideStepDefinition
      })
    : localDefinitions

  const activeIndex = Math.min(completedTurn, Math.max(baseDefinitions.length - 1, 0))
  return baseDefinitions.map((step, index) => ({
    ...step,
    index,
    state: index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'pending'
  }))
}

function isHotTrackingTemplate(templateId: string) {
  return templateId === 'hot-track' || templateId === 'weekly-report'
}

function isStatisticsTemplate(templateId: string) {
  return templateId === 'statistics-analysis' || templateId === 'statistics-refresh'
}

function isClinicalTemplate(templateId: string) {
  return templateId === 'clinical-import' || templateId === 'clinical-cohort' || templateId === 'clinical-effectiveness' || templateId === 'clinical-report'
}

function parseTagInput(input: string) {
  return input
    .split(/[，,、/\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function parseLineInput(input: string) {
  return input
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
}

function buildDefinitionSummary(data: HotTrackingData) {
  return `${data.goalLabel} / ${data.timeRange} / ${data.scopeChips.slice(0, 2).join('/')}`
}

function buildClinicalDefinitionSummary(data: ClinicalEffectivenessData) {
  return `${data.diseaseName} / ${data.studyType} / ${data.primaryEndpoint}`
}

function buildStatisticsDefinitionSummary(data: StatisticsAnalysisData) {
  return `${data.diseaseName} / ${data.datasetName} / ${data.studyGoal}`
}

function rebuildClinicalEffectiveness(
  data: ClinicalEffectivenessData,
  status: RunStatus,
  pendingItems: string[] = data.pendingItems
) {
  return buildClinicalEffectivenessData({
    title: data.diseaseName,
    templateId: 'clinical-effectiveness',
    taskKind: 'one_off',
    status,
    diseaseName: data.diseaseName,
    datasetName: data.datasetName,
    studyType: data.studyType,
    dataWindow: data.dataWindow,
    exposureRule: data.exposureRule,
    diagnosisInclusion: data.inclusionRules,
    diagnosisExclusion: data.exclusionRules,
    baselineRule: data.baselineRule,
    endpointRule: data.endpointRule,
    primaryEndpoint: data.primaryEndpoint,
    secondaryEndpoints: data.outcomeMeasures,
    safetyMeasures: data.safetyMeasures,
    subgroupDimensions: data.subgroupDimensions,
    outputSections: data.outputSections,
    pendingItems,
    missingStrategy: data.missingStrategy
  })
}

function buildStatisticsAnalysisData(input: {
  title: string
  templateId: string
  taskKind: TaskKind
  status: RunStatus
  projectName: string
  datasetName: string
  diseaseName: string
  studyGoal: string
  primaryQuestion: string
  pendingItems: string[]
}): StatisticsAnalysisData {
  const waiting = input.status === 'waiting_input'
  const completed = input.status === 'success'
  const recurring = input.taskKind === 'recurring'
  const datasetName = input.datasetName || '待上传科研数据.xlsx'
  const diseaseName = input.diseaseName || '待确认病种'
  const pendingItems = waiting
    ? (input.pendingItems.length
      ? input.pendingItems
      : ['请上传原始数据或字段字典', '请确认研究目标与主要问题', '请确认希望导出的论文/汇报风格'])
    : input.pendingItems
  const dataScope = completed || recurring
    ? '8106 例肺癌相关记录，覆盖人口学、年龄分层、共病/证候、检查部位、实验室异常和用药结构。'
    : '待接收研究数据，建议至少包含患者基本信息、诊断/证候、检查、化验和用药字段。'
  const recommendedMethods = completed || recurring
    ? ['描述性统计', '构成比分析', 'Top-N 频数分析', '异常率分析', '结构化探索']
    : ['描述性统计', '字段识别', '变量类型判定', '图表映射建议']
  const recommendedCharts = [
    '性别环形图',
    '年龄分层柱状图',
    '共病/证候棒棒糖图',
    '检查部位排名点图',
    '化验异常堆叠条形图',
    '化验异常热力图',
    '药物 Treemap',
    '总流程桑基图'
  ]

  return {
    projectName: input.projectName || '科研统计分析任务',
    datasetName,
    diseaseName,
    studyGoal: input.studyGoal || '判断当前数据适合的统计分析与科研交付',
    primaryQuestion: input.primaryQuestion || '当前数据适合做什么统计分析，并如何生成图文/PPT交付物',
    currentStage: waiting ? '任务定义' : completed ? '成果导出完成' : '统计推荐与图表生成',
    dataScope,
    recommendedMethods,
    recommendedCharts,
    notRecommendedYet: completed || recurring
      ? ['生存分析', '多因素回归', '因果推断']
      : ['推断性检验', '因果推断', '生存分析'],
    pendingItems,
    deliverables: waiting
      ? ['统计分析建议书', '图表方案清单', '导出风格确认单']
      : ['统计推荐与图表说明', '中文论文稿', '科研汇报稿', '答辩PPT'],
    deliveryLabel: recurring ? '月度图表刷新 + 汇报稿更新' : waiting ? '待确认后生成论文/汇报/答辩材料' : '图表包 + 中文论文稿 + 科研汇报稿 + 答辩PPT',
    summary: waiting
      ? `已进入科研统计分析任务定义，当前等待补充数据源、研究目标和导出风格。系统会在确认后继续完成统计推荐、SCI 附图风图表和论文/PPT 交付。`
      : `已围绕 ${diseaseName} 数据完成结构化统计推荐，当前以描述性统计、频数分析和 SCI 附图风图表为主，适合直接生成论文稿与科研汇报材料。`,
    deltaSummary: waiting
      ? `待确认项：${pendingItems.join('；')}。`
      : `当前已沉淀 4 张核心复合图（Figure 1-4），并对应生成中文论文稿、科研汇报稿和答辩版 PPT。`,
    metrics: [
      { id: uid('statistics-metric'), label: '原始记录', value: completed || recurring ? '8106' : '待上传', tone: 'blue' },
      { id: uid('statistics-metric'), label: '分析主题', value: completed || recurring ? '5 类' : '待识别', tone: 'violet' },
      { id: uid('statistics-metric'), label: '核心图版', value: completed || recurring ? '4 张' : '待生成', tone: 'green' },
      { id: uid('statistics-metric'), label: '目标交付', value: waiting ? '待确认' : '5 份', tone: 'orange' }
    ],
    chartCards: [
      {
        id: uid('statistics-chart'),
        title: 'Figure 1 临床人口学图谱',
        chartType: '环形图 + 分层柱状图',
        summary: '用性别环形图和年龄分层柱状图展示样本人口学结构，适合作为研究对象总览。',
        scientificRationale: '先用环形图交代性别构成，再用分层柱状图展示年龄层分布，符合 SCI 结果部分从总体到分层的阅读节奏。',
        figureLabel: 'Figure1_clinicodemographic_profile.png',
        styleLabel: 'SCI 附图风'
      },
      {
        id: uid('statistics-chart'),
        title: 'Figure 2 共病与检查格局',
        chartType: '棒棒糖图 + 排名点图',
        summary: '把共病/证候频次和检查部位 Top-N 分开编码，突出临床高频结构。',
        scientificRationale: '棒棒糖图更适合表达离散频次差异，排名点图能减少长标签干扰，更接近论文附图的轻量排版。',
        figureLabel: 'Figure2_comorbidity_exam_patterns.png',
        styleLabel: 'SCI 附图风'
      },
      {
        id: uid('statistics-chart'),
        title: 'Figure 3 化验异常景观',
        chartType: '堆叠条形图 + 热力图',
        summary: '同时表达异常等级构成和指标异常密度，适合汇报化验谱系分布。',
        scientificRationale: '堆叠条形图适合讲清异常构成，热力图适合展示多指标的总体景观，两者组合更符合科研汇报稿表达。',
        figureLabel: 'Figure3_lab_abnormality_landscape.png',
        styleLabel: 'SCI 附图风'
      },
      {
        id: uid('statistics-chart'),
        title: 'Figure 4 用药与诊疗流程框架',
        chartType: 'Treemap + 桑基图',
        summary: '把药物结构和总体流程组织成一张综合图版，适合作为全流程总结页。',
        scientificRationale: 'Treemap 用于表达药物构成占比，桑基图负责承接总流程逻辑，适合作为汇报尾页或论文补充图。',
        figureLabel: 'Figure4_medication_framework.png',
        styleLabel: 'SCI 附图风'
      }
    ]
  }
}

function rebuildStatisticsAnalysis(
  data: StatisticsAnalysisData,
  status: RunStatus,
  pendingItems: string[] = data.pendingItems
) {
  return buildStatisticsAnalysisData({
    title: data.projectName,
    templateId: 'statistics-analysis',
    taskKind: 'one_off',
    status,
    projectName: data.projectName,
    datasetName: data.datasetName,
    diseaseName: data.diseaseName,
    studyGoal: data.studyGoal,
    primaryQuestion: data.primaryQuestion,
    pendingItems
  })
}

function inferStatisticsDiseaseName(text: string, fallback: string) {
  const matched = text.match(/肺癌|乳腺癌|胃癌|肝癌|结直肠癌|前列腺癌|卵巢癌|宫颈癌|银屑病|特应性皮炎|糖尿病|高血压|哮喘|COPD/i)
  return matched?.[0] ?? fallback
}

function buildHotTrackingData(input: {
  title: string
  templateId: string
  taskKind: TaskKind
  status: RunStatus
  goalLabel: string
  diseaseTags: string[]
  interventionTags: string[]
  methodTags: string[]
  timeRange: string
  sourceTypes: string[]
  focusQuestions: string[]
  excludeKeywords: string[]
  templateLabel: string
}): HotTrackingData {
  const diseaseTags = input.diseaseTags.length ? input.diseaseTags : ['中医科研']
  const interventionTags = input.interventionTags.length ? input.interventionTags : ['中医干预']
  const methodTags = input.methodTags.length ? input.methodTags : ['临床研究']
  const topic = `${diseaseTags[0]} / ${interventionTags[0]}`
  const sourceTypes = input.sourceTypes.length ? input.sourceTypes : tcmSourceTypeOptions.slice(0, 3)
  const scopeChips = diseaseTags.concat(interventionTags, methodTags)
  const sourceLabels = sourceTypes
  const excludeKeywords = input.excludeKeywords.length ? input.excludeKeywords : ['抽奖']
  const completed = input.status === 'success'
  const recurring = input.taskKind === 'recurring'

  const signalCount = completed ? 42 : recurring ? 28 : 19
  const topicCount = completed ? 11 : recurring ? 8 : 5
  const newCount = completed ? 4 : recurring ? 3 : 2
  const risingCount = completed ? 3 : recurring ? 2 : 1
  const focusQuestions = input.focusQuestions.length
    ? input.focusQuestions
    : ['当前任务未设置重点问题，建议补充后再运行']

  const signals: HotTrackingSignal[] =
    input.status === 'waiting_input'
      ? [
          {
            id: uid('signal'),
            typeLabel: '范围待确认',
            title: `${topic} 已识别到多个相近主题，需要确认是否纳入基金与政策信号`,
            summary: '当前可以继续生成检索式，但如果不确认来源边界，后续选题价值判断会偏散。',
            source: '任务解析',
            publishedAt: '刚刚',
            tags: scopeChips.slice(0, 3),
            valueLabel: '待确认',
            valueTone: 'muted',
            researchUse: '确认范围后，系统会自动把热点卡片映射到证据表与选题线索池。'
          }
        ]
      : [
          {
            id: uid('signal'),
            typeLabel: sourceTypes[0] ?? '论文',
            title: `${interventionTags[0]} 干预 ${diseaseTags[0]} 的 ${methodTags[0]} 开始增多`,
            summary: '近期研究不再只停留在小样本验证，开始出现更贴近真实临床场景的设计。',
            source: sourceTypes[0] ?? '论文库',
            publishedAt: input.timeRange,
            tags: scopeChips.slice(0, 3),
            valueLabel: '高价值',
            valueTone: 'warm',
            researchUse: '适合作为“研究设计升级”方向的切入点，可转成青年项目或综述中的趋势章节。'
          },
          {
            id: uid('signal'),
            typeLabel: sourceTypes[1] ?? sourceTypes[0] ?? '基金',
            title: `${diseaseTags[0]} 相关信号更强调机制与临床协同`,
            summary: '热点不只停留在干预本身，更强调评价体系和疗效证据可解释性。',
            source: sourceTypes[1] ?? '基金/政策',
            publishedAt: '近 180 天',
            tags: [diseaseTags[0], input.goalLabel],
            valueLabel: '高价值',
            valueTone: 'warm',
            researchUse: '适合作为申报方向判断或综述背景中的“外部环境信号”。'
          },
          {
            id: uid('signal'),
            typeLabel: sourceTypes[2] ?? sourceTypes[0] ?? '临床注册',
            title: `${diseaseTags[0]} 方向出现多中心与真实世界研究结合的苗头`,
            summary: '研究从单点验证转向临床真实世界联合设计，提示数据组织能力会成为下一阶段门槛。',
            source: sourceTypes[2] ?? '临床注册',
            publishedAt: '近 60 天',
            tags: [diseaseTags[0], '真实世界研究'],
            valueLabel: '中价值',
            valueTone: 'sage',
            researchUse: '可作为布局数据库、病例随访或标准化结局体系的前置信号。'
          }
        ]

  return {
    topic,
    goalLabel: input.goalLabel,
    timeRange: input.timeRange || tcmTimeWindowOptions[1],
    diseaseTags,
    interventionTags,
    methodTags,
    sourceTypes,
    scopeChips,
    sourceLabels,
    focusQuestions,
    excludeKeywords,
    templateLabel: input.templateLabel || hotTemplateOptions[0],
    deliveryLabel: recurring ? '科研快报 + 证据表 + 变化对比' : '热点简报 + 证据表 + 选题线索池',
    summary: recurring
      ? `已按固定配置巡检“${topic}”，正在对比上一轮中医科研信号并整理变化摘要。`
      : `正在围绕“${topic}”汇总中医科研信号，当前重点覆盖 ${sourceTypes.join(' / ')}。`,
    deltaSummary: recurring
      ? `较上一轮新增 ${newCount} 个热点，${risingCount} 个主题升温，已按模板“${input.templateLabel}”整理。`
      : `当前已识别 ${topicCount} 个候选主题，优先回答 ${focusQuestions.slice(0, 2).join('；')}。`,
    metrics: [
      { id: uid('metric'), label: '信号来源', value: `${sourceTypes.length}`, tone: 'blue' },
      { id: uid('metric'), label: '候选信号', value: `${signalCount}`, tone: 'green' },
      { id: uid('metric'), label: '主题簇', value: `${topicCount}`, tone: 'violet' },
      { id: uid('metric'), label: recurring ? '新增变化' : '高价值信号', value: `${recurring ? newCount : risingCount}`, tone: 'orange' }
    ],
    topics: [
      {
        id: uid('topic'),
        title: `${interventionTags[0]} 干预 ${diseaseTags[0]} 的研究设计升级`,
        summary: `近期 ${methodTags[0]} 与临床场景结合更紧，适合沉淀成下一步课题或综述章节。`,
        trendLabel: recurring ? '新增' : '升温',
        trendTone: recurring ? 'new' : 'up',
        heat: completed ? '高' : '中高',
        channels: sourceTypes.slice(0, 2)
      },
      {
        id: uid('topic'),
        title: `${diseaseTags[0]} 评价指标与结局标准`,
        summary: '热点不再只关注干预方式本身，而是开始集中讨论量化指标、终点和证据解释。',
        trendLabel: '稳定',
        trendTone: 'steady',
        heat: completed ? '中高' : '中',
        channels: sourceTypes.slice(1, 3)
      },
      {
        id: uid('topic'),
        title: `${diseaseTags[0]} 机构布局与方法学空白`,
        summary: '部分方向已有头部团队加速布局，但仍存在可切入的设计空白与证据缺口。',
        trendLabel: '回落',
        trendTone: 'down',
        heat: '中',
        channels: sourceTypes.slice(0, 1).concat(sourceTypes.slice(-1))
      }
    ],
    signals,
    sources: [
      {
        id: uid('source'),
        channel: sourceTypes[0],
        title: `${interventionTags[0]} 干预 ${diseaseTags[0]} 的研究设计热度上升`,
        heat: completed ? '3.4w' : '1.8w',
        publishedAt: recurring ? '今天 08:40' : '今天 09:10'
      },
      {
        id: uid('source'),
        channel: sourceTypes[1] ?? sourceTypes[0],
        title: `${diseaseTags[0]} 评价指标与结局标准出现频次提升`,
        heat: completed ? '2.8w' : '1.3w',
        publishedAt: recurring ? '今天 08:25' : '今天 08:55'
      },
      {
        id: uid('source'),
        channel: sourceTypes[2] ?? sourceTypes[0],
        title: `${diseaseTags[0]} 机构布局与方法学差异开始显现`,
        heat: completed ? '1.2w' : '0.7w',
        publishedAt: recurring ? '今天 07:50' : '今天 08:20'
      }
    ]
  }
}

function buildClinicalEffectivenessData(input: {
  title: string
  templateId: string
  taskKind: TaskKind
  status: RunStatus
  diseaseName: string
  datasetName: string
  studyType: string
  dataWindow: string
  exposureRule: string
  diagnosisInclusion: string[]
  diagnosisExclusion: string[]
  baselineRule: string
  endpointRule: string
  primaryEndpoint: string
  secondaryEndpoints: string[]
  safetyMeasures: string[]
  subgroupDimensions: string[]
  outputSections: string[]
  pendingItems: string[]
  missingStrategy: string
}): ClinicalEffectivenessData {
  const completed = input.status === 'success'
  const waiting = input.status === 'waiting_input'
  const recurring = input.taskKind === 'recurring'
  const diseaseName = input.diseaseName || '特应性皮炎'
  const datasetName = input.datasetName || '待上传临床观察数据.csv'
  const studyType = input.studyType || clinicalStudyTypeOptions[0]
  const primaryEndpoint = input.primaryEndpoint || '有效/无效人数比例'
  const secondaryEndpoints = input.secondaryEndpoints.length ? input.secondaryEndpoints : ['EASI评分', '体表面积', '瘙痒视觉模拟评分']
  const safetyMeasures = input.safetyMeasures.length ? input.safetyMeasures : ['血常规', '肝功能', '肾功能']
  const subgroupDimensions = input.subgroupDimensions.length ? input.subgroupDimensions : ['年龄段', '性别', '用药时长']
  const outputSections = input.outputSections.length ? input.outputSections : clinicalOutputSectionOptions.slice(0, 4)
  const pendingItems = waiting
    ? (input.pendingItems.length
      ? input.pendingItems
      : buildClinicalGuidePendingItems(0))
    : (input.pendingItems.length ? input.pendingItems.slice(0, 2) : ['已完成主要确认项，仅保留报告措辞复核'])

  const screened = completed ? 246 : recurring ? 238 : waiting ? 214 : 226
  const included = completed ? 132 : recurring ? 124 : waiting ? 118 : 126
  const analysisSet = completed ? 86 : recurring ? 79 : waiting ? 64 : 72
  const responseRate = completed ? '61.6%' : recurring ? '58.9%' : waiting ? '待确认' : '54.2%'

  const focusCards: ClinicalFocusCard[] = waiting
    ? [
        {
          id: uid('clinical-focus'),
          title: 'CSV 字段识别待确认',
          summary: '需要确认患者ID、访视时间、EASI、体表面积、VAS、DLQI、IgE 与安全性指标列。',
          tags: ['csv字段识别', 'waiting_input', datasetName],
          valueLabel: '待确认',
          valueTone: 'muted',
          researchUse: '字段确认后，系统会继续完成基线/终点匹配、有效分组与指标统计。'
        },
        {
          id: uid('clinical-focus'),
          title: '研究周期与分组规则待定',
          summary: '需要补充基线、终点以及 EASI50 有效/无效分组规则，才能锁定主分析集。',
          tags: ['研究周期', 'EASI50', '患者分组'],
          valueLabel: '关键',
          valueTone: 'sage',
          researchUse: '确认研究周期与分组规则后，可稳定输出有效率和各项终点结果表。'
        },
        {
          id: uid('clinical-focus'),
          title: '输出图表与模板待确认',
          summary: '图表清单、输出章节和模板格式尚未锁定，当前仍在等待最终交付要求。',
          tags: ['图表包', '输出章节', '模板格式'],
          valueLabel: '待补充',
          valueTone: 'warm',
          researchUse: '确认后可直接生成 Word/Excel/PPT 成果物，并按模板排版输出。'
        }
      ]
    : [
        {
          id: uid('clinical-focus'),
          title: '主分析集已锁定',
          summary: `从 ${screened} 条原始记录中纳入 ${included} 条合格记录，最终主分析集为 ${analysisSet} 例。`,
          tags: ['纳入筛选', `主分析集 ${analysisSet} 例`, datasetName],
          valueLabel: '已完成',
          valueTone: 'sage',
          researchUse: '适合直接输出纳入流程、清洗说明和分析集定义。'
        },
        {
          id: uid('clinical-focus'),
          title: '疗效终点结果',
          summary: `${diseaseName} 主分析集中 ${primaryEndpoint} 为 ${responseRate}，EASI评分与瘙痒评分在有效组改善更明显。`,
          tags: ['主要终点', 'EASI评分', '有效组'],
          valueLabel: '高价值',
          valueTone: 'warm',
          researchUse: '可直接转为报告中的“临床有效性分析”主段落，并挂接主结果表与柱状图。'
        },
        {
          id: uid('clinical-focus'),
          title: '安全性与亚组摘要',
          summary: `安全性指标以 ${safetyMeasures.join('、')} 为主，儿童组和 8 周用药组呈现更高应答倾向。`,
          tags: subgroupDimensions.slice(0, 3),
          valueLabel: '可汇报',
          valueTone: 'sage',
          researchUse: '适合作为亚组分析表、分组柱状图和临床价值判断的核心结论来源。'
        }
      ]

  return {
    diseaseName,
    datasetName,
    studyType,
    dataWindow: input.dataWindow || '2023-01 至 2026-03',
    primaryEndpoint,
    exposureRule: input.exposureRule || '按纳入条件筛选研究样本',
    baselineRule: input.baselineRule || '用户输入的基线访视时间点',
    endpointRule: input.endpointRule || '用户输入的研究终点访视时间点',
    inclusionRules: input.diagnosisInclusion.length ? input.diagnosisInclusion : ['诊断符合特应性皮炎', '具备基线与终点评估记录'],
    exclusionRules: input.diagnosisExclusion.length ? input.diagnosisExclusion : ['关键终点指标缺失', '不满足研究周期要求'],
    outcomeMeasures: secondaryEndpoints,
    safetyMeasures,
    subgroupDimensions,
    outputSections,
    pendingItems,
    missingStrategy: input.missingStrategy || '主分析采用严格完整病例；次要终点采用成对可用样本',
    deliveryLabel: recurring ? '月度更新包 + 队列流转图 + 报告刷新' : '队列流转图 + 结果表 + 临床有效性分析报告',
    summary: waiting
      ? `正在定义 ${diseaseName} 临床有效性分析任务，当前等待补充 csv 数据源、研究周期、疗效/安全性指标和输出要求。`
      : `已围绕 ${diseaseName} 完成纳入筛选、有效/无效分组和主结果汇总，当前可继续输出图表包与临床有效性分析报告。`,
    deltaSummary: waiting
      ? `当前数据源：${datasetName}；纳入样本暂估 ${included} 条，主分析集暂为 ${analysisSet} 例；缺失值策略为“${input.missingStrategy || '待确认'}”。`
      : `当前主分析集 ${analysisSet} 例，${primaryEndpoint} 为 ${responseRate}；输出章节覆盖 ${outputSections.slice(0, 3).join('、')}。`,
    metrics: [
      { id: uid('clinical-metric'), label: '原始记录', value: `${screened}`, tone: 'blue' },
      { id: uid('clinical-metric'), label: '纳入样本', value: `${included}`, tone: 'violet' },
      { id: uid('clinical-metric'), label: '主分析集', value: `${analysisSet}`, tone: 'green' },
      { id: uid('clinical-metric'), label: primaryEndpoint, value: responseRate, tone: 'orange' }
    ],
    focusCards
  }
}

function makeMessages(
  templateId: string,
  status: RunStatus,
  hotTracking?: HotTrackingData,
  clinicalEffectiveness?: ClinicalEffectivenessData,
  statisticsAnalysis?: StatisticsAnalysisData
): MessageItem[] {
  if (templateId === 'paper-compare') {
    return [
      {
        id: uid('msg'),
        role: 'system',
        content: '已创建任务实例，当前步骤为“收集论文资料”。',
        time: nowTime(),
        attachments: []
      },
      {
        id: uid('msg'),
        role: 'assistant',
        content: '请上传需要对比的论文文件、摘要或链接，我会继续完成方法与结论对比。',
        time: nowTime(),
        attachments: []
      }
    ]
  }

  if (statisticsAnalysis) {
    if (status === 'waiting_input') {
      const firstGuide = buildStatisticsGuideMessage(0)
      return firstGuide ? [firstGuide] : []
    }

    return [
      {
        id: uid('msg'),
        role: 'system',
        content: `已进入科研统计分析流程，当前数据集为“${statisticsAnalysis.datasetName}”。`,
        time: nowTime(),
        attachments: []
      },
      {
        id: uid('msg'),
        role: 'assistant',
        content: `我会先整理 ${statisticsAnalysis.recommendedMethods.join('、')} 的可行路径，再输出 ${statisticsAnalysis.deliveryLabel}。你也可以继续补充研究问题、图表偏好或投稿/汇报风格。`,
        time: nowTime(),
        attachments: []
      }
    ]
  }

  if (clinicalEffectiveness) {
    if (status === 'waiting_input') {
      const firstGuide = buildClinicalGuideMessage(0)
      return firstGuide ? [firstGuide] : []
    }
    return []
  }

  if (hotTracking) {
    return [
      {
        id: uid('msg'),
        role: 'system',
        content: `已创建任务实例，当前关注“${hotTracking.topic}”，正在汇总 ${hotTracking.sourceTypes.join('、')} 的中医科研信号。`,
        time: nowTime(),
        attachments: []
      },
      {
        id: uid('msg'),
        role: 'assistant',
        content: `我会先完成来源规划、候选信号收集和主题聚类，再输出 ${hotTracking.templateLabel}。你可以继续补充排除词、关注病种、方法学要求或重点问题。`,
        time: nowTime(),
        attachments: []
      }
    ]
  }

  return [
    {
      id: uid('msg'),
      role: 'system',
      content: '已创建任务实例，当前进入主流程执行。',
      time: nowTime(),
      attachments: []
    },
    {
      id: uid('msg'),
      role: 'assistant',
      content: '任务已启动。执行过程中你可以继续补充要求、上传资料或追加说明。',
      time: nowTime(),
      attachments: []
    }
  ]
}

function makeSteps(
  templateId: string,
  status: RunStatus,
  hotTracking?: HotTrackingData,
  clinicalEffectiveness?: ClinicalEffectivenessData,
  statisticsAnalysis?: StatisticsAnalysisData
): StepItem[] {
  if (templateId === 'paper-compare') {
    return [
      { id: uid('step'), title: '解析任务', detail: '识别对比维度和输出格式', status: 'success' },
      { id: uid('step'), title: '读取资料', detail: status === 'waiting_input' ? '等待上传补充文件' : '已收到补充资料', status: status === 'waiting_input' ? 'waiting_input' : 'success' },
      { id: uid('step'), title: '提取关键信息', detail: '提取样本量、方法、结论', status: status === 'success' ? 'success' : status === 'running' ? 'running' : 'pending' },
      { id: uid('step'), title: '生成草稿', detail: '生成对比报告和结构化表格', status: status === 'success' ? 'success' : 'pending' },
      { id: uid('step'), title: '输出成果物', detail: '输出 Word 和 Excel', status: status === 'success' ? 'success' : 'pending' }
    ]
  }

  if (clinicalEffectiveness) {
    const statuses: StepStatus[] =
      status === 'success'
        ? ['success', 'success', 'success', 'success', 'success', 'success', 'success', 'success', 'success', 'success']
        : status === 'waiting_input'
          ? ['success', 'success', 'success', 'waiting_input', 'pending', 'pending', 'pending', 'pending', 'pending', 'pending']
          : ['success', 'success', 'success', 'success', 'running', 'pending', 'pending', 'pending', 'pending', 'pending']

    return [
      {
        id: uid('step'),
        title: '读取 CSV 与字段识别',
        detail: statuses[0] === 'success' ? '已识别患者ID、访视时间、疗效指标和安全性字段。' : '正在读取 csv 并识别字段结构。',
        status: statuses[0],
        metrics: [{ label: '数据集', value: clinicalEffectiveness.datasetName }, { label: '病种', value: clinicalEffectiveness.diseaseName }]
      },
      {
        id: uid('step'),
        title: '纳入条件筛选',
        detail: statuses[1] === 'success' ? '已按纳入条件完成分析对象筛选。' : '正在根据纳入条件筛选病例。',
        status: statuses[1],
        metrics: [{ label: '纳入条件', value: clinicalEffectiveness.inclusionRules[0] || '-' }, { label: '主终点', value: clinicalEffectiveness.primaryEndpoint }]
      },
      {
        id: uid('step'),
        title: '研究周期设定',
        detail: statuses[2] === 'success' ? '已锁定研究基线、终点和访视窗口。' : '正在应用研究周期与访视窗口。',
        status: statuses[2],
        metrics: [{ label: '基线', value: clinicalEffectiveness.baselineRule }, { label: '终点', value: clinicalEffectiveness.endpointRule }]
      },
      {
        id: uid('step'),
        title: '基线与终点识别',
        detail: statuses[3] === 'waiting_input' ? '等待确认基线/终点定义与窗口口径。' : statuses[3] === 'success' ? '已完成基线与终点窗口匹配。' : '正在匹配基线与终点窗口。',
        status: statuses[3],
        metrics: [{ label: '基线', value: clinicalEffectiveness.baselineRule }, { label: '终点', value: clinicalEffectiveness.endpointRule }]
      },
      {
        id: uid('step'),
        title: '有效/无效分组',
        detail: statuses[4] === 'running' ? '正在根据 EASI50 规则计算有效/无效分组。' : statuses[4] === 'success' ? '已完成有效组与无效组划分。' : '等待开始患者分组。',
        status: statuses[4],
        metrics: [{ label: '分组规则', value: '终点 EASI 较基线下降 >= 50%' }, { label: '主要终点', value: clinicalEffectiveness.primaryEndpoint }]
      },
      {
        id: uid('step'),
        title: '疗效终点统计',
        detail: statuses[5] === 'success' ? '已完成主要与次要疗效终点统计。' : '等待整理疗效终点结果。',
        status: statuses[5],
        metrics: [{ label: '次要终点', value: `${clinicalEffectiveness.outcomeMeasures.length}` }, { label: '缺失值', value: clinicalEffectiveness.missingStrategy }]
      },
      {
        id: uid('step'),
        title: '安全性统计',
        detail: statuses[6] === 'success' ? '已完成血常规、肝功能与肾功能统计。' : '等待执行安全性统计。',
        status: statuses[6],
        metrics: [{ label: '安全性', value: `${clinicalEffectiveness.safetyMeasures.length}` }]
      },
      {
        id: uid('step'),
        title: '亚组分析',
        detail: statuses[7] === 'success' ? '已输出年龄、性别和用药时长亚组结果。' : '等待执行亚组分析。',
        status: statuses[7],
        metrics: [{ label: '亚组维度', value: `${clinicalEffectiveness.subgroupDimensions.length}` }]
      },
      {
        id: uid('step'),
        title: '图表与章节生成',
        detail: statuses[8] === 'success' ? '已生成柱状图、比例图和报告章节草稿。' : '等待生成图表包与章节内容。',
        status: statuses[8],
        metrics: [{ label: '章节', value: `${clinicalEffectiveness.outputSections.length}` }]
      },
      {
        id: uid('step'),
        title: '模板导出与归档',
        detail: statuses[9] === 'success' ? '已按模板导出结果表、图表包和最终报告。' : '等待导出成果物与归档。',
        status: statuses[9],
        metrics: [{ label: '交付', value: status === 'success' ? '8 份' : clinicalEffectiveness.deliveryLabel }]
      }
    ]
  }

  if (statisticsAnalysis) {
    if (status === 'waiting_input') {
      return [
        {
          id: uid('step'),
          title: '接收数据与字段说明',
          detail: '等待上传原始数据文件、字段字典或变量说明。',
          status: 'waiting_input',
          metrics: [{ label: '数据集', value: statisticsAnalysis.datasetName }, { label: '病种', value: statisticsAnalysis.diseaseName }]
        },
        {
          id: uid('step'),
          title: '明确研究目标',
          detail: '等待确认研究问题、主要结局与导出目标。',
          status: 'pending',
          metrics: [{ label: '目标', value: statisticsAnalysis.studyGoal }]
        },
        {
          id: uid('step'),
          title: '推荐统计方法',
          detail: '确认后输出可做/暂不建议的统计路径。',
          status: 'pending',
          metrics: [{ label: '方法候选', value: `${statisticsAnalysis.recommendedMethods.length}` }]
        },
        {
          id: uid('step'),
          title: '生成 SCI 图表方案',
          detail: '自动映射图表组合与附图说明。',
          status: 'pending',
          metrics: [{ label: '图表组合', value: '4 张核心图版' }]
        },
        {
          id: uid('step'),
          title: '导出论文与汇报材料',
          detail: '输出中文论文稿、科研汇报稿与答辩 PPT。',
          status: 'pending',
          metrics: [{ label: '交付', value: statisticsAnalysis.deliveryLabel }]
        }
      ]
    }

    if (status === 'running') {
      return [
        {
          id: uid('step'),
          title: '数据识别与纳入摘要',
          detail: '已完成样本识别与字段类型整理。',
          status: 'success',
          metrics: [{ label: '原始记录', value: statisticsAnalysis.metrics[0]?.value || '-' }, { label: '数据集', value: statisticsAnalysis.datasetName }]
        },
        {
          id: uid('step'),
          title: '统计方法推荐',
          detail: '已形成可做与暂不推荐的方法清单。',
          status: 'success',
          metrics: [{ label: '推荐方法', value: `${statisticsAnalysis.recommendedMethods.length}` }, { label: '待补充', value: `${statisticsAnalysis.pendingItems.length}` }]
        },
        {
          id: uid('step'),
          title: 'SCI 图表设计',
          detail: '正在生成 Figure 1-4 的图版结构与图注草稿。',
          status: 'running',
          metrics: [{ label: '核心图版', value: `${statisticsAnalysis.chartCards.length}` }, { label: '风格', value: 'SCI 附图风' }]
        },
        {
          id: uid('step'),
          title: '论文与汇报稿组织',
          detail: '等待图表完成后拼接中文论文稿和汇报页。',
          status: 'pending',
          metrics: [{ label: '目标交付', value: `${statisticsAnalysis.deliverables.length}` }]
        },
        {
          id: uid('step'),
          title: '导出成果物',
          detail: '等待导出 Word 与 PPT 成果物。',
          status: 'pending',
          metrics: [{ label: '当前阶段', value: statisticsAnalysis.currentStage }]
        }
      ]
    }

    return [
      {
        id: uid('step'),
        title: '数据识别与纳入摘要',
        detail: '已完成肺癌全样本数据识别与样本摘要。',
        status: 'success',
        metrics: [{ label: '原始记录', value: statisticsAnalysis.metrics[0]?.value || '-' }, { label: '分析主题', value: statisticsAnalysis.metrics[1]?.value || '-' }]
      },
      {
        id: uid('step'),
        title: '统计方法推荐',
        detail: '已输出当前适合开展的统计方法与限制条件。',
        status: 'success',
        metrics: [{ label: '推荐方法', value: `${statisticsAnalysis.recommendedMethods.length}` }, { label: '暂不建议', value: `${statisticsAnalysis.notRecommendedYet.length}` }]
      },
      {
        id: uid('step'),
        title: 'SCI 图表生成',
        detail: '已完成 Figure 1-4 复合图版与图注框架。',
        status: 'success',
        metrics: [{ label: '核心图版', value: `${statisticsAnalysis.chartCards.length}` }, { label: '推荐图表', value: `${statisticsAnalysis.recommendedCharts.length}` }]
      },
      {
        id: uid('step'),
        title: '论文与汇报稿生成',
        detail: '已生成中文论文稿、科研汇报稿和科研答辩文本。',
        status: 'success',
        metrics: [{ label: '交付类型', value: 'Word + PPT' }]
      },
      {
        id: uid('step'),
        title: '导出与归档',
        detail: '成果物已归档到真实分析目录，可继续编辑或下载。',
        status: 'success',
        metrics: [{ label: '已导出', value: `${statisticsAnalysis.deliverables.length + 1} 份` }]
      }
    ]
  }

  if (templateId === 'weekly-report') {
    return [
      { id: uid('step'), title: '加载固定配置', detail: '读取病种、干预、方法学和输出模板', status: 'success' },
      { id: uid('step'), title: '检索科研来源', detail: '巡检论文、基金、政策等固定来源', status: status === 'success' ? 'success' : 'running' },
      { id: uid('step'), title: '整理变化摘要', detail: '对比上一轮新增主题与升温信号', status: status === 'success' ? 'success' : 'pending' },
      { id: uid('step'), title: '输出快报', detail: '生成科研热点快报与证据表', status: status === 'success' ? 'success' : 'pending' }
    ]
  }

  if (templateId === 'hot-track' && hotTracking) {
    if (status === 'success') {
      return [
        { id: uid('step'), title: '解析任务范围', detail: '已锁定病种、干预、方法学和输出重点', status: 'success', metrics: [{ label: '主题', value: hotTracking.topic }, { label: '来源', value: `${hotTracking.sourceTypes.length}` }] },
        { id: uid('step'), title: '确认检索来源', detail: '已生成检索式、来源边界和时间窗口', status: 'success', metrics: [{ label: '目标', value: hotTracking.goalLabel }, { label: '时段', value: hotTracking.timeRange }] },
        { id: uid('step'), title: '收集科研信号', detail: '已收集候选研究信号和来源快照', status: 'success', metrics: [{ label: '信号', value: hotTracking.metrics[1]?.value || '-' }, { label: '来源', value: `${hotTracking.sources.length}` }] },
        { id: uid('step'), title: '聚类与去重', detail: '已完成主题聚类、方法学归并和异常点提取', status: 'success', metrics: [{ label: '主题', value: hotTracking.metrics[2]?.value || '-' }, { label: '升温', value: hotTracking.metrics[3]?.value || '-' }] },
        { id: uid('step'), title: '生成洞察摘要', detail: '已输出趋势判断、选题线索和建议动作', status: 'success', metrics: [{ label: '重点', value: hotTracking.focusQuestions.slice(0, 2).join('/') || '-' }] },
        { id: uid('step'), title: '输出成果物', detail: '已生成简报、证据表和执行日志', status: 'success', metrics: [{ label: '交付', value: '3 份' }] }
      ]
    }

    return [
      { id: uid('step'), title: '解析任务范围', detail: '已锁定病种、干预、方法学和输出重点', status: 'success', metrics: [{ label: '主题', value: hotTracking.topic }, { label: '来源', value: `${hotTracking.sourceTypes.length}` }] },
      { id: uid('step'), title: '确认检索来源', detail: '已生成检索式、来源边界和时间窗口', status: 'success', metrics: [{ label: '目标', value: hotTracking.goalLabel }, { label: '时段', value: hotTracking.timeRange }] },
      { id: uid('step'), title: '收集科研信号', detail: '正在汇总研究主题、证据强度与来源链接', status: 'running', metrics: [{ label: '信号', value: hotTracking.metrics[1]?.value || '-' }, { label: '来源', value: `${hotTracking.sources.length}` }] },
      { id: uid('step'), title: '聚类与去重', detail: '等待完成候选主题聚类与方法学归并', status: 'pending', metrics: [{ label: '目标', value: hotTracking.metrics[2]?.value || '-' }] },
      { id: uid('step'), title: '生成洞察摘要', detail: '等待提炼趋势结论与选题建议', status: 'pending', metrics: [{ label: '重点', value: hotTracking.focusQuestions.slice(0, 2).join('/') || '-' }] },
      { id: uid('step'), title: '输出成果物', detail: '等待生成简报、证据表和日志产物', status: 'pending', metrics: [{ label: '交付', value: '3 份' }] }
    ]
  }

  return [
    { id: uid('step'), title: '解析任务', detail: '分析用户输入范围与意图', status: 'success' },
    { id: uid('step'), title: '检索数据', detail: '检索素材并汇总线索', status: status === 'success' ? 'success' : 'running' },
    { id: uid('step'), title: '结构整理', detail: '抽取重点并按输出结构重组', status: status === 'success' ? 'success' : 'pending' },
    { id: uid('step'), title: '生成草稿', detail: '生成首版结果', status: status === 'success' ? 'success' : 'pending' },
    { id: uid('step'), title: '输出成果物', detail: '输出文件或结果摘要', status: status === 'success' ? 'success' : 'pending' }
  ]
}

function makeArtifacts(
  templateId: string,
  status: RunStatus,
  hotTracking?: HotTrackingData,
  clinicalEffectiveness?: ClinicalEffectivenessData,
  statisticsAnalysis?: StatisticsAnalysisData
): ArtifactItem[] {
  if (statisticsAnalysis) {
    const draftArtifacts: ArtifactItem[] = [
      {
        id: uid('artifact'),
        name: '字段识别与变量映射.xlsx',
        type: 'excel',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: `字段模块\t当前状态\t说明\n基础信息\t${status === 'waiting_input' ? '待确认' : '已识别'}\t性别、年龄、住院/门诊信息\n共病/证候\t${status === 'waiting_input' ? '待确认' : '已识别'}\t适合做频数分析\n检查与化验\t${status === 'waiting_input' ? '待确认' : '已识别'}\t适合做 Top-N 与异常率分析\n用药\t${status === 'waiting_input' ? '待确认' : '已识别'}\t适合做 Treemap 结构表达`
      },
      {
        id: uid('artifact'),
        name: '统计分析执行方案.docx',
        type: 'word',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: `一、研究目标\n${statisticsAnalysis.primaryQuestion}\n\n二、当前推荐\n${statisticsAnalysis.recommendedMethods.join('、')}\n\n三、待确认项\n${statisticsAnalysis.pendingItems.join('；') || '无'}`
      }
    ]

    if (status !== 'success') {
      return draftArtifacts
    }

    return draftArtifacts.concat([
      {
        id: uid('artifact'),
        name: '肺癌真实数据统计分析推荐与图表说明.docx',
        type: 'word',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: `一、当前推荐统计方法\n${statisticsAnalysis.recommendedMethods.join('\n')}\n\n二、图表建议\n${statisticsAnalysis.recommendedCharts.join('\n')}\n\n三、暂不建议\n${statisticsAnalysis.notRecommendedYet.join('\n')}`
      },
      {
        id: uid('artifact'),
        name: '肺癌全样本统计分析中文论文稿.docx',
        type: 'word',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: '一、摘要\n二、资料与方法\n三、结果\n四、讨论\n五、结论'
      },
      {
        id: uid('artifact'),
        name: '肺癌全样本统计分析科研汇报稿.docx',
        type: 'word',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: '一、研究背景\n二、数据来源\n三、统计方法推荐\n四、SCI 图表说明\n五、核心结论'
      },
      {
        id: uid('artifact'),
        name: '肺癌全样本统计分析科研汇报稿.pptx',
        type: 'ppt',
        editable: false,
        version: 1,
        updatedAt: nowLabel(),
        content: '科研汇报PPT：包含 4 张核心图和结论页。'
      },
      {
        id: uid('artifact'),
        name: '肺癌全样本统计分析中文论文答辩版.pptx',
        type: 'ppt',
        editable: false,
        version: 1,
        updatedAt: nowLabel(),
        content: '中文论文答辩版PPT：适合 5-8 分钟汇报。'
      }
    ])
  }

  if (clinicalEffectiveness) {
    const partialArtifacts: ArtifactItem[] = [
      {
        id: uid('artifact'),
        name: '队列筛选摘要.xlsx',
        type: 'excel',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: `步骤\t数量\t说明\n原始记录\t${clinicalEffectiveness.metrics[0]?.value || '-'}\tcsv 数据初筛\n纳入样本\t${clinicalEffectiveness.metrics[1]?.value || '-'}\t满足纳入条件\n主分析集\t${clinicalEffectiveness.metrics[2]?.value || '-'}\t满足基线/终点与清洗规则`
      },
      {
        id: uid('artifact'),
        name: '数据清洗与异常值日志.pdf',
        type: 'pdf',
        editable: false,
        version: 1,
        updatedAt: nowLabel(),
        content: `数据清洗日志\n\n1. 缺失值策略：${clinicalEffectiveness.missingStrategy}\n2. 待确认事项：${clinicalEffectiveness.pendingItems.join('；')}\n3. 安全性指标：${clinicalEffectiveness.safetyMeasures.join('、')}`
      }
    ]

    if (status !== 'success') {
      return partialArtifacts
    }

    return partialArtifacts.concat([
      {
        id: uid('artifact'),
        name: '主要疗效终点结果表.xlsx',
        type: 'excel',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: `终点\t结果\n${clinicalEffectiveness.primaryEndpoint}\t${clinicalEffectiveness.metrics[3]?.value || '-'}\n有效组\t53\n无效组\t33`
      },
      {
        id: uid('artifact'),
        name: '次要终点分析表.xlsx',
        type: 'excel',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: ['指标\t基线\t终点\t变化']
          .concat(clinicalEffectiveness.outcomeMeasures.map((item, index) => `${item}\t${index + 1}.0\t${(index + 0.6).toFixed(1)}\t改善`))
          .join('\n')
      },
      {
        id: uid('artifact'),
        name: '安全性与亚组结果表.xlsx',
        type: 'excel',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: `模块\t内容\n安全性\t${clinicalEffectiveness.safetyMeasures.join('、')}\n亚组\t${clinicalEffectiveness.subgroupDimensions.join('、')}`
      },
      {
        id: uid('artifact'),
        name: '图表包说明.docx',
        type: 'word',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: `图表建议\n\n1. 有效/无效人数柱状图\n2. 年龄段与性别分组柱状图\n3. 有效率比例图\n4. 次要终点柱状图`
      },
      {
        id: uid('artifact'),
        name: '临床有效性分析报告.docx',
        type: 'word',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: `一、描述性分析\n二、临床有效性分析\n三、安全性分析\n四、偏倚与局限性分析\n五、临床价值判断\n六、结论与建议`
      }
    ])
  }

  if (status !== 'success') {
    return []
  }

  if (templateId === 'paper-compare') {
    return [
      {
        id: uid('artifact'),
        name: '文献对比报告.docx',
        type: 'word',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: '一、研究目标对比\n二、方法设计对比\n三、样本差异对比\n四、结论归纳'
      },
      {
        id: uid('artifact'),
        name: '方法对比表.xlsx',
        type: 'excel',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: '字段\t论文A\t论文B\t论文C\n样本量\t120\t96\t210\n方法\t实验法\t问卷法\t混合方法'
      }
    ]
  }

  if (templateId === 'weekly-report') {
    return [
      {
        id: uid('artifact'),
        name: '科研热点快报.docx',
        type: 'word',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: hotTracking
          ? `一、本周主题：${hotTracking.topic}\n二、研究范围：${hotTracking.scopeChips.join('、')}\n三、新增变化：${hotTracking.deltaSummary}\n四、建议动作：优先跟进 ${hotTracking.focusQuestions.slice(0, 2).join('；')}。`
          : '本周核心趋势摘要、研究信号变化和建议动作。'
      }
    ]
  }

  if (templateId === 'hot-track') {
    return [
      {
        id: uid('artifact'),
        name: '热点摘要.docx',
        type: 'word',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: hotTracking
          ? `一、主题：${hotTracking.topic}\n二、信号来源：${hotTracking.sourceTypes.join('、')}\n三、趋势摘要：${hotTracking.summary}\n四、建议动作：围绕 ${hotTracking.focusQuestions.join('、')} 优先输出简报。`
          : '重点热点摘要与趋势判断。'
      },
      {
        id: uid('artifact'),
        name: '来源明细.xlsx',
        type: 'excel',
        editable: true,
        version: 1,
        updatedAt: nowLabel(),
        content: hotTracking
          ? ['渠道\t标题\t热度\t时间']
              .concat(hotTracking.sources.map((item) => `${item.channel}\t${item.title}\t${item.heat}\t${item.publishedAt}`))
              .join('\n')
          : '来源\t标题\t热度\n论文\t失眠针刺研究设计升级\t高'
      },
      {
        id: uid('artifact'),
        name: '执行日志.pdf',
        type: 'pdf',
        editable: false,
        version: 1,
        updatedAt: nowLabel(),
        content: hotTracking
          ? `任务：${hotTracking.topic}\n来源：${hotTracking.sourceTypes.join('、')}\n过滤：${hotTracking.excludeKeywords.join('、') || '无'}`
          : '执行日志预览内容。'
      }
    ]
  }

  return [
    {
      id: uid('artifact'),
      name: '灵感清单.docx',
      type: 'word',
      editable: true,
      version: 1,
      updatedAt: nowLabel(),
      content: '1. 创意方向一\n2. 创意方向二\n3. 选题延展建议'
    }
  ]
}

function mapWorkspaceMessage(message: WorkspaceMessageItem): MessageItem {
  return {
    id: message.id,
    role: message.role === 'assistant' || message.role === 'system' || message.role === 'user' ? message.role : 'assistant',
    content: message.content,
    time: formatMessageTimeLabel(message.createdAt),
    attachments: message.attachments.map((item) => ({
      id: item.id,
      kind: item.kind === 'image' ? 'image' : 'file',
      name: item.name,
      sizeLabel: formatFileSize(item.size),
      sourceLabel: '已上传',
      remoteAttachmentId: item.id
    }))
  }
}

function mapWidgetMessageToWorkspaceMessage(message: {
  id: string
  role: 'user' | 'assistant'
  content: string
  time: string
  uploads?: Array<{ id: string; name: string; kind: WidgetAttachmentKind }>
}): MessageItem {
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    time: message.time,
    attachments: (message.uploads ?? []).map((item) => ({
      id: item.id,
      kind: item.kind,
      name: item.name,
      sourceLabel: 'Hermes 会话'
    }))
  }
}

function mergeWorkspaceAndWidgetMessages(baseMessages: MessageItem[], widgetMessages: MessageItem[]) {
  const byId = new Map<string, MessageItem>()
  const ordered: MessageItem[] = []

  for (const message of baseMessages) {
    if (!message?.id || byId.has(message.id)) {
      continue
    }
    byId.set(message.id, message)
    ordered.push(message)
  }

  for (const message of widgetMessages) {
    if (!message?.id || byId.has(message.id)) {
      continue
    }
    byId.set(message.id, message)
    ordered.push(message)
  }

  return ordered
}

function resolveDefaultWorkspaceWidgetAgentId(run?: RunItem | null) {
  const authorizedAgents = workspaceWidgetAuthorizedAgents.value.filter((item) => item.enabled !== false)
  if (!authorizedAgents.length) {
    return WORKSPACE_WIDGET_AGENT_ID_MAP[run?.agentId ?? ''] || run?.agentId || workspaceWidgetDefaultAgentId.value || ''
  }

  const preferredId =
    WORKSPACE_WIDGET_AGENT_ID_MAP[run?.agentId ?? ''] ||
    run?.agentId ||
    workspaceWidgetDefaultAgentId.value ||
    authorizedAgents.find((item) => item.isDefault)?.id ||
    authorizedAgents[0]?.id ||
    ''

  return authorizedAgents.some((item) => item.id === preferredId)
    ? preferredId
    : workspaceWidgetDefaultAgentId.value && authorizedAgents.some((item) => item.id === workspaceWidgetDefaultAgentId.value)
      ? workspaceWidgetDefaultAgentId.value
      : authorizedAgents[0]?.id || preferredId
}

function mapWorkspaceStep(step: WorkspaceStepItem): StepItem {
  return {
    id: step.id,
    title: step.title,
    detail: step.waitingReason || step.detail,
    status: step.status,
    metrics: step.metrics?.length ? step.metrics.map((item) => ({ label: item.label, value: item.value })) : undefined
  }
}

function mapWorkspaceArtifactItem(
  artifact: WorkspaceRunDetailResponse['artifacts'][number] | WorkspaceArtifactDetailResponse
): ArtifactItem {
  return {
    id: artifact.id,
    name: artifact.name,
    type: normalizeArtifactType(artifact.type),
    editable: artifact.editable,
    version: artifact.version,
    updatedAt: formatDateTimeLabel(artifact.updatedAt),
    content: 'content' in artifact ? artifact.content : '',
    status: artifact.status,
    previewUrl: artifact.previewUrl ?? undefined,
    downloadUrl: workspaceArtifactDownloadUrl(artifact.id)
  }
}

function scenarioString(summary: Record<string, unknown> | undefined, key: string) {
  const value = summary?.[key]
  return typeof value === 'string' ? value.trim() : ''
}

function scenarioStringArray(summary: Record<string, unknown> | undefined, key: string) {
  const value = summary?.[key]
  if (!Array.isArray(value)) {
    return []
  }
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
}

function scenarioStatisticsMetrics(summary: Record<string, unknown> | undefined) {
  const value = summary?.metrics
  if (!Array.isArray(value)) {
    return []
  }
  return value
    .map((item, index) => {
      if (!item || typeof item !== 'object') {
        return null
      }
      const metric = item as Record<string, unknown>
      const label = typeof metric.label === 'string' ? metric.label.trim() : ''
      const metricValue = typeof metric.value === 'string' ? metric.value.trim() : ''
      if (!label || !metricValue) {
        return null
      }
      const tones: HotMetricTone[] = ['blue', 'violet', 'green', 'orange']
      return {
        id: uid(`statistics-metric-remote-${index}`),
        label,
        value: metricValue,
        tone: tones[index % tones.length]
      } satisfies StatisticsAnalysisMetric
    })
    .filter((item): item is StatisticsAnalysisMetric => Boolean(item))
}

function scenarioStatisticsChartCards(summary: Record<string, unknown> | undefined) {
  const value = summary?.chartCards
  if (!Array.isArray(value)) {
    return []
  }
  return value
    .map((item, index) => {
      if (!item || typeof item !== 'object') {
        return null
      }
      const card = item as Record<string, unknown>
      const title = typeof card.title === 'string' ? card.title.trim() : ''
      if (!title) {
        return null
      }
      return {
        id: uid(`statistics-chart-remote-${index}`),
        title,
        chartType: typeof card.chartType === 'string' ? card.chartType : '图表',
        summary: typeof card.summary === 'string' ? card.summary : '',
        scientificRationale: typeof card.scientificRationale === 'string' ? card.scientificRationale : '',
        figureLabel: typeof card.figureLabel === 'string' ? card.figureLabel : `Figure${index + 1}.png`,
        styleLabel: typeof card.styleLabel === 'string' ? card.styleLabel : '默认科研汇报风格'
      } satisfies StatisticsChartCard
    })
    .filter((item): item is StatisticsChartCard => Boolean(item))
}

function buildStatisticsAnalysisFromScenario(
  scenario: WorkspaceScenarioPayload | null | undefined,
  run: Pick<RunItem, 'title' | 'taskKind' | 'status'>
) {
  const nextStatus = run.status === 'canceled' ? 'success' : run.status
  const base = buildStatisticsAnalysisData({
    title: run.title,
    templateId: 'statistics-analysis',
    taskKind: run.taskKind,
    status: nextStatus,
    projectName: scenario?.projectName || run.title,
    datasetName: scenario?.datasetName || '待上传科研数据.xlsx',
    diseaseName: scenario?.diseaseName || '待确认病种',
    studyGoal:
      typeof scenario?.summary?.studyGoal === 'string' && scenario.summary.studyGoal.trim()
        ? scenario.summary.studyGoal.trim()
        : '判断当前数据适合的统计方法、图表与科研交付物',
    primaryQuestion:
      typeof scenario?.summary?.primaryQuestion === 'string' && scenario.summary.primaryQuestion.trim()
        ? scenario.summary.primaryQuestion.trim()
        : '当前数据适合做什么统计分析，并如何组织成论文/PPT',
    pendingItems: nextStatus === 'waiting_input' ? buildStatisticsGuidePendingItems(0) : []
  })
  const summary = scenario?.summary
  return {
    ...base,
    studyGoal: scenarioString(summary, 'studyGoal') || base.studyGoal,
    primaryQuestion: scenarioString(summary, 'primaryQuestion') || base.primaryQuestion,
    currentStage: scenarioString(summary, 'currentStage') || base.currentStage,
    dataScope: scenarioString(summary, 'dataScope') || base.dataScope,
    recommendedMethods: scenarioStringArray(summary, 'recommendedMethods').length
      ? scenarioStringArray(summary, 'recommendedMethods')
      : base.recommendedMethods,
    recommendedCharts: scenarioStringArray(summary, 'recommendedCharts').length
      ? scenarioStringArray(summary, 'recommendedCharts')
      : base.recommendedCharts,
    notRecommendedYet: scenarioStringArray(summary, 'notRecommendedYet').length
      ? scenarioStringArray(summary, 'notRecommendedYet')
      : base.notRecommendedYet,
    pendingItems: scenarioStringArray(summary, 'pendingItems').length
      ? scenarioStringArray(summary, 'pendingItems')
      : base.pendingItems,
    deliverables: scenarioStringArray(summary, 'deliverables').length
      ? scenarioStringArray(summary, 'deliverables')
      : base.deliverables,
    deliveryLabel: scenarioString(summary, 'deliveryLabel') || base.deliveryLabel,
    summary: scenarioString(summary, 'summary') || base.summary,
    deltaSummary: scenarioString(summary, 'deltaSummary') || base.deltaSummary,
    metrics: scenarioStatisticsMetrics(summary).length ? scenarioStatisticsMetrics(summary) : base.metrics,
    chartCards: scenarioStatisticsChartCards(summary).length ? scenarioStatisticsChartCards(summary) : base.chartCards
  }
}

function buildClinicalEffectivenessFromScenario(
  scenario: WorkspaceScenarioPayload | null | undefined,
  run: Pick<RunItem, 'title' | 'taskKind' | 'status'>
) {
  const nextStatus = run.status === 'canceled' ? 'success' : run.status
  return buildClinicalEffectivenessData({
    title: run.title,
    templateId: 'clinical-effectiveness',
    taskKind: run.taskKind,
    status: nextStatus,
    diseaseName: scenario?.diseaseName || '待确认病种',
    datasetName: scenario?.datasetName || '待上传临床数据.csv',
    studyType: '真实世界回顾性临床有效性分析',
    dataWindow: '待确认',
    exposureRule: '按纳入条件筛选研究样本',
    diagnosisInclusion: ['待确认纳入条件'],
    diagnosisExclusion: ['待确认排除条件'],
    baselineRule: '待确认',
    endpointRule: '待确认',
    primaryEndpoint: '待确认',
    secondaryEndpoints: ['EASI评分', '体表面积', '瘙痒视觉模拟评分'],
    safetyMeasures: ['血常规', '肝功能', '肾功能'],
    subgroupDimensions: ['年龄段', '性别', '用药时长'],
    outputSections: clinicalOutputSectionOptions,
    pendingItems: nextStatus === 'waiting_input' ? buildClinicalGuidePendingItems(0) : [],
    missingStrategy: '待确认'
  })
}

function mapWorkspaceRunBase(item: WorkspaceRunListItem, agentNameMap: Map<string, string>): RunItem {
  const baseRun: RunItem = {
    id: item.id,
    templateId: item.entryId,
    agentId: item.agentId,
    entryId: item.entryId,
    agent: agentNameMap.get(item.agentId) ?? item.agentId,
    title: item.title,
    taskKind: item.taskKind,
    status: item.status === 'canceled' ? 'canceled' : item.status,
    updatedAt: formatDateTimeLabel(item.updatedAt),
    runHistory: [],
    messages: [],
    steps: [],
    artifacts: [],
    definitionSummary: item.definitionSummary,
    remoteBacked: true,
    detailLoaded: false
  }

  if (item.entryId === 'statistics-analysis' || item.entryId === 'statistics-refresh') {
    baseRun.scenarioType = 'statistics_analysis'
    baseRun.statisticsAnalysis = buildStatisticsAnalysisData({
      title: item.title,
      templateId: item.entryId,
      taskKind: item.taskKind,
      status: baseRun.status === 'canceled' ? 'success' : baseRun.status,
      projectName: item.title,
      datasetName: '待上传科研数据.xlsx',
      diseaseName: '待确认病种',
      studyGoal: '判断当前数据适合的统计方法、图表与科研交付物',
      primaryQuestion: '当前数据适合做什么统计分析，并如何组织成论文/PPT',
      pendingItems: baseRun.status === 'waiting_input' ? buildStatisticsGuidePendingItems(0) : []
    })
  } else if (item.entryId === 'clinical-effectiveness') {
    baseRun.scenarioType = 'clinical_effectiveness'
    baseRun.clinicalEffectiveness = buildClinicalEffectivenessData({
      title: item.title,
      templateId: item.entryId,
      taskKind: item.taskKind,
      status: baseRun.status === 'canceled' ? 'success' : baseRun.status,
      diseaseName: '待确认病种',
      datasetName: '待上传临床数据.csv',
      studyType: clinicalStudyTypeOptions[0],
      dataWindow: '待确认',
      exposureRule: '按纳入条件筛选研究样本',
      diagnosisInclusion: ['待确认纳入条件'],
      diagnosisExclusion: ['待确认排除条件'],
      baselineRule: '待确认',
      endpointRule: '待确认',
      primaryEndpoint: '待确认',
      secondaryEndpoints: ['EASI评分', '体表面积'],
      safetyMeasures: ['血常规', '肝功能', '肾功能'],
      subgroupDimensions: ['年龄段', '性别', '用药时长'],
      outputSections: clinicalOutputSectionOptions,
      pendingItems: baseRun.status === 'waiting_input' ? buildClinicalGuidePendingItems(0) : [],
      missingStrategy: '待确认'
    })
  }

  return baseRun
}

function mergeWorkspaceRunDetail(
  run: RunItem,
  detail: WorkspaceRunDetailResponse,
  agentNameMap: Map<string, string>
): RunItem {
  const nextRun: RunItem = {
    ...run,
    agent: agentNameMap.get(detail.run.agentId) ?? run.agent,
    agentId: detail.run.agentId,
    entryId: detail.run.entryId,
    templateId: detail.run.entryId,
    title: detail.run.title,
    taskKind: detail.run.taskKind,
    status: detail.run.status === 'canceled' ? 'canceled' : detail.run.status,
    updatedAt: formatDateTimeLabel(detail.run.updatedAt),
    definitionSummary: detail.run.definitionSummary,
    messages: detail.messages.map(mapWorkspaceMessage),
    steps: detail.steps.map(mapWorkspaceStep),
    artifacts: detail.artifacts.map(mapWorkspaceArtifactItem),
    scenarioSummary: detail.scenario?.summary ?? run.scenarioSummary,
    scenarioType:
      detail.scenario?.type === 'statistics_analysis' || detail.scenario?.type === 'clinical_effectiveness'
        ? detail.scenario.type
        : run.scenarioType,
    remoteBacked: true,
    detailLoaded: true
  }

  if (detail.scenario?.type === 'statistics_analysis' || nextRun.entryId === 'statistics-analysis') {
    nextRun.statisticsAnalysis = buildStatisticsAnalysisFromScenario(detail.scenario, nextRun)
  }

  if (detail.scenario?.type === 'clinical_effectiveness' || nextRun.entryId === 'clinical-effectiveness') {
    nextRun.clinicalEffectiveness = buildClinicalEffectivenessFromScenario(detail.scenario, nextRun)
  }

  return nextRun
}

const shouldShowWorkspaceWidgetContext = computed(() => Boolean(currentRun.value))

const hasWorkspaceWidgetContext = computed(
  () => shouldShowWorkspaceWidgetContext.value && workspaceWidgetAuthorizedAgents.value.length > 0
)

const currentWorkspaceWidgetAgentId = computed(() => {
  if (!currentRun.value) {
    return ''
  }
  return workspaceWidgetSessionBindings.value[currentRun.value.id]?.widgetAgentId || resolveDefaultWorkspaceWidgetAgentId(currentRun.value)
})

const currentWorkspaceWidgetModelOptions = computed<ComposerModelOption[]>(() => {
  if (!currentRun.value) {
    return fallbackModelOptions
  }
  const agentId = currentWorkspaceWidgetAgentId.value
  return agentId ? workspaceWidgetModelOptionsByAgent.value[agentId] ?? fallbackModelOptions : fallbackModelOptions
})

const composerModelOptions = computed<ComposerModelOption[]>(() =>
  hasWorkspaceWidgetContext.value
    ? currentWorkspaceWidgetModelOptions.value
    : fallbackModelOptions
)

const showComposerModelSelect = computed(() => {
  if (!hasWorkspaceWidgetContext.value) {
    return true
  }
  return currentWorkspaceWidgetModelOptions.value.length > 0
})

const workspaceWidgetUserLabel = computed(() => {
  if (workspaceWidgetResolvedUser.value) {
    return `${workspaceWidgetResolvedUser.value.name} · ${workspaceWidgetResolvedUser.value.email}`
  }
  return state.currentUser.email || '未识别平台用户'
})

const workspaceWidgetDisplayUserLabel = computed(() => {
  if (workspaceWidgetResolvedUser.value) {
    return `${workspaceWidgetResolvedUser.value.name} · ${workspaceWidgetResolvedUser.value.email}`
  }
  return '平台用户识别中'
})

const currentWorkspaceWidgetSessionId = computed(() => {
  if (!currentRun.value) {
    return ''
  }
  return workspaceWidgetSessionBindings.value[currentRun.value.id]?.sessionId || ''
})

const workspaceConversationUserLabel = computed(() => {
  if (hasWorkspaceWidgetContext.value) {
    return workspaceWidgetResolvedUser.value?.name || '平台用户'
  }
  return '用户'
})

const workspaceConversationAgentLabel = computed(() => {
  if (!hasWorkspaceWidgetContext.value) {
    return currentRun.value?.agent || 'AI'
  }
  return (
    workspaceWidgetAuthorizedAgents.value.find((item) => item.id === currentWorkspaceWidgetAgentId.value)?.name ||
    currentRun.value?.agent ||
    'AI'
  )
})

const workspaceConversationMetaExtra = computed(() =>
  currentWorkspaceWidgetSessionId.value
    ? `会话ID：${currentWorkspaceWidgetSessionId.value}`
    : ''
)

const workspaceWidgetSelectedModelLabel = computed(() => {
  if (!hasWorkspaceWidgetContext.value) {
    return selectedModel.value || '默认模型'
  }
  const selectedOption = currentWorkspaceWidgetModelOptions.value.find((item) =>
    typeof item === 'string' ? item === selectedModel.value : item.value === selectedModel.value
  )
  if (selectedOption && typeof selectedOption !== 'string' && selectedOption.label) {
    return selectedOption.label
  }
  return selectedModel.value || '默认模型'
})

function resolveAgentLabel(agentId: string) {
  return workspaceWidgetAuthorizedAgents.value.find((item) => item.id === agentId)?.name || agentId || 'AI'
}

function normalizeComposerModelOptions(options: ComposerModelOption[]): WidgetModelOption[] {
  return options.map((item) =>
    typeof item === 'string'
      ? {
          value: item,
          label: item,
          enabled: true
        }
      : item
  )
}

function resolveSessionModelSelection(sessionModel: string, availableOptions: ComposerModelOption[]) {
  const normalizedOptions = normalizeComposerModelOptions(availableOptions)
  if (
    selectedModel.value &&
    normalizedOptions.some((item) => item.value === selectedModel.value && item.enabled !== false)
  ) {
    return selectedModel.value
  }
  if (sessionModel && normalizedOptions.some((item) => item.value === sessionModel && item.enabled !== false)) {
    return sessionModel
  }
  return resolvePreferredWidgetModel(currentWorkspaceWidgetAgentId.value, normalizedOptions, sessionModel)
}

const workspaceWidgetAuthLifecycleLabel = computed(() => {
  if (workspaceWidgetAuthLifecycleStatus.value === 'loading') {
    return '校验中'
  }
  if (workspaceWidgetAuthLifecycleStatus.value === 'error') {
    return '失败'
  }
  if (workspaceWidgetAuthLifecycleStatus.value === 'ready') {
    return workspaceWidgetAuthStatus.value.label
  }
  return '待校验'
})

const workspaceWidgetAuthLifecycleBadgeClass = computed(() => {
  if (workspaceWidgetAuthLifecycleStatus.value === 'loading') {
    return 'warning'
  }
  if (workspaceWidgetAuthLifecycleStatus.value === 'error') {
    return 'danger'
  }
  if (workspaceWidgetAuthLifecycleStatus.value === 'ready') {
    if (workspaceWidgetAuthStatus.value.tone === 'danger') {
      return 'danger'
    }
    if (workspaceWidgetAuthStatus.value.tone === 'warning') {
      return 'warning'
    }
    return 'success'
  }
  return 'muted'
})

const workspaceWidgetSessionLifecycleLabel = computed(() => {
  if (workspaceWidgetSessionLifecycleStatus.value === 'loading') {
    return '加载中'
  }
  if (workspaceWidgetSessionLifecycleStatus.value === 'error') {
    return '失败'
  }
  if (workspaceWidgetSessionLifecycleStatus.value === 'ready') {
    return '已就绪'
  }
  return '待命'
})

const workspaceWidgetSessionLifecycleBadgeClass = computed(() => {
  if (workspaceWidgetSessionLifecycleStatus.value === 'loading') {
    return 'warning'
  }
  if (workspaceWidgetSessionLifecycleStatus.value === 'error') {
    return 'danger'
  }
  if (workspaceWidgetSessionLifecycleStatus.value === 'ready') {
    return 'success'
  }
  return 'muted'
})

const workspaceWidgetConnectionLifecycleLabel = computed(() => {
  if (workspaceWidgetConnectionLifecycleStatus.value === 'streaming') {
    return '实时中'
  }
  if (workspaceWidgetConnectionLifecycleStatus.value === 'syncing') {
    return '同步中'
  }
  if (workspaceWidgetConnectionLifecycleStatus.value === 'completed') {
    return '已完成'
  }
  if (workspaceWidgetConnectionLifecycleStatus.value === 'error') {
    return '异常'
  }
  return '待命'
})

const workspaceWidgetConnectionLifecycleBadgeClass = computed(() => {
  if (workspaceWidgetConnectionLifecycleStatus.value === 'streaming') {
    return 'success'
  }
  if (workspaceWidgetConnectionLifecycleStatus.value === 'syncing') {
    return 'warning'
  }
  if (workspaceWidgetConnectionLifecycleStatus.value === 'completed') {
    return 'success'
  }
  if (workspaceWidgetConnectionLifecycleStatus.value === 'error') {
    return 'danger'
  }
  return 'muted'
})

const workspaceContextBannerMessage = computed(() => {
  if (!currentRun.value) {
    return ''
  }
  if (currentRun.value.remoteBacked) {
    return ''
  }
  if (hasWorkspaceWidgetContext.value) {
    return '对话窗已接入真实用户、Agent 与模型；当前任务摘要和成果区仍展示本地示例数据。'
  }
  if (workspaceLoadError.value) {
    return '工作台列表暂未连上后端，当前先展示本地示例数据。'
  }
  return ''
})

function applyWorkspaceWidgetBootstrap(bootstrap: {
  widgetToken: string
  authStatus: WidgetAuthStatus
  user: WidgetUserProfile
  defaultAgentId: string
  availableAgents: WidgetAgentOption[]
  modelOptions: WidgetModelOption[]
}) {
  workspaceWidgetToken.value = bootstrap.widgetToken
  workspaceWidgetResolvedUser.value = bootstrap.user
  workspaceWidgetAuthStatus.value = bootstrap.authStatus
  workspaceWidgetAuthorizedAgents.value = bootstrap.availableAgents
  workspaceWidgetDefaultAgentId.value = bootstrap.defaultAgentId
  if (bootstrap.defaultAgentId) {
    workspaceWidgetModelOptionsByAgent.value = {
      ...workspaceWidgetModelOptionsByAgent.value,
      [bootstrap.defaultAgentId]: bootstrap.modelOptions
    }
  }
  workspaceWidgetContextReady.value = true
  workspaceWidgetContextError.value = ''
}

function resolveWidgetAgentIdForRun(run: RunItem) {
  return workspaceWidgetSessionBindings.value[run.id]?.widgetAgentId || resolveDefaultWorkspaceWidgetAgentId(run)
}

async function ensureWorkspaceWidgetToken(agentId: string) {
  const platformUser = await resolveWorkspacePlatformUser()
  if (workspaceWidgetToken.value && workspaceWidgetResolvedUser.value?.id === platformUser.id) {
    if (!workspaceWidgetAuthorizedAgents.value.length) {
      const bootstrap = await getWidgetBootstrap(workspaceWidgetToken.value, agentId || undefined)
      applyWorkspaceWidgetBootstrap(bootstrap)
      if (bootstrap.defaultAgentId) {
        selectedModel.value = resolvePreferredWidgetModel(
          bootstrap.defaultAgentId,
          bootstrap.modelOptions,
          bootstrap.modelOptions[0]?.value ?? ''
        )
      }
    }
    workspaceWidgetAuthLifecycleStatus.value = 'ready'
    workspaceWidgetAuthLifecycleMessage.value = workspaceWidgetResolvedUser.value
      ? `已识别 ${workspaceWidgetResolvedUser.value.name}，授权 ${workspaceWidgetAuthorizedAgents.value.length} 个 Agent`
      : '已完成平台用户校验'
    return workspaceWidgetToken.value
  }

  workspaceWidgetAuthLifecycleStatus.value = 'loading'
  workspaceWidgetAuthLifecycleMessage.value = '正在校验平台用户与可用 Agent'
  const bootstrap = await exchangeWidgetToken({
    token: WORKSPACE_WIDGET_TOKEN_SEED,
    userId: platformUser.id,
    agentId,
    mode: 'fullscreen',
    accessMode: 'test',
    sourceApp: WORKSPACE_WIDGET_SOURCE_APP
  })
  applyWorkspaceWidgetBootstrap(bootstrap)
  if (bootstrap.defaultAgentId) {
    selectedModel.value = resolvePreferredWidgetModel(
      bootstrap.defaultAgentId,
      bootstrap.modelOptions,
      bootstrap.modelOptions[0]?.value ?? ''
    )
  }
  workspaceWidgetAuthLifecycleStatus.value = 'ready'
  workspaceWidgetAuthLifecycleMessage.value = `已识别 ${bootstrap.user.name}，授权 ${bootstrap.availableAgents.length} 个 Agent`
  return workspaceWidgetToken.value
}

async function ensureWorkspaceWidgetAgentModels(agentId: string) {
  if (!agentId) {
    return []
  }
  if (workspaceWidgetModelOptionsByAgent.value[agentId]?.length) {
    return workspaceWidgetModelOptionsByAgent.value[agentId]
  }
  const widgetToken = await ensureWorkspaceWidgetToken(agentId)
  const response = await listWidgetAgentModels(widgetToken, agentId)
  workspaceWidgetModelOptionsByAgent.value = {
    ...workspaceWidgetModelOptionsByAgent.value,
    [agentId]: response.items
  }
  return response.items
}

async function initializeWorkspaceWidgetContext(preferredRun?: RunItem | null) {
  const preferredAgentId = resolveDefaultWorkspaceWidgetAgentId(preferredRun)
  try {
    resetWorkspaceConnectionLifecycle()
    setWorkspaceSessionLifecycle('loading', '正在加载会话与模型')
    await ensureWorkspaceWidgetToken(preferredAgentId)
    const targetAgentId = resolveDefaultWorkspaceWidgetAgentId(preferredRun)
    if (targetAgentId) {
      const options = await ensureWorkspaceWidgetAgentModels(targetAgentId)
      selectedModel.value = resolvePreferredWidgetModel(
        targetAgentId,
        options,
        options[0]?.value ?? ''
      )
    }
    if (currentWorkspaceWidgetSessionId.value) {
      setWorkspaceSessionLifecycle('ready', '会话已就绪')
    } else {
      setWorkspaceSessionLifecycle('ready', '当前 Agent 暂无已绑定会话')
    }
  } catch (error) {
    workspaceWidgetContextReady.value = false
    workspaceWidgetContextError.value = error instanceof Error ? error.message : 'Hermes 上下文初始化失败'
    workspaceWidgetAuthLifecycleStatus.value = 'error'
    workspaceWidgetAuthLifecycleMessage.value = workspaceWidgetContextError.value
    setWorkspaceSessionLifecycle('error', workspaceWidgetContextError.value)
  }
}

async function setCurrentRunWidgetAgent(agentId: string) {
  if (!currentRun.value || !agentId.trim()) {
    return
  }
  const nextAgentId = agentId.trim()
  resetWorkspaceConnectionLifecycle()
  setWorkspaceSessionLifecycle('loading', `正在切换到 ${resolveAgentLabel(nextAgentId)} 的会话与模型`)
  workspaceWidgetSessionBindings.value = {
    ...workspaceWidgetSessionBindings.value,
    [currentRun.value.id]: {
      sessionId: '',
      widgetAgentId: nextAgentId
    }
  }
  persistWorkspaceWidgetSessionBindings()
  const options = await ensureWorkspaceWidgetAgentModels(nextAgentId)
  selectedModel.value = resolvePreferredWidgetModel(
    nextAgentId,
    options,
    options[0]?.value ?? ''
  )
  setWorkspaceSessionLifecycle('ready', `已切换到 ${resolveAgentLabel(nextAgentId)}，等待创建新会话`)
}

function bindWorkspaceRunWidgetSession(runId: string, sessionId: string, widgetAgentId: string) {
  workspaceWidgetSessionBindings.value = {
    ...workspaceWidgetSessionBindings.value,
    [runId]: {
      sessionId,
      widgetAgentId
    }
  }
  persistWorkspaceWidgetSessionBindings()
}

async function ensureWorkspaceWidgetSession(run: RunItem) {
  const widgetAgentId = resolveWidgetAgentIdForRun(run)
  setWorkspaceSessionLifecycle('loading', `正在准备 ${resolveAgentLabel(widgetAgentId)} 会话`)
  const widgetToken = await ensureWorkspaceWidgetToken(widgetAgentId)
  const existingBinding = workspaceWidgetSessionBindings.value[run.id]
  if (existingBinding?.sessionId) {
    setWorkspaceSessionLifecycle('ready', '已连接现有会话')
    return {
      widgetToken,
      widgetAgentId: existingBinding.widgetAgentId || widgetAgentId,
      sessionId: existingBinding.sessionId
    }
  }

  const created = await createWidgetSession(widgetToken, {
    agentId: widgetAgentId,
    title: run.title
  })
  bindWorkspaceRunWidgetSession(run.id, created.id, widgetAgentId)
  setWorkspaceSessionLifecycle('ready', '已创建新会话')
  return {
    widgetToken,
    widgetAgentId,
    sessionId: created.id
  }
}

async function syncWorkspaceRunWidgetMessages(runId: string) {
  const run = runs.value.find((item) => item.id === runId)
  const binding = workspaceWidgetSessionBindings.value[runId]
  if (!run || !binding?.sessionId || !run.remoteBacked) {
    return
  }

  setWorkspaceSessionLifecycle('loading', '正在同步对话消息')
  const widgetToken = await ensureWorkspaceWidgetToken(binding.widgetAgentId || resolveWidgetAgentIdForRun(run))
  await ensureWorkspaceWidgetAgentModels(binding.widgetAgentId || resolveWidgetAgentIdForRun(run))
  const detail = await getWidgetSessionMessages(widgetToken, binding.sessionId)
  const widgetMessages = detail.messages.map(mapWidgetMessageToWorkspaceMessage)
  run.messages = mergeWorkspaceAndWidgetMessages(run.messages, widgetMessages)
  selectedModel.value = resolveSessionModelSelection(detail.session.model, currentWorkspaceWidgetModelOptions.value)
  setWorkspaceSessionLifecycle('ready', `已同步 ${detail.messages.length} 条消息`)
}

async function uploadWidgetAttachmentsForRun(
  widgetToken: string,
  widgetAgentId: string,
  sessionId: string,
  attachments: AttachmentItem[]
) {
  const uploadedReferences: Array<{ uploadId: string; kind: WidgetAttachmentKind }> = []

  for (const attachment of attachments) {
    if (!attachment.file) {
      continue
    }
    const uploaded = await uploadWidgetFiles(widgetToken, {
      agentId: widgetAgentId,
      sessionId,
      files: [attachment.file],
      kind: attachment.kind
    })
    const first = uploaded[0]
    if (!first) {
      continue
    }
    uploadedReferences.push({
      uploadId: first.uploadId,
      kind: attachment.kind
    })
    attachment.sourceLabel = attachment.sourceLabel ? `${attachment.sourceLabel} / Hermes` : 'Hermes 会话'
  }

  return uploadedReferences
}

function buildAgentCatalogFromWorkspaceAgents(agents: WorkspaceAgentItem[]): AgentCatalogItem[] {
  return agents
    .filter((agent) => agent.enabled)
    .sort((left, right) => left.order - right.order)
    .map((agent) => {
      const templates = agent.taskEntries.map<TaskTemplate>((entry) => ({
        id: entry.id,
        agent: agent.name,
        name: entry.name,
        summary: entry.summary,
        taskKinds: toTemplateTaskKinds(entry.taskKinds)
      }))
      const primaryTemplate = templates[0] ?? {
        id: agent.id,
        agent: agent.name,
        name: agent.name,
        summary: agent.description,
        taskKinds: ['一次性']
      }
      return {
        id: agent.name,
        agent: agent.name,
        summary: primaryTemplate.summary,
        primaryTemplate,
        templates
      }
    })
}

function createRun(input: {
  templateId: string
  agent: string
  title: string
  taskKind: TaskKind
  status: RunStatus
  nextRunAt?: string
  enabled?: boolean
  runHistory?: RunHistoryItem[]
  hotTracking?: HotTrackingData
  clinicalEffectiveness?: ClinicalEffectivenessData
  statisticsAnalysis?: StatisticsAnalysisData
  definitionSummary?: string
}) {
  return {
    id: uid('run'),
    templateId: input.templateId,
    agentId: undefined,
    entryId: input.templateId,
    agent: input.agent,
    title: input.title,
    taskKind: input.taskKind,
    status: input.status,
    updatedAt: nowLabel(),
    enabled: input.enabled,
    nextRunAt: input.nextRunAt,
    runHistory: input.runHistory ?? [],
    messages: makeMessages(input.templateId, input.status, input.hotTracking, input.clinicalEffectiveness, input.statisticsAnalysis),
    steps: makeSteps(input.templateId, input.status, input.hotTracking, input.clinicalEffectiveness, input.statisticsAnalysis),
    artifacts: makeArtifacts(input.templateId, input.status, input.hotTracking, input.clinicalEffectiveness, input.statisticsAnalysis),
    definitionSummary: input.definitionSummary,
    scenarioType: input.statisticsAnalysis ? 'statistics_analysis' : input.clinicalEffectiveness ? 'clinical_effectiveness' : input.hotTracking ? 'hot_tracking' : undefined,
    hotTracking: input.hotTracking,
    clinicalEffectiveness: input.clinicalEffectiveness,
    statisticsAnalysis: input.statisticsAnalysis,
    scenarioSummary: undefined,
    remoteBacked: false,
    detailLoaded: true
  } satisfies RunItem
}

function buildInitialRuns() {
  const lungCancerStatistics = buildStatisticsAnalysisData({
    title: '肺癌全样本真实世界数据的结构化统计分析',
    templateId: 'statistics-analysis',
    taskKind: 'one_off',
    status: 'success',
    projectName: '肺癌全样本真实世界数据的结构化统计分析',
    datasetName: '肺癌-全样本数据.xlsx',
    diseaseName: '肺癌',
    studyGoal: '推荐适合当前数据的统计路径与科研交付物',
    primaryQuestion: '当前数据适合做什么统计分析，并如何生成中文期刊稿、科研汇报稿和答辩PPT',
    pendingItems: []
  })
  const monthlyStatistics = buildStatisticsAnalysisData({
    title: '每月肺癌科研统计交付刷新',
    templateId: 'statistics-refresh',
    taskKind: 'recurring',
    status: 'success',
    projectName: '肺癌月度科研统计交付刷新',
    datasetName: '肺癌-全样本数据.xlsx',
    diseaseName: '肺癌',
    studyGoal: '按固定模板刷新图表、汇报稿与答辩材料',
    primaryQuestion: '月度数据更新后如何自动刷新科研汇报与图表交付',
    pendingItems: []
  })
  const atopicClinical = buildClinicalEffectivenessData({
    title: '特应性皮炎临床有效性分析 / 任务定义',
    templateId: 'clinical-effectiveness',
    taskKind: 'one_off',
    status: 'waiting_input',
    diseaseName: '特应性皮炎',
    datasetName: '待上传临床观察数据.csv',
    studyType: '真实世界回顾性临床有效性分析',
    dataWindow: '2023-01 至 2026-03',
    exposureRule: '按纳入条件筛选研究样本',
    diagnosisInclusion: ['诊断符合特应性皮炎', '具备基线与终点评估记录'],
    diagnosisExclusion: ['关键终点指标缺失', '不满足研究周期要求'],
    baselineRule: '用户输入的基线访视时间点',
    endpointRule: '用户输入的研究终点访视时间点',
    primaryEndpoint: '有效/无效人数比例',
    secondaryEndpoints: ['EASI评分', '体表面积', '瘙痒视觉模拟评分', '皮肤病生活质量指数', 'IgE', '嗜酸性粒细胞百分比', '中医证候评分变化'],
    safetyMeasures: ['血常规', '肝功能', '肾功能'],
    subgroupDimensions: ['年龄段', '性别', '用药时长'],
    outputSections: clinicalOutputSectionOptions,
    pendingItems: buildClinicalGuidePendingItems(0),
    missingStrategy: '主分析采用严格完整病例；次要终点采用成对可用样本'
  })
  const recurringClinical = buildClinicalEffectivenessData({
    title: '每月特应性皮炎临床有效性分析更新',
    templateId: 'clinical-report',
    taskKind: 'recurring',
    status: 'success',
    diseaseName: '特应性皮炎',
    datasetName: '特应性皮炎临床观察数据.csv',
    studyType: '真实世界回顾性临床有效性分析',
    dataWindow: '2023-01 至 2026-03',
    exposureRule: '按纳入条件筛选研究样本',
    diagnosisInclusion: ['诊断符合特应性皮炎', '具备基线与终点评估记录'],
    diagnosisExclusion: ['关键终点指标缺失', '不满足研究周期要求'],
    baselineRule: '基线=首次评估',
    endpointRule: '终点=治疗8周后评估',
    primaryEndpoint: '有效/无效人数比例',
    secondaryEndpoints: ['EASI评分', '体表面积', '瘙痒视觉模拟评分', '皮肤病生活质量指数', 'IgE', '嗜酸性粒细胞百分比'],
    safetyMeasures: ['血常规', '肝功能', '肾功能'],
    subgroupDimensions: ['年龄段', '性别', '用药时长'],
    outputSections: clinicalOutputSectionOptions,
    pendingItems: [],
    missingStrategy: '主分析采用严格完整病例；次要终点采用成对可用样本'
  })
  const eastChinaHotTracking = buildHotTrackingData({
    title: '失眠针刺领域热点追踪',
    templateId: 'hot-track',
    taskKind: 'one_off',
    status: 'running',
    goalLabel: '选题发现',
    diseaseTags: ['失眠'],
    interventionTags: ['针刺'],
    methodTags: ['真实世界研究'],
    timeRange: '近 90 天',
    sourceTypes: ['论文', '基金', '政策'],
    focusQuestions: ['近 90 天最明显升温的研究主题是什么', '哪些方向适合转化成院内课题或青年基金切口', '近期是否出现新的方法学趋势'],
    excludeKeywords: ['招聘', '抽奖'],
    templateLabel: '热点摘要 + 明细表'
  })
  const weeklyHotTracking = buildHotTrackingData({
    title: '每周失眠中医科研热点快报',
    templateId: 'weekly-report',
    taskKind: 'recurring',
    status: 'success',
    goalLabel: '综述准备',
    diseaseTags: ['失眠'],
    interventionTags: ['针刺', '方药'],
    methodTags: ['Meta', '真实世界研究'],
    timeRange: '近 90 天',
    sourceTypes: ['论文', '指南/共识', '政策'],
    focusQuestions: ['本周新增了哪些值得纳入综述的方向', '哪些热点已从单点研究转向系统化积累', '是否有新的机构布局值得持续跟踪'],
    excludeKeywords: ['抽奖'],
    templateLabel: hotTemplateOptions[1]
  })

  return [
    createRun({
      templateId: 'statistics-analysis',
      agent: '科研统计分析智能体',
      title: '肺癌全样本真实世界数据的结构化统计分析',
      taskKind: 'one_off',
      status: 'success',
      statisticsAnalysis: lungCancerStatistics,
      definitionSummary: buildStatisticsDefinitionSummary(lungCancerStatistics)
    }),
    createRun({
      templateId: 'statistics-refresh',
      agent: '科研统计分析智能体',
      title: '每月肺癌科研统计交付刷新',
      taskKind: 'recurring',
      status: 'success',
      enabled: true,
      nextRunAt: '04-20 09:00',
      statisticsAnalysis: monthlyStatistics,
      definitionSummary: buildStatisticsDefinitionSummary(monthlyStatistics),
      runHistory: [
        { id: uid('rh'), time: '04-12 09:00', result: '成功' },
        { id: uid('rh'), time: '03-12 09:00', result: '成功' },
        { id: uid('rh'), time: '02-12 09:00', result: '成功' }
      ]
    }),
    createRun({
      templateId: 'clinical-effectiveness',
      agent: '临床有效性分析',
      title: '特应性皮炎临床有效性分析 / 任务定义',
      taskKind: 'one_off',
      status: 'waiting_input',
      clinicalEffectiveness: atopicClinical,
      definitionSummary: buildClinicalDefinitionSummary(atopicClinical)
    }),
    createRun({
      templateId: 'hot-track',
      agent: '中医科研热点智能体',
      title: '失眠针刺领域热点追踪',
      taskKind: 'one_off',
      status: 'running',
      hotTracking: eastChinaHotTracking,
      definitionSummary: buildDefinitionSummary(eastChinaHotTracking)
    }),
    createRun({
      templateId: 'weekly-report',
      agent: '中医科研热点智能体',
      title: '每周失眠中医科研热点快报',
      taskKind: 'recurring',
      status: 'success',
      enabled: true,
      nextRunAt: '04-14 09:00',
      hotTracking: weeklyHotTracking,
      definitionSummary: buildDefinitionSummary(weeklyHotTracking),
      runHistory: [
        { id: uid('rh'), time: '04-13 09:00', result: '成功' },
        { id: uid('rh'), time: '04-12 09:00', result: '失败' },
        { id: uid('rh'), time: '04-11 09:00', result: '成功' }
      ]
    })
  ]
}

const runs = ref<RunItem[]>(buildInitialRuns())
currentRunId.value = runs.value.find((item) => item.templateId === 'statistics-analysis')?.id ?? runs.value[0]?.id ?? ''
const agentNameMap = computed(() => new Map(workspaceAgents.value.map((item) => [item.id, item.name])))

const currentRun = computed(() => runs.value.find((item) => item.id === currentRunId.value) ?? null)
const currentHotTracking = computed(() => currentRun.value?.hotTracking ?? null)
const currentClinicalEffectiveness = computed(() => currentRun.value?.clinicalEffectiveness ?? null)
const currentStatisticsAnalysis = computed(() => currentRun.value?.statisticsAnalysis ?? null)
watch(
  () => [state.currentUser.email, currentRun.value?.id, currentWorkspaceWidgetAgentId.value].join('|'),
  async () => {
    if (!currentRun.value) {
      return
    }
    await initializeWorkspaceWidgetContext(currentRun.value)
  },
  { immediate: true }
)

watch(
  () => [currentWorkspaceWidgetAgentId.value, selectedModel.value].join('|'),
  () => {
    const agentId = currentWorkspaceWidgetAgentId.value
    if (!agentId || !selectedModel.value.trim()) {
      return
    }
    setRecentWidgetModel(agentId, selectedModel.value)
  }
)
const activeHotSignalId = ref('')
const activeClinicalFocusId = ref('')
const activeStatisticsChartId = ref('')
const activeHotSignal = computed(() => {
  const signals = currentHotTracking.value?.signals ?? []
  if (!signals.length) {
    return null
  }
  return signals.find((item) => item.id === activeHotSignalId.value) ?? signals[0]
})
const activeClinicalFocus = computed(() => {
  const cards = currentClinicalEffectiveness.value?.focusCards ?? []
  if (!cards.length) {
    return null
  }
  return cards.find((item) => item.id === activeClinicalFocusId.value) ?? cards[0]
})
const activeStatisticsChart = computed(() => {
  const charts = currentStatisticsAnalysis.value?.chartCards ?? []
  if (!charts.length) {
    return null
  }
  return charts.find((item) => item.id === activeStatisticsChartId.value) ?? charts[0]
})
const currentClinicalDefinitionTurn = computed(() => {
  if (!currentRun.value?.clinicalEffectiveness) {
    return 0
  }
  const remoteTurn = getScenarioSummaryNumber(currentRun.value.scenarioSummary, 'guideCompletedSteps')
  if (typeof remoteTurn === 'number') {
    return remoteTurn
  }
  return currentRun.value.messages.filter((item) => item.role === 'user').length
})
const clinicalGuideSteps = computed<ClinicalGuideStep[]>(() => {
  if (!currentClinicalEffectiveness.value || currentRun.value?.status !== 'waiting_input') {
    return []
  }
  return mergeGuideStepDefinitions(
    buildClinicalGuideDefinitions(),
    getRemoteGuideStepSeeds(currentRun.value?.scenarioSummary),
    currentClinicalDefinitionTurn.value
  )
})

const currentClinicalGuideStep = computed(() => {
  const steps = clinicalGuideSteps.value
  if (!steps.length) {
    return null
  }
  return steps.find((step) => step.state === 'active') ?? steps[steps.length - 1]
})
const currentStatisticsDefinitionTurn = computed(() => {
  if (!currentRun.value?.statisticsAnalysis) {
    return 0
  }
  const remoteTurn = getScenarioSummaryNumber(currentRun.value.scenarioSummary, 'guideCompletedSteps')
  if (typeof remoteTurn === 'number') {
    return remoteTurn
  }
  return currentRun.value.messages.filter((item) => item.role === 'user').length
})
const statisticsGuideSteps = computed<StatisticsGuideStep[]>(() => {
  if (!currentStatisticsAnalysis.value || currentRun.value?.status !== 'waiting_input') {
    return []
  }
  return mergeGuideStepDefinitions(
    buildStatisticsGuideDefinitions(),
    getRemoteGuideStepSeeds(currentRun.value?.scenarioSummary),
    currentStatisticsDefinitionTurn.value
  )
})

const currentStatisticsGuideStep = computed(() => {
  const steps = statisticsGuideSteps.value
  if (!steps.length) {
    return null
  }
  const activeStep = steps.find((step) => step.state === 'active') ?? steps[steps.length - 1]
  return decorateStatisticsGuideStep(activeStep, currentStatisticsAnalysis.value)
})
const nextStatisticsGuideStep = computed(() => {
  const currentStep = currentStatisticsGuideStep.value
  const steps = statisticsGuideSteps.value
  if (!currentStep || !steps.length) {
    return null
  }
  return steps.find((step) => step.index === currentStep.index + 1) ?? null
})
const hasWaitingGuide = computed(() => {
  return Boolean(
    (currentClinicalEffectiveness.value && currentRun.value?.status === 'waiting_input' && clinicalGuideSteps.value.length) ||
      (currentStatisticsAnalysis.value && currentRun.value?.status === 'waiting_input' && statisticsGuideSteps.value.length)
  )
})

const currentThreadMessages = computed<MessageItem[]>(() => {
  if (!currentRun.value) {
    return []
  }
  if (currentStatisticsAnalysis.value && currentRun.value.status === 'waiting_input') {
    if (currentRun.value.messages.some((item) => item.guideStep)) {
      return currentRun.value.messages
    }
    const syntheticGuide = currentStatisticsGuideStep.value
      ? {
          id: `statistics-guide-inline-${currentRun.value.id}-${currentStatisticsGuideStep.value.id}-${currentStatisticsDefinitionTurn.value}`,
          role: 'assistant' as const,
          content: currentStatisticsGuideStep.value.prompt,
          time: currentRun.value.updatedAt,
          attachments: [],
          guideStep: currentStatisticsGuideStep.value
        }
      : null
    return syntheticGuide ? currentRun.value.messages.concat(syntheticGuide) : currentRun.value.messages
  }
  return currentRun.value.messages
})

const activeArtifact = computed(() => {
  if (!currentRun.value) {
    return null
  }
  return currentRun.value.artifacts.find((item) => item.id === activeArtifactId.value) ?? null
})

const previewArtifact = computed(() => {
  if (!currentRun.value) {
    return null
  }
  return currentRun.value.artifacts.find((item) => item.id === previewArtifactId.value) ?? null
})

const fallbackAgentCatalog = computed<AgentCatalogItem[]>(() => {
  const groups = new Map<string, TaskTemplate[]>()
  const templatePriority = [
    'statistics-analysis',
    'clinical-effectiveness',
    'hot-track',
    'weekly-report'
  ]

  taskTemplates.forEach((item) => {
    const entries = groups.get(item.agent) ?? []
    entries.push(item)
    groups.set(item.agent, entries)
  })

  return Array.from(groups.entries()).map(([agent, templates]) => {
    const primaryTemplate =
      templatePriority
        .map((id) => templates.find((item) => item.id === id))
        .find((item): item is TaskTemplate => Boolean(item)) ?? templates[0]

    return {
      id: agent,
      agent,
      summary: primaryTemplate.summary,
      primaryTemplate,
      templates
    }
  })
})

const agentCatalog = computed<AgentCatalogItem[]>(() => {
  if (workspaceAgents.value.length) {
    return buildAgentCatalogFromWorkspaceAgents(workspaceAgents.value)
  }
  return fallbackAgentCatalog.value
})

const commonAgentCards = computed(() => {
  const order = new Map(commonAgentIds.value.map((id, index) => [id, index]))
  return agentCatalog.value
    .filter((item) => order.has(item.id))
    .sort((left, right) => (order.get(left.id) ?? 999) - (order.get(right.id) ?? 999))
})

async function refreshWorkspaceRuns(preferredRunId?: string) {
  const response = await fetchWorkspaceRuns({ page: 1, pageSize: 50 })
  const nextRuns = response.items.map((item) => mapWorkspaceRunBase(item, agentNameMap.value))
  if (nextRuns.length) {
    runs.value = nextRuns
    const nextCurrentRunId =
      (preferredRunId && nextRuns.some((item) => item.id === preferredRunId) ? preferredRunId : '') ||
      (currentRunId.value && nextRuns.some((item) => item.id === currentRunId.value) ? currentRunId.value : '') ||
      nextRuns.find((item) => item.templateId === 'statistics-analysis')?.id ||
      nextRuns[0]?.id ||
      ''
    currentRunId.value = nextCurrentRunId
  }
}

async function hydrateRunDetail(runId: string, options?: { force?: boolean }) {
  const run = runs.value.find((item) => item.id === runId)
  if (!run || (!options?.force && run.detailLoaded)) {
    return
  }

  const detail = await fetchWorkspaceRunDetail(runId)
  const merged = mergeWorkspaceRunDetail(run, detail, agentNameMap.value)
  const nextRuns = runs.value.slice()
  const index = nextRuns.findIndex((item) => item.id === runId)
  if (index >= 0) {
    nextRuns.splice(index, 1, merged)
    runs.value = nextRuns
  }
  if (currentRunId.value === runId) {
    activeHotSignalId.value = merged.hotTracking?.signals[0]?.id ?? activeHotSignalId.value
    activeClinicalFocusId.value = merged.clinicalEffectiveness?.focusCards[0]?.id ?? activeClinicalFocusId.value
    activeStatisticsChartId.value = merged.statisticsAnalysis?.chartCards[0]?.id ?? activeStatisticsChartId.value
  }
}

async function loadWorkspaceData() {
  workspaceBusy.value = true
  workspaceLoadError.value = ''
  try {
    const [agentsResponse, runsResponse] = await Promise.all([
      fetchWorkspaceAgents(),
      fetchWorkspaceRuns({ page: 1, pageSize: 50 })
    ])
    workspaceAgents.value = agentsResponse.items
    const agentNameLookup = new Map(agentsResponse.items.map((agent) => [agent.id, agent.name]))
    const nextRuns = runsResponse.items.map((item) => mapWorkspaceRunBase(item, agentNameLookup))
    workspaceBootstrapped.value = true
    if (nextRuns.length) {
      runs.value = nextRuns
      currentRunId.value =
        nextRuns.find((item) => item.templateId === 'statistics-analysis')?.id ??
        nextRuns[0]?.id ??
        currentRunId.value
      if (currentRunId.value) {
        try {
          await hydrateRunDetail(currentRunId.value, { force: true })
          await syncWorkspaceRunWidgetMessages(currentRunId.value)
        } catch (error) {
          const message = error instanceof Error ? error.message : '任务详情同步失败'
          setWorkspaceSessionLifecycle('error', message)
          console.warn('[agent-workspace] remote run hydrated with partial sync failure', error)
        }
      }
      return
    }

    runs.value = []
    currentRunId.value = ''
    activeHotSignalId.value = ''
    activeClinicalFocusId.value = ''
    activeStatisticsChartId.value = ''
  } catch (error) {
    workspaceLoadError.value = error instanceof Error ? error.message : '工作台数据加载失败'
    ElMessage.warning('工作台暂未连上后端，当前先展示本地原型数据')
  } finally {
    workspaceBusy.value = false
  }
}

const filteredRuns = computed(() => {
  const keyword = historyKeyword.value.trim().toLowerCase()
  if (!keyword) {
    return runs.value
  }
  return runs.value.filter((item) => {
    return (
      item.title.toLowerCase().includes(keyword) ||
      item.agent.toLowerCase().includes(keyword) ||
      statusLabel(item.status).toLowerCase().includes(keyword)
    )
  })
})

const filteredOneOffRuns = computed(() => filteredRuns.value.filter((item) => item.taskKind === 'one_off'))
const filteredRecurringDefinitions = computed(() => filteredRuns.value.filter((item) => item.taskKind === 'recurring'))

const composerDisabled = computed(() => {
  if (!currentRun.value) {
    return true
  }
  if (currentRun.value.taskKind === 'recurring') {
    return true
  }
  return false
})

const composerSendDisabled = computed(() => {
  return composerDisabled.value || (!composerText.value.trim() && composerAttachments.value.length === 0)
})

const composerSending = computed(() => workspaceWidgetSendingRunId.value === currentRunId.value)

const composerPlaceholder = computed(() => {
  if (!currentRun.value) {
    return '请选择左侧任务后开始补充信息'
  }
  if (currentRun.value.taskKind === 'recurring') {
    return '周期任务实例不支持运行中补充，请改为编辑定义'
  }
  if (currentClinicalEffectiveness.value && currentRun.value.status === 'waiting_input') {
    return '上传 csv 或模板文件，补充纳入条件、研究周期、终点指标和输出要求...'
  }
  if (currentStatisticsAnalysis.value && currentRun.value.status === 'waiting_input') {
    return '回答当前问题，或上传数据/模板继续下一步...'
  }
  return '补充说明、追加要求或上传资料...'
})

function statusLabel(status: RunStatus) {
  if (status === 'success') {
    return '已完成'
  }
  if (status === 'canceled') {
    return '已取消'
  }
  if (status === 'waiting_input') {
    return '等待补充'
  }
  return '执行中'
}

function stepStatusLabel(status: StepStatus) {
  if (status === 'success') {
    return '已完成'
  }
  if (status === 'waiting_input') {
    return '等待补充'
  }
  if (status === 'running') {
    return '执行中'
  }
  return '待执行'
}

async function selectRun(id: string) {
  currentRunId.value = id
  pageMode.value = 'workspace'
  activeArtifactId.value = ''
  previewArtifactId.value = ''
  previewDialogVisible.value = false
  activeHotSignalId.value = runs.value.find((item) => item.id === id)?.hotTracking?.signals[0]?.id ?? ''
  activeClinicalFocusId.value = runs.value.find((item) => item.id === id)?.clinicalEffectiveness?.focusCards[0]?.id ?? ''
  activeStatisticsChartId.value = runs.value.find((item) => item.id === id)?.statisticsAnalysis?.chartCards[0]?.id ?? ''
  try {
    await hydrateRunDetail(id)
    await syncWorkspaceRunWidgetMessages(id)
  } catch (error) {
    ElMessage.warning(error instanceof Error ? error.message : '任务详情加载失败')
  }
}

function selectHotSignal(id: string) {
  activeHotSignalId.value = id
}

function selectClinicalFocus(id: string) {
  activeClinicalFocusId.value = id
}

function selectStatisticsChart(id: string) {
  activeStatisticsChartId.value = id
}

function applyGuidePrompt(text: string) {
  composerText.value = text
}

function appendComposerPreset(text: string) {
  const nextText = text.trim()
  if (!nextText) {
    return
  }

  const currentText = composerText.value.trim()
  if (!currentText) {
    composerText.value = nextText
    return
  }

  if (currentText.includes(nextText)) {
    return
  }

  const separator = /[：:，。,.\n]$/.test(currentText) ? '\n' : '\n- '
  composerText.value = `${currentText}${separator}${nextText}`
}

function scrollConversationToLatest() {
  void nextTick(() => {
    const container = centerStageRef.value
    if (!container) {
      return
    }
    requestAnimationFrame(() => {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'auto'
      })
    })
  })
}

function createClinicalConversationRun(template: TaskTemplate) {
  const clinicalEffectiveness = buildClinicalEffectivenessData({
    title: template.name,
    templateId: template.id,
    taskKind: 'one_off',
    status: 'waiting_input',
    diseaseName: '特应性皮炎',
    datasetName: '待上传临床观察数据.csv',
    studyType: clinicalStudyTypeOptions[0],
    dataWindow: '待确认',
    exposureRule: '按纳入条件筛选研究样本',
    diagnosisInclusion: ['诊断符合特应性皮炎', '具备基线与终点评估记录'],
    diagnosisExclusion: ['关键终点指标缺失', '不满足研究周期要求'],
    baselineRule: '用户输入的基线访视时间点',
    endpointRule: '用户输入的研究终点访视时间点',
    primaryEndpoint: '有效/无效人数比例',
    secondaryEndpoints: ['EASI评分', '体表面积', '瘙痒视觉模拟评分', '皮肤病生活质量指数', 'IgE', '嗜酸性粒细胞百分比', '中医证候评分变化'],
    safetyMeasures: ['血常规', '肝功能', '肾功能'],
    subgroupDimensions: ['年龄段', '性别', '用药时长'],
    outputSections: clinicalOutputSectionOptions,
    pendingItems: buildClinicalGuidePendingItems(0),
    missingStrategy: '待确认'
  })

  const run = createRun({
    templateId: template.id,
    agent: template.agent,
    title: `${template.name} / 任务定义中`,
    taskKind: 'one_off',
    status: 'waiting_input',
    clinicalEffectiveness,
    definitionSummary: `任务定义中 / ${clinicalEffectiveness.diseaseName} / ${template.name}`
  })

  run.messages = []
  const firstGuide = buildClinicalGuideMessage(0)
  if (firstGuide) {
    run.messages.push(firstGuide)
  }
  run.steps = makeSteps(run.templateId, 'waiting_input', undefined, clinicalEffectiveness)
  run.artifacts = makeArtifacts(run.templateId, 'waiting_input', undefined, clinicalEffectiveness)
  return run
}

function createStatisticsConversationRun(template: TaskTemplate) {
  const statisticsAnalysis = buildStatisticsAnalysisData({
    title: template.name,
    templateId: template.id,
    taskKind: 'one_off',
    status: 'waiting_input',
    projectName: '科研统计分析任务',
    datasetName: '待上传科研数据.xlsx',
    diseaseName: '待确认病种',
    studyGoal: '判断当前数据适合的统计方法、图表与科研交付物',
    primaryQuestion: '当前数据适合做什么统计分析，并如何组织成论文/PPT',
    pendingItems: buildStatisticsGuidePendingItems(0)
  })

  const run = createRun({
    templateId: template.id,
    agent: template.agent,
    title: `${template.name} / 任务定义中`,
    taskKind: 'one_off',
    status: 'waiting_input',
    statisticsAnalysis,
    definitionSummary: `任务定义中 / ${statisticsAnalysis.diseaseName} / ${template.name}`
  })

  run.messages = []
  const firstGuide = buildStatisticsGuideMessage(0, statisticsAnalysis)
  if (firstGuide) {
    run.messages.push(firstGuide)
  }
  run.steps = makeSteps(run.templateId, 'waiting_input', undefined, undefined, statisticsAnalysis)
  run.artifacts = makeArtifacts(run.templateId, 'waiting_input', undefined, undefined, statisticsAnalysis)
  return run
}

function createHotTrackingConversationRun(template: TaskTemplate) {
  const hotTracking = buildHotTrackingData({
    title: template.name,
    templateId: template.id,
    taskKind: 'one_off',
    status: 'waiting_input',
    goalLabel: template.id === 'weekly-report' ? '综述准备' : '选题发现',
    diseaseTags: template.id === 'weekly-report' ? ['失眠'] : ['中医科研'],
    interventionTags: template.id === 'weekly-report' ? ['针刺', '方药'] : ['针刺'],
    methodTags: template.id === 'weekly-report' ? ['Meta', '真实世界研究'] : ['真实世界研究'],
    timeRange: template.id === 'weekly-report' ? '近 180 天' : tcmTimeWindowOptions[1],
    sourceTypes: template.id === 'weekly-report' ? ['论文', '指南/共识', '政策'] : ['论文', '基金', '政策'],
    focusQuestions:
      template.id === 'weekly-report'
        ? ['本周重点跟踪哪些新增主题', '是否需要补充综述范围和来源边界', '需要突出哪些变化摘要']
        : ['需要重点跟踪哪个病种与干预方向', '是否纳入基金与政策信号', '本次更关注选题发现还是综述准备'],
    excludeKeywords: ['招聘', '抽奖'],
    templateLabel: template.id === 'weekly-report' ? hotTemplateOptions[1] : hotTemplateOptions[0]
  })

  const run = createRun({
    templateId: template.id,
    agent: template.agent,
    title: `${template.name} / 任务定义中`,
    taskKind: 'one_off',
    status: 'waiting_input',
    hotTracking,
    definitionSummary: `任务定义中 / ${hotTracking.topic} / ${template.name}`
  })

  run.messages = [
    {
      id: uid('msg'),
      role: 'system',
      content: `已进入 ${template.agent} 任务定义对话。`,
      time: nowTime(),
      attachments: []
    },
    {
      id: uid('msg'),
      role: 'assistant',
      content: '请补充病种、干预方向、时间范围、来源边界和输出侧重点；也可以直接上传资料，我会继续进入热点任务引导。',
      time: nowTime(),
      attachments: []
    }
  ]
  run.steps = [
    { id: uid('step'), title: '确认任务范围', detail: '等待补充病种、干预方向和时间窗口。', status: 'waiting_input' },
    { id: uid('step'), title: '锁定检索来源', detail: '确认是否纳入论文、基金、政策或指南来源。', status: 'pending' },
    { id: uid('step'), title: '开始收集信号', detail: '范围确认后自动进入信号收集。', status: 'pending' },
    { id: uid('step'), title: '输出热点结果', detail: '生成摘要、证据表和建议动作。', status: 'pending' }
  ]
  run.artifacts = []
  return run
}

function createGenericConversationRun(template: TaskTemplate) {
  const run = createRun({
    templateId: template.id,
    agent: template.agent,
    title: `${template.name} / 任务定义中`,
    taskKind: 'one_off',
    status: 'waiting_input',
    definitionSummary: `任务定义中 / ${template.name}`
  })

  run.messages = [
    {
      id: uid('msg'),
      role: 'system',
      content: `已进入 ${template.agent} 任务定义对话。`,
      time: nowTime(),
      attachments: []
    },
    {
      id: uid('msg'),
      role: 'assistant',
      content: '请补充这次的任务目标、资料范围、输出形式和时效要求；也可以直接上传文件，我会继续拆解任务并进入执行。',
      time: nowTime(),
      attachments: []
    }
  ]
  run.steps = [
    { id: uid('step'), title: '确认任务目标', detail: '等待补充目标、范围与输出要求。', status: 'waiting_input' },
    { id: uid('step'), title: '接收资料', detail: '等待上传附件、链接或原始文本。', status: 'pending' },
    { id: uid('step'), title: '生成执行计划', detail: '确认后自动拆解步骤与分工。', status: 'pending' },
    { id: uid('step'), title: '开始执行', detail: '任务定义完成后自动切入执行流程。', status: 'pending' }
  ]
  run.artifacts = []
  return run
}

function findRemoteTaskEntry(templateId: string) {
  return workspaceAgents.value
    .flatMap((agent) => agent.taskEntries.map((entry) => ({ agent, entry })))
    .find((item) => item.entry.id === templateId)
}

async function createRemoteConversationRun(template: TaskTemplate, input?: {
  title?: string
  taskKind?: TaskKind
  description?: string
  outputRequirements?: string
  structuredInputs?: Record<string, unknown>
}) {
  const remoteEntry = findRemoteTaskEntry(template.id)
  if (!remoteEntry) {
    return null
  }

  const defaultStructuredInputs = isStatisticsTemplate(template.id)
    ? {
        datasetName: '待上传科研数据.xlsx',
        diseaseName: '待确认病种',
        studyGoal: '判断当前数据适合的统计方法、图表与科研交付物'
      }
    : isClinicalTemplate(template.id)
      ? {
          datasetName: '待上传临床观察数据.csv',
          diseaseName: '待确认病种',
          studyGoal: '完成疗效与安全性统计分析'
        }
      : undefined

  const created = await createWorkspaceRun({
    agentId: remoteEntry.agent.id,
    entryId: remoteEntry.entry.id,
    title: input?.title?.trim() || `${template.name} / 任务定义中`,
    taskKind: input?.taskKind ?? 'one_off',
    description: input?.description,
    structuredInputs: input?.structuredInputs ?? defaultStructuredInputs,
    outputRequirements: input?.outputRequirements
  })

  await refreshWorkspaceRuns(created.runId)
  await hydrateRunDetail(created.runId, { force: true })
  return runs.value.find((item) => item.id === created.runId) ?? null
}

function isCommonAgent(agentId: string) {
  return commonAgentIds.value.includes(agentId)
}

function toggleCommonAgent(agentId: string) {
  if (isCommonAgent(agentId)) {
    commonAgentIds.value = commonAgentIds.value.filter((item) => item !== agentId)
    return
  }
  commonAgentIds.value = commonAgentIds.value.concat(agentId)
}

async function quickStartAgentCard(agent: AgentCatalogItem) {
  const template = agent.primaryTemplate
  try {
    const remoteRun =
      workspaceAgents.value.length && (isStatisticsTemplate(template.id) || isClinicalTemplate(template.id))
        ? await createRemoteConversationRun(template)
        : null

    const run = remoteRun
      ? remoteRun
      : isStatisticsTemplate(template.id)
        ? createStatisticsConversationRun(template)
        : isClinicalTemplate(template.id)
          ? createClinicalConversationRun(template)
          : isHotTrackingTemplate(template.id)
            ? createHotTrackingConversationRun(template)
            : createGenericConversationRun(template)

    if (!remoteRun) {
      runs.value.unshift(run)
    }
    workspaceConfigDialogVisible.value = false
    launchAgentDialogVisible.value = false
    await selectRun(run.id)
    scrollConversationToLatest()
    ElMessage.success('已进入任务引导对话')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '任务创建失败')
  }
}

async function openTaskDialog(template: TaskTemplate) {
  if (isStatisticsTemplate(template.id)) {
    const run =
      workspaceAgents.value.length
        ? await createRemoteConversationRun(template)
        : createStatisticsConversationRun(template)
    if (!run) {
      ElMessage.error('未找到可用的统计任务入口')
      return
    }
    if (!run.remoteBacked) {
      runs.value.unshift(run)
    }
    await selectRun(run.id)
    ElMessage.success('已进入统计任务定义对话')
    return
  }

  if (isClinicalTemplate(template.id)) {
    const run =
      workspaceAgents.value.length
        ? await createRemoteConversationRun(template)
        : createClinicalConversationRun(template)
    if (!run) {
      ElMessage.error('未找到可用的临床任务入口')
      return
    }
    if (!run.remoteBacked) {
      runs.value.unshift(run)
    }
    await selectRun(run.id)
    ElMessage.success('已进入任务定义对话')
    return
  }

  dialogTemplate.value = template
  dialogFiles.value = []
  dialogForm.value = {
    title: template.name,
    description: template.summary,
    outputRequirements: '',
    taskKind: template.taskKinds.includes('周期性') && !template.taskKinds.includes('一次性') ? 'recurring' : 'one_off',
    schedule: '每天 09:00',
    enabled: true,
    tcmGoalType: template.id === 'weekly-report' ? '综述准备' : '选题发现',
    tcmDiseaseTags: '失眠',
    tcmInterventionTags: template.id === 'weekly-report' ? '针刺，方药' : '针刺',
    tcmMethodTags: template.id === 'weekly-report' ? 'Meta，真实世界研究' : '真实世界研究',
    tcmTimeWindow: template.id === 'weekly-report' ? '近 180 天' : tcmTimeWindowOptions[1],
    tcmSourceTypes: template.id === 'weekly-report' ? ['论文', '指南/共识', '政策'] : ['论文', '基金', '政策'],
    tcmFocusQuestionsText:
      template.id === 'weekly-report'
        ? '本周新增了哪些值得纳入综述的方向\n哪些热点已从单点研究转向系统化积累\n是否有新的机构布局值得持续跟踪'
        : '近 90 天最明显升温的研究主题是什么\n哪些方向适合转化成院内课题或青年基金切口\n近期是否出现新的方法学趋势',
    clinicalDiseaseName: '特应性皮炎',
    clinicalStudyType: clinicalStudyTypeOptions[0],
    clinicalDatasetName: '特应性皮炎临床观察数据.csv',
    clinicalDataWindow: '2023-01 至 2026-03',
    clinicalExposureRule: '按纳入条件筛选研究样本',
    clinicalDiagnosisInclusion: '诊断符合特应性皮炎\n具备基线与终点评估记录',
    clinicalDiagnosisExclusion: '关键终点指标缺失\n不满足研究周期要求',
    clinicalBaselineRule: '用户输入的基线访视时间点',
    clinicalEndpointRule: '用户输入的研究终点访视时间点',
    clinicalPrimaryEndpoint: '有效/无效人数比例',
    clinicalSecondaryEndpoints: 'EASI评分，体表面积，瘙痒视觉模拟评分，皮肤病生活质量指数，IgE，嗜酸性粒细胞百分比，中医证候评分变化',
    clinicalSafetyMetrics: '血常规，肝功能，肾功能',
    clinicalSubgroups: '年龄段，性别，用药时长',
    clinicalMissingStrategy: '主分析采用严格完整病例；次要终点采用成对可用样本',
    clinicalOutputSections: clinicalOutputSectionOptions.slice(),
    clinicalPendingItemsText:
      template.id === 'clinical-report'
        ? '确认最终报告中的临床价值判断措辞\n确认图表包是否增加分组柱状图'
        : '请上传 csv 数据源\n请填写研究基线与终点\n请确认疗效/安全性指标与清洗方案',
    hotExcludeKeywords: '招聘，抽奖',
    hotTemplate: template.id === 'weekly-report' ? hotTemplateOptions[1] : hotTemplateOptions[0]
  }
  taskDialogVisible.value = true
}

function confirmCreateTask() {
  if (!dialogTemplate.value) {
    return
  }

  const isHotTracking = isHotTrackingTemplate(dialogTemplate.value.id)
  const isClinical = isClinicalTemplate(dialogTemplate.value.id)
  const hotTracking = isHotTracking
    ? buildHotTrackingData({
        title: dialogForm.value.title.trim() || dialogTemplate.value.name,
        templateId: dialogTemplate.value.id,
        taskKind: dialogForm.value.taskKind,
        status:
          dialogTemplate.value.id === 'paper-compare' && dialogForm.value.taskKind === 'one_off'
            ? 'waiting_input'
            : dialogForm.value.taskKind === 'recurring'
              ? 'success'
              : 'running',
        goalLabel: dialogForm.value.tcmGoalType,
        diseaseTags: parseTagInput(dialogForm.value.tcmDiseaseTags),
        interventionTags: parseTagInput(dialogForm.value.tcmInterventionTags),
        methodTags: parseTagInput(dialogForm.value.tcmMethodTags),
        timeRange: dialogForm.value.tcmTimeWindow,
        sourceTypes: dialogForm.value.tcmSourceTypes,
        focusQuestions: dialogForm.value.tcmFocusQuestionsText
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
        excludeKeywords: parseTagInput(dialogForm.value.hotExcludeKeywords),
        templateLabel: dialogForm.value.hotTemplate
      })
    : undefined
  const clinicalEffectiveness = isClinical
    ? buildClinicalEffectivenessData({
        title: dialogForm.value.title.trim() || dialogTemplate.value.name,
        templateId: dialogTemplate.value.id,
        taskKind: dialogForm.value.taskKind,
        status: dialogForm.value.taskKind === 'recurring' ? 'success' : dialogTemplate.value.id === 'clinical-effectiveness' ? 'waiting_input' : 'running',
        diseaseName: dialogForm.value.clinicalDiseaseName,
        datasetName: dialogForm.value.clinicalDatasetName,
        studyType: dialogForm.value.clinicalStudyType,
        dataWindow: dialogForm.value.clinicalDataWindow,
        exposureRule: dialogForm.value.clinicalExposureRule,
        diagnosisInclusion: parseLineInput(dialogForm.value.clinicalDiagnosisInclusion),
        diagnosisExclusion: parseLineInput(dialogForm.value.clinicalDiagnosisExclusion),
        baselineRule: dialogForm.value.clinicalBaselineRule,
        endpointRule: dialogForm.value.clinicalEndpointRule,
        primaryEndpoint: dialogForm.value.clinicalPrimaryEndpoint,
        secondaryEndpoints: parseTagInput(dialogForm.value.clinicalSecondaryEndpoints),
        safetyMeasures: parseTagInput(dialogForm.value.clinicalSafetyMetrics),
        subgroupDimensions: parseTagInput(dialogForm.value.clinicalSubgroups),
        outputSections: dialogForm.value.clinicalOutputSections,
        pendingItems: parseLineInput(dialogForm.value.clinicalPendingItemsText),
        missingStrategy: dialogForm.value.clinicalMissingStrategy
      })
    : undefined

  const run = createRun({
    templateId: dialogTemplate.value.id,
    agent: dialogTemplate.value.agent,
    title: dialogForm.value.title.trim() || dialogTemplate.value.name,
    taskKind: dialogForm.value.taskKind,
    status:
      dialogTemplate.value.id === 'paper-compare' && dialogForm.value.taskKind === 'one_off'
        ? 'waiting_input'
        : dialogForm.value.taskKind === 'recurring'
          ? 'success'
          : dialogTemplate.value.id === 'clinical-effectiveness'
            ? 'waiting_input'
            : 'running',
    enabled: dialogForm.value.enabled,
    nextRunAt: dialogForm.value.taskKind === 'recurring' ? '04-14 09:00' : undefined,
    hotTracking,
    clinicalEffectiveness,
    definitionSummary: clinicalEffectiveness ? buildClinicalDefinitionSummary(clinicalEffectiveness) : hotTracking ? buildDefinitionSummary(hotTracking) : undefined,
    runHistory:
      dialogForm.value.taskKind === 'recurring'
        ? [
            { id: uid('rh'), time: '04-13 09:00', result: '成功' },
            { id: uid('rh'), time: '04-12 09:00', result: '失败' }
          ]
        : []
  })

  runs.value.unshift(run)
  selectRun(run.id)
  taskDialogVisible.value = false
  ElMessage.success(dialogForm.value.taskKind === 'recurring' ? '周期任务已创建' : '任务实例已创建')
}

function onFileChange(event: Event, kind: AttachmentKind) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  if (!files.length) {
    return
  }
  const items = files.map<AttachmentItem>((file) => ({
    id: uid('attachment'),
    kind,
    name: file.name,
    sizeLabel: formatFileSize(file.size),
    sourceLabel: '本轮上传',
    file
  }))
  composerAttachments.value = composerAttachments.value.concat(items)
  input.value = ''
}

function onDialogFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  if (!files.length) {
    return
  }
  const items = files.map<AttachmentItem>((file) => ({
    id: uid('attachment'),
    kind: 'file',
    name: file.name,
    sizeLabel: formatFileSize(file.size),
    file
  }))
  dialogFiles.value = dialogFiles.value.concat(items)
  input.value = ''
}

function removeAttachment(id: string) {
  composerAttachments.value = composerAttachments.value.filter((item) => item.id !== id)
}

function downloadArtifact(artifact: ArtifactItem) {
  if (!artifact.downloadUrl || typeof window === 'undefined') {
    return
  }
  window.open(artifact.downloadUrl, '_blank', 'noopener,noreferrer')
}

async function uploadComposerAttachmentsForRun(run: RunItem) {
  const pendingFiles = composerAttachments.value
    .map((item) => ({ item, file: item.file }))
    .filter((item): item is { item: AttachmentItem; file: File } => Boolean(item.file))

  if (!pendingFiles.length || !run.remoteBacked) {
    return composerAttachments.value.map((item) => ({ ...item }))
  }

  const uploaded = await uploadWorkspaceAttachments(
    run.id,
    pendingFiles.map((item) => item.file)
  )
  let uploadedIndex = 0
  return composerAttachments.value.map((item) => {
    const remote = item.file ? uploaded[uploadedIndex++] : undefined
    return {
      ...item,
      remoteAttachmentId: remote?.id ?? item.remoteAttachmentId,
      sourceLabel: remote ? '已上传到工作台' : item.sourceLabel
    }
  })
}

async function sendRemoteWidgetMessage(run: RunItem, content: string, attachments: AttachmentItem[]) {
  const optimisticAssistantId = uid('widget-assistant')
  const optimisticUserId = uid('widget-user')
  const optimisticTime = nowTime()

  run.messages.push({
    id: optimisticUserId,
    role: 'user',
    content,
    time: optimisticTime,
    attachments
  })
  run.messages.push({
    id: optimisticAssistantId,
    role: 'assistant',
    content: '',
    time: optimisticTime,
    attachments: []
  })

  const { widgetToken, widgetAgentId, sessionId } = await ensureWorkspaceWidgetSession(run)
  const widgetUploads = await uploadWidgetAttachmentsForRun(widgetToken, widgetAgentId, sessionId, attachments)

  workspaceWidgetSendingRunId.value = run.id
  setWorkspaceSessionLifecycle('ready', `正在调用 ${workspaceConversationAgentLabel.value} 发送消息`)
  setWorkspaceConnectionLifecycle('syncing', `正在准备 ${workspaceWidgetSelectedModelLabel.value} 的实时连接`)
  try {
    await streamWidgetMessage(widgetToken, {
      sessionId,
      agentId: widgetAgentId,
      model: selectedModel.value || undefined,
      content,
      uploads: widgetUploads,
      stream: true
    }, {
      onStart: (data) => {
        bindWorkspaceRunWidgetSession(run.id, data.sessionId, widgetAgentId)
        setWorkspaceSessionLifecycle('ready', `已连接 ${workspaceConversationAgentLabel.value} 会话`)
        setWorkspaceConnectionLifecycle('streaming', `实时连接已建立，正在等待 ${workspaceWidgetSelectedModelLabel.value} 输出`)
        const targetUser = run.messages.find((item) => item.id === optimisticUserId)
        if (targetUser) {
          targetUser.id = data.userMessage.id
          targetUser.time = data.userMessage.time
        }
        const targetAssistant = run.messages.find((item) => item.id === optimisticAssistantId)
        if (targetAssistant) {
          targetAssistant.id = data.assistantMessage.id
          targetAssistant.time = data.assistantMessage.time
        }
      },
      onProgress: (data) => {
        setWorkspaceConnectionLifecycle('streaming', data.message || '正在接收模型输出')
      },
      onHeartbeat: (data) => {
        setWorkspaceConnectionLifecycle('syncing', data.message || '正在同步实时状态')
      },
      onChunk: (data) => {
        const targetAssistant = run.messages.find((item) => item.id === data.messageId || item.id === optimisticAssistantId)
        if (targetAssistant) {
          targetAssistant.id = data.messageId
          targetAssistant.content = `${targetAssistant.content}${data.content}`
        }
        setWorkspaceConnectionLifecycle('streaming', `正在接收 ${workspaceWidgetSelectedModelLabel.value} 输出`)
        scrollConversationToLatest()
      },
      onDone: (data) => {
        const targetAssistant = run.messages.find((item) => item.id === data.assistantMessage.id || item.id === optimisticAssistantId)
        if (targetAssistant) {
          targetAssistant.id = data.assistantMessage.id
          targetAssistant.content = data.assistantMessage.content
          targetAssistant.time = data.assistantMessage.time
          targetAssistant.attachments = mapWidgetMessageToWorkspaceMessage(data.assistantMessage).attachments
        }
        setWorkspaceConnectionLifecycle('completed', `已完成 ${workspaceWidgetSelectedModelLabel.value} 的本轮输出`)
        setWorkspaceSessionLifecycle('ready', '会话已同步完成')
      }
    })
    await syncWorkspaceRunWidgetMessages(run.id)
  } catch (error) {
    run.messages = run.messages.map((item) =>
      item.id === optimisticAssistantId
        ? {
            ...item,
            role: 'assistant',
            content: error instanceof Error ? error.message : 'Hermes 会话发送失败'
          }
        : item
    )
    setWorkspaceConnectionLifecycle('error', error instanceof Error ? error.message : 'Hermes 会话发送失败')
    throw error
  } finally {
    workspaceWidgetSendingRunId.value = ''
  }
}

async function sendComposerMessage() {
  if (!currentRun.value || composerSendDisabled.value) {
    return
  }

  const run = currentRun.value
  const outboundContent = composerText.value.trim() || '已补充资料，请继续执行。'
  let uploadedAttachments = composerAttachments.value.map((item) => ({ ...item }))
  try {
    if (run.remoteBacked) {
      uploadedAttachments = await uploadComposerAttachmentsForRun(run)
    }
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '附件上传失败')
    return
  }

  if (run.remoteBacked) {
    try {
      await sendRemoteWidgetMessage(run, outboundContent, uploadedAttachments)
    } catch (error) {
      ElMessage.warning(error instanceof Error ? error.message : 'Hermes 会话发送失败')
    }

    run.updatedAt = nowLabel()
    composerText.value = ''
    composerAttachments.value = []
    activeClinicalFocusId.value = currentRun.value?.clinicalEffectiveness?.focusCards[0]?.id ?? activeClinicalFocusId.value
    activeStatisticsChartId.value = currentRun.value?.statisticsAnalysis?.chartCards[0]?.id ?? activeStatisticsChartId.value
    scrollConversationToLatest()
    return
  }

  run.messages.push({
    id: uid('msg'),
    role: 'user',
    content: outboundContent,
    time: nowTime(),
    attachments: uploadedAttachments
  })

  if (run.statisticsAnalysis && run.status === 'waiting_input') {
    const userTurnCount = run.messages.filter((item) => item.role === 'user').length
    const totalStatisticsSteps = buildStatisticsGuideDefinitions().length
    const currentGuideTurn = Math.min(Math.max(userTurnCount - 1, 0), Math.max(totalStatisticsSteps - 1, 0))
    const firstFile = uploadedAttachments.find((item) => item.kind === 'file')
    const nextDatasetName = firstFile?.name || run.statisticsAnalysis.datasetName
    const nextDiseaseName = inferStatisticsDiseaseName(outboundContent, run.statisticsAnalysis.diseaseName)

    if (currentGuideTurn === 0 && firstFile) {
      run.statisticsAnalysis = buildStatisticsAnalysisData({
        title: run.title,
        templateId: run.templateId,
        taskKind: run.taskKind,
        status: 'waiting_input',
        projectName: run.statisticsAnalysis.projectName,
        datasetName: nextDatasetName,
        diseaseName: nextDiseaseName,
        studyGoal: run.statisticsAnalysis.studyGoal,
        primaryQuestion: run.statisticsAnalysis.primaryQuestion,
        pendingItems: run.statisticsAnalysis.pendingItems
      })
    }

    if (userTurnCount < totalStatisticsSteps) {
      const nextPendingItems = buildStatisticsGuidePendingItems(userTurnCount)
      run.statisticsAnalysis = buildStatisticsAnalysisData({
        title: run.title,
        templateId: run.templateId,
        taskKind: run.taskKind,
        status: 'waiting_input',
        projectName: run.statisticsAnalysis.projectName,
        datasetName: nextDatasetName,
        diseaseName: nextDiseaseName,
        studyGoal: run.statisticsAnalysis.studyGoal,
        primaryQuestion: run.statisticsAnalysis.primaryQuestion,
        pendingItems: nextPendingItems
      })
      run.steps = makeSteps(run.templateId, 'waiting_input', undefined, undefined, run.statisticsAnalysis)
      run.artifacts = makeArtifacts(run.templateId, 'waiting_input', undefined, undefined, run.statisticsAnalysis)
      const nextGuide = buildStatisticsGuideMessage(userTurnCount, run.statisticsAnalysis)
      if (nextGuide) {
        run.messages.push(nextGuide)
      }
    } else {
      run.statisticsAnalysis = buildStatisticsAnalysisData({
        title: run.title,
        templateId: run.templateId,
        taskKind: run.taskKind,
        status: 'running',
        projectName: run.statisticsAnalysis.projectName,
        datasetName: nextDatasetName,
        diseaseName: nextDiseaseName,
        studyGoal: run.statisticsAnalysis.studyGoal,
        primaryQuestion: run.statisticsAnalysis.primaryQuestion,
        pendingItems: []
      })
      run.definitionSummary = buildStatisticsDefinitionSummary(run.statisticsAnalysis)
      run.status = 'running'
      run.steps = makeSteps(run.templateId, 'running', undefined, undefined, run.statisticsAnalysis)
      run.artifacts = makeArtifacts(run.templateId, 'running', undefined, undefined, run.statisticsAnalysis)
      run.messages.push({
        id: uid('msg'),
        role: 'assistant',
        content: `任务定义已完成，开始执行科研统计分析。我会先整理字段映射与统计边界，再生成图表和论文/PPT 成果物。`,
        time: nowTime(),
        attachments: []
      })
    }
  } else if (run.clinicalEffectiveness && run.status === 'waiting_input') {
    const userTurnCount = run.messages.filter((item) => item.role === 'user').length
    const totalClinicalSteps = buildClinicalGuideDefinitions().length
    const currentGuideTurn = Math.min(Math.max(userTurnCount - 1, 0), Math.max(totalClinicalSteps - 1, 0))

    if (uploadedAttachments.length && currentGuideTurn === 0) {
      const firstFile = uploadedAttachments.find((item) => item.kind === 'file')
      if (firstFile) {
        run.clinicalEffectiveness = buildClinicalEffectivenessData({
          title: run.title,
          templateId: run.templateId,
          taskKind: run.taskKind,
          status: 'waiting_input',
          diseaseName: run.clinicalEffectiveness.diseaseName,
          datasetName: firstFile.name,
          studyType: run.clinicalEffectiveness.studyType,
          dataWindow: run.clinicalEffectiveness.dataWindow,
          exposureRule: run.clinicalEffectiveness.exposureRule,
          diagnosisInclusion: run.clinicalEffectiveness.inclusionRules,
          diagnosisExclusion: run.clinicalEffectiveness.exclusionRules,
          baselineRule: run.clinicalEffectiveness.baselineRule,
          endpointRule: run.clinicalEffectiveness.endpointRule,
          primaryEndpoint: run.clinicalEffectiveness.primaryEndpoint,
          secondaryEndpoints: run.clinicalEffectiveness.outcomeMeasures,
          safetyMeasures: run.clinicalEffectiveness.safetyMeasures,
          subgroupDimensions: run.clinicalEffectiveness.subgroupDimensions,
          outputSections: run.clinicalEffectiveness.outputSections,
          pendingItems: run.clinicalEffectiveness.pendingItems,
          missingStrategy: run.clinicalEffectiveness.missingStrategy
        })
      }
    }

    if (userTurnCount < totalClinicalSteps) {
      const nextPendingItems = buildClinicalGuidePendingItems(userTurnCount)
      run.clinicalEffectiveness = rebuildClinicalEffectiveness(run.clinicalEffectiveness, 'waiting_input', nextPendingItems)
      run.steps = makeSteps(run.templateId, 'waiting_input', undefined, run.clinicalEffectiveness)
      run.artifacts = makeArtifacts(run.templateId, 'waiting_input', undefined, run.clinicalEffectiveness)
      const nextGuide = buildClinicalGuideMessage(userTurnCount)
      if (nextGuide) {
        run.messages.push(nextGuide)
      }
    } else {
      run.clinicalEffectiveness = rebuildClinicalEffectiveness(run.clinicalEffectiveness, 'running', [])
      run.definitionSummary = buildClinicalDefinitionSummary(run.clinicalEffectiveness)
      run.status = 'running'
      run.steps = makeSteps(run.templateId, 'running', undefined, run.clinicalEffectiveness)
      run.artifacts = makeArtifacts(run.templateId, 'running', undefined, run.clinicalEffectiveness)
      run.messages.push({
        id: uid('msg'),
        role: 'assistant',
        content: `已收到全部 ${totalClinicalSteps} 步任务定义，开始执行临床有效性分析。我会先完成纳入筛选、有效/无效分组，再输出图表和成果物。`,
        time: nowTime(),
        attachments: []
      })
    }
  } else if (run.status === 'waiting_input') {
    run.status = 'running'
    const waitingStep = run.steps.find((item) => item.status === 'waiting_input')
    if (waitingStep) {
      waitingStep.status = 'success'
      waitingStep.detail = '已收到补充资料'
    }
    const nextPending = run.steps.find((item) => item.status === 'pending')
    if (nextPending) {
      nextPending.status = 'running'
    }
    if (!run.clinicalEffectiveness) {
      run.messages.push({
        id: uid('msg'),
        role: 'system',
        content: '已收到追加资料，继续执行当前任务。',
        time: nowTime(),
        attachments: []
      })
    }
  } else if (!run.clinicalEffectiveness) {
    run.messages.push({
      id: uid('msg'),
      role: 'assistant',
      content: '新的补充要求已加入当前任务上下文，后续步骤会按最新要求继续执行。',
      time: nowTime(),
      attachments: []
    })
  }

  run.updatedAt = nowLabel()
  composerText.value = ''
  composerAttachments.value = []
  activeClinicalFocusId.value = run.clinicalEffectiveness?.focusCards[0]?.id ?? activeClinicalFocusId.value
  activeStatisticsChartId.value = run.statisticsAnalysis?.chartCards[0]?.id ?? activeStatisticsChartId.value
  scrollConversationToLatest()
}

function advanceCurrentRun() {
  if (!currentRun.value || currentRun.value.status === 'success') {
    return
  }

  const run = currentRun.value
  if (run.status === 'waiting_input') {
    if (run.statisticsAnalysis) {
      run.statisticsAnalysis = rebuildStatisticsAnalysis(run.statisticsAnalysis, 'running', [])
      run.definitionSummary = buildStatisticsDefinitionSummary(run.statisticsAnalysis)
      run.status = 'running'
      run.steps = makeSteps(run.templateId, 'running', undefined, undefined, run.statisticsAnalysis)
      run.artifacts = makeArtifacts(run.templateId, 'running', undefined, undefined, run.statisticsAnalysis)
      run.messages.push({
        id: uid('msg'),
        role: 'assistant',
        content: '任务定义已补齐，开始生成统计推荐、图表方案和论文/PPT 成果物。',
        time: nowTime(),
        attachments: []
      })
      run.updatedAt = nowLabel()
      return
    }

    const waitingStep = run.steps.find((item) => item.status === 'waiting_input')
    if (waitingStep) {
      waitingStep.status = 'success'
      waitingStep.detail = '已用演示资料补全'
    }
    const nextPending = run.steps.find((item) => item.status === 'pending')
    if (nextPending) {
      nextPending.status = 'running'
    }
    run.status = 'running'
    if (!run.clinicalEffectiveness) {
      run.messages.push({
        id: uid('msg'),
        role: 'system',
        content: '已使用演示资料补齐缺失输入，任务继续执行。',
        time: nowTime(),
        attachments: []
      })
    }
    run.updatedAt = nowLabel()
    return
  }

  const runningStep = run.steps.find((item) => item.status === 'running')
  if (runningStep) {
    runningStep.status = 'success'
    runningStep.detail = '已完成'
  }

  const nextPending = run.steps.find((item) => item.status === 'pending')
  if (nextPending) {
    nextPending.status = 'running'
    if (!run.clinicalEffectiveness) {
      run.messages.push({
        id: uid('msg'),
        role: 'system',
        content: `已进入下一步骤：${nextPending.title}`,
        time: nowTime(),
        attachments: []
      })
    }
  } else {
    run.status = 'success'
    if (run.clinicalEffectiveness) {
      run.clinicalEffectiveness = buildClinicalEffectivenessData({
        title: run.title,
        templateId: run.templateId,
        taskKind: run.taskKind,
        status: 'success',
        diseaseName: run.clinicalEffectiveness.diseaseName,
        datasetName: run.clinicalEffectiveness.datasetName,
        studyType: run.clinicalEffectiveness.studyType,
        dataWindow: run.clinicalEffectiveness.dataWindow,
        exposureRule: run.clinicalEffectiveness.exposureRule,
        diagnosisInclusion: run.clinicalEffectiveness.inclusionRules,
        diagnosisExclusion: run.clinicalEffectiveness.exclusionRules,
        baselineRule: run.clinicalEffectiveness.baselineRule,
        endpointRule: run.clinicalEffectiveness.endpointRule,
        primaryEndpoint: run.clinicalEffectiveness.primaryEndpoint,
        secondaryEndpoints: run.clinicalEffectiveness.outcomeMeasures,
        safetyMeasures: run.clinicalEffectiveness.safetyMeasures,
        subgroupDimensions: run.clinicalEffectiveness.subgroupDimensions,
        outputSections: run.clinicalEffectiveness.outputSections,
        pendingItems: [],
        missingStrategy: run.clinicalEffectiveness.missingStrategy
      })
      run.definitionSummary = buildClinicalDefinitionSummary(run.clinicalEffectiveness)
    }
    if (run.hotTracking) {
      run.hotTracking = buildHotTrackingData({
        title: run.title,
        templateId: run.templateId,
        taskKind: run.taskKind,
        status: 'success',
        goalLabel: run.hotTracking.goalLabel,
        diseaseTags: run.hotTracking.diseaseTags,
        interventionTags: run.hotTracking.interventionTags,
        methodTags: run.hotTracking.methodTags,
        timeRange: run.hotTracking.timeRange,
        sourceTypes: run.hotTracking.sourceTypes,
        focusQuestions: run.hotTracking.focusQuestions,
        excludeKeywords: run.hotTracking.excludeKeywords,
        templateLabel: run.hotTracking.templateLabel
      })
      run.definitionSummary = buildDefinitionSummary(run.hotTracking)
    }
    if (run.statisticsAnalysis) {
      run.statisticsAnalysis = buildStatisticsAnalysisData({
        title: run.title,
        templateId: run.templateId,
        taskKind: run.taskKind,
        status: 'success',
        projectName: run.statisticsAnalysis.projectName,
        datasetName: run.statisticsAnalysis.datasetName,
        diseaseName: run.statisticsAnalysis.diseaseName === '待确认病种' ? '肺癌' : run.statisticsAnalysis.diseaseName,
        studyGoal: run.statisticsAnalysis.studyGoal,
        primaryQuestion: run.statisticsAnalysis.primaryQuestion,
        pendingItems: []
      })
      run.definitionSummary = buildStatisticsDefinitionSummary(run.statisticsAnalysis)
    }
    run.artifacts = makeArtifacts(run.templateId, 'success', run.hotTracking, run.clinicalEffectiveness, run.statisticsAnalysis)
    if (!run.clinicalEffectiveness) {
      run.messages.push({
        id: uid('msg'),
        role: 'assistant',
        content: '任务已完成，成果物已生成，可在右侧查看或进入编辑模式。',
        time: nowTime(),
        attachments: []
      })
    }
  }

  run.updatedAt = nowLabel()
}

async function openArtifact(artifact: ArtifactItem) {
  let resolvedArtifact = artifact

  if (currentRun.value?.remoteBacked && !artifact.content) {
    try {
      const detail = await fetchWorkspaceArtifactDetail(artifact.id)
      const nextArtifact = mapWorkspaceArtifactItem(detail)
      const nextRuns = runs.value.slice()
      const runIndex = nextRuns.findIndex((item) => item.id === currentRun.value?.id)
      if (runIndex >= 0) {
        const currentArtifacts = nextRuns[runIndex].artifacts.slice()
        const artifactIndex = currentArtifacts.findIndex((item) => item.id === artifact.id)
        if (artifactIndex >= 0) {
          currentArtifacts.splice(artifactIndex, 1, nextArtifact)
          nextRuns[runIndex] = {
            ...nextRuns[runIndex],
            artifacts: currentArtifacts
          }
          runs.value = nextRuns
          resolvedArtifact = nextArtifact
        }
      }
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '成果物详情加载失败')
      return
    }
  }

  if (resolvedArtifact.editable) {
    activeArtifactId.value = resolvedArtifact.id
    artifactDraft.value = resolvedArtifact.content
    pageMode.value = 'artifact_edit'
    return
  }
  previewArtifactId.value = resolvedArtifact.id
  previewDialogVisible.value = true
}

function closeEditorMode() {
  pageMode.value = 'workspace'
  activeArtifactId.value = ''
}

async function saveArtifactDraft() {
  if (!activeArtifact.value || !currentRun.value) {
    return
  }
  if (currentRun.value.remoteBacked) {
    try {
      await saveWorkspaceArtifactDraftRemote(activeArtifact.value.id, {
        content: artifactDraft.value,
        editorMeta: {
          source: 'agent-workspace-standalone'
        }
      })
      const detail = await fetchWorkspaceArtifactDetail(activeArtifact.value.id)
      const nextArtifact = mapWorkspaceArtifactItem(detail)
      const nextRuns = runs.value.slice()
      const runIndex = nextRuns.findIndex((item) => item.id === currentRun.value?.id)
      if (runIndex >= 0) {
        const nextArtifacts = nextRuns[runIndex].artifacts.slice()
        const artifactIndex = nextArtifacts.findIndex((item) => item.id === nextArtifact.id)
        if (artifactIndex >= 0) {
          nextArtifacts.splice(artifactIndex, 1, nextArtifact)
          nextRuns[runIndex] = {
            ...nextRuns[runIndex],
            updatedAt: nowLabel(),
            artifacts: nextArtifacts
          }
          runs.value = nextRuns
          activeArtifactId.value = nextArtifact.id
          artifactDraft.value = nextArtifact.content
        }
      }
      ElMessage.success('成果物已保存')
      return
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '成果物保存失败')
      return
    }
  }

  activeArtifact.value.content = artifactDraft.value
  activeArtifact.value.version += 1
  activeArtifact.value.updatedAt = nowLabel()
  currentRun.value.updatedAt = nowLabel()
  ElMessage.success('成果物已保存')
}

function resetWorkspace() {
  runs.value = buildInitialRuns()
  currentRunId.value = runs.value.find((item) => item.templateId === 'statistics-analysis')?.id ?? runs.value[0]?.id ?? ''
  pageMode.value = 'workspace'
  composerText.value = ''
  composerAttachments.value = []
  activeArtifactId.value = ''
  previewArtifactId.value = ''
  artifactDraft.value = ''
  previewDialogVisible.value = false
  activeHotSignalId.value = runs.value.find((item) => item.id === currentRunId.value)?.hotTracking?.signals[0]?.id ?? ''
  activeClinicalFocusId.value = runs.value.find((item) => item.id === currentRunId.value)?.clinicalEffectiveness?.focusCards[0]?.id ?? ''
  activeStatisticsChartId.value = runs.value.find((item) => item.id === currentRunId.value)?.statisticsAnalysis?.chartCards[0]?.id ?? ''
}

onMounted(() => {
  void loadWorkspaceData()
})
</script>

<style scoped>
.agent-workspace-page {
  height: calc(100vh - 96px);
  min-height: 760px;
  background:
    radial-gradient(circle at top left, color-mix(in srgb, var(--accent) 4%, transparent), transparent 24%),
    linear-gradient(180deg, color-mix(in srgb, var(--panel-soft) 94%, var(--shell-bg)) 0%, var(--shell-bg) 100%);
}

.agent-workspace-shell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  height: 100%;
  padding: 0;
}

.agent-workspace-topbar.panel.light,
.agent-workspace-center.panel.light {
  border: 1px solid color-mix(in srgb, var(--line) 46%, transparent);
  border-radius: 8px;
  box-shadow: none;
}

.agent-workspace-topbar.panel.light {
  padding: 6px 14px 6px 16px;
}

.agent-workspace-center.panel.light {
  padding: 0;
}

.agent-workspace-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 96%, var(--panel-soft)) 0%,
      color-mix(in srgb, var(--panel-bg) 92%, var(--panel-soft)) 100%
    );
}

.agent-workspace-topbar-main {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex: 1;
}

.agent-workspace-topbar-title {
  flex: 0 0 auto;
  color: var(--title);
  font-size: 15px;
  font-weight: 700;
  line-height: 1;
}

.agent-workspace-topbar-meta {
  display: flex;
  align-items: center;
  gap: 0;
  min-width: 0;
  flex: 1;
  color: var(--muted);
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
}

.agent-workspace-topbar-meta-item {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.agent-workspace-topbar-meta-item + .agent-workspace-topbar-meta-item {
  margin-left: 10px;
  padding-left: 10px;
  border-left: 1px solid color-mix(in srgb, var(--line) 24%, transparent);
}

.agent-workspace-topbar-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}

.agent-workspace-topbar-icon-button,
.agent-workspace-pane-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: 1px solid color-mix(in srgb, var(--line) 52%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel-soft) 88%, transparent);
  color: color-mix(in srgb, var(--title) 76%, var(--muted));
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    color 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;
}

.agent-workspace-topbar-icon-button:hover,
.agent-workspace-pane-toggle:hover {
  border-color: color-mix(in srgb, var(--accent) 24%, var(--line));
  color: var(--title);
  transform: translateY(-1px);
}

.agent-workspace-pane-toggle.active {
  border-color: color-mix(in srgb, var(--accent) 30%, var(--line));
  background: color-mix(in srgb, var(--accent) 10%, var(--panel-bg));
  color: var(--title);
  box-shadow: 0 4px 10px rgba(15, 23, 42, 0.08);
}

.agent-workspace-theme-switch {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border: 1px solid color-mix(in srgb, var(--line) 44%, transparent);
  border-radius: 7px;
  background: color-mix(in srgb, var(--panel-soft) 84%, transparent);
}

.agent-workspace-config-dialog {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.agent-workspace-config-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.agent-workspace-config-section + .agent-workspace-config-section {
  padding-top: 18px;
  border-top: 1px solid color-mix(in srgb, var(--line) 18%, transparent);
}

.agent-workspace-config-section-head {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.agent-workspace-config-section-title {
  color: var(--title);
  font-size: 14px;
  font-weight: 700;
}

.agent-workspace-config-section-copy {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.agent-workspace-config-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  border: 1px solid color-mix(in srgb, var(--line) 18%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, var(--panel-soft) 56%, transparent);
}

.agent-workspace-config-toggle-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.agent-workspace-config-toggle-label {
  color: var(--title);
  font-size: 13px;
  font-weight: 600;
}

.agent-workspace-config-toggle-note {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}

.agent-workspace-theme-button {
  min-width: 54px;
  height: 24px;
  padding: 0 8px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.18s ease,
    color 0.18s ease;
}

.agent-workspace-theme-button.active {
  background: color-mix(in srgb, var(--accent) 10%, var(--panel-bg));
  color: var(--title);
}

.agent-workspace-layout {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr) 360px;
  gap: 4px;
  min-height: 0;
  flex: 1;
}

.agent-workspace-layout.is-right-hidden {
  grid-template-columns: 360px minmax(0, 1fr);
}

.agent-workspace-layout.is-right-hidden .agent-workspace-thread.qingchen-thread {
  width: 100%;
  margin: 0;
  padding: 4px 18px 18px;
  box-sizing: border-box;
}

.agent-workspace-layout.is-right-hidden .agent-workspace-log-thread::before {
  display: none;
}

.agent-workspace-layout.is-right-hidden .agent-workspace-thread .qingchen-message-row.is-user,
.agent-workspace-layout.is-right-hidden .agent-workspace-thread .qingchen-message-row.is-assistant {
  width: 100%;
  max-width: none;
}

.agent-workspace-layout.is-right-hidden .agent-workspace-thread .qingchen-message-row.is-assistant {
  gap: 14px;
  padding-left: 6px;
  box-sizing: border-box;
}

.agent-workspace-layout.is-right-hidden .agent-workspace-user-bubble.qingchen-bubble-user {
  max-width: min(58%, 760px);
}

.agent-workspace-layout.is-right-hidden .agent-workspace-answer.qingchen-answer {
  max-width: min(56%, 720px);
}

.agent-workspace-layout.is-right-hidden .agent-workspace-clinical-guide {
  width: min(100%, 900px);
  margin: 0 auto 6px;
}

.agent-workspace-layout.is-right-hidden .agent-workspace-composer-wrap {
  width: min(100%, 900px);
  margin: 6px auto;
}

.agent-workspace-left,
.agent-workspace-right {
  display: grid;
  gap: 0;
  min-height: 0;
  padding: 0;
  border: 1px solid color-mix(in srgb, var(--line) 44%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel-bg) 94%, var(--panel-soft));
  overflow: hidden;
}

.agent-workspace-left {
  grid-template-rows: 44% 56%;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 88%, var(--panel-bg)) 0%,
      color-mix(in srgb, var(--panel-soft) 82%, var(--accent) 3%) 100%
    );
}

.agent-workspace-right {
  grid-template-rows: 58% 42%;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 86%, var(--panel-bg)) 0%,
      color-mix(in srgb, var(--panel-soft) 80%, var(--accent) 4%) 100%
    );
}

.agent-workspace-center {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-height: 0;
  padding: 0;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 98%, var(--panel-soft)) 0%,
      color-mix(in srgb, var(--panel-bg) 95%, var(--panel-soft)) 100%
    );
}

.agent-workspace-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background: transparent;
}

.agent-workspace-function-panel {
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 99%, var(--panel-bg)) 0%,
      color-mix(in srgb, var(--panel-soft) 91%, var(--accent) 3%) 100%
    );
}

.agent-workspace-history-panel {
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 99%, var(--panel-bg)) 0%,
      color-mix(in srgb, var(--panel-soft) 91%, var(--accent) 3%) 100%
    );
}

.agent-workspace-steps-panel {
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 99%, var(--panel-bg)) 0%,
      color-mix(in srgb, var(--panel-soft) 91%, var(--accent) 3%) 100%
    );
}

.agent-workspace-artifacts-panel,
.agent-workspace-artifact-info-panel {
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 99%, var(--panel-bg)) 0%,
      color-mix(in srgb, var(--panel-soft) 91%, var(--accent) 3%) 100%
    );
}

.agent-workspace-left .agent-workspace-panel.panel.light,
.agent-workspace-right .agent-workspace-panel.panel.light {
  padding: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

.agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel,
.agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel {
  position: relative;
  padding-top: 0;
  border-top: 1px solid color-mix(in srgb, var(--line) 40%, transparent);
  box-shadow: none;
}

.agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel::before,
.agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: color-mix(in srgb, var(--line) 28%, transparent);
  box-shadow: none;
  pointer-events: none;
}

.agent-workspace-panel-head,
.agent-workspace-center-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 36px;
  padding: 3px 7px 2px;
  box-sizing: border-box;
  color: color-mix(in srgb, var(--title) 70%, var(--muted));
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.03em;
  background: transparent;
  border-bottom: 1px solid color-mix(in srgb, var(--line) 20%, transparent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, rgba(255, 255, 255, 0.04) 100%, transparent),
    inset 0 -1px 0 color-mix(in srgb, var(--line) 18%, transparent);
}

.agent-workspace-panel-head > span:first-child,
.agent-workspace-center-title {
  display: inline-flex;
  position: relative;
  isolation: isolate;
  align-items: center;
  justify-content: center;
  align-self: center;
  min-height: 20px;
  gap: 8px;
  padding: 0 13px 0 11px;
  border: 1px solid color-mix(in srgb, var(--line) 58%, transparent);
  border-radius: 999px;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 62%, white 3%) 0%,
      color-mix(in srgb, var(--panel-bg) 88%, var(--panel-soft)) 52%,
      color-mix(in srgb, var(--panel-bg) 82%, black 6%) 100%
    );
  color: color-mix(in srgb, var(--title) 88%, var(--muted));
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1;
  transform: translateY(2px);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, rgba(255, 255, 255, 0.12) 100%, transparent),
    inset 0 -1px 0 color-mix(in srgb, rgba(0, 0, 0, 0.18) 100%, transparent),
    0 1px 0 color-mix(in srgb, rgba(255, 255, 255, 0.06) 100%, transparent),
    0 0 0 3px color-mix(in srgb, rgba(255, 255, 255, 0.03) 100%, transparent),
    0 7px 14px rgba(0, 0, 0, 0.12);
}

.agent-workspace-panel-head > span:first-child::before,
.agent-workspace-center-title::before {
  content: '';
  width: 13px;
  height: 13px;
  flex: 0 0 13px;
  border-radius: 4px;
  background:
    radial-gradient(circle at 4px 4px, currentColor 0 1.15px, transparent 1.3px),
    radial-gradient(circle at 9px 4px, currentColor 0 1.15px, transparent 1.3px),
    radial-gradient(circle at 4px 9px, currentColor 0 1.15px, transparent 1.3px),
    linear-gradient(
      180deg,
      color-mix(in srgb, currentColor 12%, rgba(255, 255, 255, 0.22)) 0%,
      color-mix(in srgb, currentColor 8%, transparent) 100%
    );
  border: 1px solid color-mix(in srgb, currentColor 26%, transparent);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    inset 0 -1px 0 rgba(0, 0, 0, 0.14),
    0 1px 2px rgba(0, 0, 0, 0.14);
  opacity: 0.92;
}

.agent-workspace-panel-head > span:first-child::after,
.agent-workspace-center-title::after {
  content: '';
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: -5px;
  height: 7px;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.18) 0%, rgba(0, 0, 0, 0.02) 100%);
  opacity: 0.9;
  z-index: -1;
  pointer-events: none;
}

.agent-workspace-panel-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}

.agent-workspace-panel-icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 1px solid color-mix(in srgb, var(--line) 58%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel-bg) 92%, var(--panel-soft));
  color: color-mix(in srgb, var(--title) 76%, var(--muted));
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    color 0.18s ease,
    transform 0.18s ease;
}

.agent-workspace-panel-icon-button:hover {
  border-color: color-mix(in srgb, var(--accent) 24%, var(--line));
  background: color-mix(in srgb, var(--panel-soft) 72%, var(--panel-bg));
  color: var(--title);
  transform: translateY(-1px);
}

.agent-workspace-function-panel .agent-workspace-panel-head {
  min-height: 42px !important;
  height: 42px !important;
  padding: 0 8px !important;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 88%, var(--panel-bg) 12%) 0%,
      color-mix(in srgb, var(--panel-soft) 76%, black 10%) 100%
    );
}

.agent-workspace-function-panel .agent-workspace-panel-head > span:first-child {
  min-height: 24px !important;
  height: 24px !important;
  padding: 0 14px 0 12px !important;
  line-height: 1 !important;
  font-size: 13px !important;
  justify-content: center;
  border-color: color-mix(in srgb, var(--accent) 18%, var(--line));
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 54%, white 6%) 0%,
      color-mix(in srgb, var(--panel-soft) 88%, var(--panel-bg)) 56%,
      color-mix(in srgb, var(--panel-soft) 80%, black 7%) 100%
    );
  transform: none !important;
}

.agent-workspace-history-panel .agent-workspace-panel-head {
  min-height: 42px !important;
  height: 42px !important;
  padding: 0 8px !important;
  align-items: center !important;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 88%, var(--panel-bg) 12%) 0%,
      color-mix(in srgb, var(--panel-soft) 76%, black 10%) 100%
    );
}

.agent-workspace-history-panel .agent-workspace-panel-head > span:first-child {
  min-height: 24px !important;
  height: 24px !important;
  padding: 0 14px 0 12px !important;
  align-self: center !important;
  line-height: 1 !important;
  font-size: 13px !important;
  justify-content: center;
  border-color: color-mix(in srgb, var(--accent) 14%, var(--line));
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 54%, white 6%) 0%,
      color-mix(in srgb, var(--panel-soft) 88%, var(--panel-bg)) 56%,
      color-mix(in srgb, var(--panel-soft) 80%, black 7%) 100%
    );
  transform: translateY(2px) !important;
}

.agent-workspace-history-panel .agent-workspace-panel-head > span:first-child::after {
  display: none !important;
}

.agent-workspace-artifacts-panel .agent-workspace-panel-head,
.agent-workspace-artifact-info-panel .agent-workspace-panel-head {
  min-height: 42px !important;
  height: 42px !important;
  padding: 0 8px !important;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 88%, var(--panel-bg) 12%) 0%,
      color-mix(in srgb, var(--panel-soft) 76%, black 10%) 100%
    );
}

.agent-workspace-artifacts-panel .agent-workspace-panel-head > span:first-child,
.agent-workspace-artifact-info-panel .agent-workspace-panel-head > span:first-child {
  min-height: 24px !important;
  height: 24px !important;
  padding: 0 14px 0 12px !important;
  line-height: 1 !important;
  font-size: 13px !important;
  justify-content: center;
  border-color: color-mix(in srgb, var(--accent) 14%, var(--line));
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 54%, white 6%) 0%,
      color-mix(in srgb, var(--panel-soft) 88%, var(--panel-bg)) 56%,
      color-mix(in srgb, var(--panel-soft) 80%, black 7%) 100%
    );
  transform: none !important;
}

.agent-workspace-center-head {
  justify-content: flex-start !important;
  gap: 8px !important;
  min-height: 42px !important;
  height: 42px !important;
  padding: 0 8px !important;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 94%, black 6%) 0%,
      color-mix(in srgb, var(--panel-bg) 88%, black 12%) 100%
    );
}

.agent-workspace-center-title {
  min-height: 24px !important;
  height: 24px !important;
  padding: 0 14px 0 12px !important;
  line-height: 1 !important;
  font-size: 13px !important;
  justify-content: center;
  border-color: color-mix(in srgb, var(--accent) 14%, var(--line));
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 62%, white 5%) 0%,
      color-mix(in srgb, var(--panel-bg) 92%, var(--panel-soft)) 56%,
      color-mix(in srgb, var(--panel-bg) 84%, black 7%) 100%
    );
  transform: none !important;
}

.agent-workspace-steps-panel .agent-workspace-panel-head {
  min-height: 42px !important;
  height: 42px !important;
  padding: 0 8px !important;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 88%, var(--panel-bg) 12%) 0%,
      color-mix(in srgb, var(--panel-soft) 76%, black 10%) 100%
    );
}

.agent-workspace-steps-panel .agent-workspace-panel-head > span:first-child {
  min-height: 24px !important;
  height: 24px !important;
  padding: 0 14px 0 12px !important;
  line-height: 1 !important;
  font-size: 13px !important;
  justify-content: center;
  border-color: color-mix(in srgb, var(--accent) 14%, var(--line));
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 54%, white 6%) 0%,
      color-mix(in srgb, var(--panel-soft) 88%, var(--panel-bg)) 56%,
      color-mix(in srgb, var(--panel-soft) 80%, black 7%) 100%
    );
  transform: none !important;
}

.agent-workspace-context-banner {
  display: flex;
  align-items: center;
  min-height: 38px;
  padding: 0 14px;
  border-bottom: 1px solid color-mix(in srgb, var(--line) 18%, transparent);
  background: color-mix(in srgb, #f59e0b 10%, var(--panel-bg));
  color: color-mix(in srgb, #a16207 78%, var(--title));
  font-size: 12px;
  font-weight: 600;
}


.agent-workspace-center-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
}

.agent-workspace-center-head-main {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 0 0 auto;
}

.agent-workspace-center-context {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  margin-left: 0;
  flex-wrap: nowrap;
  white-space: nowrap;
  overflow: hidden;
  flex: 0 1 auto;
}

.agent-workspace-openclaw-user-pill {
  display: inline-flex;
  align-items: center;
  max-width: 148px;
  min-height: 24px;
  padding: 0 8px;
  border: 1px solid color-mix(in srgb, var(--line) 44%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-soft) 80%, transparent);
  color: var(--title);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.agent-workspace-openclaw-select {
  width: 152px;
}

.agent-workspace-openclaw-select:deep(.el-select__wrapper) {
  min-height: 28px;
  border-radius: 9px;
  background: color-mix(in srgb, var(--panel-soft) 84%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--line) 36%, transparent);
}

.agent-workspace-openclaw-select:deep(.el-select__selected-item),
.agent-workspace-openclaw-select:deep(.el-select__placeholder),
.agent-workspace-openclaw-select:deep(.el-select__caret) {
  color: var(--title);
  font-size: 12px;
}

.agent-workspace-openclaw-context-main {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex-wrap: nowrap;
  white-space: nowrap;
  flex: 0 1 auto;
  overflow: hidden;
}

.agent-workspace-openclaw-context-field {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.agent-workspace-openclaw-context-field-label {
  color: var(--muted);
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.agent-workspace-openclaw-model-pill {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border: 1px solid color-mix(in srgb, var(--line) 44%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-soft) 76%, transparent);
  color: var(--title);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 260px;
}

.agent-workspace-openclaw-status-group {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-wrap: nowrap;
  white-space: nowrap;
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
}

.agent-workspace-openclaw-status-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 24px;
  padding: 0 6px;
  border: 1px solid color-mix(in srgb, var(--line) 40%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-soft) 70%, transparent);
}

.agent-workspace-openclaw-status-label {
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
}

.agent-workspace-task-strip {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 16px 10px;
  margin: 0 0 8px;
  border-bottom: 1px solid color-mix(in srgb, var(--line) 14%, transparent);
  background: color-mix(in srgb, var(--panel-soft) 26%, transparent);
}

.agent-workspace-task-strip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.agent-workspace-task-strip-title {
  color: var(--title);
  font-size: 12px;
  font-weight: 700;
}

.agent-workspace-task-strip-copy {
  color: var(--muted);
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.agent-workspace-task-strip-track {
  display: flex;
  align-items: stretch;
  gap: 8px;
  overflow-x: auto;
}

.agent-workspace-task-strip-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid color-mix(in srgb, var(--line) 22%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-bg) 90%, var(--panel-soft));
  color: var(--muted);
  flex: 0 0 auto;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    color 0.18s ease,
    transform 0.18s ease;
}

.agent-workspace-task-strip-item.is-static {
  cursor: default;
}

.agent-workspace-task-strip-item:not(.is-static):hover {
  border-color: color-mix(in srgb, var(--accent) 24%, var(--line));
  color: var(--title);
  transform: translateY(-1px);
}

.agent-workspace-task-strip-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-soft) 86%, transparent);
  color: inherit;
  font-size: 11px;
  font-weight: 700;
}

.agent-workspace-task-strip-label {
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.agent-workspace-task-strip-item.is-active,
.agent-workspace-task-strip-item.is-running {
  border-color: color-mix(in srgb, var(--accent) 30%, var(--line));
  background: color-mix(in srgb, var(--accent) 10%, var(--panel-bg));
  color: var(--title);
}

.agent-workspace-task-strip-item.is-done,
.agent-workspace-task-strip-item.is-success {
  border-color: color-mix(in srgb, #22c55e 26%, var(--line));
  background: color-mix(in srgb, #22c55e 10%, var(--panel-bg));
  color: color-mix(in srgb, #22c55e 72%, var(--title));
}

.agent-workspace-task-strip-item.is-pending {
  opacity: 0.74;
}

.agent-workspace-task-strip-item.is-waiting_input {
  border-color: color-mix(in srgb, #f59e0b 28%, var(--line));
  background: color-mix(in srgb, #f59e0b 10%, var(--panel-bg));
  color: color-mix(in srgb, #f59e0b 72%, var(--title));
}

.agent-workspace-function-groups,
.agent-workspace-history-list,
.agent-workspace-step-list,
.agent-workspace-artifact-list {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  gap: 0;
  min-height: 0;
  padding: 5px;
  overflow: auto;
}

.agent-workspace-function-groups {
  background: color-mix(in srgb, var(--panel-bg) 88%, var(--panel-soft));
}

.agent-workspace-history-list {
  background: color-mix(in srgb, var(--panel-bg) 88%, var(--panel-soft));
}

.agent-workspace-step-list {
  background: color-mix(in srgb, var(--panel-bg) 88%, var(--panel-soft));
}

.agent-workspace-artifact-list {
  background: color-mix(in srgb, var(--panel-bg) 88%, var(--panel-soft));
}

.agent-workspace-function-panel .agent-workspace-function-groups,
.agent-workspace-steps-panel .agent-workspace-step-list {
  padding-bottom: 4px;
}

.agent-workspace-history-panel .agent-workspace-history-list,
.agent-workspace-artifacts-panel .agent-workspace-artifact-list {
  padding-top: 4px;
  padding-bottom: 4px;
}

.agent-workspace-steps-panel > .agent-workspace-empty-copy,
.agent-workspace-artifacts-panel > .agent-workspace-empty-copy,
.agent-workspace-artifact-info-panel > .agent-workspace-empty-copy {
  flex: 1 1 auto;
  display: flex;
  align-items: flex-start;
  padding: 12px 10px;
}

.agent-workspace-agent-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-bottom: 4px;
}

.agent-workspace-common-agent-list {
  gap: 8px;
}

.agent-workspace-agent-card {
  display: grid;
  gap: 6px;
  width: 100%;
  padding: 11px 12px;
  border: 1px solid color-mix(in srgb, var(--line) 34%, transparent);
  border-radius: 12px;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 94%, white 4%) 0%,
      color-mix(in srgb, var(--panel-soft) 70%, var(--panel-bg) 30%) 100%
    );
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;
}

.agent-workspace-agent-card:hover {
  border-color: color-mix(in srgb, var(--accent) 24%, var(--line));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 10px 20px rgba(15, 23, 42, 0.08);
  transform: translateY(-1px);
}

.agent-workspace-agent-card-name {
  color: var(--title);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.2;
}

.agent-workspace-agent-card-summary {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.5;
}

.agent-workspace-agent-card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: color-mix(in srgb, var(--title) 68%, var(--muted));
  font-size: 10px;
  font-weight: 600;
}

.agent-workspace-agent-name,
.agent-workspace-history-group-title {
  padding: 6px 8px 4px;
  color: color-mix(in srgb, var(--title) 62%, var(--muted) 38%);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.agent-workspace-entry {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  padding: 8px 10px 7px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background 0.18s ease,
    border-color 0.18s ease;
}

.agent-workspace-entry:hover,
.agent-workspace-history-item:hover,
.agent-workspace-side-action:hover {
  background: color-mix(in srgb, var(--panel-soft) 58%, var(--panel-bg));
  border-color: color-mix(in srgb, var(--line) 32%, transparent);
}

.agent-workspace-entry-name,
.agent-workspace-history-title,
.agent-workspace-step-title,
.agent-workspace-artifact-title {
  color: var(--title);
  font-size: 12px;
  font-weight: 700;
}

.agent-workspace-entry-summary,
.agent-workspace-entry-kind,
.agent-workspace-history-sub,
.agent-workspace-step-detail,
.agent-workspace-step-status,
.agent-workspace-artifact-meta,
.agent-workspace-empty-copy,
.agent-workspace-run-history-item {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.45;
}

.agent-workspace-history-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.agent-workspace-agent-picker {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.agent-workspace-agent-picker-card {
  display: grid;
  gap: 8px;
  width: 100%;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--line) 32%, transparent);
  border-radius: 14px;
  background: color-mix(in srgb, var(--panel-bg) 96%, var(--panel-soft));
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;
}

.agent-workspace-agent-picker-card:hover {
  border-color: color-mix(in srgb, var(--accent) 28%, var(--line));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 10px 20px rgba(15, 23, 42, 0.08);
  transform: translateY(-1px);
}

.agent-workspace-agent-picker-card.active {
  border-color: color-mix(in srgb, var(--accent) 36%, var(--line));
  background: color-mix(in srgb, var(--accent) 8%, var(--panel-bg));
}

.agent-workspace-agent-picker-name {
  color: var(--title);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.3;
}

.agent-workspace-agent-picker-summary {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.55;
}

.agent-workspace-agent-picker-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: color-mix(in srgb, var(--title) 70%, var(--muted));
  font-size: 11px;
  font-weight: 600;
}

.agent-workspace-agent-picker-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: fit-content;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--accent) 22%, var(--line));
  background: color-mix(in srgb, var(--panel-bg) 92%, var(--panel-soft));
  color: color-mix(in srgb, var(--title) 84%, var(--muted));
  font-size: 11px;
  font-weight: 700;
}

.agent-workspace-agent-picker-action.remove {
  border-color: rgba(220, 96, 96, 0.24);
  color: #c85f5f;
}

.agent-workspace-history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.agent-workspace-history-item.active {
  background: color-mix(in srgb, var(--accent) 4%, var(--panel-bg));
  border-color: color-mix(in srgb, var(--accent) 12%, var(--line));
  box-shadow: inset 2px 0 0 color-mix(in srgb, var(--accent) 52%, transparent);
}

.agent-workspace-history-item-main {
  min-width: 0;
}

.agent-workspace-history-scope {
  margin-top: 3px;
  color: color-mix(in srgb, var(--muted) 92%, var(--title) 8%);
  font-size: 10px;
  line-height: 1.45;
}

.agent-workspace-history-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  flex-shrink: 0;
}

.agent-workspace-history-action {
  color: color-mix(in srgb, var(--accent) 76%, var(--muted));
  font-size: 10px;
}

.agent-workspace-recurring-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.agent-workspace-run-history {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-left: 10px;
  padding-left: 12px;
}

.agent-workspace-run-history::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 2px;
  bottom: 2px;
  width: 1px;
  background: color-mix(in srgb, var(--line) 30%, transparent);
}

.agent-workspace-run-history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.agent-workspace-center-stage {
  position: relative;
  min-height: 0;
  overflow: auto;
  padding: 8px 14px 14px;
  -ms-overflow-style: none;
  scrollbar-width: none;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 100%, var(--panel-soft)) 0%,
      color-mix(in srgb, var(--panel-bg) 97%, var(--panel-soft)) 100%
    );
}

.agent-workspace-center-stage::-webkit-scrollbar {
  width: 0;
  height: 0;
}

.agent-workspace-hot-summary,
.agent-workspace-hot-topics {
  width: min(100%, 900px);
  margin: 0 auto 10px;
}

.agent-workspace-hot-summary {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(240px, 0.9fr);
  gap: 10px;
}

.agent-workspace-hot-summary-main,
.agent-workspace-hot-metric-grid,
.agent-workspace-hot-artifact-overview,
.agent-workspace-hot-side-overview {
  border: 1px solid color-mix(in srgb, var(--line) 24%, transparent);
  border-radius: 12px;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 96%, var(--panel-soft)) 0%,
      color-mix(in srgb, var(--panel-bg) 88%, var(--panel-soft)) 100%
    );
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, rgba(255, 255, 255, 0.08) 100%, transparent),
    0 8px 18px rgba(15, 23, 42, 0.06);
}

.agent-workspace-hot-summary-main {
  padding: 12px 14px;
}

.agent-workspace-hot-summary-title,
.agent-workspace-hot-side-title {
  color: var(--title);
  font-size: 12px;
  font-weight: 700;
}

.agent-workspace-hot-summary-copy,
.agent-workspace-hot-delta,
.agent-workspace-hot-topic-summary,
.agent-workspace-hot-artifact-topic-copy {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.55;
}

.agent-workspace-hot-summary-copy {
  margin-top: 6px;
}

.agent-workspace-hot-scope-list,
.agent-workspace-step-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.agent-workspace-hot-scope-chip,
.agent-workspace-step-metric-chip {
  display: inline-flex;
  align-items: center;
  min-height: 20px;
  padding: 0 8px;
  border: 1px solid color-mix(in srgb, var(--line) 24%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-bg) 90%, var(--panel-soft));
  color: color-mix(in srgb, var(--title) 80%, var(--muted));
  font-size: 10px;
  white-space: nowrap;
}

.agent-workspace-hot-scope-chip.is-primary {
  border-color: color-mix(in srgb, var(--accent) 22%, var(--line));
  color: var(--title);
}

.agent-workspace-hot-scope-chip.is-soft {
  opacity: 0.9;
}

.agent-workspace-hot-delta {
  margin-top: 8px;
}

.agent-workspace-hot-metric-grid,
.agent-workspace-hot-side-grid {
  display: grid;
  gap: 8px;
}

.agent-workspace-hot-metric-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding: 10px;
}

.agent-workspace-hot-metric-card,
.agent-workspace-hot-side-card {
  border: 1px solid color-mix(in srgb, var(--line) 20%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, var(--panel-bg) 96%, var(--panel-soft));
  padding: 9px 10px;
}

.agent-workspace-hot-metric-label {
  color: var(--muted);
  font-size: 10px;
}

.agent-workspace-hot-metric-value {
  margin-top: 4px;
  color: var(--title);
  font-size: 16px;
  font-weight: 700;
}

.agent-workspace-hot-metric-card.tone-blue,
.agent-workspace-hot-side-card.tone-blue {
  border-color: rgba(95, 135, 255, 0.2);
}

.agent-workspace-hot-metric-card.tone-green,
.agent-workspace-hot-side-card.tone-green {
  border-color: rgba(86, 181, 123, 0.2);
}

.agent-workspace-hot-metric-card.tone-orange,
.agent-workspace-hot-side-card.tone-orange {
  border-color: rgba(215, 154, 84, 0.2);
}

.agent-workspace-hot-metric-card.tone-violet,
.agent-workspace-hot-side-card.tone-violet {
  border-color: rgba(133, 110, 255, 0.18);
}

.agent-workspace-hot-topics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.agent-workspace-hot-topic-card {
  border: 1px solid color-mix(in srgb, var(--line) 24%, transparent);
  border-radius: 12px;
  padding: 10px 12px;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 96%, var(--panel-soft)) 0%,
      color-mix(in srgb, var(--panel-bg) 88%, var(--panel-soft)) 100%
    );
}

.agent-workspace-hot-topic-head,
.agent-workspace-hot-artifact-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.agent-workspace-hot-topic-title,
.agent-workspace-hot-artifact-topic-title {
  color: var(--title);
  font-size: 12px;
  font-weight: 700;
}

.agent-workspace-hot-topic-trend {
  display: inline-flex;
  align-items: center;
  min-height: 20px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
}

.agent-workspace-hot-topic-trend.is-new {
  background: rgba(95, 135, 255, 0.12);
  color: #7f97ff;
}

.agent-workspace-hot-topic-trend.is-up {
  background: rgba(86, 181, 123, 0.14);
  color: #67c88c;
}

.agent-workspace-hot-topic-trend.is-steady {
  background: rgba(255, 255, 255, 0.08);
  color: var(--muted);
}

.agent-workspace-hot-topic-trend.is-down {
  background: rgba(215, 154, 84, 0.14);
  color: #d7ab58;
}

.agent-workspace-hot-topic-summary,
.agent-workspace-hot-topic-meta {
  margin-top: 6px;
}

.agent-workspace-hot-topic-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--muted);
  font-size: 10px;
}

.agent-workspace-thread.qingchen-thread {
  position: relative;
  width: 100%;
  margin: 0;
  padding: 4px 18px 18px;
  box-sizing: border-box;
}

.agent-workspace-log-thread::before {
  display: none;
}

.agent-workspace-thread .qingchen-thread-item {
  position: relative;
  width: 100%;
  padding: 3px 0 7px;
  box-sizing: border-box;
}

.agent-workspace-thread .qingchen-message-row.is-assistant {
  align-items: flex-end;
  gap: 14px;
  width: 100%;
  box-sizing: border-box;
}

.agent-workspace-thread .qingchen-message-row.is-user {
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  gap: 12px;
  width: 100%;
  max-width: none;
  box-sizing: border-box;
}

.agent-workspace-user-bubble.qingchen-bubble-user {
  width: fit-content;
  min-width: min(168px, calc(100% - 56px));
  max-width: min(56%, 560px);
  padding: 13px 16px;
  border-radius: 18px 18px 10px 18px;
  border: 1px solid rgba(158, 187, 227, 0.42);
  background: linear-gradient(180deg, #d9e8ff 0%, #cfe1fb 100%);
  color: var(--title);
  box-shadow:
    0 10px 24px rgba(124, 156, 215, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.58);
}

.agent-workspace-answer.qingchen-answer {
  width: fit-content;
  min-width: min(216px, calc(100% - 56px));
  max-width: min(62%, 680px);
  padding: 12px 14px;
  border-radius: 18px 18px 18px 10px;
  border: 1px solid color-mix(in srgb, var(--line) 70%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 98%, var(--panel-soft) 2%);
  box-shadow:
    0 8px 20px rgba(15, 23, 42, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.76);
  transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
}

.agent-workspace-answer.qingchen-answer.is-ai {
  border-left: none;
}

.agent-workspace-answer.qingchen-answer.is-system {
  border-left: none;
  background: color-mix(in srgb, #fff6e6 34%, var(--panel-bg));
}

.agent-workspace-message-avatar.qingchen-message-avatar {
  position: relative;
  z-index: 1;
  align-self: flex-end;
  width: 32px;
  height: 32px;
  flex-basis: 32px;
  border-radius: 8px;
  font-size: 10px;
  box-shadow: none;
}

.agent-workspace-message-avatar.qingchen-message-avatar.is-ai {
  background: color-mix(in srgb, var(--green) 12%, var(--panel-bg));
  border-color: color-mix(in srgb, var(--green) 22%, var(--line));
  box-shadow: 0 0 0 8px var(--aw-center-stage);
}

.agent-workspace-message-avatar.qingchen-message-avatar.is-system {
  background: color-mix(in srgb, var(--accent) 8%, var(--panel-bg));
  border-color: color-mix(in srgb, var(--accent) 16%, var(--line));
  color: color-mix(in srgb, var(--title) 78%, var(--muted));
  box-shadow: 0 0 0 8px var(--aw-center-stage);
}

.agent-workspace-message-avatar.qingchen-message-avatar.is-user {
  width: 44px;
  height: 44px;
  flex-basis: 44px;
  border-radius: 14px;
  border: 1px solid rgba(158, 187, 227, 0.42);
  background: linear-gradient(180deg, #cbdfff 0%, #bdd5fb 100%);
  color: #ffffff;
  box-shadow:
    0 8px 18px rgba(106, 136, 176, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.34);
}

.agent-workspace-message-avatar.qingchen-message-avatar.is-user :deep(svg) {
  width: 18px;
  height: 18px;
}

.agent-workspace-user-bubble :deep(.qingchen-answer-head),
.agent-workspace-answer :deep(.qingchen-answer-head) {
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 4px;
}

.agent-workspace-user-bubble :deep(.qingchen-user-head) {
  justify-content: flex-start;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 700;
  color: #35506f;
}

.agent-workspace-user-bubble :deep(.qingchen-user-head span:last-child) {
  color: rgba(53, 80, 111, 0.78);
  font-size: 12px;
  font-weight: 600;
}

.agent-workspace-user-bubble :deep(.qingchen-answer-name),
.agent-workspace-answer :deep(.qingchen-answer-name) {
  font-size: 12px;
  font-weight: 700;
}

.agent-workspace-answer :deep(.qingchen-answer-main.is-inline) {
  align-items: baseline;
  gap: 10px;
  white-space: nowrap;
}

.agent-workspace-user-bubble :deep(.qingchen-answer-meta),
.agent-workspace-answer :deep(.qingchen-answer-meta) {
  font-size: 11px;
}

.agent-workspace-user-bubble :deep(.el-tag),
.agent-workspace-answer :deep(.el-tag) {
  height: 20px;
  padding: 0 7px;
  font-size: 10px;
}

.agent-workspace-answer :deep(.model-badge.agent-workspace-guide-badge) {
  color: #9a5b00;
  background: #fff1d6;
  border-color: #f2c98c;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 1px 2px rgba(154, 91, 0, 0.08);
}

.agent-workspace-user-bubble .qingchen-user-attachments {
  margin-bottom: 10px;
  gap: 6px;
}

.agent-workspace-user-bubble .qingchen-user-attachment {
  min-height: 34px;
  padding: 0 13px;
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.56);
  border: 1px solid rgba(148, 177, 218, 0.42);
  color: #223247;
  font-size: 12px;
  font-weight: 650;
  line-height: 1.35;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.6),
    0 2px 6px rgba(73, 96, 132, 0.06);
}

.agent-workspace-user-bubble :deep(.qingchen-bubble-text),
.agent-workspace-answer :deep(.qingchen-answer-summary) {
  margin-top: 2px;
  color: var(--title);
  font-size: 14px;
  line-height: 1.75;
}

.agent-workspace-user-bubble :deep(.qingchen-bubble-text) {
  color: #1f3145;
  font-weight: 500;
}

.agent-workspace-composer-wrap {
  position: relative;
  margin: 6px;
  border: 1px solid color-mix(in srgb, var(--line) 68%, transparent);
  border-radius: 14px;
  overflow: hidden;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-soft) 88%, var(--panel-bg)) 0%,
      color-mix(in srgb, var(--panel-soft) 82%, var(--accent) 2%) 100%
    );
  box-shadow:
    0 8px 20px rgba(9, 18, 34, 0.14),
    inset 0 1px 0 color-mix(in srgb, rgba(255, 255, 255, 0.1) 100%, transparent);
}

.agent-workspace-composer-wrap::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, rgba(255, 255, 255, 0.08) 100%, transparent);
  pointer-events: none;
}

.agent-workspace-composer-panel:deep(.qingchen-composer) {
  position: relative;
  padding-bottom: 8px;
}

.agent-workspace-composer-panel:deep(.qingchen-composer-header) {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  min-height: 34px;
  margin: 0;
  padding: 8px 8px 4px;
}

.agent-workspace-composer-panel:deep(.qingchen-composer-title) {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  min-height: 0;
  height: auto;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--title);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.2;
  box-shadow: none;
}

.agent-workspace-composer-panel:deep(.qingchen-composer-actions) {
  display: grid;
  grid-template-columns: auto auto auto;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 0 1 auto;
  justify-content: flex-start;
}

.agent-workspace-composer-panel:deep(.qingchen-composer-select) {
  width: 220px;
  max-width: 220px;
  justify-self: start;
}

.agent-workspace-composer-panel:deep(.qingchen-composer-select .el-select__wrapper) {
  min-height: 30px;
  border-radius: 9px;
  border: 1px solid color-mix(in srgb, var(--line) 90%, transparent) !important;
  background: color-mix(in srgb, var(--panel-bg) 92%, var(--panel-alt) 8%) !important;
  box-shadow: none !important;
}

.agent-workspace-composer-panel:deep(.qingchen-composer-select .el-select__selected-item),
.agent-workspace-composer-panel:deep(.qingchen-composer-select .el-select__placeholder),
.agent-workspace-composer-panel:deep(.qingchen-composer-select .el-select__caret) {
  color: var(--title) !important;
}

.agent-workspace-composer-panel:deep(.qingchen-composer-tool) {
  height: 30px;
  padding: 0 12px;
  border-radius: 9px;
  justify-content: center;
  border-color: color-mix(in srgb, var(--line) 90%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 92%, var(--panel-alt) 8%);
  color: color-mix(in srgb, var(--muted) 76%, #d7deeb 24%);
  font-size: 12px;
}

.agent-workspace-composer-panel:deep(.qingchen-composer-tool:hover) {
  color: var(--title);
  border-color: color-mix(in srgb, var(--accent) 20%, var(--line));
}

.agent-workspace-composer-panel:deep(.qingchen-composer-bar.is-compact) {
  border: 1px solid color-mix(in srgb, var(--line) 74%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 96%, var(--panel-alt) 4%);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, rgba(255, 255, 255, 0.12) 100%, transparent),
    0 4px 12px rgba(9, 18, 34, 0.05);
}

.agent-workspace-composer-panel:deep(.qingchen-composer-prefix.is-compact) {
  border: 1px solid color-mix(in srgb, var(--line) 68%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 92%, var(--panel-soft) 8%);
  box-shadow: none;
}

.agent-workspace-composer-panel:deep(.qingchen-composer-field .el-textarea__inner) {
  color: var(--title);
  caret-color: color-mix(in srgb, var(--accent) 78%, white 22%);
}

.agent-workspace-composer-panel:deep(.qingchen-composer-field .el-textarea__inner::placeholder) {
  color: color-mix(in srgb, var(--muted) 84%, #9ca9bc 16%);
}

.agent-workspace-composer-panel:deep(.qingchen-send-button.is-compact) {
  border: 1px solid color-mix(in srgb, rgba(255, 255, 255, 0.12) 100%, transparent);
  box-shadow: 0 6px 14px rgba(88, 102, 235, 0.18);
}

.agent-workspace-composer-panel:deep(.qingchen-composer-files.is-compact) {
  margin: 0;
  padding: 0 8px 8px;
  gap: 8px;
}

.agent-workspace-composer-panel:deep(.qingchen-composer-section-label) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 22px;
  height: 22px;
  padding: 0 10px;
  border: 1px solid color-mix(in srgb, var(--line) 58%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-bg) 92%, var(--panel-soft));
  color: color-mix(in srgb, var(--title) 88%, var(--muted));
  font-size: 10px !important;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.02em;
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--panel-bg) 56%, white 10%),
    0 0 0 1px color-mix(in srgb, rgba(255, 255, 255, 0.05) 100%, transparent);
}

.agent-workspace-composer-panel:deep(.qingchen-composer-file-source) {
  min-height: 18px;
  padding: 0 6px;
  border: 1px solid color-mix(in srgb, var(--line) 24%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 90%, var(--panel-soft));
  color: color-mix(in srgb, var(--title) 76%, var(--muted));
  font-size: 10px;
  font-weight: 600;
}

.agent-workspace-empty-state {
  display: grid;
  place-items: center;
  height: 100%;
  color: var(--muted);
  font-size: 13px;
}

.agent-workspace-step-item {
  display: grid;
  grid-template-columns: 16px minmax(0, 1fr) auto;
  align-items: start;
  gap: 9px;
  padding: 8px 10px;
  border-top: 1px solid color-mix(in srgb, var(--line) 18%, transparent);
  border-radius: 0;
  background: transparent;
}

.agent-workspace-step-item:first-child {
  border-top: 0;
}

.agent-workspace-step-item.is-running {
  background: linear-gradient(90deg, rgba(215, 154, 84, 0.06) 0%, transparent 44%);
}

.agent-workspace-step-item.is-success {
  background: linear-gradient(90deg, rgba(86, 181, 123, 0.05) 0%, transparent 40%);
}

.agent-workspace-step-item.is-waiting_input {
  background: linear-gradient(90deg, rgba(95, 135, 255, 0.06) 0%, transparent 44%);
}

.agent-workspace-step-index {
  display: grid;
  place-items: center;
  width: 14px;
  height: 14px;
  margin-top: 2px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--line) 44%, transparent);
  background: transparent;
  color: color-mix(in srgb, var(--title) 72%, var(--muted));
  font-size: 9px;
  font-weight: 700;
}

.agent-workspace-step-item.is-running .agent-workspace-step-index {
  background: rgba(215, 154, 84, 0.18);
  color: #e5bf7e;
}

.agent-workspace-step-item.is-success .agent-workspace-step-index {
  background: rgba(86, 181, 123, 0.18);
  color: #78cf9a;
}

.agent-workspace-step-item.is-waiting_input .agent-workspace-step-index {
  background: rgba(95, 135, 255, 0.18);
  color: #8aa9ff;
}

.agent-workspace-step-main,
.agent-workspace-artifact-main {
  min-width: 0;
}

.agent-workspace-step-detail {
  margin-top: 2px;
}

.agent-workspace-step-status {
  min-width: 50px;
  padding-top: 2px;
  text-align: right;
  white-space: nowrap;
  font-size: 10px;
}

.agent-workspace-artifact-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 10px;
  border-top: 1px solid color-mix(in srgb, var(--line) 18%, transparent);
  border-radius: 0;
  background: transparent;
}

.agent-workspace-artifact-item:first-child {
  border-top: 0;
}

.agent-workspace-hot-side-overview {
  margin: 2px 6px 10px;
  padding: 10px;
}

.agent-workspace-hot-side-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-top: 8px;
}

.agent-workspace-hot-side-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 9px;
  font-size: 10px;
  color: var(--muted);
}

.agent-workspace-hot-side-card strong {
  color: var(--title);
  font-size: 12px;
}

.agent-workspace-hot-artifact-overview {
  margin: 2px 6px 10px;
  padding: 10px;
}

.agent-workspace-hot-artifact-head {
  color: var(--muted);
  font-size: 10px;
}

.agent-workspace-hot-artifact-topic + .agent-workspace-hot-artifact-topic {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid color-mix(in srgb, var(--line) 18%, transparent);
}

.agent-workspace-artifact-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.agent-workspace-artifact-actions :deep(.el-button) {
  min-height: 22px;
  padding: 0 1px;
  font-size: 11px;
  color: color-mix(in srgb, var(--title) 74%, var(--muted));
}

.agent-workspace-editor-stage {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  padding: 10px 12px;
}

.agent-workspace-editor-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.agent-workspace-editor-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--title);
  font-size: 12px;
}

.agent-workspace-editor-actions {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.agent-workspace-editor-input :deep(textarea) {
  min-height: 520px !important;
  font-family: 'SFMono-Regular', 'Menlo', 'Consolas', monospace;
  line-height: 1.65;
}

.agent-workspace-info-list,
.agent-workspace-action-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
}

.agent-workspace-info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--muted);
  font-size: 11px;
}

.agent-workspace-side-action {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--title);
  text-align: left;
  cursor: pointer;
}

.agent-workspace-topbar-actions :deep(.el-button) {
  min-height: 28px;
  padding: 0 10px;
  border-radius: 7px;
  border-color: color-mix(in srgb, var(--line) 40%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 96%, transparent);
  color: color-mix(in srgb, var(--title) 80%, var(--muted));
  font-size: 11px;
  box-shadow: none;
}

.agent-workspace-topbar-actions :deep(.el-button:hover) {
  border-color: color-mix(in srgb, var(--line) 54%, transparent);
  background: color-mix(in srgb, var(--panel-soft) 54%, var(--panel-bg));
  color: var(--title);
}

.agent-workspace-dialog-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.agent-workspace-dialog-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
}

.agent-workspace-page.agent-workspace-theme-light {
  --aw-bg: #f4f7fb;
  --aw-topbar-bg: #ffffff;
  --aw-topbar-border: rgba(148, 163, 184, 0.24);
  --aw-side-shell: #f8fafc;
  --aw-side-shell-soft: #f4f7fb;
  --aw-side-panel: #ffffff;
  --aw-side-panel-soft: #fbfdff;
  --aw-center-shell: #ffffff;
  --aw-center-stage: #fbfdff;
  --aw-composer: #ffffff;
  --aw-head-deep: #f4f7fb;
  --aw-head-soft: #edf2f7;
  --aw-list-deep: #ffffff;
  --aw-list-soft: #fbfdff;
  --aw-card: #ffffff;
  --aw-card-soft: #f8fafc;
  --aw-chip-bg: #f6f9fc;
  --aw-chip-border: rgba(148, 163, 184, 0.28);
  --aw-chip-text: #334155;
  --aw-line: rgba(148, 163, 184, 0.18);
  --aw-line-strong: rgba(100, 116, 139, 0.24);
  --aw-shadow: rgba(15, 23, 42, 0.06);
  background:
    radial-gradient(circle at 0% 0%, rgba(96, 165, 250, 0.06) 0%, rgba(96, 165, 250, 0) 24%),
    radial-gradient(circle at 100% 0%, rgba(148, 163, 184, 0.05) 0%, rgba(148, 163, 184, 0) 20%),
    linear-gradient(180deg, #f8fafc 0%, #f2f6fb 100%) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-topbar.panel.light {
  border-color: var(--aw-topbar-border) !important;
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.86),
    0 8px 18px rgba(15, 23, 42, 0.05) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-center.panel.light {
  border-color: rgba(148, 163, 184, 0.2) !important;
  background: linear-gradient(180deg, #ffffff 0%, #fbfdff 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.84),
    0 10px 24px rgba(15, 23, 42, 0.05) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-left,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-right {
  border-color: rgba(148, 163, 184, 0.18) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.8),
    0 8px 20px rgba(15, 23, 42, 0.045) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-left {
  background: linear-gradient(180deg, #f8fbfe 0%, #f4f7fb 100%) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-right {
  background: linear-gradient(180deg, #f8fbfe 0%, #f3f7fb 100%) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-function-panel,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-steps-panel {
  background: linear-gradient(180deg, #ffffff 0%, #fbfdff 100%) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-history-panel,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-artifacts-panel,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-artifact-info-panel {
  background: linear-gradient(180deg, #ffffff 0%, #f9fbfe 100%) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-function-panel .agent-workspace-panel-head,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-steps-panel .agent-workspace-panel-head,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-history-panel .agent-workspace-panel-head,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-artifacts-panel .agent-workspace-panel-head,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-artifact-info-panel .agent-workspace-panel-head {
  background: linear-gradient(180deg, #f8fbfe 0%, #eef4fa 100%) !important;
  border-bottom-color: rgba(148, 163, 184, 0.18) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    inset 0 -1px 0 rgba(148, 163, 184, 0.08) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-center-head {
  background: linear-gradient(180deg, #f8fbfe 0%, #eef4fa 100%) !important;
  border-bottom-color: rgba(148, 163, 184, 0.18) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    inset 0 -1px 0 rgba(148, 163, 184, 0.08) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel {
  border-top-color: rgba(148, 163, 184, 0.14) !important;
  box-shadow: inset 0 4px 0 #f3f7fb !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel::before,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel::before {
  height: 4px !important;
  background: linear-gradient(180deg, #f5f8fc 0%, #edf3f8 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.88),
    inset 0 -1px 0 rgba(148, 163, 184, 0.06) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-panel-head > span:first-child,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-center-title {
  border-color: var(--aw-chip-border) !important;
  background: linear-gradient(180deg, #ffffff 0%, #f3f7fb 100%) !important;
  color: var(--aw-chip-text) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.94) !important,
    inset 0 -1px 0 rgba(148, 163, 184, 0.08) !important,
    0 2px 6px rgba(15, 23, 42, 0.05) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-panel-head > span:first-child::after,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-center-title::after {
  background: linear-gradient(180deg, rgba(148, 163, 184, 0.1) 0%, rgba(148, 163, 184, 0.02) 100%) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-panel-icon-button {
  border-color: rgba(148, 163, 184, 0.18);
  background: linear-gradient(180deg, #ffffff 0%, #f3f7fb 100%);
  color: #55687d;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.98),
    0 2px 6px rgba(15, 23, 42, 0.04);
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-panel-icon-button:hover {
  border-color: rgba(96, 165, 250, 0.24);
  background: linear-gradient(180deg, #ffffff 0%, #eef6ff 100%);
  color: #233142;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-function-groups,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-step-list {
  background: linear-gradient(180deg, #ffffff 0%, #fbfdff 100%) !important;
  box-shadow:
    inset 0 0 0 1px rgba(148, 163, 184, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.9) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-card,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-picker-card {
  border-color: rgba(148, 163, 184, 0.16);
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.94),
    0 4px 12px rgba(15, 23, 42, 0.04);
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-card:hover,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-picker-card:hover,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-picker-card.active {
  border-color: rgba(96, 165, 250, 0.24);
  background: linear-gradient(180deg, #ffffff 0%, #eef6ff 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.98),
    0 8px 16px rgba(15, 23, 42, 0.05);
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-card-name,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-picker-name {
  color: #233142 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-card-summary,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-picker-summary,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-card-meta,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-picker-meta {
  color: #5f7287 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-history-list,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-artifact-list {
  background: linear-gradient(180deg, #ffffff 0%, #fbfdff 100%) !important;
  box-shadow:
    inset 0 0 0 1px rgba(148, 163, 184, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.9) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-center-stage {
  background:
    radial-gradient(circle at 20% 0%, rgba(96, 165, 250, 0.05) 0%, rgba(96, 165, 250, 0) 20%),
    radial-gradient(circle at 80% 16%, rgba(148, 163, 184, 0.04) 0%, rgba(148, 163, 184, 0) 16%),
    linear-gradient(180deg, #fdfefe 0%, #f7faff 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    inset 0 0 0 1px rgba(148, 163, 184, 0.12) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-composer-wrap {
  background: linear-gradient(180deg, #ffffff 0%, #f8fbfd 100%) !important;
  border-color: rgba(176, 190, 210, 0.72) !important;
  box-shadow:
    0 8px 20px rgba(15, 23, 42, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.94) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-composer-wrap::after {
  box-shadow: inset 0 0 0 1px rgba(220, 228, 239, 0.9) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-entry,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-history-item,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-artifact-item {
  border-color: rgba(148, 163, 184, 0.16);
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.94),
    0 3px 8px rgba(15, 23, 42, 0.04);
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-entry {
  background: linear-gradient(180deg, #ffffff 0%, #f7fbff 100%);
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-entry:hover,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-history-item:hover,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-side-action:hover {
  background: linear-gradient(180deg, #ffffff 0%, #eef6ff 100%);
  border-color: rgba(96, 165, 250, 0.24);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.98),
    0 6px 14px rgba(15, 23, 42, 0.05);
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-history-item.active {
  background: linear-gradient(180deg, #f5faff 0%, #ecf5ff 100%) !important;
  border-color: rgba(96, 165, 250, 0.28) !important;
  box-shadow:
    inset 2px 0 0 rgba(96, 165, 250, 0.72),
    0 6px 14px rgba(15, 23, 42, 0.05) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-step-item {
  margin: 4px 6px;
  padding: 10px 10px;
  border-top-color: transparent !important;
  border-radius: 10px;
  background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
  box-shadow:
    inset 0 0 0 1px rgba(148, 163, 184, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.96),
    0 3px 8px rgba(15, 23, 42, 0.035);
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-step-item.is-running {
  background: linear-gradient(90deg, rgba(96, 165, 250, 0.12) 0%, rgba(96, 165, 250, 0.04) 42%, rgba(255, 255, 255, 0.98) 86%) !important;
  box-shadow:
    inset 0 0 0 1px rgba(96, 165, 250, 0.16),
    inset 3px 0 0 rgba(96, 165, 250, 0.7) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-step-item.is-success {
  background: linear-gradient(90deg, rgba(34, 197, 94, 0.1) 0%, rgba(34, 197, 94, 0.04) 44%, rgba(255, 255, 255, 0.98) 84%) !important;
  box-shadow:
    inset 0 0 0 1px rgba(34, 197, 94, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.92) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-step-item.is-waiting_input {
  background: linear-gradient(90deg, rgba(245, 158, 11, 0.12) 0%, rgba(245, 158, 11, 0.05) 44%, rgba(255, 255, 255, 0.98) 84%) !important;
  box-shadow:
    inset 0 0 0 1px rgba(245, 158, 11, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.92) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-user-bubble.qingchen-bubble-user,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-answer.qingchen-answer {
  box-shadow:
    0 8px 20px rgba(15, 23, 42, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.78) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-user-bubble.qingchen-bubble-user {
  border-color: #bfd4ff !important;
  background: linear-gradient(180deg, #d7e6ff 0%, #c3d8ff 100%) !important;
  box-shadow:
    0 10px 24px rgba(124, 156, 215, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.72) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-user-bubble :deep(.qingchen-user-head) {
  color: #3a5373 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-user-bubble :deep(.qingchen-user-head span:last-child) {
  color: rgba(58, 83, 115, 0.8) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-user-bubble :deep(.qingchen-bubble-text) {
  color: #203247 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-user-bubble .qingchen-user-attachment {
  background: rgba(255, 255, 255, 0.68) !important;
  border-color: rgba(142, 173, 216, 0.48) !important;
  color: #223247 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-message-avatar.qingchen-message-avatar.is-user {
  border-color: rgba(149, 182, 225, 0.46) !important;
  background: linear-gradient(180deg, #c8ddff 0%, #b6d0fb 100%) !important;
  color: #ffffff !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-answer.qingchen-answer {
  border-color: #d6deeb !important;
  background: #f7f9fd !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-answer.qingchen-answer.is-system {
  background: #fff8ec !important;
  border-color: #eadfc2 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-topbar-title,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-entry-name,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-history-title,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-step-title,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-artifact-title {
  color: #233142 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-topbar-meta,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-center-meta,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-entry-summary,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-entry-kind,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-history-sub,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-step-detail,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-step-status,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-artifact-meta,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-empty-copy,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-run-history-item,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-agent-name,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-history-group-title {
  color: #5f7287 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-theme-switch {
  border-color: rgba(148, 163, 184, 0.18);
  background: rgba(255, 255, 255, 0.94);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.96),
    0 2px 6px rgba(15, 23, 42, 0.04);
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-topbar-icon-button,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-pane-toggle {
  border-color: rgba(148, 163, 184, 0.18);
  background: rgba(255, 255, 255, 0.94);
  color: #5f7287;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.96),
    0 2px 6px rgba(15, 23, 42, 0.04);
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-pane-toggle.active {
  border-color: rgba(96, 165, 250, 0.24);
  background: linear-gradient(180deg, #ffffff 0%, #eef5ff 100%);
  color: #233142;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-theme-button.active {
  background: linear-gradient(180deg, #ffffff 0%, #eef5ff 100%);
  color: #233142;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.98),
    0 2px 6px rgba(15, 23, 42, 0.05);
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-history-action {
  color: #7a90a6 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-topbar-actions :deep(.el-button) {
  border-color: rgba(148, 163, 184, 0.18) !important;
  background: linear-gradient(180deg, #ffffff 0%, #f4f8fc 100%) !important;
  color: #4e6177 !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.98),
    0 2px 6px rgba(15, 23, 42, 0.04) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-topbar-actions :deep(.el-button:hover) {
  border-color: rgba(96, 165, 250, 0.24) !important;
  background: linear-gradient(180deg, #ffffff 0%, #eef6ff 100%) !important;
  color: #233142 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-composer-panel:deep(.qingchen-composer-title) {
  color: #233142 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-composer-panel:deep(.qingchen-composer-section-label) {
  border-color: rgba(148, 163, 184, 0.16) !important;
  background: linear-gradient(180deg, #ffffff 0%, #f3f7fb 100%) !important;
  color: #42556b !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.98),
    0 2px 4px rgba(15, 23, 42, 0.03) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-composer-panel:deep(.qingchen-composer-select .el-select__wrapper),
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-composer-panel:deep(.qingchen-composer-tool) {
  border-color: rgba(148, 163, 184, 0.16) !important;
  background: linear-gradient(180deg, #ffffff 0%, #f4f8fc 100%) !important;
  color: #55687d !important;
  box-shadow: none !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-composer-panel:deep(.qingchen-composer-tool:hover) {
  border-color: rgba(96, 165, 250, 0.24) !important;
  background: linear-gradient(180deg, #ffffff 0%, #eef6ff 100%) !important;
  color: #233142 !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-composer-panel:deep(.qingchen-composer-bar.is-compact) {
  border-color: rgba(198, 208, 222, 0.9) !important;
  background: #ffffff !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.96),
    0 3px 10px rgba(15, 23, 42, 0.04) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-composer-panel:deep(.qingchen-composer-prefix.is-compact) {
  border-color: rgba(198, 208, 222, 0.78) !important;
  background: #f6f8fb !important;
  color: #6b7f97 !important;
  box-shadow: none !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-composer-panel:deep(.qingchen-send-button.is-compact) {
  box-shadow: 0 6px 14px rgba(102, 125, 238, 0.2) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-artifact-info-panel > .agent-workspace-empty-copy,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-artifacts-panel > .agent-workspace-empty-copy,
.agent-workspace-page.agent-workspace-theme-light .agent-workspace-steps-panel > .agent-workspace-empty-copy {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.92) 0%, rgba(248, 251, 255, 0.9) 100%) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-clinical-guide {
  border-color: rgba(148, 163, 184, 0.58) !important;
  background:
    linear-gradient(180deg, rgba(242, 246, 251, 0.98) 0%, rgba(232, 238, 246, 0.98) 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.96),
    inset 0 0 0 1px rgba(148, 163, 184, 0.24),
    0 0 0 1px rgba(148, 163, 184, 0.12),
    0 12px 28px rgba(15, 23, 42, 0.08) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-clinical-guide-track {
  padding: 6px;
  border-radius: 14px;
  background: rgba(226, 232, 240, 0.5) !important;
  box-shadow:
    inset 0 0 0 1px rgba(148, 163, 184, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.74) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-clinical-guide-current {
  border-color: rgba(148, 163, 184, 0.42) !important;
  background: linear-gradient(180deg, #ffffff 0%, #f2f5fa 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.96),
    0 0 0 1px rgba(148, 163, 184, 0.16),
    0 2px 8px rgba(15, 23, 42, 0.04) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-clinical-guide-step {
  border-color: rgba(148, 163, 184, 0.44) !important;
  background: linear-gradient(180deg, #ffffff 0%, #f4f7fb 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.88),
    0 1px 0 rgba(255, 255, 255, 0.72),
    0 2px 6px rgba(15, 23, 42, 0.04) !important;
}

.agent-workspace-page.agent-workspace-theme-light .agent-workspace-clinical-guide-step-index {
  border-color: rgba(148, 163, 184, 0.46) !important;
}

:global(body[data-theme-mode='light']) .agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel,
:global(body[data-theme-mode='light']) .agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel {
  box-shadow: inset 0 1px 0 color-mix(in srgb, white 32%, transparent);
}

:global(body[data-theme-mode='light']) .agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel::before,
:global(body[data-theme-mode='light']) .agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel::before {
  background: color-mix(in srgb, var(--panel-soft) 82%, var(--panel-bg));
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, white 54%, transparent),
    inset 0 -1px 0 color-mix(in srgb, var(--line) 28%, transparent);
}

:global(body[data-theme-mode='light']) .agent-workspace-panel-head > span:first-child,
:global(body[data-theme-mode='light']) .agent-workspace-center-title {
  background: color-mix(in srgb, var(--panel-bg) 82%, transparent);
  box-shadow: inset 0 1px 0 color-mix(in srgb, white 36%, transparent);
}

:global(body[data-theme-mode='light']) .agent-workspace-function-groups,
:global(body[data-theme-mode='light']) .agent-workspace-history-list,
:global(body[data-theme-mode='light']) .agent-workspace-step-list,
:global(body[data-theme-mode='light']) .agent-workspace-artifact-list {
  background: color-mix(in srgb, white 42%, transparent);
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-left,
:global(body:not([data-theme-mode='light'])) .agent-workspace-right {
  border-color: #42526c !important;
  background: #0f1727 !important;
  box-shadow:
    inset 0 0 0 1px rgba(124, 150, 186, 0.14),
    0 0 0 1px rgba(0, 0, 0, 0.18);
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-center.panel.light {
  border-color: #556a8d !important;
  background: #273b5b !important;
  box-shadow:
    inset 0 0 0 1px rgba(191, 210, 242, 0.12),
    0 0 0 1px rgba(0, 0, 0, 0.18);
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-function-panel,
:global(body:not([data-theme-mode='light'])) .agent-workspace-steps-panel {
  background: #111c30 !important;
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-history-panel,
:global(body:not([data-theme-mode='light'])) .agent-workspace-artifacts-panel,
:global(body:not([data-theme-mode='light'])) .agent-workspace-artifact-info-panel {
  background: #20334f !important;
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-function-panel .agent-workspace-panel-head,
:global(body:not([data-theme-mode='light'])) .agent-workspace-steps-panel .agent-workspace-panel-head {
  background: #0d1626 !important;
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-history-panel .agent-workspace-panel-head,
:global(body:not([data-theme-mode='light'])) .agent-workspace-artifacts-panel .agent-workspace-panel-head,
:global(body:not([data-theme-mode='light'])) .agent-workspace-artifact-info-panel .agent-workspace-panel-head {
  background: #1c2d46 !important;
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-center-head {
  background: #213450 !important;
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-function-groups,
:global(body:not([data-theme-mode='light'])) .agent-workspace-step-list {
  background: #142038 !important;
  box-shadow:
    inset 0 0 0 1px rgba(119, 149, 193, 0.26),
    inset 0 12px 20px -20px rgba(255, 255, 255, 0.05);
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-history-list,
:global(body:not([data-theme-mode='light'])) .agent-workspace-artifact-list {
  background: #263b5b !important;
  box-shadow:
    inset 0 0 0 1px rgba(146, 174, 216, 0.26),
    inset 0 12px 20px -20px rgba(255, 255, 255, 0.04);
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-center-stage {
  background: #30486d !important;
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-composer-wrap {
  background: #1c3050 !important;
  box-shadow:
    inset 0 1px 0 rgba(142, 172, 219, 0.34),
    inset 0 10px 24px -24px rgba(0, 0, 0, 0.58);
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel::before,
:global(body:not([data-theme-mode='light'])) .agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel::before {
  background: #16253c !important;
  box-shadow:
    inset 0 1px 0 rgba(184, 205, 236, 0.12),
    inset 0 -1px 0 rgba(89, 118, 164, 0.64);
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel,
:global(body:not([data-theme-mode='light'])) .agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel {
  border-top-color: rgba(103, 133, 180, 0.82) !important;
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-panel-head > span:first-child,
:global(body:not([data-theme-mode='light'])) .agent-workspace-center-title {
  border-color: rgba(209, 111, 128, 0.64) !important;
  background: #1d2b40 !important;
  box-shadow:
    inset 0 1px 0 rgba(198, 220, 252, 0.14),
    0 0 0 1px rgba(0, 0, 0, 0.12);
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-entry,
:global(body:not([data-theme-mode='light'])) .agent-workspace-history-item,
:global(body:not([data-theme-mode='light'])) .agent-workspace-step-item,
:global(body:not([data-theme-mode='light'])) .agent-workspace-artifact-item {
  border-color: rgba(117, 145, 186, 0.18);
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-step-item.is-running {
  background: linear-gradient(90deg, rgba(215, 154, 84, 0.2) 0%, rgba(215, 154, 84, 0.08) 46%, transparent 84%);
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-step-item.is-success {
  background: linear-gradient(90deg, rgba(86, 181, 123, 0.18) 0%, rgba(86, 181, 123, 0.08) 44%, transparent 82%);
}

:global(body:not([data-theme-mode='light'])) .agent-workspace-step-item.is-waiting_input {
  background: linear-gradient(90deg, rgba(95, 135, 255, 0.26) 0%, rgba(95, 135, 255, 0.12) 46%, transparent 84%);
}

/* Dark mode fallback: enforce high-contrast region separation */
:global(body[data-theme-mode='dark']) .agent-workspace-left,
:global(body[data-theme-mode='dark']) .agent-workspace-right {
  background: #0b1322 !important;
  border-color: #4a6288 !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-center.panel.light {
  background: #2f4567 !important;
  border-color: #6f8ebf !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-function-panel,
:global(body[data-theme-mode='dark']) .agent-workspace-steps-panel {
  background: #0f1a2e !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-history-panel,
:global(body[data-theme-mode='dark']) .agent-workspace-artifacts-panel,
:global(body[data-theme-mode='dark']) .agent-workspace-artifact-info-panel {
  background: #1d304c !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-function-panel .agent-workspace-panel-head,
:global(body[data-theme-mode='dark']) .agent-workspace-steps-panel .agent-workspace-panel-head {
  background: #0c1525 !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-history-panel .agent-workspace-panel-head,
:global(body[data-theme-mode='dark']) .agent-workspace-artifacts-panel .agent-workspace-panel-head,
:global(body[data-theme-mode='dark']) .agent-workspace-artifact-info-panel .agent-workspace-panel-head {
  background: #1a2b44 !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-center-head {
  background: #2a3f5f !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-function-groups,
:global(body[data-theme-mode='dark']) .agent-workspace-step-list {
  background: #242830 !important;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.07) !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-history-list,
:global(body[data-theme-mode='dark']) .agent-workspace-artifact-list {
  background: #2a2e36 !important;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.07) !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-center-stage {
  background: #1a1c21 !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-composer-wrap {
  background: #1f2228 !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    inset 0 10px 24px -24px rgba(0, 0, 0, 0.48) !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel,
:global(body[data-theme-mode='dark']) .agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel {
  border-top-color: #40444c !important;
}

:global(body[data-theme-mode='dark']) .agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel::before,
:global(body[data-theme-mode='dark']) .agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel::before {
  background: #202329 !important;
  box-shadow: none !important;
}

/* Deterministic dark override: rely on page root class instead of body data attribute */
.agent-workspace-page.agent-workspace-theme-dark {
  --accent: #8ca3c7;
  --accent-strong: #a9bdd9;
  --green: #55c58c;
  --orange: #d7ab58;
  --aw-bg: #181b21;
  --aw-topbar-bg: #22272e;
  --aw-topbar-border: #3d444e;
  --aw-side-shell: #282d35;
  --aw-side-panel: #2a3038;
  --aw-side-panel-soft: #313842;
  --aw-center-shell: #21262d;
  --aw-center-stage: #20252c;
  --aw-composer: #2a3038;
  --aw-head-deep: #39414b;
  --aw-head-soft: #434b56;
  --aw-list-deep: #303741;
  --aw-list-soft: #383f4a;
  --aw-chip-bg: #454d58;
  --aw-chip-border: #5b6571;
  --aw-chip-text: #eef1f7;
  --aw-line: rgba(255, 255, 255, 0.075);
  --aw-line-strong: rgba(255, 255, 255, 0.12);
  --aw-text: #f2f4f8;
  --aw-muted: #a0a8b4;
  background: linear-gradient(180deg, #181b20 0%, #17191e 100%) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-topbar.panel.light {
  border-color: var(--aw-topbar-border) !important;
  background: linear-gradient(180deg, #252b33 0%, var(--aw-topbar-bg) 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.035),
    0 8px 20px rgba(0, 0, 0, 0.14) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-center.panel.light {
  border-color: #2b2f36 !important;
  background: var(--aw-center-shell) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.035),
    0 12px 28px rgba(0, 0, 0, 0.18) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-left {
  border-color: #3a4049 !important;
  background: var(--aw-side-shell) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.028),
    0 8px 18px rgba(0, 0, 0, 0.14) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-right {
  border-color: #3a4049 !important;
  background: var(--aw-side-shell) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.028),
    0 8px 18px rgba(0, 0, 0, 0.14) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-function-panel,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-steps-panel {
  background: var(--aw-side-panel) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-panel,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-artifacts-panel,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-artifact-info-panel {
  background: var(--aw-side-panel-soft) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-function-panel .agent-workspace-panel-head,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-steps-panel .agent-workspace-panel-head,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-panel .agent-workspace-panel-head,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-artifacts-panel .agent-workspace-panel-head,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-artifact-info-panel .agent-workspace-panel-head {
  background: linear-gradient(180deg, #474f5a 0%, #343b45 100%) !important;
  border-bottom-color: rgba(255, 255, 255, 0.1) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    inset 0 -1px 0 rgba(0, 0, 0, 0.24) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-center-head {
  background: linear-gradient(180deg, #4a525d 0%, #363d47 100%) !important;
  border-bottom-color: rgba(255, 255, 255, 0.1) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    inset 0 -1px 0 rgba(0, 0, 0, 0.22) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-function-groups,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-list {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0) 18%),
    linear-gradient(180deg, #313842 0%, #2b3139 100%) !important;
  box-shadow:
    inset 0 0 0 1px var(--aw-line) !important,
    inset 0 1px 0 rgba(255, 255, 255, 0.035) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-list,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-artifact-list {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.02) 0%, rgba(255, 255, 255, 0) 16%),
    linear-gradient(180deg, #3d444f 0%, #353c46 100%) !important;
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.085) !important,
    inset 0 1px 0 rgba(255, 255, 255, 0.045) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-center-stage {
  background:
    radial-gradient(circle at 28% 0%, rgba(255, 255, 255, 0.035) 0%, rgba(255, 255, 255, 0) 30%),
    radial-gradient(circle at 72% 18%, rgba(140, 163, 199, 0.035) 0%, rgba(140, 163, 199, 0) 24%),
    repeating-linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.012) 0,
      rgba(255, 255, 255, 0.012) 1px,
      transparent 1px,
      transparent 26px
    ),
    linear-gradient(180deg, #242a32 0%, #1f242b 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.03) !important,
    inset 0 0 0 1px rgba(255, 255, 255, 0.022) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-thread.qingchen-thread {
  width: 100%;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-user-bubble.qingchen-bubble-user,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-answer.qingchen-answer {
  box-shadow:
    0 10px 22px rgba(0, 0, 0, 0.2),
    0 1px 0 rgba(255, 255, 255, 0.04) inset !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-user-bubble.qingchen-bubble-user {
  border-color: rgba(133, 172, 223, 0.28) !important;
  background: linear-gradient(180deg, #38516d 0%, #2d435c 100%) !important;
  box-shadow:
    0 10px 22px rgba(0, 0, 0, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.08) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-user-bubble :deep(.qingchen-user-head) {
  color: #eef4ff !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-user-bubble :deep(.qingchen-user-head span:last-child) {
  color: rgba(226, 236, 250, 0.82) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-user-bubble :deep(.qingchen-bubble-text) {
  color: #f2f6fd !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-answer.qingchen-answer {
  border-color: rgba(255, 255, 255, 0.09) !important;
  background: #262d36 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-composer-wrap {
  background: var(--aw-composer) !important;
  border-color: #5b6370 !important;
  box-shadow:
    0 10px 24px rgba(0, 0, 0, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.05) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-composer-wrap::after {
  box-shadow: inset 0 0 0 1px rgba(107, 116, 128, 0.68) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel {
  border-top-color: #424750 !important;
  box-shadow: inset 0 6px 0 #1f2228 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-left > .agent-workspace-panel + .agent-workspace-panel::before,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-right > .agent-workspace-panel + .agent-workspace-panel::before {
  height: 6px !important;
  background: #1f2228 !important;
  box-shadow: none !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-panel-head > span:first-child,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-center-title {
  border-color: var(--aw-chip-border) !important;
  background: linear-gradient(180deg, #4d5662 0%, #3d444d 54%, #323840 100%) !important;
  color: var(--aw-chip-text) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.17) !important,
    inset 0 -1px 0 rgba(0, 0, 0, 0.28) !important,
    0 1px 0 rgba(255, 255, 255, 0.06) !important,
    0 0 0 2px rgba(255, 255, 255, 0.03) !important,
    0 6px 12px rgba(0, 0, 0, 0.15) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-panel-head > span:first-child::after,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-center-title::after {
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.28) 0%, rgba(0, 0, 0, 0.04) 100%) !important;
  opacity: 1 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-composer-panel:deep(.qingchen-composer-title) {
  color: var(--aw-text) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-composer-panel:deep(.qingchen-composer-section-label) {
  border-color: var(--aw-chip-border) !important;
  background: var(--aw-chip-bg) !important;
  color: var(--aw-chip-text) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12) !important,
    0 0 0 1px rgba(255, 255, 255, 0.04) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-topbar-title,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-entry-name,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-title,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-title,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-artifact-title {
  color: var(--aw-text) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-topbar-meta,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-center-meta,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-entry-summary,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-entry-kind,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-sub,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-detail,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-status,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-artifact-meta,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-empty-copy,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-run-history-item,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-name,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-group-title {
  color: var(--aw-muted) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-topbar-meta-item + .agent-workspace-topbar-meta-item {
  border-left-color: rgba(255, 255, 255, 0.08) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-theme-switch {
  border-color: rgba(255, 255, 255, 0.1);
  background: #262930;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-topbar-icon-button,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-pane-toggle {
  border-color: rgba(255, 255, 255, 0.08);
  background: #262930;
  color: var(--aw-muted);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-pane-toggle.active {
  border-color: rgba(128, 171, 231, 0.22);
  background: #323743;
  color: var(--aw-text);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-theme-button.active {
  background: #323743;
  color: var(--aw-text);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-topbar-actions :deep(.el-button) {
  border-color: rgba(255, 255, 255, 0.08) !important;
  background: #262930 !important;
  color: var(--aw-muted) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-topbar-actions :deep(.el-button:hover) {
  border-color: rgba(255, 255, 255, 0.14) !important;
  background: #2f343d !important;
  color: var(--aw-text) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-entry:hover,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-item:hover,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-side-action:hover {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.065) 0%, rgba(255, 255, 255, 0.04) 100%);
  border-color: rgba(255, 255, 255, 0.12);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-entry,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-item,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-artifact-item {
  border-color: rgba(255, 255, 255, 0.085);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.056) 0%, rgba(255, 255, 255, 0.03) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    0 4px 10px rgba(0, 0, 0, 0.1);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-entry {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.072) 0%, rgba(255, 255, 255, 0.038) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 5px 12px rgba(0, 0, 0, 0.11);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-item {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.052) 0%, rgba(255, 255, 255, 0.026) 100%);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-item.active {
  background: rgba(140, 163, 199, 0.12) !important;
  border-color: rgba(140, 163, 199, 0.24) !important;
  box-shadow:
    inset 2px 0 0 rgba(140, 163, 199, 0.78),
    0 8px 18px rgba(0, 0, 0, 0.12) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-entry {
  border-radius: 10px;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-entry:hover {
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.06),
    0 10px 20px rgba(0, 0, 0, 0.12);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-item:hover {
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.06),
    0 10px 20px rgba(0, 0, 0, 0.12);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-action {
  color: #b4c0d2 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-group,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-group {
  gap: 6px;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-function-groups,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-history-list {
  padding: 8px;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-panel-icon-button {
  border-color: rgba(255, 255, 255, 0.08);
  background: #262930;
  color: var(--aw-muted);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 4px 10px rgba(0, 0, 0, 0.12);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-panel-icon-button:hover {
  border-color: rgba(151, 191, 255, 0.28);
  background: #313742;
  color: var(--aw-text);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-card,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-picker-card {
  border-color: rgba(255, 255, 255, 0.085);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.062) 0%, rgba(255, 255, 255, 0.03) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 6px 14px rgba(0, 0, 0, 0.12);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-card:hover,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-picker-card:hover,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-picker-card.active {
  border-color: rgba(151, 191, 255, 0.28);
  background: linear-gradient(180deg, rgba(109, 151, 215, 0.16) 0%, rgba(82, 111, 160, 0.08) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 10px 20px rgba(0, 0, 0, 0.18);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-card-name,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-picker-name {
  color: #eef3fb !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-card-summary,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-picker-summary,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-card-meta,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-agent-picker-meta {
  color: #b4c0d2 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-run-history {
  margin-left: 12px;
  padding-left: 14px;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-run-history::before {
  background: rgba(255, 255, 255, 0.12) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-log-thread::before {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.04) 100%) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-user-bubble.qingchen-bubble-user {
  border-color: rgba(255, 255, 255, 0.08) !important;
  background: #20242b !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-answer.qingchen-answer {
  border-color: rgba(255, 255, 255, 0.08) !important;
  background: #242830 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-answer.qingchen-answer.is-ai {
  border-left-color: rgba(89, 194, 138, 0.58) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-answer.qingchen-answer.is-system {
  border-left-color: rgba(216, 170, 84, 0.66) !important;
  background: #2a2e35 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-message-avatar.qingchen-message-avatar.is-ai {
  background: rgba(89, 194, 138, 0.14) !important;
  border-color: rgba(89, 194, 138, 0.28) !important;
  color: #bdf0d3 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-message-avatar.qingchen-message-avatar.is-system {
  background: rgba(217, 164, 65, 0.14) !important;
  border-color: rgba(217, 164, 65, 0.28) !important;
  color: #f2d797 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-message-avatar.qingchen-message-avatar.is-user {
  border-color: rgba(133, 172, 223, 0.22) !important;
  background: linear-gradient(180deg, #3f5a7c 0%, #32496a 100%) !important;
  color: #eef4ff !important;
  box-shadow:
    0 10px 20px rgba(0, 0, 0, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.07) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-user-bubble :deep(.el-tag),
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-answer :deep(.el-tag) {
  border-color: rgba(255, 255, 255, 0.1) !important;
  background: #31353d !important;
  color: var(--aw-chip-text) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 1px 2px rgba(0, 0, 0, 0.14) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-answer :deep(.model-badge.agent-workspace-guide-badge) {
  color: #ffdca5 !important;
  background: rgba(217, 164, 65, 0.18) !important;
  border-color: rgba(217, 164, 65, 0.36) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 1px 2px rgba(0, 0, 0, 0.18) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-user-bubble .qingchen-user-attachment {
  border-color: rgba(182, 209, 245, 0.22) !important;
  background: rgba(235, 243, 255, 0.12) !important;
  color: #edf3ff !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-composer-panel:deep(.qingchen-composer-select .el-select__wrapper),
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-composer-panel:deep(.qingchen-composer-tool) {
  border-color: rgba(255, 255, 255, 0.08) !important;
  background: #2a2e36 !important;
  color: var(--aw-muted) !important;
  box-shadow: none !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-composer-panel:deep(.qingchen-composer-tool:hover) {
  border-color: rgba(255, 255, 255, 0.12) !important;
  color: var(--aw-text) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-composer-panel:deep(.qingchen-composer-bar.is-compact) {
  border-color: rgba(84, 92, 104, 0.9) !important;
  background: #2f353d !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 4px 12px rgba(0, 0, 0, 0.14) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-composer-panel:deep(.qingchen-composer-prefix.is-compact) {
  border-color: rgba(89, 98, 110, 0.78) !important;
  background: #363d47 !important;
  color: #bcc8da !important;
  box-shadow: none !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-composer-panel:deep(.qingchen-send-button.is-compact) {
  box-shadow: 0 6px 14px rgba(76, 91, 220, 0.24) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-item {
  border-top-color: rgba(255, 255, 255, 0.06) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-item {
  margin: 4px 6px;
  padding: 10px 10px;
  border-top-color: transparent !important;
  border-radius: 10px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.066) 0%, rgba(255, 255, 255, 0.03) 100%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.075),
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    0 5px 12px rgba(0, 0, 0, 0.09);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-artifact-info-panel > .agent-workspace-empty-copy,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-artifacts-panel > .agent-workspace-empty-copy,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-steps-panel > .agent-workspace-empty-copy {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.018) 0%, rgba(255, 255, 255, 0.006) 100%) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-item.is-success,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-item.is-waiting_input,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-item.is-running {
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.02);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-item.is-running {
  background:
    linear-gradient(90deg, rgba(140, 163, 199, 0.15) 0%, rgba(140, 163, 199, 0.06) 42%, transparent 84%) !important;
  box-shadow:
    inset 0 0 0 1px rgba(140, 163, 199, 0.14),
    inset 3px 0 0 rgba(140, 163, 199, 0.78) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-item.is-success {
  background: linear-gradient(90deg, rgba(89, 194, 138, 0.12) 0%, rgba(89, 194, 138, 0.05) 44%, transparent 82%) !important;
  box-shadow:
    inset 0 0 0 1px rgba(89, 194, 138, 0.11),
    inset 0 1px 0 rgba(255, 255, 255, 0.02) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-item.is-waiting_input {
  background: linear-gradient(90deg, rgba(217, 164, 65, 0.14) 0%, rgba(217, 164, 65, 0.05) 44%, transparent 84%) !important;
  box-shadow:
    inset 0 0 0 1px rgba(217, 164, 65, 0.11),
    inset 0 1px 0 rgba(255, 255, 255, 0.02) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-index {
  border-color: rgba(255, 255, 255, 0.12) !important;
  color: rgba(242, 244, 248, 0.72) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-item.is-running .agent-workspace-step-index {
  background: rgba(140, 163, 199, 0.24) !important;
  color: #dce5f0 !important;
  border-color: rgba(140, 163, 199, 0.28) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-item.is-success .agent-workspace-step-index {
  background: rgba(89, 194, 138, 0.22) !important;
  color: #bcefd2 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-step-item.is-waiting_input .agent-workspace-step-index {
  background: rgba(217, 164, 65, 0.24) !important;
  color: #f0d38e !important;
}

.agent-workspace-clinical-summary {
  display: grid;
  gap: 14px;
  padding: 16px 18px;
  border-radius: 18px;
  border: 1px solid color-mix(in srgb, var(--border) 80%, transparent);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--panel-alt) 92%, white 8%) 0%, color-mix(in srgb, var(--panel) 94%, transparent) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.56),
    0 10px 28px rgba(17, 24, 39, 0.06);
}

.agent-workspace-clinical-summary-main {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.agent-workspace-clinical-guide {
  position: sticky;
  top: 0;
  z-index: 3;
  width: min(100%, 900px);
  margin: 0 auto 6px;
  padding: 7px 10px;
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, var(--border) 66%, transparent);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--panel-alt) 90%, white 10%) 0%, color-mix(in srgb, var(--panel) 92%, transparent) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.38),
    0 4px 14px rgba(17, 24, 39, 0.06);
  backdrop-filter: blur(10px);
}

.agent-workspace-clinical-guide-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.agent-workspace-clinical-guide-current {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--accent) 16%, var(--border));
  background: color-mix(in srgb, white 82%, var(--panel-alt) 18%);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.25;
  white-space: nowrap;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 2px 8px rgba(15, 23, 42, 0.04);
}

.agent-workspace-clinical-guide-current strong {
  color: var(--text-strong, var(--text));
  font-size: 13px;
  font-weight: 700;
}

.agent-workspace-clinical-guide-current span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.agent-workspace-clinical-guide-track {
  display: flex;
  gap: 6px;
  margin-top: 6px;
  overflow-x: auto;
  scrollbar-width: thin;
  padding-bottom: 2px;
}

.agent-workspace-clinical-guide-step {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 112px;
  min-height: 38px;
  padding: 8px 10px;
  border-radius: 9px;
  border: 1px solid color-mix(in srgb, var(--border) 82%, transparent);
  background: color-mix(in srgb, var(--panel) 95%, transparent);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    box-shadow 0.18s ease,
    opacity 0.18s ease,
    transform 0.18s ease;
}

.agent-workspace-clinical-guide-step-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--border) 82%, transparent);
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
  flex-shrink: 0;
}

.agent-workspace-clinical-guide-step-main {
  display: flex;
  align-items: center;
  min-width: 0;
}

.agent-workspace-clinical-guide-step-main span {
  color: var(--text-strong, var(--text));
  font-size: 13px;
  font-weight: 600;
  line-height: 1.1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.agent-workspace-clinical-guide-step.is-active {
  border-color: color-mix(in srgb, var(--accent) 54%, var(--border));
  background: linear-gradient(180deg, color-mix(in srgb, white 86%, var(--accent) 14%) 0%, color-mix(in srgb, var(--panel-alt) 88%, white 12%) 100%);
  box-shadow:
    0 8px 18px rgba(59, 130, 246, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
  transform: translateY(-1px);
}

.agent-workspace-clinical-guide-step.is-active .agent-workspace-clinical-guide-step-index {
  border-color: rgba(96, 165, 250, 0.36);
  background: rgba(96, 165, 250, 0.16);
  color: #1d4ed8;
}

.agent-workspace-clinical-guide-step.is-active .agent-workspace-clinical-guide-step-main span {
  color: #1e3a5f;
  font-weight: 700;
}

.agent-workspace-clinical-guide-step.is-done .agent-workspace-clinical-guide-step-index {
  background: rgba(86, 181, 123, 0.12);
  border-color: rgba(86, 181, 123, 0.24);
  color: #47a86f;
}

.agent-workspace-clinical-guide-step.is-done {
  background: linear-gradient(180deg, rgba(34, 197, 94, 0.06) 0%, rgba(34, 197, 94, 0.02) 100%);
}

.agent-workspace-clinical-guide-step.is-pending {
  opacity: 0.68;
}

.agent-workspace-clinical-message-card {
  display: grid;
  gap: 12px;
  margin-top: 6px;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--border) 84%, transparent);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--panel) 98%, white 2%) 0%, color-mix(in srgb, var(--panel-alt) 96%, transparent) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.52),
    0 6px 18px rgba(17, 24, 39, 0.05);
}

.agent-workspace-clinical-message-title {
  color: var(--text-strong, var(--text));
  font-size: 13px;
  font-weight: 700;
  line-height: 1.4;
}

.agent-workspace-clinical-message-copy {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.agent-workspace-clinical-message-card :deep(.el-button) {
  min-height: 30px;
}

.agent-workspace-clinical-message-card :deep(.el-button + .el-button) {
  margin-left: 0;
}

.agent-workspace-clinical-message-card :deep(.el-button--small) {
  padding: 7px 12px;
}

.agent-workspace-clinical-actionbar-head {
  display: grid;
  gap: 6px;
}

.agent-workspace-clinical-guide-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.agent-workspace-clinical-guide-section {
  display: grid;
  gap: 8px;
}

.agent-workspace-clinical-guide-section-label {
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.agent-workspace-clinical-guide-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.agent-workspace-clinical-guide-chip {
  min-height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--border) 84%, transparent);
  background: color-mix(in srgb, var(--panel) 96%, white 4%);
  color: var(--text-strong, var(--text));
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease,
    transform 0.18s ease,
    box-shadow 0.18s ease;
}

.agent-workspace-clinical-guide-chip:hover {
  border-color: color-mix(in srgb, var(--accent) 28%, var(--border));
  background: color-mix(in srgb, var(--panel-alt) 92%, white 8%);
  box-shadow: 0 4px 12px rgba(17, 24, 39, 0.08);
  transform: translateY(-1px);
}

.agent-workspace-clinical-guide-chip.is-keyword {
  color: var(--muted);
}

.agent-workspace-clinical-guide-summary {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--border) 82%, transparent);
  background: color-mix(in srgb, var(--panel-alt) 94%, white 6%);
  color: var(--text-strong, var(--text));
  font-size: 13px;
  line-height: 1.5;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;
}

.agent-workspace-clinical-guide-summary:hover {
  border-color: color-mix(in srgb, var(--accent) 28%, var(--border));
  background: color-mix(in srgb, var(--panel-alt) 88%, white 12%);
  box-shadow: 0 4px 12px rgba(17, 24, 39, 0.08);
  transform: translateY(-1px);
}

.agent-workspace-clinical-guide-sidebar {
  margin: 8px 8px 12px;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--border) 82%, transparent);
  background: linear-gradient(180deg, color-mix(in srgb, var(--panel-alt) 96%, white 4%) 0%, color-mix(in srgb, var(--panel) 96%, transparent) 100%);
}

.agent-workspace-clinical-guide-sidebar-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}

.agent-workspace-clinical-guide-sidebar-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--border) 82%, transparent);
  background: color-mix(in srgb, var(--panel) 97%, transparent);
  text-align: left;
  cursor: pointer;
}

.agent-workspace-clinical-guide-sidebar-item.is-active {
  border-color: color-mix(in srgb, var(--accent) 54%, var(--border));
  background: linear-gradient(180deg, color-mix(in srgb, white 86%, var(--accent) 14%) 0%, color-mix(in srgb, var(--panel-alt) 88%, white 12%) 100%);
  box-shadow:
    0 8px 18px rgba(59, 130, 246, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
}

.agent-workspace-clinical-guide-sidebar-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.agent-workspace-clinical-guide-sidebar-main strong {
  color: var(--text-strong, var(--text));
  font-size: 12px;
}

.agent-workspace-clinical-guide-sidebar-main span {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.5;
}

.agent-workspace-stat-summary {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(220px, 0.9fr);
  gap: 14px;
  width: min(100%, 980px);
  margin: 0 auto 10px;
  padding: 16px 18px;
  border: 1px solid color-mix(in srgb, var(--line) 42%, transparent);
  border-radius: 18px;
  background:
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--panel-bg) 95%, rgba(218, 237, 255, 0.65) 5%) 0%,
      color-mix(in srgb, var(--panel-soft) 92%, rgba(199, 227, 255, 0.36) 8%) 100%
    );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 10px 22px rgba(15, 23, 42, 0.06);
}

.agent-workspace-stat-summary-main {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.agent-workspace-stat-summary-title {
  color: var(--title);
  font-size: 14px;
  font-weight: 700;
}

.agent-workspace-stat-summary-copy,
.agent-workspace-stat-delta {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
}

.agent-workspace-stat-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.agent-workspace-stat-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid color-mix(in srgb, var(--line) 30%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-bg) 92%, white 6%);
  color: color-mix(in srgb, var(--title) 74%, var(--muted));
  font-size: 11px;
  font-weight: 600;
}

.agent-workspace-stat-chip.is-primary {
  border-color: color-mix(in srgb, var(--accent) 24%, var(--line));
  background: color-mix(in srgb, var(--accent) 10%, var(--panel-bg));
  color: var(--title);
}

.agent-workspace-stat-chip.is-soft {
  background: color-mix(in srgb, var(--panel-soft) 84%, var(--panel-bg));
}

.agent-workspace-stat-metric-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.agent-workspace-stat-chart-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  width: min(100%, 980px);
  margin: 0 auto 6px;
}

.agent-workspace-stat-chart-card {
  display: grid;
  gap: 10px;
  padding: 14px 15px;
  border: 1px solid color-mix(in srgb, var(--line) 32%, transparent);
  border-radius: 16px;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 96%, white 4%) 0%,
      color-mix(in srgb, var(--panel-soft) 84%, var(--panel-bg) 16%) 100%
    );
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    transform 0.18s ease,
    box-shadow 0.18s ease;
}

.agent-workspace-stat-chart-card:hover,
.agent-workspace-stat-chart-card.active {
  border-color: color-mix(in srgb, var(--accent) 28%, var(--line));
  transform: translateY(-1px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 10px 22px rgba(15, 23, 42, 0.08);
}

.agent-workspace-stat-chart-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.agent-workspace-stat-chart-title {
  color: var(--title);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.45;
}

.agent-workspace-stat-chart-type {
  flex: 0 0 auto;
  padding: 4px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-soft) 88%, var(--panel-bg));
  color: var(--muted);
  font-size: 10px;
  font-weight: 700;
}

.agent-workspace-stat-chart-summary {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.65;
}

.agent-workspace-stat-guide {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: min(100%, 980px);
  margin: 0 auto 10px;
  padding: 18px;
  border: 1px solid color-mix(in srgb, var(--line) 44%, transparent);
  border-radius: 20px;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 97%, rgba(214, 231, 255, 0.28) 3%) 0%,
      color-mix(in srgb, var(--panel-soft) 93%, rgba(208, 227, 255, 0.18) 7%) 100%
    );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.16),
    0 12px 26px rgba(15, 23, 42, 0.06);
}

.agent-workspace-stat-guide-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.agent-workspace-stat-guide-current {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
  color: var(--muted);
  font-size: 11px;
}

.agent-workspace-stat-guide-current strong {
  color: var(--title);
  font-size: 12px;
}

.agent-workspace-stat-guide-progress {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.agent-workspace-stat-guide-progress-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 0 12px 0 8px;
  border: 1px solid color-mix(in srgb, var(--line) 28%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-bg) 92%, white 4%);
  color: var(--muted);
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    transform 0.18s ease;
}

.agent-workspace-stat-guide-progress-item:hover {
  border-color: color-mix(in srgb, var(--accent) 24%, var(--line));
  transform: translateY(-1px);
}

.agent-workspace-stat-guide-progress-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-soft) 82%, var(--panel-bg));
  color: var(--title);
  font-size: 11px;
  font-weight: 700;
}

.agent-workspace-stat-guide-progress-label {
  font-size: 11px;
  font-weight: 600;
}

.agent-workspace-stat-guide-progress-item.is-active {
  border-color: color-mix(in srgb, var(--accent) 34%, var(--line));
  background: color-mix(in srgb, var(--accent) 10%, var(--panel-bg));
  color: var(--title);
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.08);
}

.agent-workspace-stat-guide-progress-item.is-done {
  border-color: color-mix(in srgb, #3ba66b 28%, var(--line));
}

.agent-workspace-stat-guide-progress-item.is-pending {
  opacity: 0.74;
}

.agent-workspace-stat-guide-hero {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
  border: 1px solid color-mix(in srgb, var(--accent) 18%, var(--line));
  border-radius: 18px;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 98%, white 3%) 0%,
      color-mix(in srgb, var(--panel-soft) 90%, var(--panel-bg) 10%) 100%
    );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.16),
    0 12px 26px rgba(15, 23, 42, 0.05);
}

.agent-workspace-stat-guide-hero-main {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.agent-workspace-stat-guide-kicker {
  color: color-mix(in srgb, var(--accent) 70%, var(--muted));
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.agent-workspace-stat-guide-title {
  color: var(--title);
  font-size: 18px;
  font-weight: 800;
  line-height: 1.3;
}

.agent-workspace-stat-guide-summary {
  color: color-mix(in srgb, var(--title) 70%, var(--muted));
  font-size: 13px;
  font-weight: 600;
}

.agent-workspace-stat-guide-copy {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.8;
}

.agent-workspace-stat-guide-next,
.agent-workspace-stat-guide-sidebar-next {
  color: color-mix(in srgb, var(--title) 64%, var(--muted));
  font-size: 11px;
  font-weight: 600;
}

.agent-workspace-stat-guide-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.agent-workspace-stat-guide-sidebar {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--line) 28%, transparent);
  border-radius: 16px;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--panel-bg) 96%, white 2%) 0%,
      color-mix(in srgb, var(--panel-soft) 90%, var(--panel-bg) 10%) 100%
    );
}

.agent-workspace-stat-guide-sidebar-current {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--accent) 18%, var(--line));
  border-radius: 14px;
  background: color-mix(in srgb, var(--accent) 8%, var(--panel-bg));
}

.agent-workspace-stat-guide-sidebar-current strong {
  color: var(--title);
  font-size: 13px;
}

.agent-workspace-stat-guide-sidebar-current span {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
}

.agent-workspace-stat-guide-sidebar-progress {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.agent-workspace-stat-guide-sidebar-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 11px;
  border: 1px solid color-mix(in srgb, var(--line) 24%, transparent);
  border-radius: 12px;
  background: color-mix(in srgb, var(--panel-bg) 94%, transparent);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    transform 0.18s ease;
}

.agent-workspace-stat-guide-sidebar-item:hover {
  border-color: color-mix(in srgb, var(--accent) 22%, var(--line));
  transform: translateY(-1px);
}

.agent-workspace-stat-guide-sidebar-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-soft) 82%, var(--panel-bg));
  color: var(--title);
  font-size: 11px;
  font-weight: 700;
}

.agent-workspace-stat-guide-sidebar-label {
  color: var(--muted);
  font-size: 11px;
}

.agent-workspace-stat-guide-sidebar-label strong {
  color: inherit;
  font-size: inherit;
}

.agent-workspace-stat-guide-sidebar-item.is-active {
  border-color: color-mix(in srgb, var(--accent) 30%, var(--line));
  background: color-mix(in srgb, var(--accent) 9%, var(--panel-bg));
}

.agent-workspace-stat-guide-sidebar-item.is-active .agent-workspace-stat-guide-sidebar-label {
  color: var(--title);
}

.agent-workspace-stat-guide-sidebar-item.is-pending {
  opacity: 0.68;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-summary,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar {
  border-color: rgba(255, 255, 255, 0.08) !important;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.03) 100%) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-step-main strong,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar-main strong {
  color: #eef3fb !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-step,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar-item {
  border-color: rgba(255, 255, 255, 0.08) !important;
  background: rgba(255, 255, 255, 0.035) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-current,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-step-main span,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar-main span {
  color: #aeb9ca !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-current {
  border-color: rgba(138, 180, 244, 0.34) !important;
  background: linear-gradient(180deg, rgba(93, 129, 184, 0.3) 0%, rgba(72, 96, 137, 0.2) 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 0 0 1px rgba(138, 180, 244, 0.1),
    0 8px 18px rgba(0, 0, 0, 0.2) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-current strong {
  color: #eef3fb !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-step-main span {
  color: #eef3fb !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-message-card {
  border-color: rgba(255, 255, 255, 0.08) !important;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.045) 0%, rgba(255, 255, 255, 0.024) 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 6px 18px rgba(0, 0, 0, 0.14) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-step.is-active,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar-item.is-active {
  border-color: rgba(151, 191, 255, 0.54) !important;
  background:
    linear-gradient(180deg, rgba(109, 151, 215, 0.38) 0%, rgba(82, 111, 160, 0.24) 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 0 0 1px rgba(151, 191, 255, 0.16),
    0 12px 24px rgba(24, 39, 66, 0.34) !important;
  transform: translateY(-1px);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-step.is-active .agent-workspace-clinical-guide-step-index {
  border-color: rgba(189, 216, 255, 0.62) !important;
  background: linear-gradient(180deg, rgba(111, 149, 206, 0.96) 0%, rgba(83, 113, 163, 0.9) 100%) !important;
  color: #f7fbff !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.22),
    0 4px 10px rgba(11, 23, 44, 0.28) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-step.is-active .agent-workspace-clinical-guide-step-main span,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar-item.is-active .agent-workspace-clinical-guide-sidebar-main strong,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar-item.is-active .agent-workspace-clinical-guide-sidebar-main span {
  color: #f7fbff !important;
  text-shadow: 0 1px 0 rgba(0, 0, 0, 0.18);
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-step.is-done,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar-item.is-done {
  border-color: rgba(104, 201, 145, 0.34) !important;
  background:
    linear-gradient(180deg, rgba(68, 135, 101, 0.26) 0%, rgba(45, 94, 70, 0.18) 100%) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 0 0 1px rgba(104, 201, 145, 0.08),
    0 8px 18px rgba(13, 35, 23, 0.24) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-step.is-done .agent-workspace-clinical-guide-step-index,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar-item.is-done .agent-workspace-clinical-guide-step-index {
  border-color: rgba(131, 225, 170, 0.48) !important;
  background: linear-gradient(180deg, rgba(78, 160, 117, 0.92) 0%, rgba(55, 118, 84, 0.9) 100%) !important;
  color: #f5fff8 !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 4px 10px rgba(11, 32, 21, 0.24) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-step.is-done .agent-workspace-clinical-guide-step-main span,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar-item.is-done .agent-workspace-clinical-guide-sidebar-main strong,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar-item.is-done .agent-workspace-clinical-guide-sidebar-main span {
  color: #edf9f0 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-step.is-pending,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-sidebar-item.is-pending {
  opacity: 0.58;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-message-title {
  color: #eef3fb !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-message-copy {
  color: #aeb9ca !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-section-label,
.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-chip.is-keyword {
  color: #9eacbf !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-summary {
  border-color: rgba(255, 255, 255, 0.08) !important;
  background: rgba(255, 255, 255, 0.04) !important;
  color: #e8eef8 !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-summary:hover {
  border-color: rgba(128, 171, 231, 0.24) !important;
  background: rgba(128, 171, 231, 0.1) !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-chip {
  border-color: rgba(255, 255, 255, 0.09) !important;
  background: rgba(255, 255, 255, 0.04) !important;
  color: #edf2fa !important;
}

.agent-workspace-page.agent-workspace-theme-dark .agent-workspace-clinical-guide-chip:hover {
  border-color: rgba(128, 171, 231, 0.3) !important;
  background: rgba(128, 171, 231, 0.1) !important;
}

.agent-workspace-dialog-files {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.agent-workspace-dialog-file-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.agent-workspace-dialog-file-chip {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-alt) 94%, transparent);
  color: var(--muted);
  font-size: 12px;
}

@media (max-width: 1440px) {
  .agent-workspace-layout {
    grid-template-columns: 260px minmax(0, 1fr) 320px;
  }

  .agent-workspace-layout.is-right-hidden {
    grid-template-columns: 260px minmax(0, 1fr);
  }

  .agent-workspace-layout.is-right-hidden .agent-workspace-thread.qingchen-thread {
    padding-left: 14px;
    padding-right: 14px;
  }

  .agent-workspace-layout.is-right-hidden .agent-workspace-log-thread::before {
    left: 30px;
  }

  .agent-workspace-layout.is-right-hidden .agent-workspace-clinical-guide,
  .agent-workspace-layout.is-right-hidden .agent-workspace-composer-wrap {
    width: min(100%, 860px);
  }

  .agent-workspace-stat-summary,
  .agent-workspace-stat-chart-grid,
  .agent-workspace-stat-guide {
    width: min(100%, 860px);
  }
}

@media (max-width: 1180px) {
  .agent-workspace-page {
    height: auto;
    min-height: 0;
  }

  .agent-workspace-topbar {
    flex-wrap: wrap;
    align-items: flex-start;
  }

  .agent-workspace-topbar-main {
    flex-wrap: wrap;
    gap: 10px;
  }

  .agent-workspace-topbar-meta {
    flex-basis: 100%;
    white-space: normal;
  }

  .agent-workspace-layout {
    grid-template-columns: 1fr;
  }

  .agent-workspace-left,
  .agent-workspace-right {
    grid-template-rows: auto;
  }

  .agent-workspace-agent-picker {
    grid-template-columns: 1fr;
  }

  .agent-workspace-stat-summary,
  .agent-workspace-stat-chart-grid,
  .agent-workspace-stat-guide {
    width: 100%;
  }

  .agent-workspace-stat-summary,
  .agent-workspace-stat-chart-grid {
    grid-template-columns: 1fr;
  }

  .agent-workspace-stat-guide-head {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
