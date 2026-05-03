<template>
  <div :class="['tcm-hot-page', `tcm-hot-theme-${resolvedThemeMode}`]">
    <div class="tcm-hot-shell">
      <header class="tcm-hot-topbar panel light">
        <div class="tcm-hot-topbar-main">
          <div class="tcm-hot-eyebrow">智能体工作台 / 中医科研热点追踪</div>
          <h1>中医科研热点追踪智能体</h1>
          <div class="tcm-hot-topbar-meta">
            <span>当前任务：{{ currentRun?.title || '-' }}</span>
            <span>任务类型：{{ currentRun ? taskKindLabel(currentRun.taskKind) : '-' }}</span>
            <span>当前状态：{{ currentRun ? runStatusLabel(currentRun.status) : '-' }}</span>
          </div>
        </div>

        <div class="tcm-hot-topbar-actions">
          <div class="tcm-hot-theme-switch" aria-label="风格切换">
            <button
              v-for="item in themeModes"
              :key="item.value"
              type="button"
              class="tcm-hot-theme-button"
              :class="{ active: state.themeMode === item.value }"
              @click="setThemeMode(item.value)"
            >
              {{ item.label }}
            </button>
          </div>
          <el-button plain @click="router.push('/webchat/agent-workspace')">
            <el-icon><ArrowLeft /></el-icon>
            返回工作台
          </el-button>
          <el-button @click="taskDialogVisible = true">
            新建任务
          </el-button>
          <el-button v-if="currentRun" type="primary" :disabled="currentRun.status === 'success'" @click="advanceCurrentRun">
            推进一步
          </el-button>
        </div>
      </header>

      <div class="tcm-hot-layout">
        <aside class="tcm-hot-left">
          <section class="panel light tcm-hot-panel">
            <div class="tcm-hot-panel-head">
              <span>任务模板</span>
              <span class="tcm-hot-panel-head-sub">按科研目标快速起任务</span>
            </div>

            <div class="tcm-hot-template-list">
              <button
                v-for="template in taskTemplates"
                :key="template.id"
                type="button"
                class="tcm-hot-template-card"
                @click="openTaskDialog(template)"
              >
                <div class="tcm-hot-template-top">
                  <span class="tcm-hot-template-name">{{ template.name }}</span>
                  <span class="tcm-hot-template-kind">{{ template.taskKinds.join(' / ') }}</span>
                </div>
                <div class="tcm-hot-template-summary">{{ template.summary }}</div>
                <div class="tcm-hot-template-hint">{{ template.hint }}</div>
              </button>
            </div>
          </section>

          <section class="panel light tcm-hot-panel">
            <div class="tcm-hot-panel-head">
              <span>任务历史</span>
              <el-input
                v-model="historyKeyword"
                placeholder="搜索任务..."
                clearable
                class="tcm-hot-history-search"
              />
            </div>

            <div class="tcm-hot-history-section">
              <div class="tcm-hot-history-group-title">一次性任务</div>
              <button
                v-for="run in filteredOneOffRuns"
                :key="run.id"
                type="button"
                class="tcm-hot-history-item"
                :class="{ active: currentRun?.id === run.id }"
                @click="selectRun(run.id)"
              >
                <div class="tcm-hot-history-main">
                  <div class="tcm-hot-history-title">{{ run.title }}</div>
                  <div class="tcm-hot-history-sub">
                    {{ run.config.goalLabel }} / {{ run.updatedAt }}
                  </div>
                </div>
                <div class="tcm-hot-history-status" :class="`is-${run.status}`">{{ runStatusLabel(run.status) }}</div>
              </button>
              <div v-if="!filteredOneOffRuns.length" class="tcm-hot-empty-copy">暂无匹配的一次性任务</div>
            </div>

            <div class="tcm-hot-history-section">
              <div class="tcm-hot-history-group-title">周期任务</div>
              <div
                v-for="run in filteredRecurringRuns"
                :key="run.id"
                class="tcm-hot-recurring-card"
              >
                <button
                  type="button"
                  class="tcm-hot-history-item recurring"
                  :class="{ active: currentRun?.id === run.id }"
                  @click="selectRun(run.id)"
                >
                  <div class="tcm-hot-history-main">
                    <div class="tcm-hot-history-title">{{ run.title }}</div>
                    <div class="tcm-hot-history-sub">
                      {{ run.enabled ? '已启用' : '已暂停' }} / 下次运行：{{ run.nextRunAt || '-' }}
                    </div>
                  </div>
                  <div class="tcm-hot-history-status is-success">周期</div>
                </button>

                <div class="tcm-hot-run-history">
                  <div
                    v-for="item in run.runHistory"
                    :key="item.id"
                    class="tcm-hot-run-history-item"
                  >
                    <span>{{ item.time }}</span>
                    <span>{{ item.result }}</span>
                  </div>
                </div>
              </div>
              <div v-if="!filteredRecurringRuns.length" class="tcm-hot-empty-copy">暂无匹配的周期任务</div>
            </div>
          </section>
        </aside>

        <section class="panel light tcm-hot-center">
          <template v-if="currentRun">
            <header class="tcm-hot-center-head">
              <div>
                <div class="tcm-hot-center-title">{{ currentRun.title }}</div>
                <div class="tcm-hot-center-sub">
                  {{ currentRun.config.summary }}
                </div>
              </div>
              <div class="tcm-hot-center-actions">
                <span class="tcm-hot-badge">{{ currentRun.config.goalLabel }}</span>
                <span class="tcm-hot-badge subtle">{{ currentRun.config.timeWindowLabel }}</span>
                <span v-if="activeStep" class="tcm-hot-badge focus">步骤聚焦：{{ activeStep.title }}</span>
              </div>
            </header>

            <section class="tcm-hot-brief-card">
              <div class="tcm-hot-brief-grid">
                <div class="tcm-hot-brief-column">
                  <div class="tcm-hot-brief-label">研究范围</div>
                  <div class="tcm-hot-chip-list">
                    <span v-for="chip in currentRun.config.scopeChips" :key="chip" class="tcm-hot-chip">
                      {{ chip }}
                    </span>
                  </div>
                </div>
                <div class="tcm-hot-brief-column">
                  <div class="tcm-hot-brief-label">信号来源</div>
                  <div class="tcm-hot-chip-list">
                    <span v-for="label in currentRun.config.sourceLabels" :key="label" class="tcm-hot-chip muted">
                      {{ label }}
                    </span>
                  </div>
                </div>
                <div class="tcm-hot-brief-column">
                  <div class="tcm-hot-brief-label">重点问题</div>
                  <ul class="tcm-hot-question-list">
                    <li v-for="question in currentRun.config.focusQuestions" :key="question">{{ question }}</li>
                  </ul>
                </div>
              </div>
            </section>

            <div class="tcm-hot-center-stage">
              <section class="tcm-hot-thread-wrap">
                <div class="tcm-hot-stage-title">执行对话</div>
                <div class="tcm-hot-thread qingchen-thread">
                  <div
                    v-for="message in currentRun.messages"
                    :key="message.id"
                    class="qingchen-thread-item"
                    :class="[
                      message.role === 'user' ? 'is-user' : 'is-assistant',
                      message.role === 'system' ? 'is-system' : 'is-normal'
                    ]"
                  >
                    <template v-if="message.role === 'user'">
                      <div class="qingchen-message-row is-user">
                        <div class="qingchen-bubble-user is-compact tcm-hot-user-bubble">
                          <MessageMetaHeader variant="user" title="用户" :time="message.time" />
                          <div v-if="message.attachments.length" class="tcm-hot-user-attachments">
                            <div
                              v-for="attachment in message.attachments"
                              :key="attachment.id"
                              class="tcm-hot-user-attachment"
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
                      </div>
                    </template>

                    <template v-else>
                      <div class="qingchen-message-row is-assistant">
                        <div
                          class="qingchen-message-avatar is-assistant tcm-hot-avatar"
                          :class="message.role === 'system' ? 'is-system' : 'is-ai'"
                        >
                          {{ message.role === 'system' ? '系统' : 'AI' }}
                        </div>
                        <div
                          class="qingchen-answer is-compact tcm-hot-answer"
                          :class="message.role === 'system' ? 'is-system' : 'is-ai'"
                        >
                          <MessageMetaHeader
                            :title="message.role === 'system' ? '系统提示' : currentRun.agent"
                            :time="message.time"
                            :badge-label="message.role === 'system' ? '系统' : selectedModel"
                            :badge-class="message.role === 'system' ? 'warning' : 'success'"
                          />
                          <RichMessageContent class="qingchen-answer-summary" :content="message.content" />
                        </div>
                      </div>
                    </template>
                  </div>
                </div>
              </section>

              <section class="tcm-hot-signal-wrap">
                <div class="tcm-hot-stage-title">
                  研究信号卡片
                  <span class="tcm-hot-stage-title-sub">与右侧步骤联动，按当前步骤聚焦显示</span>
                </div>

                <div class="tcm-hot-signal-grid">
                  <button
                    v-for="signal in displayedSignals"
                    :key="signal.id"
                    type="button"
                    class="tcm-hot-signal-card"
                    :class="{ active: activeSignal?.id === signal.id }"
                    @click="selectSignal(signal.id)"
                  >
                    <div class="tcm-hot-signal-top">
                      <span class="tcm-hot-signal-type">{{ signal.typeLabel }}</span>
                      <span class="tcm-hot-signal-value" :class="`is-${signal.valueTone}`">{{ signal.valueLabel }}</span>
                    </div>
                    <div class="tcm-hot-signal-title">{{ signal.title }}</div>
                    <div class="tcm-hot-signal-summary">{{ signal.summary }}</div>
                    <div class="tcm-hot-signal-tags">
                      <span v-for="tag in signal.tags" :key="tag" class="tcm-hot-signal-tag">{{ tag }}</span>
                    </div>
                    <div class="tcm-hot-signal-footer">
                      <span>{{ signal.source }}</span>
                      <span>{{ signal.publishedAt }}</span>
                    </div>
                  </button>
                  <div v-if="!displayedSignals.length" class="tcm-hot-empty-state">
                    当前步骤暂无信号卡片。
                  </div>
                </div>
              </section>
            </div>

            <footer class="tcm-hot-composer-wrap">
              <input
                ref="fileInputRef"
                type="file"
                multiple
                class="tcm-hot-hidden-input"
                @change="onFileChange($event, 'file')"
              />
              <input
                ref="imageInputRef"
                type="file"
                accept="image/*"
                multiple
                class="tcm-hot-hidden-input"
                @change="onFileChange($event, 'image')"
              />

              <ChatComposerPanel
                class="tcm-hot-composer-panel"
                :model-value="composerText"
                :selected-model="selectedModel"
                :model-options="modelOptions"
                :attachments="composerAttachments"
                attachment-summary-label="本轮补充资料"
                :placeholder="composerPlaceholder"
                :hint="composerHint"
                :disabled="!currentRun"
                :input-disabled="composerDisabled"
                :tools-disabled="composerDisabled"
                :action-disabled="composerSendDisabled"
                :sending="false"
                @update:modelValue="composerText = $event"
                @update:selectedModel="selectedModel = $event"
                @pick-file="fileInputRef?.click()"
                @pick-image="imageInputRef?.click()"
                @remove-attachment="removeAttachment"
                @send="sendComposerMessage"
              />
            </footer>
          </template>

          <div v-else class="tcm-hot-empty-state major">
            请从左侧选择一个任务，或从模板入口创建新的热点追踪任务。
          </div>
        </section>

        <aside class="tcm-hot-right">
          <section class="panel light tcm-hot-panel">
            <div class="tcm-hot-panel-head">
              <span>步骤与指标</span>
              <span class="tcm-hot-panel-head-sub">右栏跟随当前任务实例切换</span>
            </div>

            <div class="tcm-hot-metric-grid" v-if="currentRun">
              <div v-for="metric in currentRun.metrics" :key="metric.label" class="tcm-hot-metric-card">
                <div class="tcm-hot-metric-label">{{ metric.label }}</div>
                <div class="tcm-hot-metric-value">{{ metric.value }}</div>
                <div class="tcm-hot-metric-note">{{ metric.note }}</div>
              </div>
            </div>

            <div class="tcm-hot-step-list" v-if="currentRun">
              <button
                v-for="(step, index) in currentRun.steps"
                :key="step.id"
                type="button"
                class="tcm-hot-step-item"
                :class="[
                  `is-${step.status}`,
                  { active: activeStep?.id === step.id }
                ]"
                @click="selectStep(step.id)"
              >
                <div class="tcm-hot-step-index">{{ index + 1 }}</div>
                <div class="tcm-hot-step-main">
                  <div class="tcm-hot-step-title">{{ step.title }}</div>
                  <div class="tcm-hot-step-detail">{{ step.detail }}</div>
                </div>
                <div class="tcm-hot-step-status">{{ stepStatusLabel(step.status) }}</div>
              </button>
            </div>
          </section>

          <section class="panel light tcm-hot-panel">
            <div class="tcm-hot-panel-head">
              <span>成果物与洞察</span>
              <span class="tcm-hot-panel-head-sub">信号卡片与成果物互相指向</span>
            </div>

            <div class="tcm-hot-artifact-list" v-if="currentRun">
              <button
                v-for="artifact in currentRun.artifacts"
                :key="artifact.id"
                type="button"
                class="tcm-hot-artifact-item"
                :class="{ active: activeArtifact?.id === artifact.id }"
                @click="selectArtifact(artifact.id)"
              >
                <div class="tcm-hot-artifact-main">
                  <div class="tcm-hot-artifact-name">{{ artifact.name }}</div>
                  <div class="tcm-hot-artifact-sub">
                    {{ artifact.summary }} / v{{ artifact.version }}
                  </div>
                </div>
                <div class="tcm-hot-artifact-state" :class="`is-${artifact.status}`">
                  {{ artifact.status === 'ready' ? '已生成' : '草稿' }}
                </div>
              </button>
            </div>

            <div v-if="activeSignal" class="tcm-hot-focus-card">
              <div class="tcm-hot-focus-label">当前聚焦信号</div>
              <div class="tcm-hot-focus-title">{{ activeSignal.title }}</div>
              <div class="tcm-hot-focus-copy">{{ activeSignal.researchUse }}</div>
              <div class="tcm-hot-focus-actions">
                <button
                  v-for="artifactId in activeSignal.relatedArtifactIds"
                  :key="artifactId"
                  type="button"
                  class="tcm-hot-inline-action"
                  @click="selectArtifact(artifactId)"
                >
                  关联成果物
                </button>
              </div>
            </div>

            <div v-if="activeArtifact" class="tcm-hot-artifact-preview">
              <div class="tcm-hot-focus-label">成果物预览</div>
              <div class="tcm-hot-artifact-preview-head">
                <div>
                  <div class="tcm-hot-focus-title">{{ activeArtifact.name }}</div>
                  <div class="tcm-hot-artifact-preview-sub">{{ activeArtifact.updatedAt }}</div>
                </div>
                <el-button size="small" text @click="openPreviewDialog(activeArtifact.id)">展开</el-button>
              </div>
              <pre class="tcm-hot-artifact-content">{{ activeArtifact.content }}</pre>
            </div>
          </section>
        </aside>
      </div>
    </div>

    <el-dialog v-model="taskDialogVisible" width="760px" title="新建中医科研热点追踪任务">
      <el-form label-position="top" class="tcm-hot-dialog-form">
        <div class="tcm-hot-dialog-grid">
          <el-form-item label="任务模板">
            <el-select v-model="dialogForm.templateId">
              <el-option v-for="item in taskTemplates" :key="item.id" :label="item.name" :value="item.id" />
            </el-select>
          </el-form-item>

          <el-form-item label="任务标题">
            <el-input v-model="dialogForm.title" />
          </el-form-item>

          <el-form-item label="任务类型">
            <el-radio-group v-model="dialogForm.taskKind">
              <el-radio-button label="one_off">一次性</el-radio-button>
              <el-radio-button label="recurring">周期性</el-radio-button>
            </el-radio-group>
          </el-form-item>

          <el-form-item label="目标类型">
            <el-select v-model="dialogForm.goalType">
              <el-option v-for="item in goalTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>

          <el-form-item label="病种标签">
            <el-input v-model="dialogForm.diseaseTags" placeholder="例如：失眠，肥胖" />
          </el-form-item>

          <el-form-item label="干预方式">
            <el-input v-model="dialogForm.interventionTags" placeholder="例如：针刺，方药" />
          </el-form-item>

          <el-form-item label="方法学标签">
            <el-input v-model="dialogForm.methodTags" placeholder="例如：真实世界研究，Meta" />
          </el-form-item>

          <el-form-item label="时间窗口">
            <el-select v-model="dialogForm.timeWindow">
              <el-option v-for="item in timeWindowOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </div>

        <el-form-item label="任务说明">
          <el-input v-model="dialogForm.summary" type="textarea" :rows="3" resize="none" />
        </el-form-item>

        <el-form-item label="信号来源">
          <el-checkbox-group v-model="dialogForm.sourceTypes">
            <el-checkbox v-for="item in sourceTypeOptions" :key="item.value" :label="item.value">
              {{ item.label }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="重点问题">
          <el-input
            v-model="dialogForm.focusQuestionsText"
            type="textarea"
            :rows="3"
            resize="none"
            placeholder="每行一个问题"
          />
        </el-form-item>

        <template v-if="dialogForm.taskKind === 'recurring'">
          <el-form-item label="执行周期">
            <el-input v-model="dialogForm.schedule" placeholder="例如：每周一 08:30" />
          </el-form-item>
        </template>
      </el-form>

      <template #footer>
        <el-button @click="taskDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmCreateTask">确认创建</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="previewDialogVisible" width="760px" :title="previewArtifact?.name || '成果物预览'">
      <el-input
        v-if="previewArtifact"
        :model-value="previewArtifact.content"
        type="textarea"
        :rows="18"
        resize="none"
        readonly
      />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Document, PictureFilled } from '@element-plus/icons-vue'
