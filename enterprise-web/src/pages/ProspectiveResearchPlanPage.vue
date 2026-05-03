<template>
  <div class="prospective-plan-page">
    <div class="prospective-plan-shell">
      <header class="prospective-plan-topbar panel light">
        <div class="prospective-plan-topbar-main">
          <div class="prospective-plan-eyebrow">智能体工作台 / 前瞻性研究方案智能体</div>
          <h1>前瞻性研究方案智能体</h1>
        </div>

        <div class="prospective-plan-topbar-actions">
          <el-button plain @click="router.push('/webchat/research-agents')">
            <el-icon><ArrowLeft /></el-icon>
            返回导航首页
          </el-button>
          <el-button @click="resetWorkspace">
            <el-icon><RefreshRight /></el-icon>
            重置当前输入
          </el-button>
        </div>
      </header>

      <ResearchAgentNavStrip active-key="prospective-plan" />

      <el-alert
        v-if="pageError"
        class="prospective-plan-alert"
        type="warning"
        :closable="false"
        show-icon
        :title="pageError"
      />

      <section class="prospective-plan-workspace">
        <aside class="panel light prospective-plan-sidebar">
          <section class="prospective-plan-intake-card">
            <div class="prospective-plan-step-label">第一步：研究题目与主动规划</div>
            <div class="prospective-plan-block">
              <div class="prospective-plan-block-title">研究题目</div>
              <el-input
                v-model="researchTitle"
                type="textarea"
                :rows="4"
                resize="none"
                placeholder="请输入研究题目"
              />
            </div>

            <div class="prospective-plan-block">
              <el-button
                type="primary"
                class="prospective-plan-run-button"
                :loading="runningAction === 'questions'"
                @click="generateResearchQuestions"
              >
                生成优化后的研究问题
              </el-button>
              <div class="prospective-plan-task-note">
                <span
                  v-if="currentTask?.status"
                  class="prospective-plan-task-status"
                  :class="`is-${currentTask.status}`"
                >
                  {{ taskStatusLabel(currentTask.status) }}
                </span>
                <span>{{ currentTask?.message || '系统将围绕研究题目主动规划并生成 5 个优化后的研究问题。' }}</span>
              </div>
            </div>
          </section>

          <section v-if="currentTask?.questionOptions?.length" class="prospective-plan-selection-card">
            <div class="prospective-plan-step-label">第二步：确认研究问题与分析需求</div>
            <div class="prospective-plan-block">
              <div class="prospective-plan-block-title">已选择的研究题目</div>
              <div class="prospective-plan-selected-question-box">
                <div v-if="selectedQuestion" class="prospective-plan-selected-question-tag">
                  {{ selectedQuestion.orderLabel }}
                </div>
                {{ selectedQuestionTitle }}
              </div>
            </div>
            <div class="prospective-plan-block">
              <div class="prospective-plan-block-title">分析需求</div>
              <el-input
                v-model="analysisRequirement"
                type="textarea"
                :rows="4"
                resize="none"
                placeholder="请输入分析需求"
              />
            </div>

            <el-button
              type="primary"
              class="prospective-plan-run-button"
              :loading="runningAction === 'design'"
              :disabled="!selectedQuestionId"
              @click="generateDesignAnalysis"
            >
              输出分析
            </el-button>
          </section>

          <section v-if="currentTask && hasDesignStage" class="prospective-plan-round-card">
            <div class="prospective-plan-step-label">多轮问询：补充设计需求</div>
            <div class="prospective-plan-round-title">是否确认设计方案，进一步补充设计需求</div>
            <el-input
              v-model="designDemand"
              type="textarea"
              :rows="4"
              resize="none"
              placeholder="请输入需要进一步补充的设计需求"
            />
            <div class="prospective-plan-round-actions">
              <el-button
                :loading="runningAction === 'continue-design'"
                @click="continueDesign"
              >
                继续设计
              </el-button>
              <el-button
                type="primary"
                :loading="runningAction === 'ecrf'"
                @click="generateEcrf"
              >
                生成标准化 eCRF
              </el-button>
            </div>
          </section>

          <section v-if="currentTask && hasEcrfStage" class="prospective-plan-round-card">
            <div class="prospective-plan-step-label">多轮问询：补充 eCRF 需求</div>
            <div class="prospective-plan-round-title">是否确认设计方案，进一步补充 eCRF 需求</div>
            <el-input
              v-model="ecrfDemand"
              type="textarea"
              :rows="4"
              resize="none"
              placeholder="请输入需要补充的 eCRF 需求"
            />
            <div class="prospective-plan-round-actions">
              <el-button
                :loading="runningAction === 'continue-ecrf'"
                @click="continueEcrfDesign"
              >
                继续设计
              </el-button>
              <el-button
                type="primary"
                :loading="runningAction === 'plan'"
                @click="generateResearchPlan"
              >
                生成前瞻性研究方案
              </el-button>
            </div>
          </section>

          <section class="prospective-plan-summary-card">
            <div class="prospective-plan-summary-kicker">当前任务摘要</div>
            <div class="prospective-plan-summary-copy">{{ currentSummary }}</div>
            <div class="prospective-plan-chip-row">
              <span v-for="chip in currentSummaryChips" :key="chip" class="prospective-plan-chip">
                {{ chip }}
              </span>
            </div>
          </section>

          <section class="prospective-plan-history-card">
            <ResearchTaskHistoryList
              :items="historyTaskItems"
              :active-id="selectedTaskId"
              :loading="false"
              empty-text="暂无前瞻性研究方案任务。"
              @open="openHistoryTask($event.taskId)"
              @delete-task="removeHistoryTask($event.taskId)"
            />
          </section>
        </aside>

        <section class="panel light prospective-plan-results">
          <div class="prospective-plan-results-head">
            <div>
              <div class="prospective-plan-section-eyebrow">输出成果</div>
              <h2>前瞻性研究方案输出</h2>
            </div>
            <div class="prospective-plan-results-actions">
              <el-button :loading="exportLoading" :disabled="!canExportWord" @click="downloadWordDoc">
                <el-icon><Download /></el-icon>
                下载 Word
              </el-button>
              <el-button :disabled="!currentTask?.ecrfSections.length" @click="downloadEcrfWorkbook">
                <el-icon><Download /></el-icon>
                下载 eCRF
              </el-button>
            </div>
          </div>

          <section v-if="showPendingState" class="prospective-plan-pending-card">
            <div class="prospective-plan-section-eyebrow">任务执行中</div>
            <h3>{{ taskStatusLabel(currentTask?.status || 'running') }}</h3>
            <p>{{ currentTask?.message || '系统正在主动规划研究问题与研究方案。' }}</p>
          </section>

          <section v-else-if="!currentTask" class="prospective-plan-pending-card">
            <div class="prospective-plan-section-eyebrow">等待执行</div>
            <h3>先生成优化后的研究问题</h3>
            <p>请先输入研究题目并生成 5 个优化后的研究问题，随后再逐步确认设计分析、标准化 eCRF 与前瞻性研究方案。</p>
          </section>

          <template v-else>
            <section
              v-if="showQuestionSelector"
              class="prospective-plan-question-selector-panel"
            >
              <div class="prospective-plan-section-title">优化后的研究问题列表</div>
              <div class="prospective-plan-question-selector-note">
                请先在右侧确认研究问题，左侧将仅保留已选择题目与后续分析推进操作。
              </div>
              <div class="prospective-plan-report-grid">
                <label
                  v-for="item in currentTask.questionOptions"
                  :key="item.id"
                  class="prospective-plan-report-card prospective-plan-selectable-card"
                  :class="{ selected: currentTask.selectedQuestionId === item.id }"
                >
                  <input
                    v-model="selectedQuestionId"
                    class="prospective-plan-hidden-radio"
                    type="radio"
                    :value="item.id"
                  />
                  <div class="prospective-plan-report-card-top">
                    <span class="prospective-plan-order-badge">{{ item.orderLabel }}</span>
                    <span
                      v-if="currentTask.selectedQuestionId === item.id"
                      class="prospective-plan-selected-badge"
                    >
                      当前选择
                    </span>
                  </div>
                  <h3>{{ item.title }}</h3>
                  <p><strong>推荐研究设计：</strong>{{ item.recommendedDesign }}</p>
                  <p><strong>临床意义与创新点摘要：</strong>{{ item.clinicalInnovationSummary }}</p>
                  <p><strong>数据可得性判断：</strong>{{ item.dataFeasibility }}</p>
                  <p><strong>潜在优势与风险：</strong>{{ item.advantagesRisks }}</p>
                </label>
              </div>
            </section>

          <el-tabs v-model="activeView" class="prospective-plan-results-tabs">
            <el-tab-pane label="已确认信息" name="confirmed">
              <section
                v-if="currentTask.designAnalysis"
                ref="latestOutputRef"
                class="prospective-plan-latest-output-panel"
              >
                <div class="prospective-plan-section-title">最新确认信息</div>
                <div class="prospective-plan-latest-output-grid">
                  <article
                    v-if="latestDesignDemand || latestDesignAssistantReply"
                    class="prospective-plan-latest-output-card"
                  >
                    <div class="prospective-plan-analysis-label">最新补充设计信息</div>
                    <p v-if="latestDesignDemand"><strong>补充需求：</strong>{{ latestDesignDemand }}</p>
                    <p v-if="latestDesignAssistantReply"><strong>系统输出：</strong>{{ latestDesignAssistantReply }}</p>
                  </article>
                  <article
                    v-if="latestEcrfDemand || latestEcrfAssistantReply"
                    class="prospective-plan-latest-output-card"
                  >
                    <div class="prospective-plan-analysis-label">最新 eCRF 补充输出</div>
                    <p v-if="latestEcrfDemand"><strong>补充需求：</strong>{{ latestEcrfDemand }}</p>
                    <p v-if="latestEcrfAssistantReply"><strong>系统输出：</strong>{{ latestEcrfAssistantReply }}</p>
                  </article>
                  <article class="prospective-plan-latest-output-card">
                    <div class="prospective-plan-analysis-label">最新设计分析</div>
                    <h3>{{ selectedQuestionTitle }}</h3>
                    <div class="prospective-plan-latest-detail-list">
                      <p><strong>设计建议：</strong>{{ currentTask.designAnalysis?.designRecommendation }}</p>
                      <p v-if="latestDesignObjectiveLine"><strong>研究目的：</strong>{{ latestDesignObjectiveLine }}</p>
                      <p v-if="latestPrimaryEndpointLine"><strong>主要终点：</strong>{{ latestPrimaryEndpointLine }}</p>
                      <p v-if="latestSecondaryEndpointLine"><strong>次要终点：</strong>{{ latestSecondaryEndpointLine }}</p>
                      <p v-if="latestDesignNote"><strong>本轮吸收说明：</strong>{{ latestDesignNote }}</p>
                    </div>
                  </article>
                </div>
              </section>

              <section class="prospective-plan-report-section">
                <div class="prospective-plan-section-title">已确认研究问题</div>
                <div class="prospective-plan-report-grid">
                  <article v-if="selectedQuestion" class="prospective-plan-report-card selected">
                    <div class="prospective-plan-report-card-top">
                      <span class="prospective-plan-order-badge">{{ selectedQuestion.orderLabel }}</span>
                      <span class="prospective-plan-selected-badge">已确认</span>
                    </div>
                    <h3>{{ selectedQuestion.title }}</h3>
                    <p><strong>推荐研究设计：</strong>{{ selectedQuestion.recommendedDesign }}</p>
                    <p><strong>临床意义与创新点摘要：</strong>{{ selectedQuestion.clinicalInnovationSummary }}</p>
                    <p><strong>数据可得性判断：</strong>{{ selectedQuestion.dataFeasibility }}</p>
                    <p><strong>潜在优势与风险：</strong>{{ selectedQuestion.advantagesRisks }}</p>
                  </article>
                  <article v-else class="prospective-plan-report-card">
                    <h3>尚未确认研究问题</h3>
                    <p>请先在正文上方的“优化后的研究问题列表”中选择一个研究问题，随后再继续推进设计分析。</p>
                  </article>
                </div>
              </section>

              <section v-if="currentTask.designAnalysis" class="prospective-plan-report-section">
                <div class="prospective-plan-section-title">已确认研究问题与设计分析</div>
                <div class="prospective-plan-analysis-grid">
                  <article class="prospective-plan-analysis-card">
                    <div class="prospective-plan-analysis-label">已确认研究问题</div>
                    <h3>{{ selectedQuestionTitle }}</h3>
                    <p>{{ currentTask.designAnalysis.designRecommendation }}</p>
                  </article>
                  <article class="prospective-plan-analysis-card">
                    <div class="prospective-plan-analysis-label">研究目的</div>
                    <ul>
                      <li v-for="item in currentTask.designAnalysis.researchObjectives" :key="item">{{ item }}</li>
                    </ul>
                  </article>
                  <article class="prospective-plan-analysis-card">
                    <div class="prospective-plan-analysis-label">主要假设</div>
                    <ul>
                      <li v-for="item in currentTask.designAnalysis.primaryHypotheses" :key="item">{{ item }}</li>
                    </ul>
                  </article>
                  <article class="prospective-plan-analysis-card">
                    <div class="prospective-plan-analysis-label">主要终点建议</div>
                    <ul>
                      <li v-for="item in currentTask.designAnalysis.primaryEndpoints" :key="item">{{ item }}</li>
                    </ul>
                  </article>
                  <article class="prospective-plan-analysis-card">
                    <div class="prospective-plan-analysis-label">次要终点建议</div>
                    <ul>
                      <li v-for="item in currentTask.designAnalysis.secondaryEndpoints" :key="item">{{ item }}</li>
                    </ul>
                  </article>
                  <article class="prospective-plan-analysis-card">
                    <div class="prospective-plan-analysis-label">设计补充建议</div>
                    <ul>
                      <li v-for="item in currentTask.designAnalysis.designNotes" :key="item">{{ item }}</li>
                    </ul>
                  </article>
                </div>

                <div v-if="currentTask.designConversation.length" class="prospective-plan-conversation-block">
                  <div class="prospective-plan-subsection-title">设计补充记录</div>
                <article
                    v-for="(turn, index) in designConversationDesc"
                    :key="`${turn.role}-${turn.createdAt}-${index}`"
                    class="prospective-plan-conversation-item"
                    :class="`is-${turn.role}`"
                  >
                    <div class="prospective-plan-conversation-role">
                      {{ turn.role === 'assistant' ? '系统回复' : '补充需求' }}
                    </div>
                    <p>{{ turn.content }}</p>
                  </article>
                </div>
              </section>

              <section v-if="currentTask.ecrfSections.length" class="prospective-plan-report-section">
                <div class="prospective-plan-section-title">标准化 eCRF</div>
                <div class="prospective-plan-ecrf-list">
                  <article v-for="section in currentTask.ecrfSections" :key="section.title" class="prospective-plan-ecrf-card">
                    <div class="prospective-plan-analysis-label">{{ section.title }}</div>
                    <div class="prospective-plan-chip-row soft">
                      <span v-for="field in section.fields" :key="field" class="prospective-plan-chip soft">
                        {{ field }}
                      </span>
                    </div>
                    <p>{{ section.note }}</p>
                  </article>
                </div>

                <div v-if="currentTask.ecrfConversation.length" class="prospective-plan-conversation-block">
                  <div class="prospective-plan-subsection-title">eCRF 补充记录</div>
                  <article
                    v-for="(turn, index) in ecrfConversationDesc"
                    :key="`${turn.role}-${turn.createdAt}-${index}`"
                    class="prospective-plan-conversation-item"
                    :class="`is-${turn.role}`"
                  >
                    <div class="prospective-plan-conversation-role">
                      {{ turn.role === 'assistant' ? '系统回复' : '补充需求' }}
                    </div>
                    <p>{{ turn.content }}</p>
                  </article>
                </div>
              </section>
            </el-tab-pane>

            <el-tab-pane label="正文预览" name="preview">
              <section class="prospective-plan-preview-panel">
                <div class="prospective-plan-preview-cover">
                  <div class="prospective-plan-preview-cover-type">研究方案</div>
                  <div class="prospective-plan-preview-cover-kicker">前瞻性研究方案初稿</div>
                  <h3>{{ currentTask.title }}</h3>
                  <div class="prospective-plan-preview-cover-subtitle">Study Protocol Draft v1.0</div>
                  <div class="prospective-plan-preview-meta-grid">
                    <div v-for="item in protocolMetaItems" :key="item.label" class="prospective-plan-preview-meta-item">
                      <strong>{{ item.label }}</strong>
                      <span>{{ item.value }}</span>
                    </div>
                  </div>
                  <p>{{ currentPreviewIntro }}</p>
                </div>

                <article
                  v-for="section in previewSections"
                  :key="section.title"
                  class="prospective-plan-preview-section"
                >
                  <h3>{{ formatSectionTitle(section.title) }}</h3>
                  <p v-for="paragraph in section.paragraphs" :key="`${section.title}-${paragraph}`">
                    {{ paragraph }}
                  </p>
                </article>
              </section>
            </el-tab-pane>
          </el-tabs>
          </template>
        </section>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ArrowLeft, Download, RefreshRight } from '@element-plus/icons-vue';
