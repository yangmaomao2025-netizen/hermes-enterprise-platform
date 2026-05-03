<template>
  <div class="topic-selection-page">
    <div class="topic-selection-shell">
      <header class="topic-selection-topbar panel light">
        <div class="topic-selection-topbar-main">
          <div class="topic-selection-eyebrow">智能体工作台 / 辅助科研选题智能体</div>
          <h1>辅助科研选题智能体</h1>
        </div>

        <div class="topic-selection-topbar-actions">
          <el-button plain @click="router.push('/webchat/research-agents')">
            <el-icon><ArrowLeft /></el-icon>
            返回导航首页
          </el-button>
          <el-button @click="resetForm">
            <el-icon><RefreshRight /></el-icon>
            重置表单
          </el-button>
        </div>
      </header>

      <ResearchAgentNavStrip active-key="topic-selection" />

      <el-alert
        v-if="analysisError"
        class="topic-selection-alert"
        type="warning"
        :closable="false"
        show-icon
        :title="analysisError"
      />

      <section class="topic-selection-workspace">
        <aside class="panel light topic-selection-sidebar">
          <div class="topic-selection-sidebar-head">
            <div>
              <div class="topic-selection-section-eyebrow">任务配置</div>
              <h2>研究背景与限制条件</h2>
            </div>
            <el-button text @click="showFilters = !showFilters">
              {{ showFilters ? '收起表单' : '展开表单' }}
            </el-button>
          </div>

          <el-collapse-transition>
            <div v-show="showFilters" class="topic-selection-form-wrap">
              <div class="topic-selection-form-section">
                <div class="topic-selection-form-section-title">背景信息</div>
                <el-form label-position="top" class="topic-selection-form">
                  <div class="topic-selection-form-grid">
                    <el-form-item label="专业方向">
                      <el-input v-model="form.specialty" />
                    </el-form-item>
                    <el-form-item label="研究目的">
                      <el-input v-model="form.researchGoal" />
                    </el-form-item>
                    <el-form-item label="研究类型">
                      <el-input v-model="form.researchType" />
                    </el-form-item>
                    <el-form-item label="疾病领域">
                      <el-input v-model="form.diseaseArea" />
                    </el-form-item>
                    <el-form-item label="研究人群">
                      <el-input v-model="form.population" />
                    </el-form-item>
                    <el-form-item label="研究数据">
                      <el-input v-model="form.researchData" type="textarea" :rows="3" resize="none" />
                    </el-form-item>
                    <el-form-item label="研究样本">
                      <el-input v-model="form.researchSamples" />
                    </el-form-item>
                    <el-form-item label="数据规模">
                      <el-input v-model="form.dataScale" />
                    </el-form-item>
                    <el-form-item label="可获得性">
                      <el-input v-model="form.availability" type="textarea" :rows="3" resize="none" />
                    </el-form-item>
                    <el-form-item label="研究方向">
                      <el-input v-model="form.researchDirections" type="textarea" :rows="4" resize="none" />
                    </el-form-item>
                  </div>
                </el-form>
              </div>

              <div class="topic-selection-form-section">
                <div class="topic-selection-form-section-title">限制条件</div>
                <el-form label-position="top" class="topic-selection-form">
                  <div class="topic-selection-form-grid">
                    <el-form-item label="统计软件">
                      <el-input v-model="form.statisticsSoftware" />
                    </el-form-item>
                    <el-form-item label="技术能力">
                      <el-input v-model="form.technicalSkills" />
                    </el-form-item>
                    <el-form-item label="目标期刊">
                      <el-input v-model="form.targetJournal" />
                    </el-form-item>
                    <el-form-item label="时间限制">
                      <el-input v-model="form.timeLimit" />
                    </el-form-item>
                    <el-form-item label="经费条件">
                      <el-input v-model="form.fundingConditions" type="textarea" :rows="3" resize="none" />
                    </el-form-item>
                  </div>
                </el-form>
              </div>
            </div>
          </el-collapse-transition>

          <section class="topic-selection-run-card">
            <div class="topic-selection-step-label">开始辅助科研选题分析</div>
            <el-button type="primary" class="topic-selection-run-button" :loading="analysisLoading" @click="runAnalysis">
              科研选题分析
            </el-button>
            <div v-if="taskMessage" class="topic-selection-task-note">
              <span
                v-if="currentTaskStatus"
                class="topic-selection-task-status"
                :class="`is-${currentTaskStatus}`"
              >
                {{ taskStatusLabel(currentTaskStatus) }}
              </span>
              <span v-if="currentTaskId" class="topic-selection-task-id">任务已进入任务清单</span>
              <span>{{ taskMessage }}</span>
            </div>
          </section>

          <section class="topic-selection-summary-card">
            <div class="topic-selection-summary-kicker">当前任务摘要</div>
            <div class="topic-selection-summary-copy">{{ report.summary }}</div>
            <div class="topic-selection-chip-row">
              <span v-for="chip in summaryChips" :key="chip" class="topic-selection-chip">{{ chip }}</span>
            </div>
          </section>

          <section class="topic-selection-history-card">
            <ResearchTaskHistoryList
              :items="historyTaskItems"
              :active-id="selectedHistoryTaskId"
              :loading="historyLoading"
              empty-text="暂无历史分析任务。"
              @open="openHistoryTask($event.taskId)"
              @delete-task="removeHistoryTask($event.taskId)"
            />
          </section>

          <div class="topic-selection-sidebar-utility">
            <span>当前状态：{{ taskStatusLabel(currentTaskStatus) }}</span>
            <span>最近生成：{{ displayedGeneratedAt }}</span>
          </div>

          <section class="topic-selection-sidebar-framework">
            <div class="topic-selection-sidebar-block-title">排序依据</div>
            <div class="topic-selection-framework-list">
              <article
                v-for="(criterion, index) in rankingCriteria"
                :key="criterion"
                class="topic-selection-framework-item"
              >
                <span class="topic-selection-framework-index">0{{ index + 1 }}</span>
                <div>{{ criterion }}</div>
              </article>
            </div>
          </section>
        </aside>

        <section class="panel light topic-selection-results">
          <div class="topic-selection-results-head">
            <div>
              <div class="topic-selection-section-eyebrow">输出成果</div>
              <h2>辅助科研选题分析报告</h2>
            </div>
            <div class="topic-selection-results-actions">
              <el-button :loading="exportLoading" :disabled="!hasResult" @click="exportWordDocx">
                <el-icon><Download /></el-icon>
                下载 Word
              </el-button>
            </div>
          </div>

          <section v-if="showPendingState" class="topic-selection-pending-card">
            <div class="topic-selection-section-eyebrow">任务执行中</div>
            <h3>{{ taskStatusLabel(currentTaskStatus || 'running') }}</h3>
            <p>{{ taskMessage || '系统正在调用模型并整理辅助科研选题分析报告。' }}</p>
          </section>

          <el-tabs v-model="activeView" class="topic-selection-results-tabs">
            <el-tab-pane label="结构化分析" name="report">
              <section class="topic-selection-report-section topic-selection-profile-card">
                <h3>研究场景</h3>
                <p>{{ report.summary }}</p>
                <div class="topic-selection-chip-row">
                  <span v-for="chip in summaryChips" :key="chip" class="topic-selection-chip muted">{{ chip }}</span>
                </div>
                <div class="topic-selection-scene-grid">
                  <article
                    v-for="item in report.scenario"
                    :key="item.title"
                    class="topic-selection-scene-card"
                  >
                    <div class="topic-selection-scene-title">{{ item.title }}</div>
                    <p>{{ item.content }}</p>
                  </article>
                </div>
              </section>

              <section class="topic-selection-report-section">
                <div class="topic-selection-section-title">最适合的5个选题</div>
                <div class="topic-selection-report-table-wrap">
                  <table class="topic-selection-report-table topic-selection-topic-table">
                    <thead>
                      <tr>
                        <th>选题名称</th>
                        <th>选题类型</th>
                        <th>研究设计建议</th>
                        <th>与现有资源的匹配理由</th>
                        <th>潜在创新点</th>
                        <th>实施难度</th>
                        <th>预期成果形式</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="topic in report.topics" :key="topic.id">
                        <td>
                          <div class="topic-selection-table-title">{{ topic.title }}</div>
                          <span class="topic-selection-priority-chip" :class="topic.priorityClass">{{ topic.priorityLevel }}</span>
                        </td>
                        <td>{{ topic.topicType }}</td>
                        <td>{{ topic.designSuggestion }}</td>
                        <td>{{ topic.matchReason }}</td>
                        <td>{{ topic.innovationPoint }}</td>
                        <td>{{ topic.difficulty }}</td>
                        <td>{{ topic.expectedOutcome }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section class="topic-selection-report-section">
                <div class="topic-selection-section-title">选题优先级</div>
                <p class="topic-selection-priority-intro">
                  本次排序依据包括六个维度：与研究目的的匹配度、与现有数据或样本的匹配度、研究设计复杂度、统计分析可达成性、创新性与发表潜力、时间成本与执行风险。每项按 1 至 5 分评估，综合分值越高，越适合优先立项。
                </p>
                <div class="topic-selection-priority-table-wrap">
                  <table class="topic-selection-priority-table">
                    <thead>
                      <tr>
                        <th>优先级</th>
                        <th>选题</th>
                        <th>研究目的匹配</th>
                        <th>资源匹配</th>
                        <th>设计复杂度</th>
                        <th>统计可达成性</th>
                        <th>创新与发表潜力</th>
                        <th>时间与风险</th>
                        <th>综合分</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="item in displayedPriorityMatrix" :key="item.title">
                        <td>{{ item.priorityLevel }}</td>
                        <td>{{ item.title }}</td>
                        <td>{{ item.researchGoalMatch }}</td>
                        <td>{{ item.resourceMatch }}</td>
                        <td>{{ item.designComplexity }}</td>
                        <td>{{ item.statisticalFeasibility }}</td>
                        <td>{{ item.innovationPublicationPotential }}</td>
                        <td>{{ item.timeRiskControl }}</td>
                        <td>{{ item.compositeScore }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section class="topic-selection-report-section topic-selection-support-grid">
                <article class="topic-selection-easy-win-body">
                  <div class="topic-selection-block-kicker">最容易出成果的选题</div>
                  <h3>{{ report.easyWin.title }}</h3>
                  <p>{{ report.easyWin.summary }}</p>
                  <div class="topic-selection-easy-win-reasons">
                    <article
                      v-for="reason in report.easyWin.reasons"
                      :key="reason"
                      class="topic-selection-easy-win-reason"
                    >
                      {{ reason }}
                    </article>
                  </div>
                </article>

                <article class="topic-selection-limitation-summary-card">
                  <div class="topic-selection-block-kicker">各选题局限性</div>
                  <div class="topic-selection-report-table-wrap topic-selection-limitations-table-wrap">
                    <table class="topic-selection-report-table topic-selection-limitation-table">
                      <thead>
                        <tr>
                          <th>选题</th>
                          <th>潜在局限性</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="topic in report.topics" :key="`${topic.id}-limitations`">
                          <td class="topic-selection-table-title-cell">{{ topic.title }}</td>
                          <td>{{ topic.limitations.join('；') }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </article>
              </section>

              <section class="topic-selection-report-section">
                <div class="topic-selection-section-title">综合建议</div>
                <div class="topic-selection-advice-list">
                  <article
                    v-for="item in displayedComprehensiveSuggestions"
                    :key="item"
                    class="topic-selection-advice-item"
                  >
                    {{ item }}
                  </article>
                </div>
              </section>
            </el-tab-pane>

            <el-tab-pane label="正文预览" name="word">
              <div class="topic-selection-word-cover">
                <div class="topic-selection-word-cover-title">辅助科研选题分析报告</div>
                <div class="topic-selection-word-cover-line">{{ wordCoverResearchTopic }}</div>
                <div class="topic-selection-word-cover-line">{{ wordCoverSourceBasis }}</div>
              </div>
              <div class="topic-selection-word-preview">
                <section
                  v-for="(section, index) in displayedWordSections"
                  :key="section.title"
                  class="topic-selection-word-section"
                >
                  <h3>{{ formatWordSectionTitle(section.title, index) }}</h3>
                  <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
                </section>
              </div>
            </el-tab-pane>
          </el-tabs>
        </section>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowLeft, Download, RefreshRight } from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';
import ResearchAgentNavStrip from '../components/ResearchAgentNavStrip.vue';
import ResearchTaskHistoryList from '../components/ResearchTaskHistoryList.vue';
import {
  deleteTopicSelectionTask,
  exportTopicSelectionDocx,
  fetchTopicSelectionTask,
  fetchTopicSelectionTasks,
  submitTopicSelectionTask,
  type TopicSelectionFormPayload,
  type TopicSelectionPriorityScoreItem,
  type TopicSelectionReportResponse,
  type TopicSelectionTaskHistoryItem,
  type TopicSelectionTaskStatus,
  type TopicSelectionTaskStatusResponse,
  type TopicSelectionTopicItem,
  type TopicSelectionWordSectionItem
} from '../services/topicSelectionApi';

const router = useRouter();
const showFilters = ref(true);
const analysisLoading = ref(false);
const exportLoading = ref(false);
const analysisError = ref('');
const taskMessage = ref('');
const currentTaskId = ref('');
const currentTaskStatus = ref<TopicSelectionTaskStatus | ''>('');
const currentTaskGeneratedAt = ref('');
const currentTaskUpdatedAt = ref('');
const analysisResult = ref<TopicSelectionReportResponse | null>(null);
const activeView = ref<'report' | 'word'>('report');
const historyTasks = ref<TopicSelectionTaskHistoryItem[]>([]);
const historyLoading = ref(false);
const selectedHistoryTaskId = ref('');
const deletingTaskId = ref('');
let pollTimer: number | null = null;
const historyTaskItems = computed(() =>
  historyTasks.value.map((task) => ({
    ...task,
    deleteDisabled:
      deletingTaskId.value === task.taskId || task.status === 'queued' || task.status === 'running'
  }))
);

const rankingCriteria = [
  '与研究目的的匹配度',
  '与现有数据或样本的匹配度',
  '研究设计复杂度',
  '统计分析可达成性',
  '创新性与发表潜力',
  '时间成本与执行风险'
];

function createDefaultForm(): TopicSelectionFormPayload {
  return {
    specialty: '皮肤科',
    researchGoal: '发表论文',
    researchType: '临床研究',
    diseaseArea: '特应性皮炎',
    population: '成年人',
    researchData: '电子病历、随访数据、实验室指标',
    researchSamples: '血液、组织、尿液',
    dataScale: '单中心',
    availability: '已有伦理审批、具备随访条件',
    researchDirections: '预测模型、疗效评价、预后分析、诊断价值、护理干预、危险因素分析',
    statisticsSoftware: 'R、Stata',
    technicalSkills: '机器学习、影像组学',
    targetJournal: '中科院二区',
    timeLimit: '2年内完成',
    fundingConditions: '可进行实验、可进行样本扩充、可进行随访'
  };
}

function createEmptyReport(): TopicSelectionReportResponse {
  return {
    generatedAt: '',
    summary: '结构化分析骨架已准备完成。提交任务后，系统会调用模型并将研究场景、选题清单、优先级排序和综合建议填充到当前版式中。',
    scenario: [
      { title: '研究背景', content: '待分析后填充研究背景与研究目标的标准化描述。' },
      { title: '资源基础', content: '待分析后填充现有数据、样本条件、平台能力与可获得性的匹配判断。' },
      { title: '发表定位', content: '待分析后填充目标期刊、时间窗口与成果路径的综合评估。' }
    ],
    topics: createSkeletonTopics(),
    priorityMatrix: createSkeletonPriorityMatrix(),
    easyWin: {
      title: '待分析后填充',
      summary: '待分析后填充“最容易出成果的选题”及其原因。',
      reasons: ['待分析后填充与当前资源最匹配的执行理由。']
    },
    comprehensiveSuggestions: [
      '待分析后填充首选选题与近期执行建议。',
      '待分析后填充第二梯队储备方向与升级路径。',
      '待分析后填充时间风险、样本条件和投稿策略建议。'
    ],
    wordPreviewSections: [
      { title: '研究场景', paragraphs: ['提交任务并完成分析后，这里会生成完整正文预览。'] }
    ]
  };
}

function createSkeletonTopics(): TopicSelectionTopicItem[] {
  return Array.from({ length: 5 }, (_, index) => ({
    id: `skeleton-topic-${index + 1}`,
    title: `待分析选题 ${index + 1}`,
    topicType: '待分析后填充',
    directionLabel: '待分析后填充',
    designSuggestion: '待分析后填充研究设计建议。',
    matchReason: '待分析后填充与现有资源的匹配理由。',
    innovationPoint: '待分析后填充潜在创新点。',
    difficulty: '待分析后填充',
    expectedOutcome: '待分析后填充预期成果形式。',
    limitations: ['待分析后填充该选题的主要局限性。'],
    priorityLevel: index < 2 ? '高优先级' : index < 4 ? '中优先级' : '低优先级',
    priorityClass: index < 2 ? 'is-high' : index < 4 ? 'is-medium' : 'is-low',
    priorityReason: '待分析后填充优先级判断依据。'
  }));
}

function createSkeletonPriorityMatrix(): TopicSelectionPriorityScoreItem[] {
  return createSkeletonTopics().map((topic, index) => ({
    priorityLevel: topic.priorityLevel,
    title: topic.title,
    researchGoalMatch: index < 2 ? 5 : index < 4 ? 4 : 3,
    resourceMatch: index < 2 ? 5 : index < 4 ? 4 : 3,
    designComplexity: index < 2 ? 4 : 3,
    statisticalFeasibility: index < 2 ? 4 : 3,
    innovationPublicationPotential: index < 2 ? 5 : 4,
    timeRiskControl: index < 2 ? 4 : 3,
    compositeScore: index < 2 ? 27 : index < 4 ? 22 : 18
  }));
}

const form = reactive<TopicSelectionFormPayload>(createDefaultForm());

const report = computed(() => analysisResult.value ?? createEmptyReport());
const hasResult = computed(() => Boolean(analysisResult.value && analysisResult.value.topics.length));
const showPendingState = computed(() =>
  Boolean(
    !hasResult.value &&
      (analysisLoading.value || currentTaskStatus.value === 'queued' || currentTaskStatus.value === 'running')
  )
);
const displayedGeneratedAt = computed(
  () => analysisResult.value?.generatedAt || currentTaskUpdatedAt.value || '尚未生成'
);
const summaryChips = computed(() =>
  [
    form.specialty,
    form.researchType,
    form.diseaseArea,
    form.population,
    form.dataScale,
    form.targetJournal,
    form.timeLimit
  ].filter(Boolean)
);
const displayedWordSections = computed<TopicSelectionWordSectionItem[]>(() => {
  if (analysisResult.value?.wordPreviewSections?.length) {
    return analysisResult.value.wordPreviewSections;
  }
  return hasResult.value ? buildWordPreviewSections(report.value) : report.value.wordPreviewSections;
});
const displayedPriorityMatrix = computed<TopicSelectionPriorityScoreItem[]>(() =>
  report.value.priorityMatrix?.length ? report.value.priorityMatrix : buildPriorityMatrix(report.value.topics)
);
const displayedComprehensiveSuggestions = computed(() =>
  report.value.comprehensiveSuggestions?.length
    ? report.value.comprehensiveSuggestions
    : buildComprehensiveSuggestions(report.value)
);
const wordCoverResearchTopic = computed(() => `研究主题：${buildWordResearchTopic(form)}`);
const wordCoverSourceBasis = computed(
  () => `研究基础：${joinWordSummary([form.researchData, form.researchSamples, form.researchDirections])}`
);

function buildRequestPayload(): TopicSelectionFormPayload {
  return {
    specialty: form.specialty.trim(),
    researchGoal: form.researchGoal.trim(),
    researchType: form.researchType.trim(),
    diseaseArea: form.diseaseArea.trim(),
    population: form.population.trim(),
    researchData: form.researchData.trim(),
    researchSamples: form.researchSamples.trim(),
    dataScale: form.dataScale.trim(),
    availability: form.availability.trim(),
    researchDirections: form.researchDirections.trim(),
    statisticsSoftware: form.statisticsSoftware.trim(),
    technicalSkills: form.technicalSkills.trim(),
    targetJournal: form.targetJournal.trim(),
    timeLimit: form.timeLimit.trim(),
    fundingConditions: form.fundingConditions.trim()
  };
}

function applyForm(next: TopicSelectionFormPayload) {
  Object.assign(form, next);
}

function taskStatusLabel(status: TopicSelectionTaskStatus | '') {
  if (status === 'queued') {
    return '排队中';
  }
  if (status === 'running') {
    return '分析中';
  }
  if (status === 'completed') {
    return '已完成';
  }
  if (status === 'failed') {
    return '失败';
  }
  return '待提交';
}

function formatNowLabel() {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date());
}

function buildHistoryTitle(payload: TopicSelectionFormPayload) {
  return payload.diseaseArea || '辅助科研选题';
}

function buildHistorySubtitle(payload: TopicSelectionFormPayload) {
  return `${payload.researchType || '未填写研究类型'} / ${payload.researchGoal || '未填写研究目的'}`;
}

function toHistoryTaskFromDetail(
  detail: TopicSelectionTaskStatusResponse,
  existing?: TopicSelectionTaskHistoryItem | null
): TopicSelectionTaskHistoryItem {
  return {
    taskId: detail.taskId,
    title: existing?.title || buildHistoryTitle(detail.form),
    subtitle: existing?.subtitle || buildHistorySubtitle(detail.form),
    status: detail.status,
    generatedAt: detail.generatedAt,
    updatedAt: detail.updatedAt
  };
}

function upsertHistoryTask(task: TopicSelectionTaskHistoryItem) {
  const next = historyTasks.value.filter((item) => item.taskId !== task.taskId);
  historyTasks.value = [task, ...next];
}

function stopPolling() {
  if (pollTimer !== null) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }
}