import ChatComposerPanel from '../components/ChatComposerPanel.vue'
import MessageMetaHeader from '../components/MessageMetaHeader.vue'
import RichMessageContent from '../components/RichMessageContent.vue'
import { usePrototypeStore } from '../mock/store'

type ThemeMode = 'system' | 'dark' | 'light'
type TaskKind = 'one_off' | 'recurring'
type RunStatus = 'running' | 'waiting_input' | 'success'
type StepStatus = 'pending' | 'running' | 'waiting_input' | 'success'
type GoalType = 'topic_discovery' | 'grant_tracking' | 'review_prep' | 'competitor_watch'
type SourceType = 'paper' | 'grant' | 'policy' | 'guideline' | 'trial'
type TimeWindow = '30d' | '90d' | '180d' | '1y'
type ArtifactType = 'word' | 'excel' | 'text'
type ArtifactStatus = 'draft' | 'ready'
type AttachmentKind = 'image' | 'file'

type TaskTemplate = {
  id: string
  name: string
  summary: string
  taskKinds: string[]
  hint: string
  defaults: {
    title: string
    goalType: GoalType
    timeWindow: TimeWindow
    diseaseTags: string
    interventionTags: string
    methodTags: string
    sourceTypes: SourceType[]
    summary: string
    focusQuestions: string[]
    taskKind: TaskKind
    schedule: string
  }
}