import ResearchAgentNavStrip from '../components/ResearchAgentNavStrip.vue';
import ResearchTaskHistoryList, {
  type ResearchTaskHistoryListItem
} from '../components/ResearchTaskHistoryList.vue';
import { exportProspectiveResearchPlanDocx } from '../services/prospectiveResearchPlanApi';

type TaskStatus = 'queued' | 'running' | 'completed' | 'failed';
type RunningAction =
  | ''
  | 'questions'
  | 'design'
  | 'continue-design'
  | 'ecrf'
  | 'continue-ecrf'
  | 'plan';
type TaskStage = 'question-ready' | 'design-ready' | 'ecrf-ready' | 'plan-ready';

interface OptimizedQuestionItem {
  id: string;
  orderLabel: string;
  title: string;
  recommendedDesign: string;
  clinicalInnovationSummary: string;
  dataFeasibility: string;
  advantagesRisks: string;
}

interface DesignAnalysis {
  designRecommendation: string;
  researchObjectives: string[];
  primaryHypotheses: string[];
  primaryEndpoints: string[];
  secondaryEndpoints: string[];
  designNotes: string[];
}

interface ConversationTurn {
  role: 'assistant' | 'user';
  content: string;
  createdAt: string;
}

interface EcrfSection {
  title: string;
  fields: string[];
  note: string;
}

interface PreviewSection {
  title: string;
  paragraphs: string[];
}

interface WorkbookSheet {
  name: string;
  rows: Array<Array<string | number>>;
}

interface ProspectivePlanTask {
  taskId: string;
  title: string;
  status: TaskStatus;
  message: string;
  generatedAt: string;
  updatedAt: string;
  stage: TaskStage;
  analysisRequirement: string;
  selectedQuestionId: string;
  questionOptions: OptimizedQuestionItem[];
  designAnalysis: DesignAnalysis | null;
  designConversation: ConversationTurn[];
  designDemandDraft: string;
  ecrfSections: EcrfSection[];
  ecrfConversation: ConversationTurn[];
  ecrfDemandDraft: string;
  planSections: PreviewSection[];
  previewSections: PreviewSection[];
}

interface ResearchContext {
  rawTitle: string;
  intervention: string;
  disease: string;
  syndrome: string;
  population: string;
}

const DEFAULT_TITLE = '基于参蝉方干预特应性皮炎脾虚湿蕴型的RCT研究';
const DEFAULT_ANALYSIS_REQUIREMENT =
  '输出该研究题目的研究目的、主要假设、主要终点与次要终点建议、研究设计类型建议。';
const STORAGE_KEY = 'prospective-research-plan-tasks-v1';

const router = useRouter();

const pageError = ref('');
const activeView = ref<'confirmed' | 'preview'>('confirmed');
const runningAction = ref<RunningAction>('');
const exportLoading = ref(false);
const latestOutputRef = ref<HTMLElement | null>(null);
const researchTitle = ref(DEFAULT_TITLE);
const analysisRequirement = ref(DEFAULT_ANALYSIS_REQUIREMENT);
const designDemand = ref('');
const ecrfDemand = ref('');
const tasks = ref<ProspectivePlanTask[]>(loadTasks());
const selectedTaskId = ref(tasks.value[0]?.taskId || '');

const currentTask = computed(() => tasks.value.find((item) => item.taskId === selectedTaskId.value) || null);
const hasDesignStage = computed(() => {
  if (!currentTask.value) return false;
  return currentTask.value.stage === 'design-ready' || currentTask.value.stage === 'ecrf-ready' || currentTask.value.stage === 'plan-ready';
});
const hasEcrfStage = computed(() => {
  if (!currentTask.value) return false;
  return currentTask.value.stage === 'ecrf-ready' || currentTask.value.stage === 'plan-ready';
});
const selectedQuestionId = computed({
  get: () => currentTask.value?.selectedQuestionId || '',
  set: (value: string) => {
    if (!currentTask.value) return;
    currentTask.value.selectedQuestionId = value;
    currentTask.value.updatedAt = formatNow();
    persistTasks();
  }
});
const selectedQuestion = computed(() =>
  currentTask.value?.questionOptions.find((item) => item.id === currentTask.value?.selectedQuestionId) || null
);
const selectedQuestionTitle = computed(() => selectedQuestion.value?.title || '尚未确认研究问题');
const showPendingState = computed(() => currentTask.value?.status === 'running' || currentTask.value?.status === 'queued');
const showQuestionSelector = computed(() => {
  if (!currentTask.value) return false;
  return currentTask.value.questionOptions.length > 0 && !currentTask.value.designAnalysis;
});
const designConversationDesc = computed(() => [...(currentTask.value?.designConversation || [])].reverse());
const ecrfConversationDesc = computed(() => [...(currentTask.value?.ecrfConversation || [])].reverse());
const latestDesignAssistantReply = computed(() => findLatestAssistantReply(currentTask.value?.designConversation || []));
const latestDesignDemand = computed(() => findLatestUserDemand(currentTask.value?.designConversation || []));
const latestEcrfAssistantReply = computed(() => findLatestAssistantReply(currentTask.value?.ecrfConversation || []));
const latestEcrfDemand = computed(() => findLatestUserDemand(currentTask.value?.ecrfConversation || []));
const latestDesignObjectiveLine = computed(() =>
  currentTask.value?.designAnalysis?.researchObjectives?.slice(0, 2).join('；') || ''
);
const latestPrimaryEndpointLine = computed(() =>
  currentTask.value?.designAnalysis?.primaryEndpoints?.slice(0, 3).join('；') || ''
);
const latestSecondaryEndpointLine = computed(() =>
  currentTask.value?.designAnalysis?.secondaryEndpoints?.slice(0, 3).join('；') || ''
);
const latestDesignNote = computed(() => {
  const notes = currentTask.value?.designAnalysis?.designNotes || [];
  return notes.length ? notes[notes.length - 1] : '';
});
const protocolMetaItems = computed(() => [
  { label: '课题名称', value: currentTask.value?.title || DEFAULT_TITLE },
  { label: '研究类型', value: '前瞻性、平行对照、真实世界临床观察研究' },
  { label: '主要终点', value: '第 8 周 EASI 评分较基线的变化值' },
  { label: '次要终点', value: '第 4 周 EASI 评分较基线的变化值' },
  { label: '版本号', value: 'v1.0' },
  { label: '形成日期', value: formatProtocolDate() }
]);
const previewSections = computed(() => {
  if (!currentTask.value) return [];
  if (currentTask.value.previewSections.length) return currentTask.value.previewSections;
  if (currentTask.value.designAnalysis) {
    return buildInterimPreview(currentTask.value);
  }
  return [];
});
const canExportWord = computed(() => Boolean(currentTask.value?.planSections.length));
const currentPreviewIntro = computed(() => {
  if (!currentTask.value) {
    return '围绕前瞻性研究问题规划、设计分析、标准化 eCRF 与方案初稿进行逐步生成。';
  }
  if (currentTask.value.stage === 'plan-ready') {
    return '本版用于正式方案整理、伦理提交准备及 eCRF 建库配套。以下正文预览与研究方案初稿章节顺序保持一致，可作为后续导出 Word 的网页浏览版。';
  }
  if (currentTask.value.stage === 'ecrf-ready') {
    return '当前已完成研究问题确认、设计分析与标准化 eCRF，正在等待最终研究方案生成。';
  }
  return '当前已完成研究问题优化与设计分析，可继续补充设计需求并推进 eCRF 与研究方案生成。';
});
const currentSummary = computed(() => {
  if (!currentTask.value) {
    return '当前尚未启动前瞻性研究方案任务。系统将从研究题目出发，先优化研究问题，再逐步推进研究设计、标准化 eCRF 与研究方案初稿。';
  }
  const stageLabel = stageLabelMap[currentTask.value.stage];
  return `${currentTask.value.title} 当前处于“${stageLabel}”阶段。${
    currentTask.value.message || '系统已完成上一阶段内容整理。'
  }`;
});
const currentSummaryChips = computed(() => {
  if (!currentTask.value) {
    return ['多轮问询', '任务清单', '正文预览', 'Word 下载'];
  }
  const chips = [
    `研究问题 ${currentTask.value.questionOptions.length || 0} 个`,
    `当前阶段 ${stageLabelMap[currentTask.value.stage]}`,
    currentTask.value.selectedQuestionId ? '已确认研究问题' : '待确认研究问题'
  ];
  if (currentTask.value.ecrfSections.length) chips.push(`eCRF ${currentTask.value.ecrfSections.length} 组`);
  if (currentTask.value.planSections.length) chips.push(`方案章节 ${currentTask.value.planSections.length} 节`);
  return chips;
});
const historyTaskItems = computed<ResearchTaskHistoryListItem[]>(() =>
  tasks.value.map((task) => ({
    taskId: task.taskId,
    title: task.title,
    subtitle: stageLabelMap[task.stage],
    status: task.status,
    generatedAt: task.generatedAt,
    updatedAt: task.updatedAt,
    detailLines: [
      `研究问题 ${task.questionOptions.length || 0} 个`,
      task.selectedQuestionId ? '已确认研究问题，支持继续设计。' : '等待确认研究问题。',
      task.planSections.length ? '研究方案初稿已生成。' : task.ecrfSections.length ? '标准化 eCRF 已生成。' : '任务继续推进中。'
    ],
    meta: task.message,
    deleteDisabled: task.status === 'running' || task.status === 'queued'
  }))
);