function startPolling(taskId: string) {
  stopPolling();
  void syncTaskStatus(taskId);
  pollTimer = window.setInterval(() => {
    void syncTaskStatus(taskId);
  }, 2000);
}

async function runAnalysis() {
  analysisLoading.value = true;
  analysisError.value = '';
  analysisResult.value = null;
  selectedHistoryTaskId.value = '';
  activeView.value = 'report';
  stopPolling();

  const payload = buildRequestPayload();
  const nowLabel = formatNowLabel();

  try {
    const response = await submitTopicSelectionTask(payload);
    currentTaskId.value = response.taskId;
    currentTaskStatus.value = response.status;
    currentTaskGeneratedAt.value = nowLabel;
    currentTaskUpdatedAt.value = nowLabel;
    selectedHistoryTaskId.value = response.taskId;
    taskMessage.value = response.message;
    upsertHistoryTask({
      taskId: response.taskId,
      title: buildHistoryTitle(payload),
      subtitle: buildHistorySubtitle(payload),
      status: response.status,
      generatedAt: nowLabel,
      updatedAt: nowLabel
    });
    startPolling(response.taskId);
    await loadHistoryTasks();
  } catch (error) {
    console.error(error);
    analysisLoading.value = false;
    analysisError.value = error instanceof Error ? error.message : '辅助科研选题任务提交失败，请稍后重试';
    ElMessage.error('辅助科研选题提交失败');
  }
}