type AttachmentItem = {
  id: string
  kind: AttachmentKind
  name: string
  sizeLabel?: string
  sourceLabel?: string
}

type MessageItem = {
  id: string
  role: 'system' | 'assistant' | 'user'
  content: string
  time: string
  attachments: AttachmentItem[]
}

type StepItem = {
  id: string
  code: string
  title: string
  detail: string
  status: StepStatus
}

type SignalItem = {
  id: string
  typeLabel: string
  title: string
  summary: string
  source: string
  publishedAt: string
  tags: string[]
  valueLabel: string
  valueTone: 'warm' | 'sage' | 'muted'
  relatedStepCodes: string[]
  relatedArtifactIds: string[]
  researchUse: string
}

type ArtifactItem = {
  id: string
  name: string
  type: ArtifactType
  status: ArtifactStatus
  editable: boolean
  version: number
  summary: string
  updatedAt: string
  content: string
}

type MetricItem = {
  label: string
  value: string
  note: string
}

type RunHistoryItem = {
  id: string
  time: string
  result: string
}

type ConfigSnapshot = {
  goalLabel: string
  summary: string
  timeWindowLabel: string
  sourceLabels: string[]
  scopeChips: string[]
  focusQuestions: string[]
}

type RunItem = {
  id: string
  agent: string
  title: string
  templateId: string
  taskKind: TaskKind
  status: RunStatus
  updatedAt: string
  enabled?: boolean
  nextRunAt?: string
  config: ConfigSnapshot
  metrics: MetricItem[]
  messages: MessageItem[]
  steps: StepItem[]
  signals: SignalItem[]
  artifacts: ArtifactItem[]
  runHistory: RunHistoryItem[]
}

type DialogForm = {
  templateId: string
  title: string
  taskKind: TaskKind
  goalType: GoalType
  diseaseTags: string
  interventionTags: string
  methodTags: string
  timeWindow: TimeWindow
  summary: string
  sourceTypes: SourceType[]
  focusQuestionsText: string
  schedule: string
}

const router = useRouter()
const { state, setThemeMode } = usePrototypeStore()

const themeModes: Array<{ value: ThemeMode; label: string }> = [
  { value: 'system', label: '随系统' },
  { value: 'dark', label: '深色' },
  { value: 'light', label: '浅色' }
]

const goalTypeOptions = [
  { value: 'topic_discovery', label: '选题发现' },
  { value: 'grant_tracking', label: '申报跟踪' },
  { value: 'review_prep', label: '综述准备' },
  { value: 'competitor_watch', label: '竞对观察' }
] as const

const sourceTypeOptions = [
  { value: 'paper', label: '论文' },
  { value: 'grant', label: '基金' },
  { value: 'policy', label: '政策' },
  { value: 'guideline', label: '指南/共识' },
  { value: 'trial', label: '临床注册' }
] as const

const timeWindowOptions = [
  { value: '30d', label: '近 30 天' },
  { value: '90d', label: '近 90 天' },
  { value: '180d', label: '近 180 天' },
  { value: '1y', label: '近 1 年' }
] as const

const modelOptions = ['OpenClaw Planner', 'Qwen Max', 'DeepSeek Chat']

const taskTemplates: TaskTemplate[] = [
  {
    id: 'field-hotspot',
    name: '领域热点追踪',
    summary: '围绕病种、干预和方法学追踪科研升温方向，适合选题发现',
    taskKinds: ['一次性', '周期性'],
    hint: '适合每周观察某病种或干预方式的新证据和新课题切口',
    defaults: {
      title: '失眠针刺领域热点追踪',
      goalType: 'topic_discovery',
      timeWindow: '90d',
      diseaseTags: '失眠',
      interventionTags: '针刺',
      methodTags: '真实世界研究',
      sourceTypes: ['paper', 'grant', 'policy'],
      summary: '关注失眠针刺方向近 90 天内的科研升温点，并沉淀可转化课题线索',
      focusQuestions: [
        '近 90 天最明显升温的研究主题是什么',
        '哪些方向适合转化成院内课题或青年基金切口',
        '近期是否出现新的方法学趋势'
      ],
      taskKind: 'one_off',
      schedule: '每周一 08:30'
    }
  },
  {
    id: 'grant-watch',
    name: '申报方向追踪',
    summary: '围绕基金、政策、指南和重点病种观察申报相关信号',
    taskKinds: ['一次性', '周期性'],
    hint: '适合科研秘书或项目管理人员按月追踪申报环境变化',
    defaults: {
      title: '糖尿病肾病中医药申报方向追踪',
      goalType: 'grant_tracking',
      timeWindow: '180d',
      diseaseTags: '糖尿病肾病',
      interventionTags: '中西医结合,方药',
      methodTags: '临床研究',
      sourceTypes: ['grant', 'policy', 'guideline', 'paper'],
      summary: '围绕糖尿病肾病方向跟踪基金、政策、指南和代表性文献，寻找申报窗口',
      focusQuestions: [
        '哪些主题与近期政策或基金方向更一致',
        '是否出现值得提前布局的指南与共识变化',
        '当前最适合用什么研究设计切入'
      ],
      taskKind: 'recurring',
      schedule: '每月 1 日 09:00'
    }
  },
  {
    id: 'institution-watch',
    name: '机构竞对追踪',
    summary: '围绕重点机构、团队和高频作者观察科研布局变化',
    taskKinds: ['一次性'],
    hint: '适合查看头部医院、重点团队在某方向的布局密度和方法学变化',
    defaults: {
      title: '肥胖艾灸方向机构竞对观察',
      goalType: 'competitor_watch',
      timeWindow: '90d',
      diseaseTags: '肥胖',
      interventionTags: '艾灸',
      methodTags: '多中心研究',
      sourceTypes: ['paper', 'trial'],
      summary: '关注重点机构在肥胖艾灸方向近 90 天的研究布局与方法学动向',
      focusQuestions: [
        '近期有哪些机构布局明显加速',
        '研究设计上出现了什么新变化',
        '哪些方向暂时还存在空白'
      ],
      taskKind: 'one_off',
      schedule: '每周三 10:00'
    }
  }
]

const resolvedThemeMode = computed(() => {
  if (state.themeMode !== 'system') {
    return state.themeMode
  }
  if (typeof window === 'undefined') {
    return 'dark'
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
})

const selectedModel = ref(modelOptions[0])
const historyKeyword = ref('')
const composerText = ref('')
const composerAttachments = ref<AttachmentItem[]>([])
const currentRunId = ref('')
const activeStepId = ref('')
const activeSignalId = ref('')
const activeArtifactId = ref('')
const previewArtifactId = ref('')
const previewDialogVisible = ref(false)
const taskDialogVisible = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)
const imageInputRef = ref<HTMLInputElement | null>(null)

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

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