watch(
  currentTask,
  (task) => {
    if (!task) return;
    researchTitle.value = task.title;
    analysisRequirement.value = task.analysisRequirement || DEFAULT_ANALYSIS_REQUIREMENT;
    designDemand.value = task.designDemandDraft || '';
    ecrfDemand.value = task.ecrfDemandDraft || '';
  },
  { immediate: true }
);

watch(
  tasks,
  () => {
    persistTasks();
  },
  { deep: true }
);

function loadTasks() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ProspectivePlanTask[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => normalizeTask(item)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

function normalizeTask(task: Partial<ProspectivePlanTask>): ProspectivePlanTask {
  const normalized: ProspectivePlanTask = {
    taskId: task.taskId || createTaskId(),
    title: task.title || DEFAULT_TITLE,
    status: task.status === 'running' || task.status === 'queued' ? 'failed' : task.status || 'completed',
    message:
      task.status === 'running' || task.status === 'queued'
        ? '任务因页面刷新中断，已保留最近一次可见结果。'
        : task.message || '任务已完成。',
    generatedAt: task.generatedAt || formatNow(),
    updatedAt: task.updatedAt || formatNow(),
    stage: task.stage || 'question-ready',
    analysisRequirement: task.analysisRequirement || DEFAULT_ANALYSIS_REQUIREMENT,
    selectedQuestionId: task.selectedQuestionId || '',
    questionOptions: Array.isArray(task.questionOptions) ? task.questionOptions : [],
    designAnalysis: task.designAnalysis || null,
    designConversation: Array.isArray(task.designConversation) ? task.designConversation : [],
    designDemandDraft: task.designDemandDraft || '',
    ecrfSections: Array.isArray(task.ecrfSections) ? task.ecrfSections : [],
    ecrfConversation: Array.isArray(task.ecrfConversation) ? task.ecrfConversation : [],
    ecrfDemandDraft: task.ecrfDemandDraft || '',
    planSections: Array.isArray(task.planSections) ? task.planSections : [],
    previewSections: Array.isArray(task.previewSections) ? task.previewSections : []
  };
  return normalized;
}

function persistTasks() {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks.value));
}

function stageLabel(stage: TaskStage) {
  return stageLabelMap[stage];
}

async function generateResearchQuestions() {
  pageError.value = '';
  if (!researchTitle.value.trim()) {
    ElMessage.warning('请先输入研究题目');
    return;
  }
  const task = createTask(researchTitle.value.trim());
  upsertTask(task);
  selectedTaskId.value = task.taskId;
  runningAction.value = 'questions';
  try {
    await simulateRun(task.taskId, [
      '正在解析研究题目中的干预、疾病与证候信息。',
      '正在主动规划候选研究问题并评估数据可得性。',
      '正在输出 5 个优化后的研究问题列表。'
    ]);
    const current = getTaskOrThrow(task.taskId);
    const context = inferContext(current.title);
    current.questionOptions = buildOptimizedQuestions(context);
    current.stage = 'question-ready';
    current.status = 'completed';
    current.message = '已生成 5 个优化后的研究问题，请选择并确认研究问题。';
    current.updatedAt = formatNow();
    current.analysisRequirement = analysisRequirement.value.trim() || DEFAULT_ANALYSIS_REQUIREMENT;
    if (!current.selectedQuestionId) {
      current.selectedQuestionId = current.questionOptions[0]?.id || '';
    }
    designDemand.value = '';
    ecrfDemand.value = '';
    ElMessage.success('优化后的研究问题已生成');
  } catch (error) {
    handleTaskError(task.taskId, error, '研究问题生成失败');
  } finally {
    runningAction.value = '';
  }
}

async function generateDesignAnalysis() {
  if (!currentTask.value) {
    ElMessage.warning('请先生成研究问题');
    return;
  }
  if (!selectedQuestionId.value) {
    ElMessage.warning('请先确认研究问题');
    return;
  }
  runningAction.value = 'design';
  try {
    currentTask.value.status = 'running';
    currentTask.value.message = '正在根据已确认研究问题输出研究目的、主要假设和终点建议。';
    currentTask.value.updatedAt = formatNow();
    currentTask.value.analysisRequirement = analysisRequirement.value.trim() || DEFAULT_ANALYSIS_REQUIREMENT;
    await simulateRun(currentTask.value.taskId, [
      '正在抽取研究问题的主要终点与次要终点路径。',
      '正在输出研究目的、主要假设与设计类型建议。'
    ]);
    const task = getTaskOrThrow(currentTask.value.taskId);
    const context = inferContext(task.title);
    const question = task.questionOptions.find((item) => item.id === task.selectedQuestionId);
    if (!question) {
      throw new Error('未找到已确认研究问题');
    }
    task.designAnalysis = buildDesignAnalysis(context, question, task.analysisRequirement, task.designConversation);
    task.stage = 'design-ready';
    task.status = 'completed';
    task.message = '研究设计分析已生成，可继续补充设计需求或生成标准化 eCRF。';
    task.updatedAt = formatNow();
    activeView.value = 'confirmed';
    await scrollToLatestOutput();
    ElMessage.success('研究设计分析已生成');
  } catch (error) {
    handleTaskError(currentTask.value.taskId, error, '研究设计分析失败');
  } finally {
    runningAction.value = '';
  }
}

async function continueDesign() {
  if (!currentTask.value?.designAnalysis) {
    ElMessage.warning('请先输出设计分析');
    return;
  }
  const demand = designDemand.value.trim();
  if (!demand) {
    ElMessage.warning('请输入需要补充的设计需求');
    return;
  }
  runningAction.value = 'continue-design';
  try {
    currentTask.value.status = 'running';
    currentTask.value.message = '正在根据补充设计需求继续优化研究设计。';
    currentTask.value.updatedAt = formatNow();
    currentTask.value.designDemandDraft = demand;
    await simulateRun(currentTask.value.taskId, [
      '正在读取本轮补充设计需求。',
      '正在回填随机化、随访、样本量与质量控制建议。'
    ]);
    const task = getTaskOrThrow(currentTask.value.taskId);
    task.designConversation.push({
      role: 'user',
      content: demand,
      createdAt: formatNow()
    });
    const assistantReply = buildDesignFollowupReply(task, demand);
    task.designConversation.push({
      role: 'assistant',
      content: assistantReply,
      createdAt: formatNow()
    });
    task.designAnalysis = refineDesignAnalysis(task.designAnalysis!, demand);
    task.stage = 'design-ready';
    task.status = 'completed';
    task.message = '已根据补充设计需求继续优化方案，可继续补充或直接生成标准化 eCRF。';
    task.updatedAt = formatNow();
    activeView.value = 'confirmed';
    await scrollToLatestOutput();
    designDemand.value = '';
    task.designDemandDraft = '';
    ElMessage.success('设计补充已更新');
  } catch (error) {
    handleTaskError(currentTask.value.taskId, error, '设计补充失败');
  } finally {
    runningAction.value = '';
  }
}

async function generateEcrf() {
  if (!currentTask.value?.designAnalysis) {
    ElMessage.warning('请先输出设计分析');
    return;
  }
  runningAction.value = 'ecrf';
  try {
    currentTask.value.status = 'running';
    currentTask.value.message = '正在依据已确认研究问题与研究设计生成标准化 eCRF。';
    currentTask.value.updatedAt = formatNow();
    await simulateRun(currentTask.value.taskId, [
      '正在识别基线、入排标准与干预暴露字段。',
      '正在整理结局指标、安全性字段与访视表单。'
    ]);
    const task = getTaskOrThrow(currentTask.value.taskId);
    const context = inferContext(task.title);
    const question = task.questionOptions.find((item) => item.id === task.selectedQuestionId);
    if (!question) {
      throw new Error('未找到已确认研究问题');
    }
    task.ecrfSections = buildEcrfSections(context, question, task.designAnalysis!);
    task.previewSections = buildInterimPreview(task);
    task.stage = 'ecrf-ready';
    task.status = 'completed';
    task.message = '标准化 eCRF 已生成，可继续补充 eCRF 需求或生成前瞻性研究方案。';
    task.updatedAt = formatNow();
    activeView.value = 'confirmed';
    await scrollToLatestOutput();
    ElMessage.success('标准化 eCRF 已生成');
  } catch (error) {
    handleTaskError(currentTask.value.taskId, error, '标准化 eCRF 生成失败');
  } finally {
    runningAction.value = '';
  }
}

async function continueEcrfDesign() {
  if (!currentTask.value?.ecrfSections.length) {
    ElMessage.warning('请先生成标准化 eCRF');
    return;
  }
  const demand = ecrfDemand.value.trim();
  if (!demand) {
    ElMessage.warning('请输入需要补充的 eCRF 需求');
    return;
  }
  runningAction.value = 'continue-ecrf';
  try {
    currentTask.value.status = 'running';
    currentTask.value.message = '正在根据补充 eCRF 需求继续细化字段结构。';
    currentTask.value.updatedAt = formatNow();
    currentTask.value.ecrfDemandDraft = demand;
    await simulateRun(currentTask.value.taskId, [
      '正在解析需要补充的 eCRF 字段口径。',
      '正在回填字段与访视节点评价要求。'
    ]);
    const task = getTaskOrThrow(currentTask.value.taskId);
    task.ecrfConversation.push({
      role: 'user',
      content: demand,
      createdAt: formatNow()
    });
    const reply = buildEcrfFollowupReply(task, demand);
    task.ecrfConversation.push({
      role: 'assistant',
      content: reply,
      createdAt: formatNow()
    });
    task.ecrfSections = refineEcrfSections(task.ecrfSections, demand);
    task.previewSections = buildInterimPreview(task);
    task.stage = 'ecrf-ready';
    task.status = 'completed';
    task.message = '已根据补充 eCRF 需求完成细化，可继续补充或直接生成前瞻性研究方案。';
    task.updatedAt = formatNow();
    activeView.value = 'confirmed';
    await scrollToLatestOutput();
    ecrfDemand.value = '';
    task.ecrfDemandDraft = '';
    ElMessage.success('eCRF 补充已更新');
  } catch (error) {
    handleTaskError(currentTask.value.taskId, error, 'eCRF 补充失败');
  } finally {
    runningAction.value = '';
  }
}

async function generateResearchPlan() {
  if (!currentTask.value?.ecrfSections.length) {
    ElMessage.warning('请先生成标准化 eCRF');
    return;
  }
  runningAction.value = 'plan';
  try {
    currentTask.value.status = 'running';
    currentTask.value.message = '正在根据已确认研究问题与 eCRF 结构生成前瞻性研究方案初稿。';
    currentTask.value.updatedAt = formatNow();
    await simulateRun(currentTask.value.taskId, [
      '正在整合研究背景、研究设计与观察项目。',
      '正在生成统计学处理、质量控制、伦理与进度安排。',
      '正在输出前瞻性研究方案初稿。'
    ]);
    const task = getTaskOrThrow(currentTask.value.taskId);
    const context = inferContext(task.title);
    const question = task.questionOptions.find((item) => item.id === task.selectedQuestionId);
    if (!question || !task.designAnalysis) {
      throw new Error('研究问题或设计分析缺失');
    }
    task.planSections = buildPlanSections(context, question, task.designAnalysis, task.ecrfSections, task);
    task.previewSections = task.planSections;
    task.stage = 'plan-ready';
    task.status = 'completed';
    task.message = '前瞻性研究方案初稿已生成，可在正文预览中查看并下载 Word。';
    task.updatedAt = formatNow();
    activeView.value = 'preview';
    ElMessage.success('前瞻性研究方案初稿已生成');
  } catch (error) {
    handleTaskError(currentTask.value.taskId, error, '研究方案生成失败');
  } finally {
    runningAction.value = '';
  }
}

function openHistoryTask(taskId: string) {
  selectedTaskId.value = taskId;
}

function removeHistoryTask(taskId: string) {
  const target = tasks.value.find((item) => item.taskId === taskId);
  if (!target) return;
  if (target.status === 'running' || target.status === 'queued') {
    ElMessage.warning('任务执行中，暂不支持删除');
    return;
  }
  tasks.value = tasks.value.filter((item) => item.taskId !== taskId);
  if (selectedTaskId.value === taskId) {
    selectedTaskId.value = tasks.value[0]?.taskId || '';
  }
  if (!tasks.value.length) {
    resetWorkspace();
  }
  ElMessage.success('任务已删除');
}

function resetWorkspace() {
  researchTitle.value = DEFAULT_TITLE;
  analysisRequirement.value = DEFAULT_ANALYSIS_REQUIREMENT;
  designDemand.value = '';
  ecrfDemand.value = '';
  pageError.value = '';
}