async function syncTaskStatus(taskId: string) {
  try {
    const previousStatus = currentTaskStatus.value;
    const detail = await fetchTopicSelectionTask(taskId);
    currentTaskId.value = detail.taskId;
    currentTaskStatus.value = detail.status;
    currentTaskGeneratedAt.value = detail.generatedAt;
    currentTaskUpdatedAt.value = detail.updatedAt;
    selectedHistoryTaskId.value = detail.taskId;
    taskMessage.value = detail.message;
    applyForm(detail.form);
    upsertHistoryTask(
      toHistoryTaskFromDetail(
        detail,
        historyTasks.value.find((item) => item.taskId === detail.taskId)
      )
    );
    if (detail.result) {
      analysisResult.value = detail.result;
    }
    if (detail.status === 'completed' || detail.status === 'failed') {
      analysisLoading.value = false;
      stopPolling();
      await loadHistoryTasks();
      if (detail.status === 'completed' && previousStatus !== 'completed') {
        ElMessage.success('辅助科研选题分析报告已生成');
      }
      if (detail.status === 'failed' && !detail.result) {
        analysisError.value = detail.message;
      }
    }
  } catch (error) {
    console.error(error);
    analysisLoading.value = false;
    analysisError.value = error instanceof Error ? error.message : '获取任务状态失败';
    stopPolling();
  }
}

