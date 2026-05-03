<template>
  <div class="clinical-value-page">
    <div class="clinical-value-shell">
      <header class="clinical-value-topbar panel light">
        <div class="clinical-value-topbar-main">
          <div class="clinical-value-eyebrow">智能体工作台 / 临床价值发现智能体</div>
          <h1>临床价值发现智能体</h1>
        </div>

        <div class="clinical-value-topbar-actions">
          <el-button plain @click="router.push('/webchat/research-agents')">
            <el-icon><ArrowLeft /></el-icon>
            返回导航首页
          </el-button>
          <el-button @click="resetAll">
            <el-icon><RefreshRight /></el-icon>
            重置
          </el-button>
        </div>
      </header>

      <ResearchAgentNavStrip active-key="clinical-value" />

      <el-alert
        v-if="analysisError"
        class="clinical-value-alert"
        type="warning"
        :closable="false"
        show-icon
        :title="analysisError"
      />

      <section class="clinical-value-workspace">
        <aside class="panel light clinical-value-sidebar">
          <div class="clinical-value-sidebar-head">
            <div>
              <div class="clinical-value-section-eyebrow">背景研究方向</div>
              <h2>分析口径设定</h2>
            </div>
            <el-button text @click="showFilters = !showFilters">
              {{ showFilters ? '收起表单' : '展开表单' }}
            </el-button>
          </div>

          <el-collapse-transition>
            <div v-show="showFilters" class="clinical-value-form-wrap">
              <el-form label-position="top" class="clinical-value-form">
                <div class="clinical-value-form-grid">
                  <el-form-item label="研究疾病">
                    <el-input v-model="form.researchDisease" />
                  </el-form-item>
                  <el-form-item label="类型">
                    <el-input v-model="form.therapyType" />
                  </el-form-item>
                  <el-form-item label="辨证分型">
                    <el-input v-model="form.syndromePattern" />
                  </el-form-item>
                  <el-form-item label="中医疾病">
                    <el-input v-model="form.tcmDisease" />
                  </el-form-item>
                  <el-form-item label="西医疾病">
                    <el-input v-model="form.westernDisease" />
                  </el-form-item>
                  <el-form-item label="研究人群">
                    <el-input v-model="form.population" />
                  </el-form-item>
                  <el-form-item label="研究类型">
                    <el-input v-model="form.researchType" />
                  </el-form-item>
                  <el-form-item label="输出用途">
                    <el-input v-model="form.outputPurpose" />
                  </el-form-item>
                </div>
              </el-form>
            </div>
          </el-collapse-transition>

          <section class="clinical-value-upload-card">
            <div class="clinical-value-step-label">第一步：上传文献与数据，可以多选</div>

            <div class="clinical-value-upload-grid">
              <section class="clinical-value-upload-panel">
                <div class="clinical-value-upload-panel-head">
                  <h3>文献资料</h3>
                  <p>支持 PDF、DOCX、TXT、MD 等文件，单个文件不超过 50 MB。</p>
                </div>

                <div class="clinical-value-upload-actions">
                  <el-button
                    class="clinical-value-upload-action-button"
                    type="primary"
                    plain
                    @click="literatureInputRef?.click()"
                  >
                    <el-icon><UploadFilled /></el-icon>
                    上传文献
                  </el-button>
                  <el-button
                    class="clinical-value-upload-clear-button"
                    :disabled="!literatureUploads.length"
                    @click="clearLiteratureUploads"
                  >
                    清空文献
                  </el-button>
                </div>

                <input
                  ref="literatureInputRef"
                  type="file"
                  multiple
                  class="clinical-value-hidden-input"
                  @change="onLiteratureFileChange"
                />

                <div v-if="literatureUploads.length" class="clinical-value-upload-list">
                  <div v-for="item in literatureUploads" :key="item.id" class="clinical-value-upload-item">
                    <div class="clinical-value-upload-main">
                      <strong>{{ item.name }}</strong>
                      <span>{{ item.sizeLabel }}</span>
                    </div>
                    <button type="button" class="clinical-value-upload-remove" @click="removeLiteratureUpload(item.id)">
                      <el-icon><Delete /></el-icon>
                    </button>
                  </div>
                </div>
                <div v-else class="clinical-value-upload-empty-state">暂未上传文献。</div>
              </section>

              <section class="clinical-value-upload-panel">
                <div class="clinical-value-upload-panel-head">
                  <h3>数据文件</h3>
                  <p>支持 CSV、XLSX、TXT、JSON 等文件，单个文件不超过 50 MB。</p>
                </div>

                <div class="clinical-value-upload-actions">
                  <el-button
                    class="clinical-value-upload-action-button"
                    type="primary"
                    plain
                    @click="dataInputRef?.click()"
                  >
                    <el-icon><UploadFilled /></el-icon>
                    上传数据
                  </el-button>
                  <el-button
                    class="clinical-value-upload-clear-button"
                    :disabled="!dataUploads.length"
                    @click="clearDataUploads"
                  >
                    清空数据
                  </el-button>
                </div>

                <input
                  ref="dataInputRef"
                  type="file"
                  multiple
                  class="clinical-value-hidden-input"
                  @change="onDataFileChange"
                />

                <div v-if="dataUploads.length" class="clinical-value-upload-list">
                  <div v-for="item in dataUploads" :key="item.id" class="clinical-value-upload-item">
                    <div class="clinical-value-upload-main">
                      <strong>{{ item.name }}</strong>
                      <span>{{ item.sizeLabel }}</span>
                    </div>
                    <button type="button" class="clinical-value-upload-remove" @click="removeDataUpload(item.id)">
                      <el-icon><Delete /></el-icon>
                    </button>
                  </div>
                </div>
                <div v-else class="clinical-value-upload-empty-state">暂未上传数据。</div>
              </section>
            </div>
          </section>

          <section class="clinical-value-run-card">
            <div class="clinical-value-step-label">第二步：开始潜在的临床价值发现分析</div>
            <el-button
              type="primary"
              class="clinical-value-run-button"
              :loading="analysisLoading"
              :disabled="!literatureUploads.length || !dataUploads.length"
              @click="runAnalysis"
            >
              开始分析
            </el-button>
            <div v-if="taskMessage" class="clinical-value-task-note">{{ taskMessage }}</div>
          </section>

          <section class="clinical-value-history-card">
            <ResearchTaskHistoryList
              :items="historyTaskItems"
              :active-id="selectedHistoryTaskId"
              :loading="historyLoading"
              empty-text="暂无历史分析任务。"
              @open="openHistoryTask($event.taskId)"
              @delete-task="removeHistoryTask($event.taskId)"
            />
          </section>

          <section class="clinical-value-summary-card">
            <div class="clinical-value-summary-kicker">任务摘要</div>
            <div class="clinical-value-summary-copy">{{ displayedDirectionSummary }}</div>
            <div class="clinical-value-tag-row">
              <span v-for="chip in directionChips" :key="chip" class="clinical-value-tag">{{ chip }}</span>
            </div>
          </section>

          <div class="clinical-value-sidebar-utility">
            <span>文献 {{ literatureUploads.length }} 份</span>
            <span>数据 {{ dataUploads.length }} 份</span>
            <span v-if="analysisResult?.generatedAt">最近生成：{{ analysisResult.generatedAt }}</span>
          </div>

          <div class="clinical-value-status-list">
            <article v-for="status in displayedSourceStatuses" :key="status.id" class="clinical-value-status-item">
              <div class="clinical-value-status-top">
                <strong>{{ status.label }}</strong>
                <span class="clinical-value-status-chip" :class="`is-${status.status}`">
                  {{ sourceStatusLabel(status.status) }}
                </span>
              </div>
              <p>{{ status.detail }}</p>
            </article>
          </div>
        </aside>

        <section class="panel light clinical-value-results-panel">
          <div class="clinical-value-results-head">
            <div>
              <div class="clinical-value-section-eyebrow">输出成果</div>
              <h2>临床价值发现分析报告</h2>
            </div>
            <div class="clinical-value-results-actions">
              <el-button :loading="exportLoading" :disabled="!hasResult" @click="exportWordDocx">
                <el-icon><Download /></el-icon>
                下载 Word
              </el-button>
            </div>
          </div>

          <section v-if="showPendingState" class="clinical-value-results-empty">
            <h3>任务执行中</h3>
            <p>{{ taskMessage || '系统正在调用模型，并按参考稿骨架生成结构化分析与正文预览。' }}</p>
          </section>

          <el-tabs v-model="activeView" class="clinical-value-tabs">
            <el-tab-pane label="结构化分析" name="report">
              <section class="clinical-value-report-section">
                <div class="clinical-value-section-title">临床问题定义</div>
                <div class="clinical-value-grid-two">
                  <article class="clinical-value-box">
                    <div class="clinical-value-sub-eyebrow">标准化临床问题</div>
                    <p>{{ report.clinicalProblemDefinition }}</p>
                  </article>
                  <article class="clinical-value-box">
                    <div class="clinical-value-sub-eyebrow">可研究化拆分</div>
                    <div class="clinical-value-text-list">
                      <p v-for="paragraph in getWordSectionParagraphs('2.2 可研究化拆分')" :key="paragraph">{{ paragraph }}</p>
                    </div>
                  </article>
                </div>
              </section>

              <section class="clinical-value-report-section">
                <div class="clinical-value-section-title">临床痛点挖掘</div>
                <div class="clinical-value-grid-two">
                  <article class="clinical-value-box">
                    <div class="clinical-value-sub-eyebrow">高价值痛点</div>
                    <div class="clinical-value-pain-list">
                      <div v-for="item in report.painPoints" :key="item.title" class="clinical-value-pain-item">
                        <div class="clinical-value-pain-top">
                          <strong>{{ item.title }}</strong>
                          <span class="clinical-value-priority">{{ item.priority }}</span>
                        </div>
                        <p>{{ item.rationale }}</p>
                        <small>{{ item.evidenceHint }}</small>
                      </div>
                    </div>
                  </article>

                  <article class="clinical-value-box">
                    <div class="clinical-value-sub-eyebrow">核心临床需求</div>
                    <div class="clinical-value-text-list">
                      <p v-for="paragraph in getWordSectionParagraphs('3.2 核心临床需求')" :key="paragraph">{{ paragraph }}</p>
                    </div>
                  </article>
                </div>
              </section>

              <section class="clinical-value-report-section">
                <div class="clinical-value-section-title">文献结构化证据表</div>
                <section class="clinical-value-table-card">
                  <el-table :data="report.evidenceTable" stripe>
                    <el-table-column prop="sourceFileName" label="文献文件" min-width="180" />
                    <el-table-column prop="studyDesign" label="研究设计" min-width="150" />
                    <el-table-column prop="researchQuestion" label="研究问题" min-width="260" />
                    <el-table-column prop="outcomes" label="结局指标" min-width="220" />
                    <el-table-column prop="mainConclusion" label="主要结论" min-width="280" />
                    <el-table-column prop="evidenceLevel" label="证据等级" min-width="110" />
                    <el-table-column prop="limitations" label="局限性" min-width="260" />
                  </el-table>
                </section>
              </section>

              <section class="clinical-value-report-section">
                <div class="clinical-value-section-title">从文献抽取的关键证据单元</div>
                <div class="clinical-value-grid-three">
                  <article class="clinical-value-box">
                    <div class="clinical-value-sub-eyebrow">与疾病负担直接相关</div>
                    <div class="clinical-value-text-list">
                      <p v-for="paragraph in getWordSectionParagraphs('5.1 与疾病负担直接相关')" :key="paragraph">{{ paragraph }}</p>
                    </div>
                  </article>
                  <article class="clinical-value-box">
                    <div class="clinical-value-sub-eyebrow">与证候分层直接相关</div>
                    <div class="clinical-value-text-list">
                      <p v-for="paragraph in getWordSectionParagraphs('5.2 与证候分层直接相关')" :key="paragraph">{{ paragraph }}</p>
                    </div>
                  </article>
                  <article class="clinical-value-box">
                    <div class="clinical-value-sub-eyebrow">推导出的可验证假设</div>
                    <div class="clinical-value-text-list">
                      <p v-for="paragraph in getWordSectionParagraphs('5.3 推导出的可验证假设')" :key="paragraph">{{ paragraph }}</p>
                    </div>
                  </article>
                </div>
              </section>

              <section class="clinical-value-report-section">
                <div class="clinical-value-section-title">研究问题所需字段清单</div>
                <section class="clinical-value-table-card">
                  <el-table :data="report.requiredFields" stripe>
                    <el-table-column prop="category" label="类别" min-width="120" />
                    <el-table-column prop="fieldName" label="字段" min-width="160" />
                    <el-table-column prop="definition" label="定义" min-width="360" />
                    <el-table-column prop="priority" label="优先级" min-width="100" />
                  </el-table>
                </section>
              </section>

              <section class="clinical-value-report-section">
                <div class="clinical-value-section-title">文献字段与专病库字段对表结果</div>
                <section class="clinical-value-feasibility-card">
                  <div class="clinical-value-feasibility-top">
                    <div>
                      <div class="clinical-value-sub-eyebrow">符合条件的数据量评估</div>
                      <h3>{{ report.feasibilitySummary.level }}</h3>
                    </div>
                    <div class="clinical-value-feasibility-metrics">
                      <span>匹配字段 {{ report.feasibilitySummary.matchedFieldCount }}/{{ report.feasibilitySummary.totalFieldCount }}</span>
                      <span>预估样本量 {{ report.feasibilitySummary.estimatedSampleSize }}</span>
                    </div>
                  </div>
                  <p>{{ report.feasibilitySummary.rationale }}</p>
                </section>

                <section class="clinical-value-table-card clinical-value-report-gap">
                  <el-table :data="report.fieldMappings" stripe>
                    <el-table-column prop="researchField" label="研究字段" min-width="150" />
                    <el-table-column prop="dataField" label="专病库字段" min-width="180" />
                    <el-table-column prop="existence" label="存在" min-width="80" />
                    <el-table-column prop="missingRate" label="缺失率" min-width="100" />
                    <el-table-column prop="availableSampleSize" label="可用样本量" min-width="120" />
                    <el-table-column prop="conclusion" label="结论" min-width="120" />
                    <el-table-column prop="remark" label="备注" min-width="240" />
                  </el-table>
                </section>
              </section>

              <section class="clinical-value-report-section">
                <div class="clinical-value-section-title">专病库可支持的研究问题</div>
                <article class="clinical-value-box">
                  <div class="clinical-value-question-list">
                    <div v-for="item in report.supportedQuestions" :key="item.title" class="clinical-value-question-item">
                      <div class="clinical-value-question-top">
                        <strong>{{ item.title }}</strong>
                        <span class="clinical-value-priority">{{ item.priority }}</span>
                      </div>
                      <p>{{ item.clinicalValue }}</p>
                      <small>文献支持：{{ item.literatureSupport }}</small>
                      <small>所需字段：{{ item.requiredFields.join('、') }}</small>
                      <small>专病库匹配：{{ item.dataMatch }}；预估样本量：{{ item.estimatedSampleSize }}</small>
                      <small>推荐设计：{{ item.suggestedDesign }}</small>
                      <small>主要风险：{{ item.mainRisks }}</small>
                    </div>
                  </div>
                </article>
              </section>

              <section class="clinical-value-report-section">
                <div class="clinical-value-section-title">优先推荐研究方向及理由</div>
                <div class="clinical-value-grid-two">
                  <article class="clinical-value-box">
                    <div class="clinical-value-sub-eyebrow">推荐摘要</div>
                    <div class="clinical-value-recommend-card">
                      <h3>{{ report.recommendationSummary.title }}</h3>
                      <p>{{ report.recommendationSummary.rationale }}</p>
                      <div class="clinical-value-recommend-line">
                        <strong>推荐设计：</strong>{{ report.recommendationSummary.suggestedDesign }}
                      </div>
                      <div class="clinical-value-recommend-line">
                        <strong>预期交付：</strong>{{ report.recommendationSummary.expectedDeliverable }}
                      </div>
                    </div>
                  </article>
                  <article class="clinical-value-box">
                    <div class="clinical-value-sub-eyebrow">优先级展开</div>
                    <div class="clinical-value-text-list">
                      <template v-for="section in priorityRecommendationSections" :key="section.title">
                        <h4 class="clinical-value-mini-title">{{ formatPriorityRecommendationTitle(section.title) }}</h4>
                        <p v-for="paragraph in section.paragraphs" :key="`${section.title}-${paragraph}`">{{ paragraph }}</p>
                      </template>
                    </div>
                  </article>
                </div>
              </section>

              <section class="clinical-value-report-section">
                <div class="clinical-value-section-title">风险与限制</div>
                <article class="clinical-value-box">
                  <ul class="clinical-value-risk-list">
                    <li v-for="item in report.risksAndLimitations" :key="item">{{ item }}</li>
                  </ul>
                </article>
              </section>

              <section class="clinical-value-report-section">
                <div class="clinical-value-section-title">结论</div>
                <article class="clinical-value-conclusion-card">
                  <div class="clinical-value-text-list">
                    <p v-for="paragraph in getWordSectionParagraphs('11. 结论')" :key="paragraph">{{ paragraph }}</p>
                  </div>
                </article>
              </section>
            </el-tab-pane>

            <el-tab-pane label="正文预览" name="word">
              <div class="clinical-value-word-cover">
                <div class="clinical-value-word-cover-title">临床价值发现分析报告</div>
                <div class="clinical-value-word-cover-line">{{ wordCoverDirection }}</div>
                <div class="clinical-value-word-cover-line">{{ wordCoverStatus }}</div>
              </div>
              <div class="clinical-value-word-panel">
                <article
                  v-for="section in displayedWordSections"
                  :key="section.title"
                  class="clinical-value-word-section"
                >
                  <h3>{{ section.title }}</h3>
                  <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
                </article>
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
import { ArrowLeft, Delete, Download, RefreshRight, UploadFilled } from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';
import ResearchAgentNavStrip from '../components/ResearchAgentNavStrip.vue';
import ResearchTaskHistoryList from '../components/ResearchTaskHistoryList.vue';
import {
  buildResearchUploadLimitMessage,
  formatResearchUploadFileSize,
  splitResearchUploadFilesBySize
} from '../utils/researchUpload';
import {
  deleteClinicalValueAnalysisTask,
  exportClinicalValueAnalysisDocx,
  fetchClinicalValueAnalysisTask,
  fetchClinicalValueAnalysisTasks,
  submitClinicalValueAnalysisTask,
  type ClinicalPainPointItem,
  type ClinicalValueAnalysisFormPayload,
  type ClinicalValueAnalysisResponse,
  type ClinicalValueAnalysisTaskHistoryItem,
  type ClinicalValueDimensionScoreItem,
  type ClinicalValueSourceStatusItem,
  type FieldMappingItem,
  type RequiredFieldItem,
  type StructuredEvidenceItem,
  type SupportedQuestionItem,
  type WordSectionItem
} from '../services/clinicalValueAnalysisApi';