function downloadEcrfWorkbook() {
  if (!currentTask.value?.ecrfSections.length) {
    ElMessage.warning('请先生成标准化 eCRF');
    return;
  }
  try {
    const workbook = buildEcrfWorkbook(currentTask.value);
    const blob = createXlsxBlob(workbook);
    const fileName = `参蝉方AD研究_eCRF_${sanitizeFileName(currentTask.value.title)}_v1.0.xlsx`;
    triggerDownload(blob, fileName);
    ElMessage.success('标准化 eCRF 已下载');
  } catch (error) {
    console.error(error);
    ElMessage.error('eCRF 下载失败');
  }
}

async function downloadWordDoc() {
  if (!currentTask.value?.planSections.length) {
    ElMessage.warning('请先生成前瞻性研究方案');
    return;
  }
  exportLoading.value = true;
  try {
    const { blob, fileName } = await exportProspectiveResearchPlanDocx({
      title: currentTask.value.title,
      generatedAt: currentTask.value.updatedAt || formatNow(),
      researchType: protocolMetaItems.value.find((item) => item.label === '研究类型')?.value || '',
      primaryEndpoint: protocolMetaItems.value.find((item) => item.label === '主要终点')?.value || '',
      secondaryEndpoint: protocolMetaItems.value.find((item) => item.label === '次要终点')?.value || '',
      version: protocolMetaItems.value.find((item) => item.label === '版本号')?.value || 'v1.0',
      selectedQuestionLabel: selectedQuestion.value?.orderLabel || '',
      selectedQuestionTitle: selectedQuestion.value?.title || '',
      designRecommendation: currentTask.value.designAnalysis?.designRecommendation || '',
      previewSections: previewSections.value
    });
    triggerDownload(blob, fileName);
    ElMessage.success('研究方案 Word 已下载');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : '研究方案 Word 下载失败');
  } finally {
    exportLoading.value = false;
  }
}

function createTask(title: string): ProspectivePlanTask {
  const now = formatNow();
  return {
    taskId: createTaskId(),
    title,
    status: 'queued',
    message: '任务已提交，正在主动规划优化后的研究问题。',
    generatedAt: now,
    updatedAt: now,
    stage: 'question-ready',
    analysisRequirement: analysisRequirement.value.trim() || DEFAULT_ANALYSIS_REQUIREMENT,
    selectedQuestionId: '',
    questionOptions: [],
    designAnalysis: null,
    designConversation: [],
    designDemandDraft: '',
    ecrfSections: [],
    ecrfConversation: [],
    ecrfDemandDraft: '',
    planSections: [],
    previewSections: []
  };
}

function upsertTask(task: ProspectivePlanTask) {
  const existingIndex = tasks.value.findIndex((item) => item.taskId === task.taskId);
  if (existingIndex >= 0) {
    tasks.value.splice(existingIndex, 1, task);
  } else {
    tasks.value = [task, ...tasks.value];
  }
}

function getTaskOrThrow(taskId: string) {
  const task = tasks.value.find((item) => item.taskId === taskId);
  if (!task) {
    throw new Error('任务不存在');
  }
  return task;
}

async function simulateRun(taskId: string, messages: string[]) {
  const task = getTaskOrThrow(taskId);
  task.status = 'running';
  task.updatedAt = formatNow();
  for (const message of messages) {
    task.message = message;
    task.updatedAt = formatNow();
    await sleep(620);
  }
}

function handleTaskError(taskId: string, error: unknown, fallback: string) {
  const task = tasks.value.find((item) => item.taskId === taskId);
  if (task) {
    task.status = 'failed';
    task.message = error instanceof Error ? error.message : fallback;
    task.updatedAt = formatNow();
  }
  pageError.value = error instanceof Error ? error.message : fallback;
  ElMessage.error(fallback);
}

function inferContext(title: string): ResearchContext {
  const rawTitle = title.trim() || DEFAULT_TITLE;
  const interventionMatch = rawTitle.match(/基于(.+?)干预/);
  const conditionMatch =
    rawTitle.match(/干预(.+?)的前瞻性/) ||
    rawTitle.match(/干预(.+?)的RCT研究/) ||
    rawTitle.match(/干预(.+?)的随机对照研究/);
  const intervention = interventionMatch?.[1]?.trim() || '研究干预方案';
  const condition = conditionMatch?.[1]?.trim() || rawTitle;
  const disease = condition.includes('特应性皮炎') ? '特应性皮炎' : condition;
  const syndrome = condition.includes('脾虚湿蕴型') ? '脾虚湿蕴型' : condition.includes('脾虚湿蕴证') ? '脾虚湿蕴证' : '目标证候';
  const population = rawTitle.includes('成人') ? '成年人' : rawTitle.includes('儿童') ? '儿童' : '目标人群';
  return {
    rawTitle,
    intervention,
    disease,
    syndrome,
    population
  };
}

function buildOptimizedQuestions(context: ResearchContext): OptimizedQuestionItem[] {
  const syndromeLabel = context.syndrome === '目标证候' ? '' : `${context.syndrome}`;
  return [
    {
      id: 'q1',
      orderLabel: '问题 1',
      title: `${context.intervention}对${context.disease}${syndromeLabel}患者短期症状改善的前瞻性临床观察`,
      recommendedDesign: '单臂前瞻性临床观察或前瞻性登记队列',
      clinicalInnovationSummary:
        '优先围绕瘙痒、皮损严重度和中医证候同步改善展开，兼顾中西医双评价口径，适合作为首发研究问题。',
      dataFeasibility: '高：门诊连续入组、量表随访与基础实验室检查即可支撑。',
      advantagesRisks:
        '优势是终点清晰、实施门槛较低；风险是缺少平行对照时，因果解释力度相对有限。'
    },
    {
      id: 'q2',
      orderLabel: '问题 2',
      title: `${context.intervention}对${context.disease}${syndromeLabel}患者复发控制与持续获益的前瞻性观察`,
      recommendedDesign: '前瞻性队列研究，设置治疗期与延长期随访',
      clinicalInnovationSummary:
        '关注缓解后维持、复发时间与复发风险分层，更贴近临床长期管理痛点，也更具转化价值。',
      dataFeasibility: '中高：需要相对完整的 12 至 24 周随访数据，但指标口径成熟。',
      advantagesRisks:
        '优势是临床意义强、容易形成差异化亮点；风险是随访脱落与依从性管理要求更高。'
    },
    {
      id: 'q3',
      orderLabel: '问题 3',
      title: `${context.intervention}在${context.population}${context.disease}${syndromeLabel}中的安全性与耐受性评价`,
      recommendedDesign: '前瞻性安全性观察队列',
      clinicalInnovationSummary:
        '将不良事件、实验室安全指标与患者耐受性体验纳入同一观察框架，补足中医临床研究常见的安全性证据短板。',
      dataFeasibility: '高：依托常规门诊复诊与实验室监测即可开展。',
      advantagesRisks:
        '优势是研究问题独立、伦理风险相对可控；风险是若事件发生率低，论文亮点需要靠口径规范化支撑。'
    },
    {
      id: 'q4',
      orderLabel: '问题 4',
      title: `${context.intervention}治疗${context.disease}${syndromeLabel}的疗效预测因素与优势人群识别研究`,
      recommendedDesign: '前瞻性队列 + 亚组分析或预测模型探索',
      clinicalInnovationSummary:
        '探索基线病情、中医证候、过敏史或实验室特征与疗效差异之间的关系，能把研究从“是否有效”推进到“对谁更有效”。',
      dataFeasibility: '中：需要较规范的基线变量采集与适中的样本量支持。',
      advantagesRisks:
        '优势是创新性更强、发表潜力更好；风险是变量过多时容易出现样本量不足和模型过拟合。'
    },
    {
      id: 'q5',
      orderLabel: '问题 5',
      title: `${context.intervention}干预${context.disease}${syndromeLabel}的症状改善、生活质量与依从性综合获益研究`,
      recommendedDesign: '前瞻性观察研究，强调患者报告结局与真实世界依从性',
      clinicalInnovationSummary:
        '把瘙痒、睡眠、生活质量与用药依从性一并纳入，更接近真实世界综合获益评价，也利于后续转化应用。',
      dataFeasibility: '中高：需要患者报告结局量表与随访提醒机制。',
      advantagesRisks:
        '优势是更符合临床真实决策情境；风险是患者自报数据质量和随访完整性需要重点管理。'
    }
  ];
}

function buildDesignAnalysis(
  context: ResearchContext,
  question: OptimizedQuestionItem,
  requirement: string,
  history: ConversationTurn[]
): DesignAnalysis {
  const designRecommendation = `建议以“${question.title}”作为本轮正式研究问题，优先采用${question.recommendedDesign}。围绕${context.intervention}在${context.disease}${context.syndrome === '目标证候' ? '' : context.syndrome}中的疗效、安全性与持续获益建立统一观察口径。`;
  const researchObjectives = [
    `明确${context.intervention}对${context.disease}${context.syndrome === '目标证候' ? '' : context.syndrome}患者临床症状与证候积分的改善幅度。`,
    '构建主要终点、次要终点与安全性指标同步采集的前瞻性观察框架。',
    '为后续扩大样本、设置对照或开展机制研究沉淀标准化研究基础。'
  ];
  const primaryHypotheses = [
    `${context.intervention}治疗后，主要疗效终点较基线具有明确改善趋势。`,
    '中医证候变化与西医量表改善方向一致，能够形成双维度疗效证据。',
    '在规范随访条件下，安全性事件总体可控，患者耐受性良好。'
  ];
  const primaryEndpoints = [
    'EASI 评分自基线至第 8 周或第 12 周的变化值',
    'SCORAD 评分变化或达到预设改善阈值的比例',
    '中医证候积分总分变化及主要症状条目改善情况'
  ];
  const secondaryEndpoints = [
    '瘙痒 NRS、睡眠受扰评分与 DLQI 改善幅度',
    '复发时间、追加治疗需求与依从性评价',
    '不良事件发生率及肝肾功能等安全性指标变化'
  ];
  const designNotes = [
    `分析需求重点为：${requirement || DEFAULT_ANALYSIS_REQUIREMENT}`,
    '建议设置基线、第 2 周、第 4 周、第 8 周和第 12 周等固定访视节点，必要时延长至第 24 周观察持续获益。',
    '若后续希望增强证据强度，可在同一 eCRF 结构基础上平滑升级为随机对照或类实验设计。'
  ];
  if (history.length) {
    designNotes.push('系统已保留前序补充设计记录，后续会在研究方案初稿中统一吸收。');
  }
  return {
    designRecommendation,
    researchObjectives,
    primaryHypotheses,
    primaryEndpoints,
    secondaryEndpoints,
    designNotes
  };
}

function refineDesignAnalysis(analysis: DesignAnalysis, demand: string) {
  const updated: DesignAnalysis = {
    designRecommendation: analysis.designRecommendation,
    researchObjectives: [...analysis.researchObjectives],
    primaryHypotheses: [...analysis.primaryHypotheses],
    primaryEndpoints: [...analysis.primaryEndpoints],
    secondaryEndpoints: [...analysis.secondaryEndpoints],
    designNotes: [...analysis.designNotes]
  };
  if (containsAny(demand, ['随机', '对照'])) {
    updated.designRecommendation += ' 若资源允许，可增设平行对照组或采用随机分配以提高证据强度。';
    appendUnique(updated.designNotes, '已补充对照组或随机分配的可选设计路径，后续可据样本量与伦理条件进一步确认。');
  }
  if (containsAny(demand, ['样本量'])) {
    appendUnique(updated.designNotes, '样本量建议结合主要终点的预期差值、标准差和 10% 至 20% 脱落率进行估算。');
  }
  if (containsAny(demand, ['随访', '复发'])) {
    appendUnique(updated.secondaryEndpoints, '延长随访阶段的复发率、复发时间和缓解维持时间。');
    appendUnique(updated.designNotes, '建议把延长期访视固定到第 16 周或第 24 周，以保证复发与持续获益评价的可解释性。');
  }
  if (containsAny(demand, ['生活质量', '睡眠'])) {
    appendUnique(updated.secondaryEndpoints, '睡眠质量量表与生活质量量表的纵向变化。');
  }
  if (containsAny(demand, ['安全', '不良事件', '肝肾'])) {
    appendUnique(updated.secondaryEndpoints, 'ALT、AST、Scr、BUN 等实验室安全指标动态变化。');
  }
  appendUnique(updated.designNotes, `本轮补充设计需求已吸收：${demand}`);
  return updated;
}