async function openHistoryTask(taskId: string) {
  analysisError.value = '';
  analysisLoading.value = false;
  analysisResult.value = null;
  stopPolling();
  try {
    const detail = await fetchTopicSelectionTask(taskId);
    currentTaskId.value = detail.taskId;
    currentTaskStatus.value = detail.status;
    currentTaskGeneratedAt.value = detail.generatedAt;
    currentTaskUpdatedAt.value = detail.updatedAt;
    selectedHistoryTaskId.value = detail.taskId;
    taskMessage.value = detail.message;
    applyForm(detail.form);
    upsertHistoryTask(
      toHistoryTaskFromDetail(
        detail,
        historyTasks.value.find((item) => item.taskId === detail.taskId)
      )
    );
    analysisResult.value = detail.result;
    if (detail.status === 'queued' || detail.status === 'running') {
      analysisLoading.value = true;
      startPolling(taskId);
    }
  } catch (error) {
    console.error(error);
    analysisError.value = error instanceof Error ? error.message : '读取历史任务失败';
  }
}

async function loadHistoryTasks() {
  historyLoading.value = true;
  try {
    historyTasks.value = await fetchTopicSelectionTasks();
  } catch (error) {
    console.error(error);
  } finally {
    historyLoading.value = false;
  }
}

async function removeHistoryTask(taskId: string) {
  deletingTaskId.value = taskId;
  try {
    await deleteTopicSelectionTask(taskId);
    if (selectedHistoryTaskId.value === taskId) {
      analysisResult.value = null;
      selectedHistoryTaskId.value = '';
      taskMessage.value = '';
      currentTaskId.value = '';
      currentTaskStatus.value = '';
      currentTaskGeneratedAt.value = '';
      currentTaskUpdatedAt.value = '';
      stopPolling();
    }
    await loadHistoryTasks();
    ElMessage.success('历史任务已删除');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : '删除失败');
  } finally {
    deletingTaskId.value = '';
  }
}

function resetForm() {
  stopPolling();
  Object.assign(form, createDefaultForm());
  analysisLoading.value = false;
  exportLoading.value = false;
  analysisError.value = '';
  taskMessage.value = '';
  currentTaskId.value = '';
  currentTaskStatus.value = '';
  currentTaskGeneratedAt.value = '';
  currentTaskUpdatedAt.value = '';
  selectedHistoryTaskId.value = '';
  analysisResult.value = null;
  activeView.value = 'report';
  ElMessage.success('已重置为默认表单，可重新提交真实任务');
}

function buildWordPreviewSections(result: TopicSelectionReportResponse): TopicSelectionWordSectionItem[] {
  return [
    {
      title: '研究场景',
      paragraphs: [
        `输入背景：${buildInputBackgroundSummary(form)}`,
        result.summary || '暂无',
        ...result.scenario.map((item) => `${item.title}：${item.content}`)
      ]
    },
    {
      title: '最适合的5个选题',
      paragraphs: result.topics.flatMap((topic) => [
        `选题名称：${topic.title}`,
        `选题类型：${topic.topicType}`,
        `研究设计建议：${topic.designSuggestion}`,
        `与现有资源的匹配理由：${topic.matchReason}`,
        `潜在创新点：${topic.innovationPoint}`,
        `实施难度：${topic.difficulty}`,
        `预期成果形式：${topic.expectedOutcome}`
      ])
    },
    {
      title: '选题优先级',
      paragraphs: buildPriorityPreviewParagraphs(result.priorityMatrix?.length ? result.priorityMatrix : buildPriorityMatrix(result.topics))
    },
    {
      title: '最容易出成果的选题',
      paragraphs: buildEasyWinPreviewParagraphs(result.easyWin)
    },
    {
      title: '各选题局限性',
      paragraphs: result.topics.flatMap((topic) => [topic.title, ...topic.limitations])
    },
    {
      title: '综合建议',
      paragraphs: buildFormalSuggestionParagraphs(buildComprehensiveSuggestions(result))
    }
  ];
}