interface UploadItem {
  id: string;
  file: File;
  name: string;
  sizeLabel: string;
}

const router = useRouter();

const form = reactive<ClinicalValueAnalysisFormPayload>({
  researchDisease: '特异性皮炎',
  therapyType: '中医',
  syndromePattern: '脾虚湿蕴型',
  tcmDisease: '湿疹',
  westernDisease: '特异性皮炎',
  population: '成年人',
  researchType: '方剂组合规律',
  outputPurpose: '科研储备'
});

const activeView = ref<'report' | 'word'>('report');
const showFilters = ref(true);
const literatureUploads = ref<UploadItem[]>([]);
const dataUploads = ref<UploadItem[]>([]);
const literatureInputRef = ref<HTMLInputElement | null>(null);
const dataInputRef = ref<HTMLInputElement | null>(null);
const analysisLoading = ref(false);
const exportLoading = ref(false);
const historyLoading = ref(false);
const deletingTaskId = ref('');
const analysisError = ref('');
const taskMessage = ref('');
const analysisResult = ref<ClinicalValueAnalysisResponse | null>(null);
const historyTasks = ref<ClinicalValueAnalysisTaskHistoryItem[]>([]);
const selectedHistoryTaskId = ref('');
const currentTaskId = ref('');
const historyTaskItems = computed(() =>
  historyTasks.value.map((task) => ({
    ...task,
    meta: `文献 ${task.literatureCount ?? 0} 篇 / 数据文件 ${task.dataFileCount ?? 0} 个`,
    deleteDisabled:
      deletingTaskId.value === task.taskId || task.status === 'queued' || task.status === 'running'
  }))
);