function buildDesignFollowupReply(task: ProspectivePlanTask, demand: string) {
  const highlights: string[] = [];
  if (containsAny(demand, ['随机', '对照'])) {
    highlights.push('已补充平行对照或随机分配的升级路径，便于后续增强证据强度。');
  }
  if (containsAny(demand, ['样本量'])) {
    highlights.push('已将样本量估算前提纳入方案，后续可围绕主要终点差值和脱落率给出正式计算口径。');
  }
  if (containsAny(demand, ['随访', '复发'])) {
    highlights.push('已把延长期随访和复发监测纳入设计逻辑，建议明确第 16 周或第 24 周访视。');
  }
  if (containsAny(demand, ['安全', '不良事件', '肝肾'])) {
    highlights.push('已强化安全性观察和实验室监测要求，后续 eCRF 会同步补足对应字段。');
  }
  if (!highlights.length) {
    highlights.push('已将本轮补充设计需求并入方案框架，并保留在后续研究方案初稿中统一展开。');
  }
  return `已根据补充设计需求“${demand}”继续优化研究设计。${highlights.join('')}`;
}

function buildEcrfSections(
  context: ResearchContext,
  question: OptimizedQuestionItem,
  analysis: DesignAnalysis
) {
  return [
    {
      title: '说明',
      fields: [
        '研究题目',
        '研究设计',
        '主要终点',
        '次要终点',
        '访视设置',
        '录入原则',
        '缺失编码',
        '日期格式'
      ],
      note: '对应 eCRF 工作簿首页说明，统一交代研究问题、设计口径、终点定义、访视设置和录入原则。'
    },
    {
      title: '访视计划',
      fields: [
        'SCR/BL',
        'W4',
        'W8',
        'ET',
        '目标时间',
        '窗宽',
        '主要任务',
        '核心输出'
      ],
      note: '按参考工作簿保留筛选/基线、第 4 周、第 8 周和提前终止四类访视，并明确窗宽和核心输出。'
    },
    {
      title: '基线信息表',
      fields: [
        'site_id',
        'subject_id',
        'visit_code',
        'visit_date',
        'sex',
        'birth_date',
        '年龄',
        'height_cm'
      ],
      note: `参考工作簿按“一位受试者一行”组织基线资料，visit_code 统一为 BL，用于描述${question.title}的基础人群特征。`
    },
    {
      title: '入排标准表',
      fields: [
        'site_id',
        'screen_id',
        'subject_id',
        'visit_date',
        'inc_age_ok',
        'inc_ad_dx',
        'inc_tcm_pattern',
        'inc_follow_ok'
      ],
      note: '筛选/基线时完成入排核查，eligibility_result 用于判定“合格/筛败”，和参考 eCRF 结构一致。'
    },
    {
      title: '暴露干预表',
      fields: [
        'site_id',
        'subject_id',
        'visit_code',
        'visit_date',
        'actual_group',
        'shenchan_start_date',
        'shenchan_formula_ver',
        'shenchan_dose'
      ],
      note: `按访视逐次记录${context.intervention}与标准基础治疗的实际暴露路径，贴近参考工作簿的真实世界录入方式。`
    },
    {
      title: '临床检查表',
      fields: [
        'site_id',
        'subject_id',
        'visit_code',
        'visit_date',
        'vs_done',
        'sbp',
        'dbp',
        'pulse'
      ],
      note: `生命体征、安全性实验室及皮肤专科查体统一进入临床检查表，与参考 eCRF 的“临床检查表”sheet 对齐。`
    },
    {
      title: '结局指标表',
      fields: [
        'site_id',
        'subject_id',
        'visit_anchor',
        'easi_bl_total',
        'easi_w4_total',
        'easi_w8_total',
        'easi_w4_change',
        'easi_w8_change'
      ],
      note: `与参考稿一致，将第 8 周 EASI 评分较基线变化值设置为主要终点，将第 4 周 EASI 变化值设置为次要终点，并集中在结局指标表中管理。`
    },
    {
      title: '不良事件表',
      fields: [
        'site_id',
        'subject_id',
        'visit_code',
        'ae_seq',
        'ae_term',
        'ae_start_date',
        'ae_end_date',
        'ae_severity'
      ],
      note: '每个 AE/SAE 独立占一行，记录名称、起止日期、严重程度与处理结局，保持和参考 sheet 一致。'
    },
    {
      title: '随访表',
      fields: [
        'site_id',
        'subject_id',
        'visit_code',
        'visit_date',
        'visit_in_window',
        'actual_visit_week',
        'visit_status',
        'visit_notdone_reason'
      ],
      note: '同一受试者每次访视独立成行，用于核对窗宽、退出原因、失访与方案偏离。'
    },
    {
      title: '代码表',
      fields: [
        '布尔值 1/0',
        '缺失值 9',
        '分组 1/0',
        'BL',
        'W4',
        'W8',
        'ET',
        '完成/延期/失访/提前终止'
      ],
      note: '统一代码体系直接参照参考工作簿，便于后续数据清理、统计建模和 EDC 建库。'
    },
    {
      title: '字段字典',
      fields: [
        '表单',
        '变量名',
        '字段标签',
        '类型',
        '必填',
        '时点',
        '代码/单位',
        '说明'
      ],
      note: `字段字典用于沉淀${analysis.primaryEndpoints[0]}、${analysis.secondaryEndpoints[0]}及安全性变量的定义口径，是从网页分析走向正式 eCRF 建库的关键桥梁。`
    }
  ];
}

function refineEcrfSections(sections: EcrfSection[], demand: string) {
  const updated = sections.map((section) => ({
    ...section,
    fields: [...section.fields]
  }));
  const clinical = updated.find((item) => item.title === '临床检查表');
  const outcome = updated.find((item) => item.title === '结局指标表');
  const safety = updated.find((item) => item.title === '不良事件表');
  const followup = updated.find((item) => item.title === '随访表');

  if (containsAny(demand, ['照片', '影像'])) {
    clinical && appendUnique(clinical.fields, '标准化皮损影像采集时间点');
  }
  if (containsAny(demand, ['睡眠', '生活质量'])) {
    clinical && appendUnique(clinical.fields, '睡眠质量量表');
    outcome && appendUnique(outcome.fields, 'DLQI 或相关生活质量量表变化值');
  }
  if (containsAny(demand, ['依从性'])) {
    outcome && appendUnique(outcome.fields, '药物依从性分级');
  }
  if (containsAny(demand, ['复发', '长期'])) {
    followup && appendUnique(followup.fields, '第 24 周复发追踪');
    outcome && appendUnique(outcome.fields, '缓解维持时间');
  }
  if (containsAny(demand, ['肝肾', '安全', '实验室'])) {
    safety && appendUnique(safety.fields, 'ALT / AST / Scr / BUN 复测结果');
  }

  for (const section of updated) {
    section.note = `${section.note} 已吸收本轮 eCRF 需求：${demand}`;
  }
  return updated;
}

function buildEcrfFollowupReply(task: ProspectivePlanTask, demand: string) {
  const parts: string[] = [];
  if (containsAny(demand, ['照片', '影像'])) {
    parts.push('已补充标准化影像采集字段。');
  }
  if (containsAny(demand, ['睡眠', '生活质量'])) {
    parts.push('已补充患者报告结局量表字段。');
  }
  if (containsAny(demand, ['依从性'])) {
    parts.push('已补充依从性分级和记录要求。');
  }
  if (containsAny(demand, ['复发', '长期'])) {
    parts.push('已补充延长期访视和复发追踪字段。');
  }
  if (containsAny(demand, ['肝肾', '安全', '实验室'])) {
    parts.push('已强化实验室安全监测字段。');
  }
  if (!parts.length) {
    parts.push('已将本轮 eCRF 需求纳入字段结构和访视表单。');
  }
  return `已根据补充 eCRF 需求“${demand}”继续细化标准化 eCRF。${parts.join('')}`;
}