function buildReportText(topicReport: TopicSelectionReportResponse, timeLabel: string) {
  const lines: string[] = [];
  lines.push('辅助科研选题智能体分析报告');
  lines.push(`生成时间：${timeLabel}`);
  lines.push('');
  lines.push('一、研究场景');
  lines.push(`输入背景：${buildInputBackgroundSummary(form)}`);
  lines.push(topicReport.summary);
  topicReport.scenario.forEach((item, index) => {
    lines.push(`${index + 1}. ${item.title}`);
    lines.push(item.content);
  });
  lines.push('');
  lines.push('二、最适合的5个选题');
  topicReport.topics.forEach((topic, index) => {
    lines.push(`${index + 1}. ${topic.title}`);
    lines.push(`选题类型：${topic.topicType}`);
    lines.push(`研究设计建议：${topic.designSuggestion}`);
    lines.push(`与现有资源的匹配理由：${topic.matchReason}`);
    lines.push(`潜在创新点：${topic.innovationPoint}`);
    lines.push(`实施难度：${topic.difficulty}`);
    lines.push(`预期成果形式：${topic.expectedOutcome}`);
    lines.push('');
  });
  lines.push('三、选题优先级');
  (topicReport.priorityMatrix?.length ? topicReport.priorityMatrix : buildPriorityMatrix(topicReport.topics)).forEach((item, index) => {
    lines.push(`${index + 1}. [${item.priorityLevel}] ${item.title}`);
    lines.push(
      `研究目的匹配 ${item.researchGoalMatch} / 资源匹配 ${item.resourceMatch} / 设计复杂度 ${item.designComplexity} / 统计可达成性 ${item.statisticalFeasibility} / 创新与发表潜力 ${item.innovationPublicationPotential} / 时间与风险 ${item.timeRiskControl} / 综合分 ${item.compositeScore}`
    );
  });
  lines.push('');
  lines.push('四、最容易出成果的选题');
  lines.push(topicReport.easyWin.title);
  lines.push(topicReport.easyWin.summary);
  topicReport.easyWin.reasons.forEach((reason, index) => {
    lines.push(`${index + 1}. ${reason}`);
  });
  lines.push('');
  lines.push('五、各选题局限性');
  topicReport.topics.forEach((topic) => {
    lines.push(topic.title);
    topic.limitations.forEach((item, index) => {
      lines.push(`${index + 1}. ${item}`);
    });
    lines.push('');
  });
  lines.push('六、综合建议');
  buildComprehensiveSuggestions(topicReport).forEach((item, index) => {
    lines.push(`${index + 1}. ${item}`);
  });
  return lines.join('\n');
}

function buildInputBackgroundSummary(payload: TopicSelectionFormPayload) {
  return `专业方向为${payload.specialty}，研究目标为${payload.researchGoal}，研究类型为${payload.researchType}，疾病领域为${payload.diseaseArea}，研究对象为${payload.population}；当前具备${payload.researchData}，且可获取${payload.researchSamples}，研究场景为${payload.dataScale}，${payload.availability}；统计软件为${payload.statisticsSoftware}，具备${payload.technicalSkills}技术能力，目标期刊为${payload.targetJournal}，计划在${payload.timeLimit}完成。`;
}

function toFiveScaleByDifficulty(difficulty: string) {
  if (difficulty.includes('低')) return 5;
  if (difficulty.includes('中低')) return 5;
  if (difficulty.includes('中')) return 4;
  if (difficulty.includes('高')) return 2;
  return 3;
}

function inferScoreFromPriority(priorityLevel: string, high: number, medium: number, low: number) {
  if (priorityLevel === '高优先级') return high;
  if (priorityLevel === '中优先级') return medium;
  return low;
}

function buildPriorityMatrix(topics: TopicSelectionReportResponse['topics']): TopicSelectionPriorityScoreItem[] {
  return topics.map((topic) => {
    const researchGoalMatch = inferScoreFromPriority(topic.priorityLevel, 5, 4, 3);
    const resourceMatch = topic.matchReason.includes('高度匹配') || topic.matchReason.includes('直接对应') ? 5 : inferScoreFromPriority(topic.priorityLevel, 5, 4, 3);
    const designComplexity = toFiveScaleByDifficulty(topic.difficulty);
    const statisticalFeasibility = topic.designSuggestion.includes('logistic') || topic.designSuggestion.includes('回归') || topic.designSuggestion.includes('关联规则')
      ? inferScoreFromPriority(topic.priorityLevel, 5, 4, 3)
      : 3;
    const innovationPublicationPotential = topic.innovationPoint.includes('创新') || topic.innovationPoint.includes('首次') || topic.innovationPoint.includes('联合')
      ? inferScoreFromPriority(topic.priorityLevel, 5, 4, 3)
      : 3;
    const timeRiskControl = inferScoreFromPriority(topic.priorityLevel, 5, 4, 2);
    return {
      priorityLevel: topic.priorityLevel,
      title: topic.title,
      researchGoalMatch,
      resourceMatch,
      designComplexity,
      statisticalFeasibility,
      innovationPublicationPotential,
      timeRiskControl,
      compositeScore:
        researchGoalMatch +
        resourceMatch +
        designComplexity +
        statisticalFeasibility +
        innovationPublicationPotential +
        timeRiskControl
    };
  });
}

function buildPriorityPreviewParagraphs(matrix: TopicSelectionPriorityScoreItem[]) {
  const paragraphs = [
    '本次排序依据包括六个维度：与研究目的的匹配度、与现有数据或样本的匹配度、研究设计复杂度、统计分析可达成性、创新性与发表潜力、时间成本与执行风险。每项按1至5分评估，综合分值越高，越适合优先立项。'
  ];
  const high = matrix.filter((item) => item.priorityLevel === '高优先级').map((item) => item.title);
  const medium = matrix.filter((item) => item.priorityLevel === '中优先级').map((item) => item.title);
  const low = matrix.filter((item) => item.priorityLevel === '低优先级').map((item) => item.title);
  if (high.length) {
    paragraphs.push(`从综合评分结果看，高优先级方向包括：${high.join('；')}。`);
  }
  if (medium.length) {
    paragraphs.push(`中优先级方向包括：${medium.join('；')}。这类方向通常具备一定发表潜力，但在样本量、变量标准化或执行复杂度方面仍需进一步把关。`);
  }
  if (low.length) {
    paragraphs.push(`低优先级方向包括：${low.join('；')}。这些题目并非没有价值，但在当前时间窗口与资源条件下，暂不建议作为首篇课题。`);
  }
  const top = [...matrix].sort((a, b) => b.compositeScore - a.compositeScore)[0];
  if (top) {
    paragraphs.push(`综合当前研究目标、资源现成度、统计可达成性与时间风险，现阶段更建议优先推进《${top.title}》这类综合分值更高、执行路径更稳妥的选题。`);
  }
  return paragraphs;
}