function formatFileSize(size: number) {
  if (size >= 1024 * 1024) {
    return `${(size / 1024 / 1024).toFixed(1)} MB`
  }
  if (size >= 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`
  }
  return `${size} B`
}

function goalTypeLabel(goalType: GoalType) {
  return goalTypeOptions.find((item) => item.value === goalType)?.label ?? '选题发现'
}

function timeWindowLabel(timeWindow: TimeWindow) {
  return timeWindowOptions.find((item) => item.value === timeWindow)?.label ?? '近 90 天'
}

function sourceTypeLabel(sourceType: SourceType) {
  return sourceTypeOptions.find((item) => item.value === sourceType)?.label ?? sourceType
}

function runStatusLabel(status: RunStatus) {
  if (status === 'success') {
    return '已完成'
  }
  if (status === 'waiting_input') {
    return '等待补充'
  }
  return '执行中'
}

function taskKindLabel(taskKind: TaskKind) {
  return taskKind === 'recurring' ? '周期任务' : '一次性任务'
}

function stepStatusLabel(status: StepStatus) {
  if (status === 'success') {
    return '已完成'
  }
  if (status === 'waiting_input') {
    return '待补充'
  }
  if (status === 'running') {
    return '执行中'
  }
  return '待执行'
}

function parseTagInput(input: string) {
  return input
    .split(/[,\n，、]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function parseFocusQuestions(input: string) {
  return input
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
}

function buildScopeChips(diseaseTags: string[], interventionTags: string[], methodTags: string[]) {
  const chips = [...diseaseTags, ...interventionTags, ...methodTags]
  return chips.length ? chips : ['待补充研究范围']
}

function buildMetrics(status: RunStatus, signals: SignalItem[], scopeChips: string[]) {
  return [
    {
      label: '主题簇',
      value: `${Math.max(3, scopeChips.length + 2)}`,
      note: status === 'success' ? '已归一术语' : '执行中动态变化'
    },
    {
      label: '高价值信号',
      value: `${signals.filter((item) => item.valueTone === 'warm').length}`,
      note: '适合继续转成课题或申报切口'
    },
    {
      label: '涉及维度',
      value: `${scopeChips.length}`,
      note: '病种 / 干预 / 方法学合并计数'
    },
    {
      label: '候选选题',
      value: `${signals.length > 2 ? 3 : 1}`,
      note: status === 'waiting_input' ? '等待范围确认后再收敛' : '可进入方案生成或综述准备'
    }
  ]
}

function buildSignals(input: {
  goalType: GoalType
  status: RunStatus
  diseaseTags: string[]
  interventionTags: string[]
  methodTags: string[]
}): SignalItem[] {
  const disease = input.diseaseTags[0] ?? '中医科研'
  const intervention = input.interventionTags[0] ?? '中医干预'
  const method = input.methodTags[0] ?? '临床研究'

  if (input.status === 'waiting_input') {
    return [
      {
        id: uid('signal'),
        typeLabel: '范围待确认',
        title: `${disease}方向已识别到多个相近主题，需要确认是否纳入基金与政策信号`,
        summary: '当前可以继续生成检索式，但如果不确认来源边界，后续选题价值判断会偏散。',
        source: '任务解析',
        publishedAt: '刚刚',
        tags: [disease, intervention],
        valueLabel: '待确认',
        valueTone: 'muted',
        relatedStepCodes: ['build_query_map'],
        relatedArtifactIds: [],
        researchUse: '确认范围后，系统会自动把热点卡片映射到证据表与选题线索池。'
      }
    ]
  }

  const baseSignals: SignalItem[] = [
    {
      id: uid('signal'),
      typeLabel: '论文',
      title: `${intervention}干预${disease}的${method}开始增多`,
      summary: '近期研究不再只停留在小样本验证，开始出现更贴近真实临床场景的设计。',
      source: '文献库',
      publishedAt: '近 90 天',
      tags: [disease, intervention, method],
      valueLabel: '高价值',
      valueTone: 'warm',
      relatedStepCodes: ['collect_signals', 'detect_hotspots', 'assess_research_value'],
      relatedArtifactIds: [],
      researchUse: '适合作为“研究设计升级”方向的切入点，可转成青年项目或综述中的趋势章节。'
    },
    {
      id: uid('signal'),
      typeLabel: input.goalType === 'grant_tracking' ? '基金' : '政策',
      title: input.goalType === 'grant_tracking'
        ? `${disease}相关项目申报更强调机制与临床协同`
        : `${disease}相关规范化评价指标被反复提及`,
      summary: input.goalType === 'grant_tracking'
        ? '基金导向更偏向中西医结合、临床问题导向和可量化结局。'
        : '热点不只停留在治疗手段本身，更强调评价体系和疗效证据可解释性。',
      source: input.goalType === 'grant_tracking' ? '基金公告' : '政策/指南',
      publishedAt: '近 180 天',
      tags: [disease, '申报方向'],
      valueLabel: '高价值',
      valueTone: 'warm',
      relatedStepCodes: ['collect_signals', 'assess_research_value'],
      relatedArtifactIds: [],
      researchUse: '适合作为申报方向判断或综述背景中的“外部环境信号”。'
    },
    {
      id: uid('signal'),
      typeLabel: '临床注册',
      title: `${disease}方向出现多中心与真实世界研究结合的苗头`,
      summary: '研究从单点验证转向临床真实世界联合设计，提示数据组织能力会成为下一阶段门槛。',
      source: '临床试验注册平台',
      publishedAt: '近 60 天',
      tags: [disease, '真实世界研究'],
      valueLabel: '中价值',
      valueTone: 'sage',
      relatedStepCodes: ['collect_signals', 'detect_hotspots'],
      relatedArtifactIds: [],
      researchUse: '可作为布局数据库、病例随访或标准化结局体系的前置信号。'
    }
  ]

  if (input.status === 'success') {
    baseSignals.push({
      id: uid('signal'),
      typeLabel: '作者/机构',
      title: `${disease}方向的头部团队开始把${intervention}与客观指标结合`,
      summary: '机构布局不仅关注疗效观察，也更关注量化指标、结局标准和机制解释。',
      source: '机构画像',
      publishedAt: '近 90 天',
      tags: [disease, intervention, '机构布局'],
      valueLabel: '高价值',
      valueTone: 'warm',
      relatedStepCodes: ['detect_hotspots', 'assess_research_value'],
      relatedArtifactIds: [],
      researchUse: '适合作为“竞对布局”视角输出到简报首页，也适合转成选题线索中的差异化定位。'
    })
  }

  return baseSignals
}

function buildArtifacts(status: RunStatus, title: string, signals: SignalItem[]): ArtifactItem[] {
  if (status !== 'success') {
    return [
      {
        id: uid('artifact'),
        name: '中医科研热点简报.docx',
        type: 'word',
        status: 'draft',
        editable: true,
        version: 1,
        summary: '等待热点聚类与价值判断完成',
        updatedAt: nowLabel(),
        content: '成果物仍在生成中，待完成热点判断后将输出摘要。'
      },
      {
        id: uid('artifact'),
        name: '科研热点证据表.xlsx',
        type: 'excel',
        status: 'draft',
        editable: true,
        version: 1,
        summary: '待汇总论文、基金、政策和注册信号',
        updatedAt: nowLabel(),
        content: '证据表草稿：当前尚未完成信号归并。'
      },
      {
        id: uid('artifact'),
        name: '选题线索池.docx',
        type: 'word',
        status: 'draft',
        editable: true,
        version: 1,
        summary: '待形成高价值选题切口',
        updatedAt: nowLabel(),
        content: '选题线索池尚未生成。'
      }
    ]
  }

  const brief = [
    `任务：${title}`,
    '一、近期升温方向',
    ...signals.slice(0, 3).map((item, index) => `${index + 1}. ${item.title}`),
    '二、研究价值判断',
    '1. 真实世界与多中心设计正在从补充视角变成主线能力',
    '2. 评价指标规范化逐渐成为课题成败的关键变量',
    '3. 申报与综述写作都更需要把临床价值和方法学创新一起呈现',
    '三、建议动作',
    '1. 继续跟踪高价值机构和新增方法学信号',
    '2. 以病种 + 干预 + 量化指标构造候选课题',
    '3. 为下一步方案生成保留证据表与线索池'
  ].join('\n')

  const evidence = [
    '类型\t标题\t标签\t来源\t价值',
    ...signals.map((item) => `${item.typeLabel}\t${item.title}\t${item.tags.join('/')}\t${item.source}\t${item.valueLabel}`)
  ].join('\n')

  const ideas = [
    '1. 选题：围绕客观结局指标重构中医干预疗效评价',
    '原因：当前热点已经从干预本身转向证据解释能力。',
    '',
    '2. 选题：将真实世界研究嵌入病种长期管理场景',
    '原因：临床注册与多中心信号表明长期随访设计开始变得更重要。',
    '',
    '3. 选题：从竞对布局中寻找未被充分覆盖的方法学空白',
    '原因：部分机构已布局机制与临床协同，但某些评价体系仍然稀缺。'
  ].join('\n')

  return [
    {
      id: uid('artifact'),
      name: '中医科研热点简报.docx',
      type: 'word',
      status: 'ready',
      editable: true,
      version: 1,
      summary: '包含热点摘要、研究价值判断和建议动作',
      updatedAt: nowLabel(),
      content: brief
    },
    {
      id: uid('artifact'),
      name: '科研热点证据表.xlsx',
      type: 'excel',
      status: 'ready',
      editable: true,
      version: 1,
      summary: '按信号类型沉淀可追溯证据',
      updatedAt: nowLabel(),
      content: evidence
    },
    {
      id: uid('artifact'),
      name: '选题线索池.docx',
      type: 'word',
      status: 'ready',
      editable: true,
      version: 1,
      summary: '将热点转为候选课题和切口',
      updatedAt: nowLabel(),
      content: ideas
    }
  ]
}

function attachArtifactLinks(signals: SignalItem[], artifacts: ArtifactItem[]) {
  const targetIds = artifacts.map((item) => item.id)
  return signals.map((signal, index) => ({
    ...signal,
    relatedArtifactIds:
      signal.relatedArtifactIds.length > 0
        ? signal.relatedArtifactIds
        : targetIds.slice(0, index === 0 ? 3 : 2)
  }))
}

function buildMessages(status: RunStatus, summary: string): MessageItem[] {
  if (status === 'waiting_input') {
    return [
      {
        id: uid('msg'),
        role: 'system',
        content: '已创建热点追踪任务，当前步骤停留在“构建检索式”。',
        time: nowTime(),
        attachments: []
      },
      {
        id: uid('msg'),
        role: 'assistant',
        content: `已解析目标：${summary}。还需要你确认是否将基金/政策信号一起纳入，随后我会继续收敛热点。`,
        time: nowTime(),
        attachments: []
      }
    ]
  }

  if (status === 'running') {
    return [
      {
        id: uid('msg'),
        role: 'system',
        content: '任务已启动，正在执行热点信号汇总与术语归一。',
        time: nowTime(),
        attachments: []
      },
      {
        id: uid('msg'),
        role: 'assistant',
        content: `当前已进入数据收集阶段。我会先归并病种、干预和方法学术语，再筛出高价值信号。`,
        time: nowTime(),
        attachments: []
      }
    ]
  }

  return [
    {
      id: uid('msg'),
      role: 'system',
      content: '本次热点追踪已完成，成果物已同步到右侧。',
      time: nowTime(),
      attachments: []
    },
    {
      id: uid('msg'),
      role: 'assistant',
      content: `本次已形成热点简报、证据表和选题线索池。建议优先查看“选题线索池”，再决定是否进入方案生成。`,
      time: nowTime(),
      attachments: []
    }
  ]
}

function buildSteps(status: RunStatus, taskKind: TaskKind): StepItem[] {
  if (status === 'waiting_input') {
    return [
      { id: uid('step'), code: 'define_scope', title: '界定研究范围', detail: '已识别病种、干预与任务目标', status: 'success' },
      { id: uid('step'), code: 'build_query_map', title: '构建检索式', detail: '等待确认来源边界与排除词', status: 'waiting_input' },
      { id: uid('step'), code: 'collect_signals', title: '收集科研信号', detail: '尚未启动数据汇总', status: 'pending' },
      { id: uid('step'), code: 'normalize_entities', title: '术语归一', detail: '待构建病种和干预别名映射', status: 'pending' },
      { id: uid('step'), code: 'detect_hotspots', title: '识别热点簇', detail: '待判断新增热点与持续热点', status: 'pending' },
      { id: uid('step'), code: 'assess_research_value', title: '评估科研价值', detail: '待输出选题/申报价值', status: 'pending' },
      { id: uid('step'), code: 'generate_artifacts', title: '生成成果物', detail: '待输出简报、证据表与线索池', status: 'pending' }
    ]
  }

  if (status === 'running') {
    return [
      { id: uid('step'), code: 'define_scope', title: '界定研究范围', detail: '病种、干预、方法学和任务目标已确认', status: 'success' },
      { id: uid('step'), code: 'build_query_map', title: '构建检索式', detail: '检索词和别名映射已生成', status: 'success' },
      { id: uid('step'), code: 'collect_signals', title: '收集科研信号', detail: '正在汇总论文、基金、政策与注册线索', status: 'running' },
      { id: uid('step'), code: 'normalize_entities', title: '术语归一', detail: '等待上一步完成后归并术语', status: 'pending' },
      { id: uid('step'), code: 'detect_hotspots', title: '识别热点簇', detail: '待识别新增热点与持续升温方向', status: 'pending' },
      { id: uid('step'), code: 'assess_research_value', title: '评估科研价值', detail: '待判断选题/申报价值', status: 'pending' },
      { id: uid('step'), code: 'generate_artifacts', title: '生成成果物', detail: taskKind === 'recurring' ? '本次会重点对比上次结果' : '待形成摘要和证据表', status: 'pending' }
    ]
  }

  return [
    { id: uid('step'), code: 'define_scope', title: '界定研究范围', detail: '研究范围已固化到任务快照', status: 'success' },
    { id: uid('step'), code: 'build_query_map', title: '构建检索式', detail: '已完成病种、干预和方法学别名扩展', status: 'success' },
    { id: uid('step'), code: 'collect_signals', title: '收集科研信号', detail: '已汇总多来源科研信号', status: 'success' },
    { id: uid('step'), code: 'normalize_entities', title: '术语归一', detail: '已完成病种、干预和方法学归并', status: 'success' },
    { id: uid('step'), code: 'detect_hotspots', title: '识别热点簇', detail: '已识别新增、持续升温和降温主题', status: 'success' },
    { id: uid('step'), code: 'assess_research_value', title: '评估科研价值', detail: '已输出选题、申报和综述价值判断', status: 'success' },
    { id: uid('step'), code: 'generate_artifacts', title: '生成成果物', detail: '简报、证据表与线索池已生成', status: 'success' }
  ]
}

function buildRunFromConfig(config: {
  templateId: string
  title: string
  taskKind: TaskKind
  goalType: GoalType
  diseaseTags: string[]
  interventionTags: string[]
  methodTags: string[]
  timeWindow: TimeWindow
  summary: string
  sourceTypes: SourceType[]
  focusQuestions: string[]
  status: RunStatus
  schedule?: string
}): RunItem {
  const configSnapshot: ConfigSnapshot = {
    goalLabel: goalTypeLabel(config.goalType),
    summary: config.summary,
    timeWindowLabel: timeWindowLabel(config.timeWindow),
    sourceLabels: config.sourceTypes.map(sourceTypeLabel),
    scopeChips: buildScopeChips(config.diseaseTags, config.interventionTags, config.methodTags),
    focusQuestions: config.focusQuestions.length
      ? config.focusQuestions
      : ['当前任务未设置重点问题，建议补充后再运行']
  }

  const baseSignals = buildSignals({
    goalType: config.goalType,
    status: config.status,
    diseaseTags: config.diseaseTags,
    interventionTags: config.interventionTags,
    methodTags: config.methodTags
  })
  const artifacts = buildArtifacts(config.status, config.title, baseSignals)
  const signals = attachArtifactLinks(baseSignals, artifacts)

  return {
    id: uid('run'),
    agent: '中医科研热点追踪智能体',
    title: config.title,
    templateId: config.templateId,
    taskKind: config.taskKind,
    status: config.status,
    updatedAt: nowLabel(),
    enabled: config.taskKind === 'recurring',
    nextRunAt: config.taskKind === 'recurring' ? config.schedule || '下周一 08:30' : undefined,
    config: configSnapshot,
    metrics: buildMetrics(config.status, signals, configSnapshot.scopeChips),
    messages: buildMessages(config.status, config.summary),
    steps: buildSteps(config.status, config.taskKind),
    signals,
    artifacts,
    runHistory:
      config.taskKind === 'recurring'
        ? [
            { id: uid('rh'), time: '04-14 08:30', result: '成功' },
            { id: uid('rh'), time: '04-07 08:30', result: '成功' },
            { id: uid('rh'), time: '03-31 08:30', result: '失败' }
          ]
        : []
  } satisfies RunItem
}

const runs = ref<RunItem[]>([
  buildRunFromConfig({
    templateId: 'field-hotspot',
    title: '失眠针刺领域热点追踪',
    taskKind: 'one_off',
    goalType: 'topic_discovery',
    diseaseTags: ['失眠'],
    interventionTags: ['针刺'],
    methodTags: ['真实世界研究'],
    timeWindow: '90d',
    summary: '围绕失眠针刺方向做近 90 天科研热点观察，并评估可转化课题切口',
    sourceTypes: ['paper', 'grant'],
    focusQuestions: [
      '是否出现真实世界研究升温',
      '近期最值得做的课题切口是什么',
      '基金信号是否需要纳入'
    ],
    status: 'waiting_input'
  }),
  buildRunFromConfig({
    templateId: 'grant-watch',
    title: '糖尿病肾病中西医结合申报方向追踪',
    taskKind: 'one_off',
    goalType: 'grant_tracking',
    diseaseTags: ['糖尿病肾病'],
    interventionTags: ['方药', '中西医结合'],
    methodTags: ['临床研究'],
    timeWindow: '180d',
    summary: '围绕基金、政策和代表性文献判断糖尿病肾病方向近期申报热点',
    sourceTypes: ['grant', 'policy', 'paper'],
    focusQuestions: [
      '当前更适合布局机制研究还是临床研究',
      '哪些信号能直接转成申报论证材料',
      '是否出现新的评价指标倾向'
    ],
    status: 'running'
  }),
  buildRunFromConfig({
    templateId: 'field-hotspot',
    title: '每周失眠中医科研热点快报',
    taskKind: 'recurring',
    goalType: 'review_prep',
    diseaseTags: ['失眠'],
    interventionTags: ['针刺', '方药'],
    methodTags: ['Meta', '真实世界研究'],
    timeWindow: '90d',
    summary: '每周跟踪失眠方向的新热点、新信号和可进入综述准备的线索',
    sourceTypes: ['paper', 'guideline', 'policy'],
    focusQuestions: [
      '本周新增了哪些值得纳入综述的方向',
      '哪些热点已从单点研究转向系统化积累',
      '是否有新的机构布局值得持续跟踪'
    ],
    status: 'success',
    schedule: '下周一 08:30'
  })
])

currentRunId.value = runs.value[0]?.id ?? ''

const dialogForm = ref<DialogForm>({
  templateId: taskTemplates[0].id,
  title: taskTemplates[0].defaults.title,
  taskKind: taskTemplates[0].defaults.taskKind,
  goalType: taskTemplates[0].defaults.goalType,
  diseaseTags: taskTemplates[0].defaults.diseaseTags,
  interventionTags: taskTemplates[0].defaults.interventionTags,
  methodTags: taskTemplates[0].defaults.methodTags,
  timeWindow: taskTemplates[0].defaults.timeWindow,
  summary: taskTemplates[0].defaults.summary,
  sourceTypes: [...taskTemplates[0].defaults.sourceTypes],
  focusQuestionsText: taskTemplates[0].defaults.focusQuestions.join('\n'),
  schedule: taskTemplates[0].defaults.schedule
})

const currentRun = computed(() => runs.value.find((item) => item.id === currentRunId.value) ?? null)
const activeStep = computed(() => currentRun.value?.steps.find((item) => item.id === activeStepId.value) ?? null)
const displayedSignals = computed(() => {
  if (!currentRun.value) {
    return []
  }
  if (!activeStep.value) {
    return currentRun.value.signals
  }
  const matched = currentRun.value.signals.filter((item) => item.relatedStepCodes.includes(activeStep.value?.code || ''))
  return matched.length ? matched : currentRun.value.signals
})
const activeSignal = computed(() => {
  if (!currentRun.value) {
    return null
  }
  return displayedSignals.value.find((item) => item.id === activeSignalId.value)
    ?? currentRun.value.signals.find((item) => item.id === activeSignalId.value)
    ?? displayedSignals.value[0]
    ?? currentRun.value.signals[0]
    ?? null
})
const activeArtifact = computed(() => currentRun.value?.artifacts.find((item) => item.id === activeArtifactId.value) ?? null)
const previewArtifact = computed(() => currentRun.value?.artifacts.find((item) => item.id === previewArtifactId.value) ?? null)

const filteredRuns = computed(() => {
  const keyword = historyKeyword.value.trim().toLowerCase()
  if (!keyword) {
    return runs.value
  }
  return runs.value.filter((item) => {
    return (
      item.title.toLowerCase().includes(keyword) ||
      item.config.goalLabel.toLowerCase().includes(keyword) ||
      runStatusLabel(item.status).toLowerCase().includes(keyword)
    )
  })
})
const filteredOneOffRuns = computed(() => filteredRuns.value.filter((item) => item.taskKind === 'one_off'))
const filteredRecurringRuns = computed(() => filteredRuns.value.filter((item) => item.taskKind === 'recurring'))

const composerDisabled = computed(() => {
  if (!currentRun.value) {
    return true
  }
  return currentRun.value.taskKind === 'recurring'
})

const composerSendDisabled = computed(() => {
  return composerDisabled.value || (!composerText.value.trim() && composerAttachments.value.length === 0)
})

const composerPlaceholder = computed(() => {
  if (!currentRun.value) {
    return '请先选择任务'
  }
  if (currentRun.value.taskKind === 'recurring') {
    return '周期任务实例不支持运行中补充，请改为编辑定义'
  }
  if (currentRun.value.status === 'waiting_input') {
    return '补充研究范围、来源边界或排除词...'
  }
  return '追加要求、补充附件或指定输出重点...'
})

const composerHint = computed(() => {
  if (!currentRun.value) {
    return ''
  }
  if (currentRun.value.taskKind === 'recurring') {
    return '当前是周期任务实例，仅展示执行记录与成果物。'
  }
  return activeStep.value
    ? `当前聚焦步骤：${activeStep.value.title}。补充信息会同步影响右侧步骤与信号区。`
    : '补充信息会影响热点判断和成果物内容。'
})

function resetSelections(run: RunItem | null) {
  if (!run) {
    activeStepId.value = ''
    activeSignalId.value = ''
    activeArtifactId.value = ''
    return
  }
  const preferredStep = run.steps.find((item) => item.status === 'waiting_input' || item.status === 'running') ?? run.steps[0]
  activeStepId.value = preferredStep?.id ?? ''
  activeArtifactId.value = run.artifacts[0]?.id ?? ''
  activeSignalId.value = run.signals[0]?.id ?? ''
}

watch(currentRun, (run) => {
  resetSelections(run)
}, { immediate: true })

watch(displayedSignals, (signals) => {
  if (!signals.length) {
    activeSignalId.value = ''
    return
  }
  if (!signals.some((item) => item.id === activeSignalId.value)) {
    activeSignalId.value = signals[0].id
  }
})

watch(
  () => dialogForm.value.templateId,
  (templateId) => {
    const template = taskTemplates.find((item) => item.id === templateId)
    if (!template) {
      return
    }
    dialogForm.value = {
      templateId: template.id,
      title: template.defaults.title,
      taskKind: template.defaults.taskKind,
      goalType: template.defaults.goalType,
      diseaseTags: template.defaults.diseaseTags,
      interventionTags: template.defaults.interventionTags,
      methodTags: template.defaults.methodTags,
      timeWindow: template.defaults.timeWindow,
      summary: template.defaults.summary,
      sourceTypes: [...template.defaults.sourceTypes],
      focusQuestionsText: template.defaults.focusQuestions.join('\n'),
      schedule: template.defaults.schedule
    }
  }
)

function selectRun(id: string) {
  currentRunId.value = id
}

function selectStep(id: string) {
  activeStepId.value = id
}

function selectSignal(id: string) {
  activeSignalId.value = id
}

function selectArtifact(id: string) {
  activeArtifactId.value = id
}

function openPreviewDialog(id: string) {
  previewArtifactId.value = id
  previewDialogVisible.value = true
}

function openTaskDialog(template: TaskTemplate) {
  dialogForm.value = {
    templateId: template.id,
    title: template.defaults.title,
    taskKind: template.defaults.taskKind,
    goalType: template.defaults.goalType,
    diseaseTags: template.defaults.diseaseTags,
    interventionTags: template.defaults.interventionTags,
    methodTags: template.defaults.methodTags,
    timeWindow: template.defaults.timeWindow,
    summary: template.defaults.summary,
    sourceTypes: [...template.defaults.sourceTypes],
    focusQuestionsText: template.defaults.focusQuestions.join('\n'),
    schedule: template.defaults.schedule
  }
  taskDialogVisible.value = true
}

function confirmCreateTask() {
  const diseaseTags = parseTagInput(dialogForm.value.diseaseTags)
  const interventionTags = parseTagInput(dialogForm.value.interventionTags)
  const methodTags = parseTagInput(dialogForm.value.methodTags)
  const focusQuestions = parseFocusQuestions(dialogForm.value.focusQuestionsText)

  if (!dialogForm.value.title.trim()) {
    ElMessage.warning('请填写任务标题')
    return
  }

  if (!diseaseTags.length && !interventionTags.length && !methodTags.length) {
    ElMessage.warning('至少补充一个研究主题维度')
    return
  }

  if (!dialogForm.value.sourceTypes.length) {
    ElMessage.warning('至少选择一个信号来源')
    return
  }

  const run = buildRunFromConfig({
    templateId: dialogForm.value.templateId,
    title: dialogForm.value.title.trim(),
    taskKind: dialogForm.value.taskKind,
    goalType: dialogForm.value.goalType,
    diseaseTags,
    interventionTags,
    methodTags,
    timeWindow: dialogForm.value.timeWindow,
    summary: dialogForm.value.summary.trim() || '围绕当前中医科研主题执行热点追踪',
    sourceTypes: dialogForm.value.sourceTypes,
    focusQuestions,
    status: dialogForm.value.taskKind === 'recurring' ? 'success' : 'running',
    schedule: dialogForm.value.schedule
  })

  runs.value.unshift(run)
  currentRunId.value = run.id
  taskDialogVisible.value = false
  ElMessage.success(dialogForm.value.taskKind === 'recurring' ? '周期任务已创建' : '任务已创建并开始执行')
}

function refreshRunArtifacts(run: RunItem) {
  const completedArtifacts = buildArtifacts('success', run.title, run.signals)
  run.artifacts = completedArtifacts
  run.signals = attachArtifactLinks(run.signals, completedArtifacts)
  run.metrics = buildMetrics('success', run.signals, run.config.scopeChips)
}

function advanceCurrentRun() {
  if (!currentRun.value) {
    return
  }

  const run = currentRun.value

  if (run.status === 'waiting_input') {
    run.status = 'running'
    run.updatedAt = nowLabel()
    run.steps = buildSteps('running', run.taskKind)
    run.messages.push({
      id: uid('msg'),
      role: 'assistant',
      content: '已根据当前范围继续执行。接下来会补充信号采集、术语归一和热点判断。',
      time: nowTime(),
      attachments: []
    })
    run.metrics = buildMetrics('running', run.signals, run.config.scopeChips)
    resetSelections(run)
    ElMessage.success('任务已从等待补充切换为执行中')
    return
  }

  run.status = 'success'
  run.updatedAt = nowLabel()
  run.steps = buildSteps('success', run.taskKind)
  refreshRunArtifacts(run)
  run.messages.push({
    id: uid('msg'),
    role: 'system',
    content: '已完成热点归纳与成果物生成。',
    time: nowTime(),
    attachments: []
  })
  run.messages.push({
    id: uid('msg'),
    role: 'assistant',
    content: '本次结果已沉淀为热点简报、证据表和选题线索池。你可以点击右侧成果物继续查看。',
    time: nowTime(),
    attachments: []
  })
  if (run.taskKind === 'recurring') {
    run.runHistory.unshift({
      id: uid('rh'),
      time: nowLabel(),
      result: '成功'
    })
  }
  resetSelections(run)
  ElMessage.success('任务已推进到完成态')
}

function onFileChange(event: Event, kind: AttachmentKind) {
  const input = event.target as HTMLInputElement | null
  const files = Array.from(input?.files ?? [])
  files.forEach((file) => {
    composerAttachments.value.push({
      id: uid('attachment'),
      kind,
      name: file.name,
      sizeLabel: formatFileSize(file.size),
      sourceLabel: kind === 'image' ? '图片补充' : '附件补充'
    })
  })
  if (input) {
    input.value = ''
  }
}

function removeAttachment(id: string) {
  composerAttachments.value = composerAttachments.value.filter((item) => item.id !== id)
}

function sendComposerMessage() {
  if (!currentRun.value || composerSendDisabled.value) {
    return
  }

  const run = currentRun.value
  const text = composerText.value.trim()
  const sentAttachments = composerAttachments.value.map((item) => ({ ...item }))

  run.messages.push({
    id: uid('msg'),
    role: 'user',
    content: text || '已补充附件',
    time: nowTime(),
    attachments: sentAttachments
  })

  if (run.status === 'waiting_input') {
    run.status = 'running'
    run.steps = buildSteps('running', run.taskKind)
    run.messages.push({
      id: uid('msg'),
      role: 'assistant',
      content: `已收到补充信息${text ? `：“${text}”` : ''}。我会把它纳入检索式和热点判断。`,
      time: nowTime(),
      attachments: []
    })
  } else {
    run.messages.push({
      id: uid('msg'),
      role: 'assistant',
      content: `已收到补充要求${text ? `：“${text}”` : ''}。我会在当前热点简报中增加相应视角，并同步影响右侧信号与成果物。`,
      time: nowTime(),
      attachments: []
    })
  }

  if (text.includes('基金') || text.includes('申报')) {
    run.signals.unshift({
      id: uid('signal'),
      typeLabel: '基金',
      title: '用户追加了基金/申报视角，需要重新评估热点的项目契合度',
      summary: '后续报告将补充项目导向和课题适配度判断。',
      source: '用户补充',
      publishedAt: '刚刚',
      tags: ['申报方向'],
      valueLabel: '高价值',
      valueTone: 'warm',
      relatedStepCodes: ['assess_research_value', 'generate_artifacts'],
      relatedArtifactIds: run.artifacts.map((item) => item.id),
      researchUse: '可把已有热点从“资讯价值”升级为“申报价值”判断。'
    })
  }

  run.updatedAt = nowLabel()
  run.metrics = buildMetrics(run.status, run.signals, run.config.scopeChips)
  composerText.value = ''
  composerAttachments.value = []
  resetSelections(run)
  ElMessage.success('补充信息已写入当前任务')
}
</script>

<style scoped>
.tcm-hot-page {
  --tcm-bg: radial-gradient(circle at top right, rgba(164, 86, 61, 0.2), transparent 26%),
    radial-gradient(circle at bottom left, rgba(69, 109, 89, 0.18), transparent 28%),
    linear-gradient(180deg, #131815 0%, #1b211d 100%);
  --tcm-panel: rgba(19, 25, 22, 0.9);
  --tcm-panel-strong: rgba(17, 22, 19, 0.96);
  --tcm-panel-soft: rgba(31, 39, 35, 0.92);
  --tcm-border: rgba(133, 149, 136, 0.18);
  --tcm-border-strong: rgba(196, 128, 92, 0.28);
  --tcm-text: #edf0ea;
  --tcm-title: #fff9ef;
  --tcm-muted: #a4b0a6;
  --tcm-accent: #d08a5f;
  --tcm-accent-soft: rgba(208, 138, 95, 0.12);
  --tcm-sage: #6f9f83;
  min-height: 100vh;
  padding: 20px;
  color: var(--tcm-text);
  background: var(--tcm-bg);
}

.tcm-hot-page.tcm-hot-theme-light {
  --tcm-bg: radial-gradient(circle at top right, rgba(201, 124, 85, 0.12), transparent 24%),
    radial-gradient(circle at bottom left, rgba(83, 128, 104, 0.12), transparent 24%),
    linear-gradient(180deg, #f4f0e8 0%, #f7f4ef 100%);
  --tcm-panel: rgba(255, 252, 247, 0.92);
  --tcm-panel-strong: rgba(255, 255, 255, 0.98);
  --tcm-panel-soft: rgba(247, 241, 232, 0.9);
  --tcm-border: rgba(125, 119, 101, 0.18);
  --tcm-border-strong: rgba(193, 133, 92, 0.26);
  --tcm-text: #33433a;
  --tcm-title: #1c2a23;
  --tcm-muted: #6a776d;
  --tcm-accent: #ba7855;
  --tcm-accent-soft: rgba(186, 120, 85, 0.11);
  --tcm-sage: #5d836a;
}

.tcm-hot-shell {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.tcm-hot-topbar.panel.light,
.tcm-hot-center.panel.light,
.tcm-hot-panel.panel.light {
  background: var(--tcm-panel);
  border: 1px solid var(--tcm-border);
  box-shadow: 0 18px 44px rgba(8, 12, 10, 0.16);
}

.tcm-hot-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 18px 20px;
}

.tcm-hot-eyebrow {
  color: var(--tcm-muted);
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.tcm-hot-topbar-main h1 {
  margin: 6px 0 8px;
  color: var(--tcm-title);
  font-size: 26px;
}

.tcm-hot-topbar-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  color: var(--tcm-muted);
  font-size: 13px;
}

.tcm-hot-topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.tcm-hot-theme-switch {
  display: inline-flex;
  padding: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--tcm-border);
}

.tcm-hot-theme-button {
  border: 0;
  background: transparent;
  color: var(--tcm-muted);
  padding: 8px 12px;
  border-radius: 999px;
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease;
}

.tcm-hot-theme-button.active {
  background: var(--tcm-accent-soft);
  color: var(--tcm-title);
}

.tcm-hot-layout {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr) 380px;
  gap: 18px;
  min-height: calc(100vh - 150px);
}

.tcm-hot-left,
.tcm-hot-right {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.tcm-hot-panel,
.tcm-hot-center {
  border-radius: 18px;
  overflow: hidden;
}

.tcm-hot-panel {
  padding: 16px;
}

.tcm-hot-center {
  display: flex;
  flex-direction: column;
  padding: 18px;
}

.tcm-hot-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  color: var(--tcm-title);
  font-size: 15px;
  font-weight: 700;
}

.tcm-hot-panel-head-sub {
  color: var(--tcm-muted);
  font-size: 12px;
  font-weight: 500;
}

.tcm-hot-template-list,
.tcm-hot-step-list,
.tcm-hot-artifact-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tcm-hot-template-card,
.tcm-hot-history-item,
.tcm-hot-step-item,
.tcm-hot-artifact-item,
.tcm-hot-signal-card {
  width: 100%;
  text-align: left;
  border: 1px solid var(--tcm-border);
  background: var(--tcm-panel-strong);
  color: inherit;
  border-radius: 16px;
  cursor: pointer;
  transition: transform 0.18s ease, border-color 0.18s ease, background 0.18s ease;
}

.tcm-hot-template-card:hover,
.tcm-hot-history-item:hover,
.tcm-hot-step-item:hover,
.tcm-hot-artifact-item:hover,
.tcm-hot-signal-card:hover {
  transform: translateY(-1px);
  border-color: var(--tcm-border-strong);
}

.tcm-hot-template-card {
  padding: 14px;
}

.tcm-hot-template-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.tcm-hot-template-name,
.tcm-hot-history-title,
.tcm-hot-signal-title,
.tcm-hot-step-title,
.tcm-hot-artifact-name,
.tcm-hot-focus-title {
  color: var(--tcm-title);
  font-weight: 700;
}

.tcm-hot-template-kind,
.tcm-hot-history-sub,
.tcm-hot-template-hint,
.tcm-hot-template-summary,
.tcm-hot-step-detail,
.tcm-hot-artifact-sub,
.tcm-hot-signal-summary,
.tcm-hot-signal-footer,
.tcm-hot-metric-note,
.tcm-hot-artifact-preview-sub,
.tcm-hot-focus-copy {
  color: var(--tcm-muted);
}

.tcm-hot-template-summary {
  margin-bottom: 8px;
  font-size: 13px;
  line-height: 1.55;
}

.tcm-hot-template-hint {
  font-size: 12px;
}

.tcm-hot-history-search {
  max-width: 180px;
}

.tcm-hot-history-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 16px;
}

.tcm-hot-history-group-title {
  color: var(--tcm-title);
  font-size: 13px;
  font-weight: 700;
}

.tcm-hot-history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
}

.tcm-hot-history-item.active,
.tcm-hot-step-item.active,
.tcm-hot-artifact-item.active,
.tcm-hot-signal-card.active {
  border-color: var(--tcm-accent);
  background: linear-gradient(135deg, var(--tcm-accent-soft), rgba(255, 255, 255, 0.02));
}

.tcm-hot-history-status,
.tcm-hot-artifact-state,
.tcm-hot-step-status,
.tcm-hot-signal-type,
.tcm-hot-signal-value,
.tcm-hot-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.tcm-hot-history-status.is-running,
.tcm-hot-step-item.is-running .tcm-hot-step-status {
  background: rgba(90, 132, 255, 0.16);
  color: #a9c0ff;
}

.tcm-hot-history-status.is-waiting_input,
.tcm-hot-step-item.is-waiting_input .tcm-hot-step-status {
  background: rgba(208, 138, 95, 0.18);
  color: #ffd0b2;
}

.tcm-hot-history-status.is-success,
.tcm-hot-step-item.is-success .tcm-hot-step-status,
.tcm-hot-artifact-state.is-ready {
  background: rgba(95, 156, 117, 0.18);
  color: #bfe6c8;
}

.tcm-hot-run-history {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 6px 0 18px;
}

.tcm-hot-run-history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--tcm-muted);
  font-size: 12px;
}

.tcm-hot-center-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.tcm-hot-center-title {
  color: var(--tcm-title);
  font-size: 24px;
  font-weight: 800;
}

.tcm-hot-center-sub {
  margin-top: 6px;
  color: var(--tcm-muted);
  font-size: 14px;
  line-height: 1.6;
}

.tcm-hot-center-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

.tcm-hot-badge {
  background: var(--tcm-accent-soft);
  color: var(--tcm-title);
}

.tcm-hot-badge.subtle {
  background: rgba(255, 255, 255, 0.05);
  color: var(--tcm-muted);
}

.tcm-hot-badge.focus {
  background: rgba(111, 159, 131, 0.18);
  color: #d1f0dc;
}

.tcm-hot-brief-card {
  padding: 16px 18px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(208, 138, 95, 0.12), rgba(111, 159, 131, 0.08));
  border: 1px solid var(--tcm-border);
}

.tcm-hot-brief-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.tcm-hot-brief-label,
.tcm-hot-focus-label,
.tcm-hot-stage-title {
  color: var(--tcm-title);
  font-size: 13px;
  font-weight: 700;
}

.tcm-hot-stage-title-sub {
  margin-left: 8px;
  color: var(--tcm-muted);
  font-size: 12px;
  font-weight: 500;
}

.tcm-hot-chip-list,
.tcm-hot-signal-tags,
.tcm-hot-focus-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.tcm-hot-chip,
.tcm-hot-signal-tag {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid var(--tcm-border);
  font-size: 12px;
}

.tcm-hot-chip.muted {
  color: var(--tcm-muted);
}

.tcm-hot-question-list {
  margin: 10px 0 0;
  padding-left: 18px;
  color: var(--tcm-text);
  line-height: 1.7;
}

.tcm-hot-center-stage {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  gap: 18px;
  margin-top: 18px;
  flex: 1;
  min-height: 0;
}

.tcm-hot-thread-wrap,
.tcm-hot-signal-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
}

.tcm-hot-thread,
.tcm-hot-signal-grid {
  min-height: 0;
  overflow: auto;
  padding-right: 4px;
}

.tcm-hot-thread {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tcm-hot-user-bubble,
.tcm-hot-answer {
  border-radius: 18px;
}

.tcm-hot-user-bubble {
  background: rgba(255, 255, 255, 0.06);
}

.tcm-hot-answer.is-ai {
  background: rgba(208, 138, 95, 0.08);
}

.tcm-hot-answer.is-system {
  background: rgba(111, 159, 131, 0.08);
}

.tcm-hot-avatar {
  width: 42px;
  min-width: 42px;
  height: 42px;
  border-radius: 14px;
  font-size: 12px;
}

.tcm-hot-avatar.is-ai {
  background: linear-gradient(135deg, #c67c56, #6f9f83);
}

.tcm-hot-avatar.is-system {
  background: linear-gradient(135deg, #628c75, #476151);
}

.tcm-hot-user-attachments {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.tcm-hot-user-attachment {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: var(--tcm-muted);
  font-size: 12px;
}

.tcm-hot-signal-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.tcm-hot-signal-card {
  padding: 14px;
}

.tcm-hot-signal-top,
.tcm-hot-signal-footer,
.tcm-hot-artifact-preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.tcm-hot-signal-top {
  margin-bottom: 10px;
}

.tcm-hot-signal-type {
  background: rgba(255, 255, 255, 0.08);
  color: var(--tcm-title);
}

.tcm-hot-signal-value.is-warm {
  background: rgba(208, 138, 95, 0.18);
  color: #ffd1b5;
}

.tcm-hot-signal-value.is-sage {
  background: rgba(111, 159, 131, 0.18);
  color: #d6f1df;
}

.tcm-hot-signal-value.is-muted {
  background: rgba(255, 255, 255, 0.08);
  color: var(--tcm-muted);
}

.tcm-hot-signal-title {
  line-height: 1.5;
}

.tcm-hot-signal-summary {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.6;
}

.tcm-hot-signal-footer {
  margin-top: 12px;
  font-size: 12px;
}

.tcm-hot-composer-wrap {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--tcm-border);
}

.tcm-hot-hidden-input {
  display: none;
}

.tcm-hot-metric-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}

.tcm-hot-metric-card {
  padding: 14px;
  border-radius: 16px;
  background: var(--tcm-panel-strong);
  border: 1px solid var(--tcm-border);
}

.tcm-hot-metric-label {
  color: var(--tcm-muted);
  font-size: 12px;
}

.tcm-hot-metric-value {
  margin: 6px 0;
  color: var(--tcm-title);
  font-size: 24px;
  font-weight: 800;
}

.tcm-hot-step-item,
.tcm-hot-artifact-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
}

.tcm-hot-step-index {
  display: grid;
  place-items: center;
  width: 34px;
  min-width: 34px;
  height: 34px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.08);
  color: var(--tcm-title);
  font-weight: 800;
}

.tcm-hot-step-main,
.tcm-hot-artifact-main {
  min-width: 0;
  flex: 1;
}

.tcm-hot-artifact-state.is-draft {
  background: rgba(255, 255, 255, 0.08);
  color: var(--tcm-muted);
}

.tcm-hot-focus-card,
.tcm-hot-artifact-preview {
  margin-top: 14px;
  padding: 14px;
  border-radius: 16px;
  background: var(--tcm-panel-strong);
  border: 1px solid var(--tcm-border);
}

.tcm-hot-focus-copy {
  margin-top: 10px;
  line-height: 1.65;
}

.tcm-hot-inline-action {
  border: 0;
  border-radius: 999px;
  padding: 8px 12px;
  background: var(--tcm-accent-soft);
  color: var(--tcm-title);
  cursor: pointer;
}

.tcm-hot-artifact-content {
  margin: 12px 0 0;
  white-space: pre-wrap;
  font-family: 'SFMono-Regular', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.65;
  color: var(--tcm-text);
}

.tcm-hot-empty-copy,
.tcm-hot-empty-state {
  padding: 18px;
  border: 1px dashed var(--tcm-border);
  border-radius: 16px;
  color: var(--tcm-muted);
  text-align: center;
}

.tcm-hot-empty-state.major {
  display: grid;
  place-items: center;
  min-height: 420px;
}

.tcm-hot-dialog-form :deep(.el-form-item__label),
.tcm-hot-history-search :deep(.el-input__wrapper),
.tcm-hot-page :deep(.el-input__wrapper),
.tcm-hot-page :deep(.el-select__wrapper),
.tcm-hot-page :deep(.el-textarea__inner) {
  color: var(--tcm-text);
}

.tcm-hot-dialog-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
}

.tcm-hot-page :deep(.el-input__wrapper),
.tcm-hot-page :deep(.el-select__wrapper),
.tcm-hot-page :deep(.el-textarea__inner) {
  background: var(--tcm-panel-strong);
  box-shadow: none;
  border-color: var(--tcm-border);
}

.tcm-hot-page :deep(.el-input__wrapper),
.tcm-hot-page :deep(.el-select__wrapper) {
  border: 1px solid var(--tcm-border);
}

.tcm-hot-page :deep(.el-textarea__inner) {
  border-radius: 14px;
  border: 1px solid var(--tcm-border);
}

.tcm-hot-page :deep(.el-dialog) {
  border-radius: 20px;
  background: var(--tcm-panel);
}

.tcm-hot-page :deep(.el-dialog__title),
.tcm-hot-page :deep(.el-form-item__label),
.tcm-hot-page :deep(.el-checkbox__label),
.tcm-hot-page :deep(.el-radio-button__inner) {
  color: var(--tcm-title);
}

.tcm-hot-page :deep(.el-button) {
  --el-button-bg-color: color-mix(in srgb, var(--tcm-panel-strong) 88%, transparent);
  --el-button-border-color: var(--tcm-border);
  --el-button-text-color: var(--tcm-title);
  --el-button-hover-bg-color: color-mix(in srgb, var(--tcm-accent-soft) 90%, transparent);
  --el-button-hover-border-color: var(--tcm-border-strong);
  --el-button-hover-text-color: var(--tcm-title);
}

.tcm-hot-page :deep(.el-button--primary) {
  --el-button-bg-color: var(--tcm-accent);
  --el-button-border-color: color-mix(in srgb, var(--tcm-accent) 92%, #fff 8%);
  --el-button-text-color: #fff8f2;
}

@media (max-width: 1480px) {
  .tcm-hot-layout {
    grid-template-columns: 280px minmax(0, 1fr);
  }

  .tcm-hot-right {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 1120px) {
  .tcm-hot-layout,
  .tcm-hot-center-stage,
  .tcm-hot-brief-grid,
  .tcm-hot-dialog-grid,
  .tcm-hot-right {
    grid-template-columns: 1fr;
  }

  .tcm-hot-topbar,
  .tcm-hot-center-head {
    flex-direction: column;
    align-items: stretch;
  }

  .tcm-hot-signal-grid {
    grid-template-columns: 1fr;
  }
}
</style>