function buildPlanSections(
  context: ResearchContext,
  question: OptimizedQuestionItem,
  analysis: DesignAnalysis,
  ecrfSections: EcrfSection[],
  task: ProspectivePlanTask
): PreviewSection[] {
  const sampleFormula = 'n = 2[(Zα/2 + Zβ)^2 × σ^2] / δ^2';
  const mainEndpoint = analysis.primaryEndpoints[0] || '第 8 周 EASI 评分较基线变化值';
  const secondaryEndpoint = analysis.secondaryEndpoints[0] || '第 4 周 EASI 评分较基线变化值';

  return [
    {
      title: '研究背景和意义',
      paragraphs: [
        `特应性皮炎（atopic dermatitis，AD）是一种慢性、复发性、炎症性皮肤病，核心临床特征为反复发作的湿疹样皮损和显著瘙痒。近年来，随着对疾病异质性、皮肤屏障功能异常和免疫炎症机制认识的不断深化，AD 已逐步被视为贯穿儿童至成人期的全生命周期疾病管理问题。在真实世界诊疗中，标准基础治疗虽可在多数患者中取得短期获益，但仍普遍存在复发频繁、疗效波动、依从性不足及个体差异较大等现实问题。`,
        `国际结局协调研究已将 EASI 作为 AD 临床研究核心体征结局之一，并建议在试验与临床观察中采用统一、可重复的核心结局指标。围绕${context.syndrome === '目标证候' ? '目标证候' : context.syndrome}开展${context.intervention}前瞻性、平行对照、真实世界临床观察研究，一方面可为该方临床应用提供量化证据，另一方面也可为后续随机对照试验、基金申请和中医优势病种规范化研究奠定基础，具有明确的临床价值和科研价值。`
      ]
    },
    {
      title: '研究目的',
      paragraphs: [
        `评价${context.intervention}联合标准基础治疗较单纯标准基础治疗对${context.syndrome === '目标证候' ? '' : context.syndrome}${context.disease}患者皮损严重程度的改善作用，重点观察治疗第 4 周和第 8 周 EASI 评分较基线的变化值，并同步评估研究期间的安全性。`
      ]
    },
    {
      title: '研究设计',
      paragraphs: [
        `（一）研究类型：本研究为前瞻性、平行对照、真实世界临床观察研究，拟在单中心连续入组实施。`,
        `（二）研究问题与假设：研究问题为“${question.title}”。零假设为两组在第 4 周和第 8 周 EASI 评分较基线变化值方面无统计学差异；备择假设为${context.intervention}联合标准基础治疗组在第 4 周和第 8 周 EASI 评分较基线变化值方面优于对照组，其中第 8 周为主要判断时点。`,
        `（三）分组、随机化及设盲：观察组为${context.intervention}联合标准基础治疗，对照组为单纯标准基础治疗。由于本研究定位为真实世界临床观察研究，不对患者实施随机分配，因此不采用随机化分组方法。研究为开放标签设计，不设双盲或单盲；为尽量减少测量偏倚，EASI 评分建议由接受统一培训的固定研究者完成，必要时采用标准化皮损照片进行复核。`,
        `（四）样本量估算：本研究以${mainEndpoint}为主要终点，建议采用两独立样本均数比较的样本量估算方法：${sampleFormula}。其中 α 取 0.05（双侧），β 取 0.20（检验效能 80%），共同标准差 σ 可预估为 4.5，组间差值 δ 可预估为 2.5。按此估算每组约需 51 例，考虑 15% 左右脱落或失访后，每组建议入组 60 例，总样本量建议为 120 例。`,
        `（五）适应症的合理性及确定依据：本研究的西医适应症为${context.disease}，中医辨证为${context.syndrome === '目标证候' ? '目标证候' : context.syndrome}。西医诊断采用规范化诊断标准，中医辨证聚焦于临床常见证型，既体现${context.intervention}辨证施治优势，也便于在真实世界场景中保证研究对象同质性。`
      ]
    },
    {
      title: '研究步骤',
      paragraphs: [
        '1. 准备阶段：完成方案定稿、伦理审批、研究者培训、标准操作规程（SOP）确认及 eCRF 建库。',
        '2. 筛选与基线阶段：受试者签署知情同意，核对入排标准，完成一般资料、病史、辨证信息、基线 EASI 及安全性评估。',
        '3. 治疗观察阶段：按真实世界临床决策进入相应治疗组，于第 4 周和第 8 周完成访视，记录 EASI、实际暴露、合并治疗变化及不良事件。',
        '4. 数据管理阶段：完成源数据核查、逻辑核查、数据清理、锁库及统计分析。',
        '5. 总结阶段：形成研究总结报告、论文及后续课题申请材料。'
      ]
    },
    {
      title: '病例选择',
      paragraphs: [
        `（一）研究对象来源：研究对象来源于本院皮肤科门诊或病房连续就诊患者。`,
        `（二）入选标准：建议纳入年龄 18-65 岁、性别不限，符合${context.disease}诊断标准，且辨证属于${context.syndrome === '目标证候' ? '目标证候' : context.syndrome}的患者；受试者需能够配合完成第 4 周和第 8 周评估，并签署书面知情同意。`,
        '（三）排除标准：建议排除其他明显影响 EASI 判断的皮肤病、近期接受系统性糖皮质激素或免疫抑制治疗且未过清洗期者，以及存在严重心、肝、肾、造血系统疾病、妊娠哺乳状态或研究者判断不适合纳入者。',
        '（四）脱落与剔除标准：包括失访、无法完成主要结局评估、发生严重方案偏离、受试者主动退出或出现需终止观察的严重不良事件。',
        '（五）标准的合理性与可行性：限定成人患者有助于减少儿童人群在病程特征、依从性和伦理层面的额外复杂性；限制近期系统治疗可减少混杂；采用单中心连续入组有利于保障诊疗流程一致、数据获取连续和随访实施可行。'
      ]
    },
    {
      title: '研究方法及技术路线',
      paragraphs: [
        `观察组接受${context.intervention}联合标准基础治疗，对照组接受单纯标准基础治疗。标准基础治疗按常规执行，${context.intervention}建议采用固定协定方版本，研究期间原则上维持核心组方稳定，加减情况须记录在案。`,
        '技术路线如下：筛选入组 -> 基线评估 -> 记录实际治疗暴露 -> 第 4 周访视评估 -> 第 8 周访视评估 -> 数据核查与清理 -> 倾向评分/回归校正 -> 统计分析与结果解释。研究以 EASI 变化值作为中心结果，既反映短期应答，也能较好支持真实世界疗效比较。'
      ]
    },
    {
      title: '观察项目',
      paragraphs: [
        `本研究围绕疗效和安全性设置观察项目。疗效方面仅保留 EASI 相关指标，其中${mainEndpoint}为主要终点，${secondaryEndpoint}为次要终点。`,
        '筛选/基线访视建议完成知情同意、筛选编号、一般资料、病史、辨证信息、基线 EASI、生命体征和安全性评估；第 4 周访视记录实际暴露、合并用药、救援治疗、EASI 及 AE/SAE；第 8 周访视记录实际暴露、EASI、安全性实验室检查及 AE/SAE；提前终止访视需记录退出原因并尽量补录 EASI。'
      ]
    },
    {
      title: '疗效评价',
      paragraphs: [
        `（一）主要终点：${mainEndpoint}。`,
        `（二）次要终点：${secondaryEndpoint}。`,
        '（三）评价时间与方法：疗效评价时点为基线、第 4 周和第 8 周。EASI 评分由经统一培训的研究者实施，研究分析以连续变量形式的变化值为主，必要时可采用 EASI 改善率进行描述性分层展示。',
        '（四）综合疗效判断：本研究不设置复合疗效终点，综合疗效以第 8 周 EASI 变化值为核心，结合第 4 周趋势变化及安全性结果进行整体判断。'
      ]
    },
    {
      title: '安全性评价及不良事件的观察',
      paragraphs: [
        '安全性评估包括生命体征、血常规、肝功能、肾功能及研究期间发生的全部不良事件。若临床提示存在额外风险，可增加针对性检查项目。',
        '不良事件（AE）指研究期间出现的任何不利医学事件，不要求与研究治疗存在明确因果关系；严重不良事件（SAE）包括死亡、危及生命、导致住院或住院时间延长、持续或明显致残等重要医学事件。',
        '预期不良事件可包括胃肠道不适、恶心、腹泻、皮疹波动、过敏反应、肝酶异常及基础治疗相关局部刺激等。所有 AE 均需在 eCRF 中完整记录名称、起止时间、严重程度、处理措施、转归和相关性判断；发生 SAE 时，应在完成临床处置后及时报告项目负责人和伦理委员会。'
      ]
    },
    {
      title: '统计学处理',
      paragraphs: [
        '建议采用 SPSS 27.0、R 4.3 或以上版本完成统计分析，并明确全分析集（FAS）、符合方案集（PPS）和安全性集（SS）的定义。',
        '连续变量根据分布情况采用均数±标准差或中位数（四分位数）描述，分类变量以频数和百分比描述；基线比较可采用独立样本 t 检验、秩和检验、χ2 检验或 Fisher 确切概率法。',
        `主要终点分析建议采用 ANCOVA 或线性回归模型，以${mainEndpoint}为因变量，组别为主要自变量，并校正基线 EASI、年龄、性别、病程及重要合并治疗。`,
        `第 4 周 EASI 变化值采用相同方法分析；敏感性分析建议采用倾向评分匹配（PSM）、逆概率加权（IPTW）或多变量回归校正混杂；若考虑重复测量效应，可进一步使用线性混合效应模型。`
      ]
    },
    {
      title: '研究的质量控制与质量保证',
      paragraphs: [
        '建议制定统一 SOP，包括入排筛选、辨证判定、EASI 评分、实验室检测、AE 上报、eCRF 填写和数据核查流程。',
        '研究启动前应完成研究者培训并进行 EASI 评分一致性考核；实验室检测由具备资质的检验科完成，以保证标本处理和报告流程一致。',
        '可通过电话、短信或门诊提醒等方式提升受试者第 4 周和第 8 周访视依从性；同时定期开展源数据核查和逻辑核查，重点检查主要终点、暴露信息、合并用药和 AE 记录。'
      ]
    },
    {
      title: '临床研究的伦理学',
      paragraphs: [
        '研究开始前须取得伦理委员会审批。所有受试者在充分知情后签署书面知情同意，研究实施过程中遵循《赫尔辛基宣言》及 GCP 原则。',
        '受试者数据采用编码化管理，仅用于科研分析。受试者有权在任意时间退出研究，且不影响其常规诊疗权益。'
      ]
    },
    {
      title: '研究进度',
      paragraphs: [
        '第 1-2 个月：方案定稿、伦理审批、SOP 制定、研究者培训、eCRF 建库。',
        '第 3-12 个月：连续入组及随访。',
        '第 13-14 个月：末例末访、数据清理和质控核查。',
        '第 15-16 个月：统计分析并形成结果。',
        '第 17-18 个月：完成总结报告、论文撰写及成果申报。'
      ]
    },
    {
      title: '研究经费来源及支出预算明细',
      paragraphs: [
        '本课题经费来源建议为院内科研课题、校级项目或横向合作经费。按单中心、计划样本量 120 例进行初步预算，可供立项及伦理递交时参考。',
        '预算支出建议包括：伦理审查、资料印制与文书管理 0.5 万元；研究者培训与质控会议 0.8 万元；实验室检查补贴 2.4 万元；随访交通与通讯补贴 1.8 万元；数据库建立与数据管理 1.5 万元；统计分析与结果报告 1.2 万元；监察与稽核预留 0.8 万元；机动经费 1.0 万元；合计约 10.0 万元。'
      ]
    },
    {
      title: '参考文献',
      paragraphs: [
        '1. Chalmers JR, et al. Report from the fifth international consensus meeting to harmonise core outcome measures for atopic eczema/dermatitis clinical trials (HOME initiative).',
        '2. Schneider L, et al. Guidelines of care for the management of atopic dermatitis in adults with topical therapies.',
        '3. Chinese herbal medicine for atopic dermatitis in patients with the dampness pattern: protocol for a randomized placebo-controlled trial.',
        '4. Clinical practice guideline for atopic dermatitis integrating Chinese and Western medicine.',
        '5. ICH Guideline for Good Clinical Practice E6(R2) 及相关特应性皮炎国内外诊疗指南、共识与真实世界研究文献。'
      ]
    }
  ];
}

function buildInterimPreview(task: ProspectivePlanTask): PreviewSection[] {
  const sections: PreviewSection[] = [];
  if (task.designAnalysis) {
    sections.push({
      title: '研究问题与设计分析摘要',
      paragraphs: [
        `${selectedQuestionText(task)}。${task.designAnalysis.designRecommendation}`,
        `本轮研究目的包括：${task.designAnalysis.researchObjectives.join('；')}。主要假设包括：${task.designAnalysis.primaryHypotheses.join('；')}。`,
        `主要终点建议为${task.designAnalysis.primaryEndpoints.join('、')}；次要终点建议为${task.designAnalysis.secondaryEndpoints.join('、')}。`
      ]
    });
  }
  if (task.ecrfSections.length) {
    sections.push({
      title: '标准化 eCRF 摘要',
      paragraphs: [
        `当前已形成 ${task.ecrfSections.length} 组 eCRF 模块，覆盖${task.ecrfSections.map((item) => item.title).join('、')}。`,
        '后续在生成前瞻性研究方案初稿时，将把这些字段结构一并映射到病例选择、观察项目、疗效评价和安全性评价章节。'
      ]
    });
  }
  return sections;
}

function selectedQuestionText(task: ProspectivePlanTask) {
  return task.questionOptions.find((item) => item.id === task.selectedQuestionId)?.title || '尚未确认研究问题';
}

function buildEcrfWorkbook(task: ProspectivePlanTask): WorkbookSheet[] {
  const context = inferContext(task.title);
  const selected = task.questionOptions.find((item) => item.id === task.selectedQuestionId);
  const design = task.designAnalysis;
  const mainEndpoint = design?.primaryEndpoints[0] || '第 8 周 EASI 评分较基线变化值';
  const secondaryEndpoint = design?.secondaryEndpoints[0] || '第 4 周 EASI 评分较基线变化值';
  const protocolTitle = task.title;
  const designType = '前瞻性、平行对照、真实世界临床观察研究';
  const currentDate = formatProtocolDate();

  return [
    {
      name: '说明',
      rows: [
        ['参蝉方 AD 临床观察研究 eCRF 工作簿'],
        ['本工作簿对应研究问题、研究设计与正式方案 v1.0。建议按访视和表单录入，代码含义统一参考“代码表”sheet。'],
        ['项目', '内容', '说明', '更新方式', '负责人', '备注'],
        ['研究题目', protocolTitle, '正式方案标题', '固定', '课题负责人', ''],
        ['研究设计', designType, '不随机、不设盲', '固定', '项目组', ''],
        ['主要终点', mainEndpoint, '结局指标表自动计算', '固定', '项目组', ''],
        ['次要终点', secondaryEndpoint, '结局指标表自动计算', '固定', '项目组', ''],
        ['访视设置', 'SCR/BL、W4、W8、ET', 'ET 为提前终止访视', '固定', '项目组', ''],
        ['录入原则', '优先录入实际发生情况', '暴露、合并治疗、AE 均按真实世界记录', '持续更新', '研究医生/CRC', ''],
        ['缺失编码', '9 = 未知/未评估', '空白仅限未到访或不适用场景', '固定', '数据管理员', ''],
        ['日期格式', 'YYYY-MM-DD', '全表统一', '固定', '数据管理员', `生成日期 ${currentDate}`]
      ]
    },
    {
      name: '访视计划',
      rows: [
        ['访视计划与窗宽'],
        ['本 sheet 用于项目管理和访视核对，不替代正式数据录入。'],
        ['访视', '编码', '目标时间', '窗宽', '主要任务', '核心输出', '备注'],
        ['筛选/基线', 'SCR/BL', '第0天', '±3天', '入排标准、一般资料、基线EASI、安全性', '入组与基线数据库', '建议同日完成'],
        ['第4周', 'W4', '第28天', '±7天', '暴露、合并治疗、EASI、AE', '次要终点数据', ''],
        ['第8周', 'W8', '第56天', '±7天', '暴露、EASI、安全性、AE', '主要终点数据', ''],
        ['提前终止', 'ET', '任意时间', '不适用', '退出原因、AE、尽量补录EASI', '终止数据', '条件触发']
      ]
    },
    {
      name: '基线信息表',
      rows: [
        ['基线信息表'],
        ['每位受试者保留一行。visit_code 建议统一填写 BL。'],
        ['site_id', 'subject_id', 'visit_code', 'visit_date', 'sex', 'birth_date', 'age', 'height_cm', 'weight_kg', 'disease_duration', 'allergy_history', 'baseline_easi', 'baseline_scorad', 'baseline_tcm_score', 'photo_id']
      ]
    },
    {
      name: '入排标准表',
      rows: [
        ['入排标准表'],
        ['推荐在筛选/基线时填写。eligibility_result 仅填“合格”或“筛败”。'],
        ['site_id', 'screen_id', 'subject_id', 'visit_date', 'inc_age_ok', 'inc_ad_dx', 'inc_tcm_pattern', 'inc_follow_ok', 'exc_recent_systemic_tx', 'exc_major_disease', 'exc_pregnancy', 'eligibility_result']
      ]
    },
    {
      name: '暴露干预表',
      rows: [
        ['暴露或干预字段'],
        ['按访视逐次录入。允许同一受试者出现多行记录。'],
        ['site_id', 'subject_id', 'visit_code', 'visit_date', 'actual_group', 'shenchan_start_date', 'shenchan_formula_ver', 'shenchan_dose', 'shenchan_freq', 'shenchan_days', 'basic_therapy', 'concomitant_medication', 'adherence_level', 'adjust_reason']
      ]
    },
    {
      name: '临床检查表',
      rows: [
        ['检验/检查/治疗相关临床字段'],
        ['生命体征、安全性实验室及皮肤专科查体信息。'],
        ['site_id', 'subject_id', 'visit_code', 'visit_date', 'vs_done', 'sbp', 'dbp', 'pulse', 'temperature', 'itch_nrs', 'sleep_score', 'dlqi', 'cbc_done', 'liver_done', 'renal_done', 'lab_summary']
      ]
    },
    {
      name: '结局指标表',
      rows: [
        ['结局指标字段'],
        ['每位受试者保留一行，变化值由系统公式自动计算。'],
        ['site_id', 'subject_id', 'visit_anchor', 'easi_bl_total', 'easi_w4_total', 'easi_w8_total', 'easi_w4_change', 'easi_w8_change', 'group_code', 'primary_endpoint_flag', 'secondary_endpoint_flag', 'analysis_note']
      ]
    },
    {
      name: '不良事件表',
      rows: [
        ['不良事件及安全性字段'],
        ['每个 AE/SAE 占一行。若无 AE，可留空并在随访表标记 ae_yn = 0。'],
        ['site_id', 'subject_id', 'visit_code', 'ae_seq', 'ae_term', 'ae_start_date', 'ae_end_date', 'ae_severity', 'ae_relatedness', 'ae_action', 'ae_outcome', 'sae_yn', 'report_yn', 'comment']
      ]
    },
    {
      name: '随访表',
      rows: [
        ['随访与访视表单'],
        ['同一受试者每次访视单独记录一行，用于追踪窗宽、退出和方案偏离。'],
        ['site_id', 'subject_id', 'visit_code', 'visit_date', 'visit_in_window', 'actual_visit_week', 'visit_status', 'visit_notdone_reason', 'withdraw_reason', 'protocol_deviation', 'ae_yn', 'window_comment']
      ]
    },
    {
      name: '代码表',
      rows: [
        ['代码表'],
        ['统一代码用于数据录入、清理和统计。'],
        ['字段类别', '代码', '含义', '备注'],
        ['布尔值', '1', '是 / 有 / 完成', ''],
        ['布尔值', '0', '否 / 无 / 未完成', ''],
        ['缺失值', '9', '未知 / 未评估', '按需使用'],
        ['分组', '1', `${context.intervention} + 标准基础治疗`, ''],
        ['分组', '0', '单纯标准基础治疗', ''],
        ['访视', 'BL', '基线', ''],
        ['访视', 'W4', '第4周', ''],
        ['访视', 'W8', '第8周', ''],
        ['访视', 'ET', '提前终止', '']
      ]
    },
    {
      name: '字段字典',
      rows: [
        ['字段字典'],
        ['按表单列出变量名、标签、类型与时点，便于 EDC 建库。'],
        ['表单', '变量名', '字段标签', '类型', '必填', '时点', '代码/单位', '说明'],
        ['基线信息表', 'site_id', '研究中心编号', '文本', '是', 'BL', '', '单中心可固定为 01'],
        ['基线信息表', 'subject_id', '受试者编号', '文本', '是', 'BL', '入组后唯一编号', ''],
        ['基线信息表', 'age', '年龄', '数值', '是', 'BL', '岁', '可由出生日期推算'],
        ['入排标准表', 'eligibility_result', '入组判定', '枚举', '是', 'SCR/BL', '合格/筛败', ''],
        ['暴露干预表', 'actual_group', '实际治疗组别', '枚举', '是', 'BL/W4/W8/ET', '1/0', `1=${context.intervention}联合，0=对照`],
        ['临床检查表', 'lab_summary', '实验室结果摘要', '文本', '否', 'BL/W4/W8/ET', '可填未做', ''],
        ['结局指标表', 'easi_w8_change', '第8周 EASI 变化值', '公式', '系统计算', 'W8', '分', '主要终点'],
        ['不良事件表', 'sae_yn', '是否 SAE', '枚举', '是', 'W4/W8/ET', '1/0', ''],
        ['随访表', 'visit_status', '访视状态', '枚举', '是', 'BL/W4/W8/ET', '完成/延期/失访/提前终止', ''],
        ['说明', 'selected_question', '已确认研究问题', '文本', '是', '固定', '', selected?.title || '待确认'],
        ['说明', 'analysis_note', '设计分析摘要', '文本', '否', '固定', '', design?.designRecommendation || '待生成']
      ]
    }
  ];
}