function buildEasyWinPreviewParagraphs(easyWin: TopicSelectionReportResponse['easyWin']) {
  const paragraphs = [`最容易形成近期成果的题目是《${easyWin.title || '暂无'}》。`, easyWin.summary || '暂无'];
  if (easyWin.reasons.length) {
    paragraphs.push(`其主要原因在于：${easyWin.reasons.join('；')}。`);
  }
  return paragraphs;
}

function buildFormalSuggestionParagraphs(items: string[]) {
  return items.map((item) => (item.endsWith('。') ? item : `${item}。`));
}

function buildComprehensiveSuggestions(topicReport: TopicSelectionReportResponse) {
  if (topicReport.comprehensiveSuggestions?.length) {
    return topicReport.comprehensiveSuggestions;
  }
  const easyWinTitle = topicReport.easyWin.title || '当前最高可行选题';
  const innovationTopic = topicReport.topics[0]?.title || easyWinTitle;
  const followUpTopic =
    topicReport.topics.find((topic) => topic.topicType.includes('队列') || topic.directionLabel.includes('预测') || topic.directionLabel.includes('预后'))?.title ||
    innovationTopic;
  const sampleTopic =
    topicReport.topics.find((topic) => topic.directionLabel.includes('方剂') || topic.directionLabel.includes('诊断'))?.title ||
    innovationTopic;
  return [
    `如果目标是尽快形成一篇稳妥论文，建议先做“${easyWinTitle}”。`,
    `如果目标是提高投稿竞争力，建议同步储备“${innovationTopic}”作为第二篇或拔高方向。`,
    `如果随访连续性和结局完整性较好，可把“${followUpTopic}”作为第二阶段深化方向。`,
    `如果样本检测平台和数据质控有保障，可把“${sampleTopic}”作为提升创新度和转化价值的拔高选题。`,
    '不建议一开始就把研究重心放在高成本但基础数据链条尚不稳定的复杂课题上，而应优先完成现成度更高、时间风险更可控的第一篇，再逐步拓展。'
  ];
}

function joinWordSummary(items: string[]) {
  const cleaned = items.map((item) => item?.trim?.() ?? '').filter((item) => item.length > 0);
  return cleaned.length ? cleaned.join('；') : '暂无';
}

function buildWordResearchTopic(payload: TopicSelectionFormPayload) {
  const population = payload.population.includes('成年人') ? '成人' : payload.population || '研究对象';
  const disease = payload.diseaseArea || payload.researchGoal || '研究对象';
  const researchType = payload.researchType || '科研选题';
  return `${population}${disease}的${researchType}研究`;
}

function formatWordSectionTitle(title: string, index?: number) {
  const order = typeof index === 'number' ? ['一', '二', '三', '四', '五', '六', '七', '八', '九'][index] : '';
  return order ? `${order}、${title}` : title;
}

async function exportWordDocx() {
  if (!analysisResult.value) {
    ElMessage.warning('当前暂无可导出的分析结果');
    return;
  }
  exportLoading.value = true;
  try {
    const { blob, fileName } = await exportTopicSelectionDocx({
      ...buildRequestPayload(),
      result: analysisResult.value
    });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(url);
    ElMessage.success('Word 已开始下载');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : 'Word 导出失败');
  } finally {
    exportLoading.value = false;
  }
}

onMounted(() => {
  void loadHistoryTasks();
});

onBeforeUnmount(() => {
  stopPolling();
});
</script>

<style scoped>
.topic-selection-page {
  min-height: 100vh;
  padding: 12px;
  background:
    radial-gradient(circle at top left, rgba(28, 93, 90, 0.08), transparent 22%),
    linear-gradient(180deg, #eef5f2 0%, #e5edf0 100%);
}

.topic-selection-shell {
  width: min(1520px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.topic-selection-alert {
  margin-top: 10px;
}

.topic-selection-topbar {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(28, 53, 82, 0.1);
  box-shadow: 0 10px 24px rgba(32, 45, 64, 0.06);
}

.topic-selection-topbar-main {
  max-width: 900px;
}

.topic-selection-eyebrow,
.topic-selection-section-eyebrow {
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #5e7389;
  font-weight: 700;
}

.topic-selection-topbar h1 {
  margin: 2px 0 4px;
  font-size: 28px;
  line-height: 1.18;
  color: #1d2f43;
}

.topic-selection-topbar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: flex-start;
  gap: 6px;
}

.topic-selection-workspace {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 8px;
  align-items: start;
}

.topic-selection-sidebar,
.topic-selection-results {
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(28, 53, 82, 0.1);
  box-shadow: 0 10px 24px rgba(32, 45, 64, 0.06);
}

.topic-selection-sidebar {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.topic-selection-results {
  padding: 14px;
}

.topic-selection-sidebar-head,
.topic-selection-results-head,
.topic-selection-block-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: flex-start;
}

.topic-selection-sidebar-head h2,
.topic-selection-results-head h2,
.topic-selection-block-head h3 {
  margin: 4px 0 0;
  color: #1f3043;
  font-size: 20px;
  line-height: 1.3;
  font-weight: 800;
}

.topic-selection-form-wrap {
  padding: 12px;
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(247, 249, 252, 0.86);
}

.topic-selection-form-section + .topic-selection-form-section {
  margin-top: 18px;
}

.topic-selection-form-section-title {
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 800;
  color: #2b505c;
}

.topic-selection-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 10px;
}

.topic-selection-run-card,
.topic-selection-summary-card,
.topic-selection-history-card,
.topic-selection-sidebar-framework,
.topic-selection-pending-card,
.topic-selection-empty-state,
.topic-selection-scene-card,
.topic-selection-topic-card,
.topic-selection-priority-item,
.topic-selection-easy-win-body,
.topic-selection-limitation-card {
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(247, 249, 252, 0.86);
}

.topic-selection-run-card,
.topic-selection-summary-card,
.topic-selection-history-card,
.topic-selection-sidebar-framework {
  padding: 12px;
}

.topic-selection-step-label {
  font-size: 13px;
  font-weight: 700;
  color: #35536d;
}

.topic-selection-run-button {
  width: 100%;
  margin-top: 8px;
}

.topic-selection-task-note {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-top: 10px;
  color: #667788;
  font-size: 13px;
  line-height: 1.6;
}

.topic-selection-task-status,
.topic-selection-history-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 12px;
  font-style: normal;
  font-weight: 800;
}

.topic-selection-task-status.is-queued,
.topic-selection-task-status.is-running,
.topic-selection-history-status.is-queued,
.topic-selection-history-status.is-running {
  background: rgba(220, 160, 63, 0.14);
  color: #936812;
}

.topic-selection-task-status.is-completed,
.topic-selection-history-status.is-completed {
  background: rgba(39, 136, 105, 0.14);
  color: #1c6f52;
}