let pollTimer: number | null = null;

const report = computed<ClinicalValueAnalysisResponse>(() =>
  sanitizeClinicalValueResult(analysisResult.value ?? createEmptyAnalysisResult())
);
const hasResult = computed(() => Boolean(analysisResult.value));
const showPendingState = computed(() =>
  Boolean(!hasResult.value && (analysisLoading.value || currentTaskId.value))
);
const displayedSourceStatuses = computed<ClinicalValueSourceStatusItem[]>(() => analysisResult.value?.sourceStatuses ?? []);
const directionChips = computed(() => [
  form.researchDisease,
  form.therapyType,
  form.syndromePattern,
  form.population,
  form.researchType
]);
const currentDirectionSummary = computed(
  () =>
    `本轮围绕“${form.population}${form.westernDisease} / ${form.tcmDisease} · ${form.syndromePattern}”开展临床价值发现分析，输出用途为“${form.outputPurpose}”。`
);
const displayedDirectionSummary = computed(
  () => analysisResult.value?.directionSummary || currentDirectionSummary.value
);
const displayedWordSections = computed<WordSectionItem[]>(() => report.value.wordPreviewSections);
const priorityRecommendationSections = computed(() =>
  displayedWordSections.value.filter((section) =>
    ['9.1 第一优先', '9.2 第二优先', '9.3 第三优先'].includes(section.title)
  )
);