function formatProtocolDate() {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeFileName(input: string) {
  return input.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60);
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function createXlsxBlob(sheets: WorkbookSheet[]) {
  const files = buildXlsxFiles(sheets);
  const zipBytes = zipStore(files);
  return new Blob([zipBytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
}

function buildXlsxFiles(sheets: WorkbookSheet[]) {
  const encoder = new TextEncoder();
  const sheetEntries = sheets.map((sheet, index) => ({
    name: `xl/worksheets/sheet${index + 1}.xml`,
    data: encoder.encode(buildWorksheetXml(sheet.rows))
  }));

  const files = [
    {
      name: '[Content_Types].xml',
      data: encoder.encode(buildContentTypesXml(sheets.length))
    },
    {
      name: '_rels/.rels',
      data: encoder.encode(buildRootRelsXml())
    },
    {
      name: 'xl/workbook.xml',
      data: encoder.encode(buildWorkbookXml(sheets))
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      data: encoder.encode(buildWorkbookRelsXml(sheets.length))
    },
    {
      name: 'xl/styles.xml',
      data: encoder.encode(buildStylesXml())
    },
    ...sheetEntries
  ];

  return files;
}

function buildContentTypesXml(sheetCount: number) {
  const overrides = Array.from({ length: sheetCount }, (_, index) =>
    `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
  ).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${overrides}
</Types>`;
}

function buildRootRelsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
}

function buildWorkbookXml(sheets: WorkbookSheet[]) {
  const sheetXml = sheets
    .map(
      (sheet, index) =>
        `<sheet name="${escapeXml(sheet.name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`
    )
    .join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheetXml}</sheets>
</workbook>`;
}

function buildWorkbookRelsXml(sheetCount: number) {
  const rels = Array.from({ length: sheetCount }, (_, index) =>
    `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`
  ).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${rels}
  <Relationship Id="rId${sheetCount + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;
}

function buildStylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="1">
    <font><sz val="11"/><name val="Calibri"/></font>
  </fonts>
  <fills count="1">
    <fill><patternFill patternType="none"/></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;
}

function buildWorksheetXml(rows: Array<Array<string | number>>) {
  const dataRows = rows
    .map((row, rowIndex) => {
      const cells = row
        .map((value, columnIndex) => buildCellXml(columnIndex, rowIndex, value))
        .join('');
      return `<row r="${rowIndex + 1}">${cells}</row>`;
    })
    .join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${dataRows}</sheetData>
</worksheet>`;
}

function buildCellXml(columnIndex: number, rowIndex: number, value: string | number) {
  const ref = `${toExcelColumnName(columnIndex)}${rowIndex + 1}`;
  if (typeof value === 'number') {
    return `<c r="${ref}"><v>${value}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value))}</t></is></c>`;
}

function toExcelColumnName(index: number) {
  let result = '';
  let current = index;
  while (current >= 0) {
    result = String.fromCharCode((current % 26) + 65) + result;
    current = Math.floor(current / 26) - 1;
  }
  return result;
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function zipStore(files: Array<{ name: string; data: Uint8Array }>) {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const crc = crc32(file.data);
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, 0, true);
    localView.setUint16(12, 0, true);
    localView.setUint32(14, crc, true);
    localView.setUint32(18, file.data.length, true);
    localView.setUint32(22, file.data.length, true);
    localView.setUint16(26, nameBytes.length, true);
    localView.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);
    localParts.push(localHeader, file.data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(centralHeader.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, 0, true);
    centralView.setUint16(14, 0, true);
    centralView.setUint32(16, crc, true);
    centralView.setUint32(20, file.data.length, true);
    centralView.setUint32(24, file.data.length, true);
    centralView.setUint16(28, nameBytes.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + file.data.length;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const centralOffset = offset;
  const endRecord = new Uint8Array(22);
  const endView = new DataView(endRecord.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, centralOffset, true);
  endView.setUint16(20, 0, true);

  const totalSize =
    localParts.reduce((sum, part) => sum + part.length, 0) +
    centralSize +
    endRecord.length;
  const output = new Uint8Array(totalSize);
  let pointer = 0;
  for (const part of [...localParts, ...centralParts, endRecord]) {
    output.set(part, pointer);
    pointer += part.length;
  }
  return output;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) {
      c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function formatSectionTitle(title: string, forcedIndex?: number) {
  const index = typeof forcedIndex === 'number' ? forcedIndex : PROSPECTIVE_PLAN_SKELETON_TITLES.indexOf(title as (typeof PROSPECTIVE_PLAN_SKELETON_TITLES)[number]);
  if (index < 0) return title;
  return `${CHINESE_SECTION_NUMBERS[index]}、${title}`;
}

function findLatestAssistantReply(turns: ConversationTurn[]) {
  const reversed = [...turns].reverse();
  return reversed.find((turn) => turn.role === 'assistant')?.content || '';
}

function findLatestUserDemand(turns: ConversationTurn[]) {
  const reversed = [...turns].reverse();
  return reversed.find((turn) => turn.role === 'user')?.content || '';
}

async function scrollToLatestOutput() {
  await nextTick();
  latestOutputRef.value?.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });
}

function containsAny(input: string, keywords: string[]) {
  return keywords.some((keyword) => input.includes(keyword));
}

function appendUnique(list: string[], value: string) {
  if (!list.includes(value)) {
    list.push(value);
  }
}

function createTaskId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `prospective-plan-${crypto.randomUUID()}`;
  }
  return `prospective-plan-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatNow() {
  return new Date().toLocaleString('zh-CN', {
    hour12: false
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function taskStatusLabel(status: TaskStatus | 'running') {
  if (status === 'queued') return '排队中';
  if (status === 'running') return '处理中';
  if (status === 'completed') return '已完成';
  if (status === 'failed') return '失败';
  return '处理中';
}

const stageLabelMap: Record<TaskStage, string> = {
  'question-ready': '研究问题规划',
  'design-ready': '设计分析',
  'ecrf-ready': '标准化 eCRF',
  'plan-ready': '研究方案初稿'
};

const PROSPECTIVE_PLAN_SKELETON_TITLES = [
  '研究背景和意义',
  '研究目的',
  '研究设计',
  '研究步骤',
  '病例选择',
  '研究方法及技术路线',
  '观察项目',
  '疗效评价',
  '安全性评价及不良事件的观察',
  '统计学处理',
  '研究的质量控制与质量保证',
  '临床研究的伦理学',
  '研究进度',
  '研究经费来源及支出预算明细',
  '参考文献'
] as const;

const CHINESE_SECTION_NUMBERS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五'] as const;

function defaultSkeletonSummary(title: string, task: ProspectivePlanTask | null) {
  if (!task?.designAnalysis) {
    return '当前尚未生成该章节内容，待确认研究问题并完成设计分析后自动填充。';
  }
  if (title === '研究目的') {
    return task.designAnalysis.researchObjectives.slice(0, 2).join('；');
  }
  if (title === '研究设计') {
    return task.designAnalysis.designRecommendation;
  }
  if (title === '观察项目') {
    return `建议重点围绕${task.designAnalysis.primaryEndpoints.slice(0, 2).join('、')}等指标配置观察项目。`;
  }
  if (title === '疗效评价') {
    return `建议以${task.designAnalysis.primaryEndpoints.slice(0, 2).join('、')}作为核心疗效评价主线。`;
  }
  if (title === '统计学处理') {
    return '建议后续按主要终点、次要终点和安全性终点分别配置统计分析方法。';
  }
  if (title === '安全性评价及不良事件的观察') {
    return `建议同步覆盖${task.designAnalysis.secondaryEndpoints.slice(0, 1).join('')}等安全性相关观察内容。`;
  }
  return '该章节将按前瞻性研究方案固定骨架生成，并在后续方案初稿中自动填充。';
}
</script>

<style scoped>
.prospective-plan-page {
  min-height: 100vh;
  padding: 18px;
  background: linear-gradient(180deg, #f5f6f8 0%, #eef2f6 100%);
}

.prospective-plan-shell {
  width: min(1500px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.panel.light {
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(28, 53, 82, 0.1);
  box-shadow: 0 10px 24px rgba(32, 45, 64, 0.06);
}

.prospective-plan-topbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px;
}

.prospective-plan-topbar-main {
  max-width: 920px;
}

.prospective-plan-topbar-actions {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.prospective-plan-eyebrow,
.prospective-plan-section-eyebrow {
  color: #5e7389;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.prospective-plan-topbar h1 {
  margin: 4px 0 0;
  font-size: 28px;
  line-height: 1.18;
  color: #1d2f43;
}

.prospective-plan-alert {
  border-radius: 16px;
}

.prospective-plan-workspace {
  display: grid;
  grid-template-columns: minmax(360px, 460px) minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.prospective-plan-sidebar,
.prospective-plan-results {
  padding: 16px;
}

.prospective-plan-sidebar {
  display: grid;
  gap: 12px;
}

.prospective-plan-intake-card,
.prospective-plan-selection-card,
.prospective-plan-round-card,
.prospective-plan-summary-card,
.prospective-plan-history-card {
  border-radius: 16px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(245, 248, 252, 0.92));
  padding: 14px;
}

.prospective-plan-step-label {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #3e5f7d;
  margin-bottom: 12px;
}

.prospective-plan-block {
  display: grid;
  gap: 10px;
}

.prospective-plan-block + .prospective-plan-block {
  margin-top: 12px;
}

.prospective-plan-block-title,
.prospective-plan-round-title,
.prospective-plan-section-title,
.prospective-plan-subsection-title {
  font-size: 14px;
  font-weight: 700;
  color: #17324d;
}

.prospective-plan-selected-question-box {
  border-radius: 14px;
  border: 1px solid rgba(37, 99, 235, 0.16);
  background: linear-gradient(180deg, rgba(241, 247, 255, 0.98), rgba(255, 255, 255, 0.96));
  padding: 12px 14px;
  color: #274864;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.7;
}

.prospective-plan-selected-question-tag {
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 0 12px;
  border-radius: 999px;
  margin-bottom: 8px;
  background: rgba(225, 236, 246, 0.92);
  color: #274864;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.01em;
}

.prospective-plan-run-button {
  width: 100%;
  min-height: 40px;
}

.prospective-plan-task-note {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  line-height: 1.7;
  color: #5d7084;
}

.prospective-plan-task-status {
  display: inline-flex;
  align-items: center;
  padding: 0 10px;
  min-height: 24px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.prospective-plan-task-status.is-queued {
  background: rgba(255, 237, 213, 0.92);
  color: #9a3412;
}

.prospective-plan-task-status.is-running {
  background: rgba(219, 234, 254, 0.92);
  color: #1d4ed8;
}

.prospective-plan-task-status.is-completed {
  background: rgba(220, 252, 231, 0.92);
  color: #15803d;
}

.prospective-plan-task-status.is-failed {
  background: rgba(254, 226, 226, 0.92);
  color: #b91c1c;
}

.prospective-plan-question-list {
  display: grid;
  gap: 10px;
}

.prospective-plan-question-card {
  display: grid;
  gap: 8px;
  border-radius: 14px;
  border: 1px solid rgba(28, 53, 82, 0.1);
  background: rgba(249, 251, 253, 0.94);
  padding: 12px;
  cursor: pointer;
}

.prospective-plan-question-card.active {
  border-color: rgba(37, 99, 235, 0.36);
  box-shadow: inset 0 0 0 1px rgba(96, 165, 250, 0.18);
  background: linear-gradient(180deg, rgba(241, 247, 255, 0.98), rgba(255, 255, 255, 0.96));
}

.prospective-plan-question-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.prospective-plan-question-index {
  font-weight: 700;
  color: #1f4463;
}

.prospective-plan-question-card h3,
.prospective-plan-report-card h3,
.prospective-plan-outline-item h3,
.prospective-plan-preview-section h3 {
  margin: 0;
  font-size: 16px;
  line-height: 1.55;
  color: #17324d;
}

.prospective-plan-question-meta {
  display: grid;
  gap: 8px;
  margin: 0;
}

.prospective-plan-question-meta div {
  display: grid;
  gap: 3px;
}

.prospective-plan-question-meta dt {
  font-size: 12px;
  font-weight: 700;
  color: #4b6074;
}

.prospective-plan-question-meta dd,
.prospective-plan-report-card p,
.prospective-plan-outline-item p,
.prospective-plan-analysis-card p,
.prospective-plan-ecrf-card p,
.prospective-plan-preview-cover p,
.prospective-plan-preview-section p {
  margin: 0;
  font-size: 13px;
  line-height: 1.8;
  color: #617486;
}

.prospective-plan-round-card {
  display: grid;
  gap: 10px;
}

.prospective-plan-round-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.prospective-plan-summary-kicker {
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #6c8094;
  margin-bottom: 8px;
}

.prospective-plan-summary-copy {
  font-size: 14px;
  line-height: 1.8;
  color: #304556;
}

.prospective-plan-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.prospective-plan-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 12px;
  border-radius: 999px;
  background: rgba(225, 236, 246, 0.9);
  color: #274864;
  font-size: 12px;
  font-weight: 700;
}

.prospective-plan-chip.soft {
  background: rgba(241, 245, 249, 0.92);
  color: #4a6074;
}

.prospective-plan-results {
  min-height: 760px;
}

.prospective-plan-results-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
}

.prospective-plan-results-head h2 {
  margin: 4px 0 0;
  font-size: 24px;
  line-height: 1.2;
  color: #17324d;
}

.prospective-plan-results-actions {
  display: flex;
  gap: 10px;
}

.prospective-plan-pending-card {
  border-radius: 16px;
  border: 1px dashed rgba(28, 53, 82, 0.18);
  background: rgba(246, 249, 252, 0.9);
  padding: 18px;
}

.prospective-plan-pending-card h3 {
  margin: 6px 0 8px;
  color: #17324d;
  font-size: 20px;
}

.prospective-plan-pending-card p {
  margin: 0;
  color: #667988;
  font-size: 14px;
  line-height: 1.8;
}

.prospective-plan-results-tabs :deep(.el-tabs__header) {
  margin-bottom: 14px;
}

.prospective-plan-results-tabs :deep(.el-tabs__item) {
  height: 42px;
  font-weight: 700;
  color: #617a82;
}

.prospective-plan-results-tabs :deep(.el-tabs__item:hover) {
  color: #33566d;
}

.prospective-plan-results-tabs :deep(.el-tabs__item.is-active) {
  color: #183745;
}

.prospective-plan-results-tabs :deep(.el-tabs__active-bar) {
  background-color: #2f6f8f;
}

.prospective-plan-report-section {
  display: grid;
  gap: 12px;
}

.prospective-plan-report-section + .prospective-plan-report-section {
  margin-top: 18px;
}

.prospective-plan-report-grid,
.prospective-plan-analysis-grid,
.prospective-plan-ecrf-list,
.prospective-plan-plan-outline {
  display: grid;
  gap: 12px;
}

.prospective-plan-question-selector-panel {
  display: grid;
  gap: 12px;
  margin-bottom: 16px;
}

.prospective-plan-latest-output-panel {
  display: grid;
  gap: 12px;
  margin-bottom: 16px;
}

.prospective-plan-latest-output-grid {
  display: grid;
  gap: 12px;
}

.prospective-plan-latest-output-card {
  border-radius: 16px;
  border: 1px solid rgba(37, 99, 235, 0.14);
  background: linear-gradient(180deg, rgba(241, 247, 255, 0.98), rgba(255, 255, 255, 0.97));
  padding: 14px;
}

.prospective-plan-latest-output-card h3 {
  margin: 8px 0 10px;
  font-size: 16px;
  line-height: 1.55;
  color: #17324d;
}

.prospective-plan-latest-output-card p {
  margin: 0;
  font-size: 13px;
  line-height: 1.85;
  color: #5f7285;
}

.prospective-plan-latest-output-card p + p {
  margin-top: 8px;
}

.prospective-plan-latest-detail-list {
  display: grid;
  gap: 8px;
}

.prospective-plan-question-selector-note {
  margin: 0;
  color: #667988;
  font-size: 13px;
  line-height: 1.8;
}

.prospective-plan-report-card,
.prospective-plan-analysis-card,
.prospective-plan-ecrf-card,
.prospective-plan-outline-item {
  border-radius: 16px;
  border: 1px solid rgba(28, 53, 82, 0.09);
  background: rgba(255, 255, 255, 0.96);
  padding: 14px;
}

.prospective-plan-selectable-card {
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;
}

.prospective-plan-selectable-card:hover {
  transform: translateY(-1px);
  border-color: rgba(37, 99, 235, 0.2);
  box-shadow: 0 12px 24px rgba(37, 99, 235, 0.08);
}

.prospective-plan-report-card.selected {
  border-color: rgba(37, 99, 235, 0.3);
  background: linear-gradient(180deg, rgba(242, 248, 255, 0.98), rgba(255, 255, 255, 0.98));
}

.prospective-plan-hidden-radio {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.prospective-plan-report-card-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
  margin-bottom: 8px;
}

.prospective-plan-order-badge,
.prospective-plan-selected-badge,
.prospective-plan-analysis-label,
.prospective-plan-conversation-role,
.prospective-plan-outline-status {
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.01em;
}

.prospective-plan-order-badge,
.prospective-plan-analysis-label {
  background: rgba(225, 236, 246, 0.92);
  color: #274864;
}

.prospective-plan-selected-badge {
  background: rgba(220, 252, 231, 0.9);
  color: #15803d;
}

.prospective-plan-outline-status.is-ready {
  background: rgba(220, 252, 231, 0.9);
  color: #15803d;
}

.prospective-plan-outline-status.is-pending {
  background: rgba(241, 245, 249, 0.95);
  color: #64748b;
}

.prospective-plan-analysis-card ul {
  margin: 0;
  padding-left: 18px;
  color: #617486;
  display: grid;
  gap: 6px;
  line-height: 1.8;
}

.prospective-plan-conversation-block {
  display: grid;
  gap: 10px;
}

.prospective-plan-conversation-item {
  border-radius: 14px;
  padding: 12px;
  border: 1px solid rgba(28, 53, 82, 0.08);
}

.prospective-plan-conversation-item.is-assistant {
  background: rgba(241, 247, 255, 0.86);
}

.prospective-plan-conversation-item.is-user {
  background: rgba(249, 251, 253, 0.9);
}

.prospective-plan-conversation-item p {
  margin: 8px 0 0;
  color: #617486;
  line-height: 1.8;
}

.prospective-plan-preview-panel {
  display: grid;
  gap: 18px;
}

.prospective-plan-preview-cover,
.prospective-plan-preview-section {
  border-radius: 16px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(255, 255, 255, 0.96);
  padding: 18px;
}

.prospective-plan-preview-cover-kicker {
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #70859a;
  margin-bottom: 8px;
}

.prospective-plan-preview-cover-type {
  font-size: 13px;
  font-weight: 700;
  color: #4d6479;
  margin-bottom: 6px;
}

.prospective-plan-preview-cover h3 {
  margin: 0 0 10px;
  font-size: 22px;
  line-height: 1.4;
  color: #17324d;
}

.prospective-plan-preview-cover-subtitle {
  font-size: 13px;
  color: #6b8095;
  margin-bottom: 12px;
}

.prospective-plan-preview-meta-grid {
  display: grid;
  gap: 8px;
  margin-bottom: 14px;
}

.prospective-plan-preview-meta-item {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
  font-size: 13px;
  line-height: 1.75;
  color: #5f7285;
}

.prospective-plan-preview-meta-item strong {
  color: #304556;
}

.prospective-plan-page :deep(.el-form-item__label) {
  color: #45637f;
  font-weight: 700;
}

.prospective-plan-page :deep(.el-input__wrapper),
.prospective-plan-page :deep(.el-select__wrapper),
.prospective-plan-page :deep(.el-textarea__inner) {
  background: #ffffff;
  color: #243246;
  border-radius: 12px;
  box-shadow: 0 0 0 1px rgba(28, 53, 82, 0.1) inset;
}

.prospective-plan-page :deep(.el-input__inner),
.prospective-plan-page :deep(.el-select__selected-item),
.prospective-plan-page :deep(.el-textarea__inner) {
  color: #243246;
}

.prospective-plan-page :deep(.el-input__inner::placeholder),
.prospective-plan-page :deep(.el-textarea__inner::placeholder),
.prospective-plan-page :deep(.el-select__placeholder) {
  color: #8a97a6;
}

.prospective-plan-page :deep(.el-input__wrapper.is-focus),
.prospective-plan-page :deep(.el-select__wrapper.is-focused),
.prospective-plan-page :deep(.el-textarea__inner:focus) {
  box-shadow:
    0 0 0 1px rgba(74, 119, 181, 0.32) inset,
    0 0 0 3px rgba(74, 119, 181, 0.08);
}

.prospective-plan-page :deep(.el-button:not(.el-button--primary):not(.el-button--text):not(.is-text)) {
  background: linear-gradient(180deg, #ffffff 0%, #f5f8fc 100%);
  border-color: rgba(138, 162, 191, 0.48);
  color: #36526e;
  box-shadow: 0 8px 18px rgba(35, 63, 96, 0.08);
}

.prospective-plan-page :deep(.el-button:not(.el-button--primary):not(.el-button--text):not(.is-text):hover) {
  background: linear-gradient(180deg, #fafdff 0%, #eef4fb 100%);
  border-color: rgba(92, 132, 180, 0.52);
  color: #274663;
}

.prospective-plan-page :deep(.el-button--primary) {
  border-color: rgba(190, 88, 102, 0.92);
  background: linear-gradient(180deg, #d76874 0%, #ca5966 100%);
  box-shadow: 0 10px 20px rgba(184, 83, 98, 0.16);
  color: #ffffff;
}

.prospective-plan-page :deep(.el-button--primary:hover) {
  border-color: rgba(171, 71, 86, 0.96);
  background: linear-gradient(180deg, #cf5d69 0%, #bf4d5a 100%);
}

.prospective-plan-page :deep(.el-tabs__nav-wrap::after) {
  background-color: rgba(28, 53, 82, 0.12);
}

@media (max-width: 1180px) {
  .prospective-plan-workspace {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 960px) {
  .prospective-plan-topbar {
    flex-direction: column;
  }

  .prospective-plan-topbar-actions,
  .prospective-plan-results-actions {
    width: 100%;
    justify-content: flex-start;
    flex-wrap: wrap;
  }

  .prospective-plan-round-actions {
    grid-template-columns: 1fr;
  }
}
</style>