.topic-selection-task-status.is-failed,
.topic-selection-history-status.is-failed {
  background: rgba(207, 87, 87, 0.12);
  color: #a14646;
}

.topic-selection-task-id {
  color: #305764;
  font-weight: 700;
}

.topic-selection-history-list {
  display: grid;
  gap: 10px;
  margin-top: 14px;
}

.topic-selection-history-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: stretch;
  padding: 10px;
  border-radius: 14px;
  border: 1px solid rgba(24, 70, 79, 0.08);
  background: rgba(246, 250, 249, 0.92);
}

.topic-selection-history-item.active {
  border-color: rgba(42, 103, 135, 0.26);
  box-shadow: 0 0 0 1px rgba(42, 103, 135, 0.12) inset;
}

.topic-selection-history-main,
.topic-selection-history-delete {
  border: none;
  background: transparent;
}

.topic-selection-history-main {
  text-align: left;
  padding: 0;
  cursor: pointer;
}

.topic-selection-history-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.topic-selection-history-top strong {
  color: #1b3946;
  font-size: 14px;
  line-height: 1.5;
}

.topic-selection-history-status-wrap {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.topic-selection-history-status-wrap i,
.topic-selection-history-sub {
  color: #6b838a;
  font-size: 12px;
  font-style: normal;
}

.topic-selection-history-sub {
  margin-top: 8px;
  line-height: 1.6;
}

.topic-selection-history-delete {
  align-self: center;
  min-width: 56px;
  padding: 8px 10px;
  border-radius: 10px;
  color: #7f5d5d;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.topic-selection-history-delete:hover:not(:disabled) {
  background: rgba(207, 87, 87, 0.1);
  color: #9b4141;
}

.topic-selection-history-delete:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.topic-selection-empty-copy {
  margin-top: 14px;
  color: #6d848b;
  font-size: 13px;
}

.topic-selection-summary-kicker {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #5e7389;
}

.topic-selection-summary-copy {
  margin-top: 8px;
  color: #667788;
  font-size: 13px;
  line-height: 1.6;
}

.topic-selection-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.topic-selection-chip {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(225, 231, 238, 0.72);
  color: #5d7085;
  font-size: 12px;
  font-weight: 700;
}

.topic-selection-sidebar-utility {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
  color: #667788;
  font-size: 13px;
}

.topic-selection-sidebar-block-title {
  color: #2a4c58;
  font-size: 13px;
  font-weight: 800;
}

.topic-selection-framework-list {
  display: grid;
  gap: 8px;
  margin-top: 12px;
}

.topic-selection-framework-item {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 10px;
  align-items: center;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(240, 248, 247, 0.92);
  color: #385460;
  font-size: 13px;
}

.topic-selection-framework-index {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: rgba(35, 118, 109, 0.12);
  color: #205f5a;
  font-weight: 800;
}

.topic-selection-generated-time {
  color: #70878f;
  font-size: 13px;
  white-space: nowrap;
}

.topic-selection-results-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
  align-items: center;
}

.topic-selection-results-tabs {
  margin-top: 14px;
}

.topic-selection-report-section + .topic-selection-report-section {
  margin-top: 18px;
}

.topic-selection-section-title {
  margin-bottom: 12px;
  color: #1d3e4a;
  font-size: 16px;
  font-weight: 800;
}

.topic-selection-profile-card,
.topic-selection-limitation-summary-card {
  padding: 16px;
  border-radius: 14px;
  border: 1px solid rgba(24, 70, 79, 0.08);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(245, 251, 250, 0.92));
  box-shadow: 0 10px 20px rgba(34, 68, 74, 0.05);
}

.topic-selection-profile-card h3,
.topic-selection-limitation-summary-card h3 {
  margin: 0;
  color: #183543;
}

.topic-selection-profile-card p,
.topic-selection-limitation-summary-card p {
  margin: 10px 0 0;
  color: #4b6670;
  font-size: 14px;
  line-height: 1.75;
}

.topic-selection-chip.muted {
  background: rgba(79, 104, 116, 0.1);
  color: #58707a;
}

.topic-selection-support-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

.topic-selection-block-kicker {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #5b777e;
}

.topic-selection-word-cover {
  display: grid;
  gap: 8px;
  padding: 22px 16px;
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(235, 244, 242, 0.98), rgba(249, 252, 251, 0.98));
  border: 1px solid rgba(24, 70, 79, 0.08);
}

.topic-selection-word-cover-title {
  color: #173340;
  font-size: 24px;
  font-weight: 800;
}

.topic-selection-word-cover-line {
  color: #5c737b;
  font-size: 14px;
  line-height: 1.7;
}

.topic-selection-word-preview {
  display: grid;
  gap: 14px;
  margin-top: 16px;
}

.topic-selection-word-section {
  padding: 16px;
  border-radius: 14px;
  border: 1px solid rgba(24, 70, 79, 0.08);
  background: rgba(255, 255, 255, 0.96);
}

.topic-selection-word-section h3 {
  margin: 0;
  color: #183543;
  font-size: 17px;
}

.topic-selection-word-section p {
  margin: 10px 0 0;
  color: #4b6670;
  font-size: 14px;
  line-height: 1.8;
  white-space: pre-wrap;
}

.topic-selection-scene,
.topic-selection-topics,
.topic-selection-priority,
.topic-selection-easy-win,
.topic-selection-limitations {
  margin-top: 18px;
}

.topic-selection-pending-card,
.topic-selection-empty-state {
  margin-top: 18px;
  padding: 16px;
}

.topic-selection-pending-card h3,
.topic-selection-empty-state h3 {
  margin: 6px 0 0;
  color: #183543;
}

.topic-selection-pending-card p,
.topic-selection-empty-state p {
  margin: 10px 0 0;
  color: #4b6670;
  font-size: 14px;
  line-height: 1.75;
}

.topic-selection-scene-grid,
.topic-selection-topic-grid,
.topic-selection-limitations-grid {
  display: grid;
  gap: 12px;
  margin-top: 14px;
}

.topic-selection-scene-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.topic-selection-topic-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.topic-selection-limitations-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.topic-selection-scene-card,
.topic-selection-topic-card,
.topic-selection-limitation-card,
.topic-selection-easy-win-body {
  padding: 15px;
}

.topic-selection-report-table-wrap {
  margin-top: 14px;
  overflow-x: auto;
  border-radius: 14px;
  border: 1px solid rgba(24, 70, 79, 0.08);
  background: rgba(255, 255, 255, 0.98);
}

.topic-selection-report-table {
  width: 100%;
  min-width: 1120px;
  border-collapse: collapse;
}

.topic-selection-topic-table {
  min-width: 1260px;
}

.topic-selection-limitation-table {
  min-width: 760px;
}

.topic-selection-report-table th,
.topic-selection-report-table td {
  padding: 12px 10px;
  border-bottom: 1px solid rgba(24, 70, 79, 0.08);
  text-align: left;
  vertical-align: top;
  font-size: 13px;
  line-height: 1.75;
  color: #4b6670;
}

.topic-selection-report-table th {
  background: rgba(240, 247, 245, 0.96);
  color: #244754;
  font-weight: 800;
  white-space: nowrap;
}