function formatPriorityRecommendationTitle(title: string) {
  return title.replace(/^\d+\.\d+\s*/, '').trim();
}

const wordCoverDirection = computed(
  () =>
    `研究方向：${form.population} / ${form.westernDisease} / ${form.syndromePattern} / ${form.researchType}`
);
const wordCoverStatus = computed(
  () => `报告状态：${hasResult.value ? '分析完成，正文已填充' : '已生成参考稿式骨架，待分析后填充'}`
);

onMounted(() => {
  loadHistoryTasks();
});

onBeforeUnmount(() => {
  stopPolling();
});

async function loadHistoryTasks() {
  historyLoading.value = true;
  try {
    historyTasks.value = await fetchClinicalValueAnalysisTasks();
  } catch (error) {
    console.error(error);
  } finally {
    historyLoading.value = false;
  }
}

function resetAll() {
  form.researchDisease = '特异性皮炎';
  form.therapyType = '中医';
  form.syndromePattern = '脾虚湿蕴型';
  form.tcmDisease = '湿疹';
  form.westernDisease = '特异性皮炎';
  form.population = '成年人';
  form.researchType = '方剂组合规律';
  form.outputPurpose = '科研储备';
  literatureUploads.value = [];
  dataUploads.value = [];
  analysisResult.value = null;
  analysisError.value = '';
  taskMessage.value = '';
  selectedHistoryTaskId.value = '';
  currentTaskId.value = '';
  activeView.value = 'report';
  stopPolling();
}

function onLiteratureFileChange(event: Event) {
  appendUploadItems(event, literatureUploads.value);
}

function onDataFileChange(event: Event) {
  appendUploadItems(event, dataUploads.value);
}

function appendUploadItems(event: Event, targetList: UploadItem[]) {
  const input = event.target as HTMLInputElement | null;
  const files = Array.from(input?.files ?? []);
  if (!files.length) {
    return;
  }
  const sourceLabel = targetList === literatureUploads.value ? '文献' : '数据文件';
  const { validFiles, oversizedFiles } = splitResearchUploadFilesBySize(files);
  if (oversizedFiles.length) {
    ElMessage.error(buildResearchUploadLimitMessage(sourceLabel, oversizedFiles));
  }
  if (!validFiles.length) {
    if (input) {
      input.value = '';
    }
    return;
  }
  const existing = new Set(targetList.map((item) => `${item.name}-${item.file.size}`));
  validFiles.forEach((file) => {
    const key = `${file.name}-${file.size}`;
    if (existing.has(key)) {
      return;
    }
    targetList.push({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      file,
      name: file.name,
      sizeLabel: formatResearchUploadFileSize(file.size)
    });
  });
  if (input) {
    input.value = '';
  }
}

function removeLiteratureUpload(id: string) {
  literatureUploads.value = literatureUploads.value.filter((item) => item.id !== id);
}

function removeDataUpload(id: string) {
  dataUploads.value = dataUploads.value.filter((item) => item.id !== id);
}

function clearLiteratureUploads() {
  literatureUploads.value = [];
}

function clearDataUploads() {
  dataUploads.value = [];
}

async function runAnalysis() {
  if (!literatureUploads.value.length) {
    ElMessage.warning('请先上传文献。');
    return;
  }
  if (!dataUploads.value.length) {
    ElMessage.warning('请先上传数据文件。');
    return;
  }
  analysisLoading.value = true;
  analysisError.value = '';
  analysisResult.value = null;
  selectedHistoryTaskId.value = '';
  try {
    const response = await submitClinicalValueAnalysisTask(
      { ...form },
      literatureUploads.value.map((item) => item.file),
      dataUploads.value.map((item) => item.file)
    );
    currentTaskId.value = response.taskId;
    taskMessage.value = response.message;
    startPolling(response.taskId);
    await loadHistoryTasks();
  } catch (error) {
    console.error(error);
    analysisLoading.value = false;
    analysisError.value = error instanceof Error ? error.message : '分析提交失败';
  }
}

function startPolling(taskId: string) {
  stopPolling();
  void syncTaskStatus(taskId);
  pollTimer = window.setInterval(() => {
    void syncTaskStatus(taskId);
  }, 2000);
}

function stopPolling() {
  if (pollTimer !== null) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }
}