.topic-selection-table-title {
  margin-bottom: 8px;
  color: #193444;
  font-size: 15px;
  font-weight: 800;
  line-height: 1.45;
}

.topic-selection-table-title-cell {
  color: #193444;
  font-weight: 800;
}

.topic-selection-scene-title,
.topic-selection-topic-label {
  color: #2c505b;
  font-size: 13px;
  font-weight: 800;
}

.topic-selection-scene-card p,
.topic-selection-topic-section p,
.topic-selection-priority-item p,
.topic-selection-easy-win-body p {
  margin: 8px 0 0;
  color: #4b6670;
  font-size: 14px;
  line-height: 1.75;
}

.topic-selection-topic-card-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
}

.topic-selection-topic-rank {
  display: inline-flex;
  align-items: center;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(22, 87, 82, 0.1);
  color: #1d5b57;
  font-size: 12px;
  font-weight: 800;
}

.topic-selection-priority-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
}

.topic-selection-priority-chip.is-high {
  background: rgba(39, 136, 105, 0.14);
  color: #1c6f52;
}

.topic-selection-priority-chip.is-medium {
  background: rgba(223, 157, 56, 0.14);
  color: #996c16;
}

.topic-selection-priority-chip.is-low {
  background: rgba(207, 87, 87, 0.12);
  color: #a14646;
}

.topic-selection-topic-card h4,
.topic-selection-limitation-card h4,
.topic-selection-priority-title {
  margin: 12px 0 0;
  color: #193444;
  font-size: 18px;
  line-height: 1.45;
}

.topic-selection-topic-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.topic-selection-topic-meta span {
  display: inline-flex;
  align-items: center;
  padding: 5px 9px;
  border-radius: 999px;
  background: rgba(232, 242, 242, 0.96);
  color: #57717c;
  font-size: 12px;
  font-weight: 700;
}

.topic-selection-topic-section + .topic-selection-topic-section {
  margin-top: 12px;
}

.topic-selection-priority-list {
  display: grid;
  gap: 10px;
  margin-top: 14px;
}

.topic-selection-priority-intro {
  margin: 0;
  color: #4b6670;
  font-size: 14px;
  line-height: 1.75;
}

.topic-selection-priority-table-wrap {
  margin-top: 14px;
  overflow-x: auto;
  border-radius: 14px;
  border: 1px solid rgba(24, 70, 79, 0.08);
  background: rgba(255, 255, 255, 0.98);
}

.topic-selection-priority-table {
  width: 100%;
  min-width: 980px;
  border-collapse: collapse;
}

.topic-selection-priority-table th,
.topic-selection-priority-table td {
  padding: 12px 10px;
  border-bottom: 1px solid rgba(24, 70, 79, 0.08);
  text-align: left;
  vertical-align: top;
  font-size: 13px;
  line-height: 1.6;
}

.topic-selection-priority-table th {
  background: rgba(240, 247, 245, 0.96);
  color: #244754;
  font-weight: 800;
  white-space: nowrap;
}

.topic-selection-priority-table td {
  color: #4b6670;
}

.topic-selection-priority-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  padding: 14px;
}

.topic-selection-priority-item-main {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.topic-selection-priority-order {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: rgba(26, 100, 96, 0.1);
  color: #1f605d;
  font-size: 16px;
  font-weight: 800;
}

.topic-selection-easy-win-reasons {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 14px;
}

.topic-selection-easy-win-reason {
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(241, 248, 245, 0.98);
  color: #47646d;
  font-size: 13px;
  line-height: 1.7;
}

.topic-selection-limitation-card ul {
  margin: 12px 0 0;
  padding-left: 18px;
  color: #4e6670;
}

.topic-selection-limitation-card li + li {
  margin-top: 8px;
}

.topic-selection-advice-list {
  display: grid;
  gap: 10px;
}

.topic-selection-advice-item {
  padding: 14px 16px;
  border-radius: 14px;
  border: 1px solid rgba(24, 70, 79, 0.08);
  background: linear-gradient(180deg, rgba(249, 252, 251, 0.98), rgba(241, 247, 245, 0.96));
  color: #45606a;
  font-size: 14px;
  line-height: 1.75;
  box-shadow: 0 10px 20px rgba(34, 68, 74, 0.04);
}

.topic-selection-page :deep(.el-form-item__label) {
  color: #45637f;
  font-weight: 700;
}

.topic-selection-page :deep(.el-input__wrapper),
.topic-selection-page :deep(.el-select__wrapper),
.topic-selection-page :deep(.el-textarea__inner) {
  background: #ffffff;
  color: #243246;
  border-radius: 12px;
  box-shadow: 0 0 0 1px rgba(28, 53, 82, 0.1) inset;
}

.topic-selection-page :deep(.el-input__inner),
.topic-selection-page :deep(.el-select__selected-item),
.topic-selection-page :deep(.el-textarea__inner) {
  color: #243246;
}

.topic-selection-page :deep(.el-input__inner::placeholder),
.topic-selection-page :deep(.el-textarea__inner::placeholder),
.topic-selection-page :deep(.el-select__placeholder) {
  color: #8a97a6;
}

.topic-selection-page :deep(.el-input__wrapper.is-focus),
.topic-selection-page :deep(.el-select__wrapper.is-focused),
.topic-selection-page :deep(.el-textarea__inner:focus) {
  box-shadow:
    0 0 0 1px rgba(74, 119, 181, 0.32) inset,
    0 0 0 3px rgba(74, 119, 181, 0.08);
}

.topic-selection-page :deep(.el-tabs__item) {
  color: #617a82;
  font-weight: 700;
}

.topic-selection-page :deep(.el-tabs__item.is-active) {
  color: #1f5f5c;
}

.topic-selection-page :deep(.el-tabs__active-bar) {
  background-color: #2a7a74;
}

@media (max-width: 1280px) {
  .topic-selection-workspace {
    grid-template-columns: 1fr;
  }

  .topic-selection-topbar {
    flex-direction: column;
  }

  .topic-selection-topbar-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 920px) {
  .topic-selection-scene-grid,
  .topic-selection-topic-grid,
  .topic-selection-limitations-grid,
  .topic-selection-easy-win-reasons,
  .topic-selection-form-grid {
    grid-template-columns: 1fr;
  }

  .topic-selection-results-head,
  .topic-selection-sidebar-head,
  .topic-selection-block-head,
  .topic-selection-priority-item,
  .topic-selection-history-top {
    flex-direction: column;
  }

  .topic-selection-generated-time {
    white-space: normal;
  }

  .topic-selection-history-item {
    grid-template-columns: 1fr;
  }

  .topic-selection-history-status-wrap {
    align-items: flex-start;
  }
}

@media (max-width: 640px) {
  .topic-selection-page {
    padding: 10px;
  }

  .topic-selection-topbar,
  .topic-selection-sidebar,
  .topic-selection-results {
    padding: 14px;
  }

  .topic-selection-topbar h1 {
    font-size: 26px;
  }

  .topic-selection-sidebar-actions,
  .topic-selection-topbar-actions {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