async function syncTaskStatus(taskId: string) {
  try {
    const detail = await fetchClinicalValueAnalysisTask(taskId);
    selectedHistoryTaskId.value = detail.taskId;
    currentTaskId.value = detail.taskId;
    taskMessage.value = detail.message;
    applyForm(detail.form);
    if (detail.result) {
      analysisResult.value = detail.result;
    }
    if (detail.status === 'completed' || detail.status === 'failed') {
      analysisLoading.value = false;
      stopPolling();
      await loadHistoryTasks();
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
  stopPolling();
  try {
    const detail = await fetchClinicalValueAnalysisTask(taskId);
    selectedHistoryTaskId.value = detail.taskId;
    currentTaskId.value = detail.taskId;
    taskMessage.value = detail.message;
    applyForm(detail.form);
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

async function removeHistoryTask(taskId: string) {
  deletingTaskId.value = taskId;
  try {
    await deleteClinicalValueAnalysisTask(taskId);
    if (selectedHistoryTaskId.value === taskId) {
      analysisResult.value = null;
      selectedHistoryTaskId.value = '';
      taskMessage.value = '';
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

async function exportWordDocx() {
  if (!analysisResult.value) {
    ElMessage.warning('当前没有可导出的结果。');
    return;
  }
  exportLoading.value = true;
  try {
    const { blob, fileName } = await exportClinicalValueAnalysisDocx({
      ...form,
      result: report.value
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    ElMessage.success('Word 已开始下载');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : '导出失败');
  } finally {
    exportLoading.value = false;
  }
}

function applyForm(payload: ClinicalValueAnalysisFormPayload) {
  form.researchDisease = payload.researchDisease;
  form.therapyType = payload.therapyType;
  form.syndromePattern = payload.syndromePattern;
  form.tcmDisease = payload.tcmDisease;
  form.westernDisease = payload.westernDisease;
  form.population = payload.population;
  form.researchType = payload.researchType;
  form.outputPurpose = payload.outputPurpose;
}

function sourceStatusLabel(status: string) {
  if (status === 'success') return '完成';
  if (status === 'warning') return '需关注';
  if (status === 'danger') return '风险';
  if (status === 'running') return '进行中';
  if (status === 'queued') return '排队中';
  return status;
}

function scoreCardClass(score: number) {
  if (score >= 85) return 'is-strong';
  if (score >= 70) return 'is-good';
  if (score >= 55) return 'is-medium';
  return 'is-weak';
}

function getWordSectionParagraphs(title: string) {
  return displayedWordSections.value.find((section) => section.title === title)?.paragraphs ?? ['本节内容将在分析完成后自动填充。'];
}

function sanitizeClinicalValueResult(result: ClinicalValueAnalysisResponse): ClinicalValueAnalysisResponse {
  return {
    ...result,
    painPoints: result.painPoints.filter((item) => item.title !== '专病库字段建设缺少优先级'),
    wordPreviewSections: result.wordPreviewSections.filter((section) => section.title !== '1. 报告说明')
  };
}

function createEmptyAnalysisResult(): ClinicalValueAnalysisResponse {
  return {
    generatedAt: '',
    directionSummary: '本报告当前为预分析骨架版。系统将依据已设定的研究方向，在任务提交后围绕临床问题定义、痛点挖掘、证据整理、字段对表、研究问题筛选与优先推荐方向进行结构化填充。',
    sourceStatuses: [],
    priorityDimensionScores: createSkeletonDimensionScores(),
    uploadedLiteratures: [],
    uploadedDataFiles: [],
    clinicalProblemDefinition: '系统将根据上传文献、数据文件与研究背景，把候选方向标准化为可研究的临床问题，并明确其验证边界。',
    painPoints: createSkeletonPainPoints(),
    evidenceTable: createSkeletonEvidenceTable(),
    requiredFields: createSkeletonRequiredFields(),
    fieldMappings: createSkeletonFieldMappings(),
    feasibilitySummary: {
      level: '待分析',
      rationale: '分析完成后，这里将展示字段完备度、样本量基础和时间轴可用性对应的可行性判断。',
      matchedFieldCount: 0,
      totalFieldCount: 12,
      estimatedSampleSize: 0
    },
    supportedQuestions: createSkeletonSupportedQuestions(),
    recommendationSummary: {
      title: '待生成优先推荐研究方向',
      rationale: '分析完成后，这里将说明当前阶段最值得优先推进的研究路径及其原因。',
      suggestedDesign: '待生成推荐研究设计',
      expectedDeliverable: '待生成预期交付'
    },
    risksAndLimitations: [
      '分析完成后，这里将展示当前研究方向对应的核心风险与限制。',
      '系统会进一步提示字段缺失、时间轴不足和样本量不足带来的影响。',
      '若存在明显约束，也会同步给出降级研究设计或分阶段推进建议。'
    ],
    conclusion: '分析完成后，这里将生成针对当前方向的综合结论。',
    wordPreviewSections: createSkeletonWordSections()
  };
}

function createSkeletonDimensionScores(): ClinicalValueDimensionScoreItem[] {
  return [
    { title: '临床痛点', score: 0, scoreLabel: '待分析', summary: '将结合疾病负担、复发特点和决策不确定性判断临床问题价值。' },
    { title: '数据可行性', score: 0, scoreLabel: '待分析', summary: '将根据字段存在情况、缺失率、时间信息和样本量评估落地可行性。' },
    { title: '创新性', score: 0, scoreLabel: '待分析', summary: '将结合理论创新、方法创新与应用创新评估研究的新意。' },
    { title: '发表潜力', score: 0, scoreLabel: '待分析', summary: '将从选题表达力、设计完整度和结果可发表性进行判断。' },
    { title: '转化价值', score: 0, scoreLabel: '待分析', summary: '将评估研究结果对专病库建设、临床路径和成果转化的支撑价值。' }
  ];
}

function createSkeletonPainPoints(): ClinicalPainPointItem[] {
  return [
    {
      title: '高频与高复发负担',
      priority: '高',
      rationale: '分析完成后，这里将明确疾病在真实临床中的高频、高复发或长期管理负担。',
      evidenceHint: '系统将结合上传文献和常见临床研究需求补充对应证据提示。'
    },
    {
      title: '临床决策不确定',
      priority: '高',
      rationale: '分析完成后，这里将说明当前方向在辨证、配伍或治疗路径上的关键决策难点。',
      evidenceHint: '若文献中存在治疗路径分歧或真实世界差异，也会在此体现。'
    },
    {
      title: '证据空白与真实世界差异',
      priority: '中',
      rationale: '分析完成后，这里将展示现有研究证据不足或与临床实际不一致的部分。',
      evidenceHint: '系统将优先标记可用专病库补足的证据缺口。'
    },
    {
      title: '疗效与患者获益表达不足',
      priority: '中',
      rationale: '分析完成后，这里将说明现有研究在症状、复发或患者体验结局上的表达缺口。',
      evidenceHint: '若存在结局指标不足或终点不统一，也会在此提示。'
    }
  ];
}

function createSkeletonEvidenceTable(): StructuredEvidenceItem[] {
  return Array.from({ length: 2 }, (_, index) => ({
    id: `skeleton-evidence-${index + 1}`,
    sourceFileName: `上传文献 ${index + 1}`,
    diseasePopulation: '分析完成后填充疾病/研究对象',
    researchQuestion: '分析完成后填充研究问题',
    studyDesign: '分析完成后填充研究设计',
    inclusionCriteria: '分析完成后填充纳入标准',
    exclusionCriteria: '分析完成后填充排除标准',
    baselineFeatures: '分析完成后填充基线特征',
    exposureOrTreatment: '分析完成后填充暴露/治疗',
    comparator: '分析完成后填充对照',
    timeline: '分析完成后填充时间轴',
    followUpDuration: '分析完成后填充随访时长',
    outcomes: '分析完成后填充结局指标',
    lossToFollowUp: '分析完成后填充失访信息',
    confounders: '分析完成后填充混杂因素',
    mainConclusion: '分析完成后填充主要结论',
    evidenceLevel: '待分析',
    limitations: '分析完成后填充主要局限性'
  }));
}

function createSkeletonRequiredFields(): RequiredFieldItem[] {
  return [
    { category: '纳排条件', fieldName: '患者唯一标识', definition: '用于患者去重、跨表关联与连续记录识别。', priority: '高' },
    { category: '纳排条件', fieldName: '西医诊断', definition: '用于确认目标疾病诊断口径及纳入边界。', priority: '高' },
    { category: '纳排条件', fieldName: '中医证型', definition: '用于识别目标证候分层并锁定研究人群。', priority: '高' },
    { category: '暴露/治疗', fieldName: '处方明细', definition: '用于识别核心方剂、药对结构和处方组合规律。', priority: '高' },
    { category: '时间轴', fieldName: '随访时间', definition: '用于构建观察窗口、复发时间和结局时间轴。', priority: '中' },
    { category: '结局', fieldName: '疾病严重度/症状评分', definition: '用于连接处方规律与症状改善或疗效判断。', priority: '高' }
  ];
}

function createSkeletonFieldMappings(): FieldMappingItem[] {
  return [
    {
      researchField: '患者唯一标识',
      literatureDefinition: '分析完成后填充文献中的字段定义',
      dataField: '分析完成后映射专病库字段',
      existence: '待分析',
      namingConsistency: '待分析',
      definitionConsistency: '待分析',
      standardization: '待分析',
      missingRate: '待分析',
      availableSampleSize: '0',
      conclusion: '待分析',
      remark: '分析完成后补充备注说明'
    },
    {
      researchField: '中医证型',
      literatureDefinition: '分析完成后填充文献中的字段定义',
      dataField: '分析完成后映射专病库字段',
      existence: '待分析',
      namingConsistency: '待分析',
      definitionConsistency: '待分析',
      standardization: '待分析',
      missingRate: '待分析',
      availableSampleSize: '0',
      conclusion: '待分析',
      remark: '分析完成后补充备注说明'
    },
    {
      researchField: '处方明细',
      literatureDefinition: '分析完成后填充文献中的字段定义',
      dataField: '分析完成后映射专病库字段',
      existence: '待分析',
      namingConsistency: '待分析',
      definitionConsistency: '待分析',
      standardization: '待分析',
      missingRate: '待分析',
      availableSampleSize: '0',
      conclusion: '待分析',
      remark: '分析完成后补充备注说明'
    }
  ];
}

function createSkeletonSupportedQuestions(): SupportedQuestionItem[] {
  return [
    {
      title: '核心方剂组合规律挖掘',
      clinicalValue: '分析完成后，这里将说明该问题可解决的临床价值和转化意义。',
      literatureSupport: '分析完成后，这里将汇总上传文献对该问题的支持概况。',
      requiredFields: ['患者唯一标识', '中医证型', '处方明细'],
      dataMatch: '分析完成后填充专病库匹配情况。',
      estimatedSampleSize: '待分析',
      suggestedDesign: '分析完成后填充推荐研究设计。',
      mainRisks: '分析完成后填充主要风险。',
      priority: '高'
    },
    {
      title: '方剂组合与症状改善或复发关联探索',
      clinicalValue: '分析完成后，这里将说明该问题与疗效表达、复发管理或患者获益的关系。',
      literatureSupport: '分析完成后，这里将汇总相关结局研究和证据空白。',
      requiredFields: ['处方明细', '随访时间', '疾病严重度/症状评分'],
      dataMatch: '分析完成后填充专病库匹配情况。',
      estimatedSampleSize: '待分析',
      suggestedDesign: '分析完成后填充推荐研究设计。',
      mainRisks: '分析完成后填充主要风险。',
      priority: '中'
    },
    {
      title: '证候分层与处方画像研究',
      clinicalValue: '分析完成后，这里将说明该问题对专病库画像和分层管理的意义。',
      literatureSupport: '分析完成后，这里将汇总证候分层和真实世界异质性支持情况。',
      requiredFields: ['中医证型', '年龄', '性别'],
      dataMatch: '分析完成后填充专病库匹配情况。',
      estimatedSampleSize: '待分析',
      suggestedDesign: '分析完成后填充推荐研究设计。',
      mainRisks: '分析完成后填充主要风险。',
      priority: '中'
    }
  ];
}

function createSkeletonWordSections(): WordSectionItem[] {
  return [
    { title: '2. 临床问题定义', paragraphs: ['本部分将把当前候选方向标准化为可研究的临床问题，并明确后续可验证的研究边界。'] },
    { title: '2.1 标准化临床问题', paragraphs: ['分析完成后，这里将输出标准化后的临床问题定义。'] },
    { title: '2.2 可研究化拆分', paragraphs: ['分析完成后，这里将把研究方向拆分为若干具体可研究问题。'] },
    { title: '3. 临床痛点挖掘', paragraphs: ['本部分将围绕高频、高负担、高复发、决策不确定与证据空白等维度进行梳理。'] },
    { title: '3.1 高价值痛点', paragraphs: ['分析完成后，这里将填充高价值痛点及其证据提示。'] },
    { title: '3.2 核心临床需求', paragraphs: ['分析完成后，这里将归纳最值得优先回应的临床需求。'] },
    { title: '4. 文献结构化证据表', paragraphs: ['分析完成后，这里将基于上传文献生成结构化证据摘要。'] },
    { title: '5. 从文献抽取的关键证据单元', paragraphs: ['本部分将进一步把文献内容提炼为后续数据验证可直接使用的证据单元。'] },
    { title: '5.1 与疾病负担直接相关', paragraphs: ['分析完成后，这里将填充与疾病负担相关的关键证据。'] },
    { title: '5.2 与证候分层直接相关', paragraphs: ['分析完成后，这里将填充与证候分层相关的关键证据。'] },
    { title: '5.3 推导出的可验证假设', paragraphs: ['分析完成后，这里将填充由文献推导出的可验证假设。'] },
    { title: '6. 研究问题所需字段清单', paragraphs: ['分析完成后，这里将输出研究落地所需的最小字段集合。'] },
    { title: '7. 文献字段与专病库字段对表结果', paragraphs: ['分析完成后，这里将展示文献研究字段与专病库字段之间的匹配结果。'] },
    { title: '8. 专病库可支持的研究问题', paragraphs: ['分析完成后，这里将筛选当前专病库真正可以支持的研究问题。'] },
    { title: '9. 优先推荐研究方向及理由', paragraphs: ['分析完成后，这里将综合临床价值、文献支持与数据条件给出推荐方向。'] },
    { title: '9.1 第一优先', paragraphs: ['分析完成后，这里将填充第一优先研究方向及理由。'] },
    { title: '9.2 第二优先', paragraphs: ['分析完成后，这里将填充第二优先研究方向及理由。'] },
    { title: '9.3 第三优先', paragraphs: ['分析完成后，这里将填充第三优先研究方向及理由。'] },
    { title: '10. 风险与限制', paragraphs: ['分析完成后，这里将总结当前方向的主要风险、限制及处理建议。'] },
    { title: '11. 结论', paragraphs: ['分析完成后，这里将生成综合结论和下一步建议。'] }
  ];
}
</script>

<style scoped>
.clinical-value-page {
  min-height: 100vh;
  padding: 12px;
  background:
    radial-gradient(circle at top left, rgba(215, 236, 231, 0.92), transparent 34%),
    radial-gradient(circle at top right, rgba(227, 236, 248, 0.88), transparent 32%),
    linear-gradient(180deg, #f6f8f5 0%, #eef3f6 100%);
}

.clinical-value-shell {
  width: min(1520px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.panel.light {
  background: rgba(255, 255, 255, 0.97);
  border: 1px solid rgba(31, 60, 78, 0.1);
  box-shadow: 0 10px 28px rgba(27, 44, 56, 0.06);
}

.clinical-value-topbar {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 14px;
}

.clinical-value-topbar-main {
  max-width: 900px;
}

.clinical-value-eyebrow,
.clinical-value-section-eyebrow,
.clinical-value-sub-eyebrow,
.clinical-value-summary-kicker {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #5e7389;
}

.clinical-value-topbar h1 {
  margin: 2px 0 4px;
  font-size: 28px;
  line-height: 1.18;
  color: #1d2f43;
}

.clinical-value-topbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 6px;
}

.clinical-value-alert {
  margin-top: 10px;
}

.clinical-value-workspace {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 8px;
}

.clinical-value-sidebar,
.clinical-value-results-panel {
  border-radius: 14px;
  border: 1px solid rgba(28, 53, 82, 0.1);
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 10px 24px rgba(32, 45, 64, 0.06);
}

.clinical-value-sidebar {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.clinical-value-results-panel {
  padding: 14px;
}

.clinical-value-sidebar-head,
.clinical-value-results-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: flex-start;
}

.clinical-value-sidebar-head h2,
.clinical-value-results-head h2,
.clinical-value-feasibility-card h3,
.clinical-value-recommend-card h3,
.clinical-value-results-empty h3 {
  margin: 4px 0 0;
  color: #1f3043;
  font-size: 20px;
  line-height: 1.3;
  font-weight: 800;
}

.clinical-value-section-title,
.clinical-value-word-section h3 {
  margin: 4px 0 0;
  color: #1f3043;
  font-size: 18px;
  line-height: 1.35;
  font-weight: 800;
}

.clinical-value-upload-panel-head h3,
.clinical-value-mini-title {
  margin: 4px 0 0;
  color: #1f3043;
  font-size: 16px;
  line-height: 1.4;
  font-weight: 700;
}

.clinical-value-form-wrap,
.clinical-value-upload-card,
.clinical-value-run-card,
.clinical-value-history-card,
.clinical-value-summary-card,
.clinical-value-table-card,
.clinical-value-problem-card,
.clinical-value-box,
.clinical-value-feasibility-card,
.clinical-value-status-item {
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(247, 249, 252, 0.86);
}

.clinical-value-form-wrap,
.clinical-value-upload-card,
.clinical-value-run-card,
.clinical-value-history-card,
.clinical-value-summary-card {
  padding: 12px;
}

.clinical-value-form {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.clinical-value-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 10px;
}

.clinical-value-form :deep(.el-form-item) {
  margin-bottom: 8px;
}

.clinical-value-step-label {
  font-size: 13px;
  font-weight: 700;
  color: #35536d;
}

.clinical-value-upload-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 10px;
  align-items: stretch;
}

.clinical-value-upload-panel {
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(255, 255, 255, 0.68);
  padding: 12px;
  min-height: 0;
}

.clinical-value-upload-panel-head {
  min-height: 92px;
}

.clinical-value-upload-panel-head h3 {
  margin: 0;
}

.clinical-value-upload-panel-head p {
  margin: 4px 0 0;
  color: #6c7f92;
  font-size: 12px;
  line-height: 1.5;
}

.clinical-value-upload-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
}

.clinical-value-hidden-input {
  display: none;
}

.clinical-value-upload-action-button {
  width: 100%;
}

.clinical-value-upload-clear-button {
  width: 100%;
}

.clinical-value-upload-actions :deep(.el-button) {
  width: 100%;
  min-height: 44px;
  margin-left: 0;
}

.clinical-value-upload-list,
.clinical-value-history-list,
.clinical-value-pain-list,
.clinical-value-question-list,
.clinical-value-asset-list,
.clinical-value-status-list,
.clinical-value-word-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.clinical-value-upload-list,
.clinical-value-upload-panel .clinical-value-empty-copy,
.clinical-value-upload-empty-state {
  margin-top: 10px;
}

.clinical-value-upload-empty-state {
  display: grid;
  place-items: center;
  min-height: 64px;
  padding: 12px;
  border-radius: 12px;
  border: 1px dashed rgba(31, 60, 78, 0.14);
  background: rgba(248, 251, 252, 0.92);
  color: #6f8090;
  font-size: 13px;
  line-height: 1.5;
  text-align: center;
}

.clinical-value-upload-item,
.clinical-value-history-item,
.clinical-value-pain-item,
.clinical-value-question-item,
.clinical-value-asset-item,
.clinical-value-word-section {
  border-radius: 12px;
  border: 1px solid rgba(31, 60, 78, 0.09);
  background: rgba(250, 252, 252, 0.96);
  padding: 10px 12px;
}

.clinical-value-upload-item,
.clinical-value-history-item {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
}

.clinical-value-upload-main,
.clinical-value-history-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.clinical-value-upload-main strong,
.clinical-value-history-main strong,
.clinical-value-asset-item strong,
.clinical-value-pain-item strong,
.clinical-value-question-item strong {
  color: #183745;
}

.clinical-value-upload-main span,
.clinical-value-history-main span,
.clinical-value-upload-main small,
.clinical-value-history-main small,
.clinical-value-asset-item span,
.clinical-value-pain-item small,
.clinical-value-question-item small,
.clinical-value-sidebar-utility,
.clinical-value-status-item p,
.clinical-value-word-section p,
.clinical-value-summary-copy,
.clinical-value-conclusion-card p,
.clinical-value-problem-card p,
.clinical-value-recommend-card p,
.clinical-value-feasibility-card p {
  color: #667788;
  line-height: 1.6;
  font-size: 13px;
}

.clinical-value-upload-remove,
.clinical-value-history-delete {
  border: none;
  background: transparent;
  color: #7a8792;
  cursor: pointer;
}

.clinical-value-run-button {
  width: 100%;
}

.clinical-value-task-note {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
  color: #526b79;
  line-height: 1.55;
}

.clinical-value-empty-copy {
  color: #7a8792;
  line-height: 1.6;
}

.clinical-value-tag-row,
.clinical-value-feasibility-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.clinical-value-sidebar-utility {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
}

.clinical-value-tag,
.clinical-value-priority,
.clinical-value-status-chip {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.clinical-value-tag {
  background: rgba(225, 231, 238, 0.72);
  color: #5d7085;
}

.clinical-value-priority {
  background: rgba(180, 135, 39, 0.14);
  color: #946d1f;
}

.clinical-value-history-item.active {
  border-color: rgba(36, 103, 85, 0.25);
  background: rgba(243, 250, 247, 0.96);
}

.clinical-value-history-main {
  border: none;
  background: transparent;
  text-align: left;
  cursor: pointer;
  width: 100%;
}

.clinical-value-history-top,
.clinical-value-pain-top,
.clinical-value-question-top,
.clinical-value-status-top,
.clinical-value-feasibility-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
}

.clinical-value-history-sub,
.clinical-value-history-meta {
  color: #687886;
  line-height: 1.5;
}

.clinical-value-results-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.clinical-value-report-section + .clinical-value-report-section {
  margin-top: 14px;
}

.clinical-value-results-empty {
  margin-bottom: 14px;
  border-radius: 12px;
  border: 1px dashed rgba(28, 53, 82, 0.16);
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: center;
  color: #617380;
  padding: 20px;
}

.clinical-value-tabs :deep(.el-tabs__header) {
  margin-bottom: 12px;
}

.clinical-value-score-grid,
.clinical-value-grid-two,
.clinical-value-grid-three {
  display: grid;
  gap: 12px;
}

.clinical-value-score-grid,
.clinical-value-grid-two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.clinical-value-grid-three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.clinical-value-score-card {
  border-radius: 12px;
  padding: 16px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(250, 252, 252, 0.96);
}

.clinical-value-score-card.is-strong {
  background: linear-gradient(180deg, rgba(230, 246, 239, 0.98), rgba(247, 252, 249, 0.98));
}

.clinical-value-score-card.is-good {
  background: linear-gradient(180deg, rgba(235, 244, 252, 0.98), rgba(248, 251, 254, 0.98));
}

.clinical-value-score-card.is-medium {
  background: linear-gradient(180deg, rgba(250, 244, 229, 0.98), rgba(253, 250, 242, 0.98));
}

.clinical-value-score-card.is-weak {
  background: linear-gradient(180deg, rgba(251, 238, 237, 0.98), rgba(254, 249, 248, 0.98));
}

.clinical-value-score-title {
  font-size: 14px;
  font-weight: 700;
  color: #24485a;
}

.clinical-value-score-value {
  margin-top: 6px;
  font-size: 34px;
  font-weight: 800;
  color: #183745;
}

.clinical-value-score-label {
  margin-top: 2px;
  font-size: 13px;
  font-weight: 700;
  color: #526b79;
}

.clinical-value-score-card p {
  margin: 10px 0 0;
  color: #60727f;
  line-height: 1.65;
}

.clinical-value-problem-card {
  margin-top: 12px;
}

.clinical-value-grid-two,
.clinical-value-grid-three,
.clinical-value-report-gap {
  margin-top: 12px;
}

.clinical-value-asset-block + .clinical-value-asset-block,
.clinical-value-risk-card,
.clinical-value-conclusion-card {
  margin-top: 12px;
}

.clinical-value-asset-title,
.clinical-value-recommend-line strong {
  color: #24485a;
  font-weight: 700;
}

.clinical-value-recommend-line {
  margin-top: 8px;
  color: #60727f;
  line-height: 1.55;
}

.clinical-value-text-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.clinical-value-text-list p {
  margin: 0;
  color: #60727f;
  line-height: 1.65;
}

.clinical-value-word-cover {
  border-radius: 12px;
  border: 1px solid rgba(31, 60, 78, 0.09);
  background: linear-gradient(180deg, rgba(247, 250, 251, 0.98), rgba(255, 255, 255, 0.98));
  padding: 18px;
  margin-bottom: 12px;
}

.clinical-value-word-cover-title {
  font-size: 24px;
  font-weight: 800;
  color: #1f3043;
}

.clinical-value-word-cover-line {
  margin-top: 6px;
  color: #60727f;
  line-height: 1.6;
}

.clinical-value-mini-title {
  margin: 4px 0 0;
  font-size: 15px;
  color: #24485a;
}

.clinical-value-risk-list {
  margin: 0;
  padding-left: 18px;
  color: #60727f;
  line-height: 1.7;
}

.clinical-value-risk-card ul {
  margin: 8px 0 0;
  padding-left: 18px;
  color: #60727f;
  line-height: 1.7;
}

.clinical-value-status-chip.is-success {
  background: rgba(33, 97, 79, 0.1);
  color: #21614f;
}

.clinical-value-status-chip.is-warning {
  background: rgba(180, 135, 39, 0.14);
  color: #946d1f;
}

.clinical-value-status-chip.is-danger {
  background: rgba(186, 84, 74, 0.14);
  color: #a3463c;
}

.clinical-value-status-chip.is-running,
.clinical-value-status-chip.is-queued {
  background: rgba(58, 104, 150, 0.12);
  color: #2c658f;
}

.clinical-value-word-section h3 {
  margin: 0 0 8px;
}

.clinical-value-word-section p {
  margin: 0 0 8px;
}

.clinical-value-page :deep(.el-form-item__label) {
  color: #45637f;
  font-weight: 700;
}

.clinical-value-page :deep(.el-input__wrapper),
.clinical-value-page :deep(.el-select__wrapper),
.clinical-value-page :deep(.el-textarea__inner) {
  background: #ffffff;
  color: #243246;
  border-radius: 12px;
  box-shadow: 0 0 0 1px rgba(28, 53, 82, 0.1) inset;
}

.clinical-value-page :deep(.el-input__inner),
.clinical-value-page :deep(.el-select__selected-item),
.clinical-value-page :deep(.el-textarea__inner) {
  color: #243246;
}

.clinical-value-page :deep(.el-input__inner::placeholder),
.clinical-value-page :deep(.el-textarea__inner::placeholder),
.clinical-value-page :deep(.el-select__placeholder) {
  color: #8a97a6;
}

.clinical-value-page :deep(.el-input__wrapper.is-focus),
.clinical-value-page :deep(.el-select__wrapper.is-focused),
.clinical-value-page :deep(.el-textarea__inner:focus) {
  box-shadow:
    0 0 0 1px rgba(74, 119, 181, 0.32) inset,
    0 0 0 3px rgba(74, 119, 181, 0.08);
}

.clinical-value-page :deep(.el-tabs__nav-wrap::after) {
  background-color: rgba(28, 53, 82, 0.12);
}

.clinical-value-page :deep(.el-tabs__item) {
  height: 42px;
  font-weight: 700;
  color: #334b5d;
}

.clinical-value-page :deep(.el-tabs__item.is-active) {
  color: #183745;
}

@media (max-width: 1180px) {
  .clinical-value-workspace {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .clinical-value-topbar,
  .clinical-value-results-head,
  .clinical-value-feasibility-top {
    flex-direction: column;
  }

  .clinical-value-form-grid,
  .clinical-value-score-grid,
  .clinical-value-grid-two,
  .clinical-value-grid-three,
  .clinical-value-upload-grid {
    grid-template-columns: 1fr;
  }
}
</style>
