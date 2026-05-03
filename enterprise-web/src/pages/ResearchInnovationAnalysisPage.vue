<template>
  <div class="innovation-page">
    <div class="innovation-shell">
      <header class="innovation-topbar panel light">
        <div class="innovation-topbar-main">
          <div class="innovation-eyebrow">智能体工作台 / 科研创新性分析智能体</div>
          <h1>科研创新性分析智能体</h1>
        </div>

        <div class="innovation-topbar-actions">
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

      <ResearchAgentNavStrip active-key="innovation" />

      <el-alert
        v-if="analysisError"
        class="innovation-alert"
        type="warning"
        :closable="false"
        show-icon
        :title="analysisError"
      />

      <section class="innovation-workspace">
        <aside class="panel light innovation-sidebar">
          <div class="innovation-sidebar-head">
            <div>
              <div class="innovation-section-eyebrow">背景研究方向</div>
              <h2>分析口径设定</h2>
            </div>
            <el-button text @click="showFilters = !showFilters">
              {{ showFilters ? '收起表单' : '展开表单' }}
            </el-button>
          </div>

          <el-collapse-transition>
            <div v-show="showFilters" class="innovation-form-wrap">
              <el-form label-position="top" class="innovation-form">
                <div class="innovation-form-grid">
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
                    <el-select v-model="form.researchType">
                      <el-option label="方剂组合规律" value="方剂组合规律" />
                      <el-option label="药理机制" value="药理机制" />
                    </el-select>
                  </el-form-item>
                  <el-form-item label="输出用途">
                    <el-input v-model="form.outputUsage" />
                  </el-form-item>
                </div>

              </el-form>
            </div>
          </el-collapse-transition>

          <section class="innovation-upload-card">
            <div class="innovation-upload-grid">
              <section class="innovation-upload-panel">
                <div class="innovation-upload-panel-head">
                  <h3>文献资料</h3>
                  <p>支持 PDF、DOCX、TXT、MD 等文件，单个文件不超过 50 MB。</p>
                </div>

                <div class="innovation-upload-actions">
                  <el-button class="innovation-upload-action-button" type="primary" plain @click="literatureInputRef?.click()">
                    <el-icon><UploadFilled /></el-icon>
                    上传文献
                  </el-button>
                  <el-button class="innovation-upload-clear-button" :disabled="!literatureFiles.length" @click="clearLiteratureFiles">
                    清空文献
                  </el-button>
                </div>

                <input
                  ref="literatureInputRef"
                  type="file"
                  multiple
                  class="innovation-hidden-input"
                  @change="onLiteratureChange"
                />

                <div v-if="literatureFiles.length" class="innovation-upload-list">
                  <div v-for="item in literatureFiles" :key="item.id" class="innovation-upload-item">
                    <div class="innovation-upload-item-main">
                      <strong>{{ item.name }}</strong>
                      <span>{{ item.sizeLabel }}</span>
                    </div>
                    <button type="button" class="innovation-upload-remove" @click="removeLiteratureFile(item.id)">
                      <el-icon><Delete /></el-icon>
                    </button>
                  </div>
                </div>
                <div v-else class="innovation-upload-empty-state">暂未上传文献。</div>
              </section>
            </div>

            <div class="innovation-upload-footer">
              <el-button
                type="primary"
                class="innovation-run-button"
                :loading="analysisLoading"
                :disabled="!literatureFiles.length"
                @click="runAnalysis"
              >
                开始分析
              </el-button>
              <div v-if="taskMessage" class="innovation-task-note">
                <span
                  v-if="currentTaskStatus"
                  class="innovation-history-status innovation-task-status"
                  :class="`is-${currentTaskStatus}`"
                >
                  {{ taskStatusLabel(currentTaskStatus) }}
                </span>
                <span v-if="currentTaskId" class="innovation-task-submit-copy">已进入任务清单。</span>
                <span>{{ taskMessage }}</span>
              </div>
            </div>
          </section>

          <section class="innovation-history-card">
            <ResearchTaskHistoryList
              :items="historyTaskItems"
              :active-id="selectedHistoryTaskId"
              :loading="historyLoading"
              empty-text="暂无历史分析任务。"
              @open="openHistoryTask($event.taskId)"
              @delete-task="removeHistoryTask($event.taskId)"
            />
          </section>

          <div class="innovation-summary-card">
            <div class="innovation-summary-kicker">任务摘要</div>
            <div class="innovation-summary-copy">{{ displayedDirectionSummary }}</div>
            <div class="innovation-chip-row">
              <span v-for="chip in directionChips" :key="chip" class="innovation-chip">{{ chip }}</span>
            </div>
          </div>

          <div class="innovation-sidebar-utility">
            <span>文献 {{ literatureFiles.length }} 份</span>
            <span v-if="analysisResult?.generatedAt">最近生成：{{ analysisResult.generatedAt }}</span>
          </div>

          <div class="innovation-status-list">
            <article v-for="status in displayedSourceStatuses" :key="status.id" class="innovation-status-item">
              <div class="innovation-status-item-top">
                <strong>{{ status.label }}</strong>
                <span class="innovation-status-chip" :class="`is-${status.status}`">
                  {{ sourceStatusLabel(status.status) }}
                </span>
              </div>
              <p>{{ status.detail }}</p>
            </article>
          </div>
        </aside>

        <section class="panel light innovation-results-panel">
          <div class="innovation-results-head">
            <div>
              <div class="innovation-section-eyebrow">输出成果</div>
              <h2>科研创新性分析报告</h2>
            </div>
            <div class="innovation-results-actions">
              <el-button :loading="exportLoading" :disabled="!canExportFullReport" @click="exportWordDocx">
                <el-icon><Download /></el-icon>
                下载 Word
              </el-button>
            </div>
          </div>

          <el-tabs v-model="activeView" class="innovation-results-tabs">
            <el-tab-pane label="结构化分析" name="report">
              <section class="innovation-report-section">
                <div class="innovation-subsection-title">研究内容结构化拆解</div>
                <div class="innovation-breakdown-toolbar">
                  <p class="innovation-breakdown-note">
                    {{
                      hasConfirmedStructuredBreakdown
                        ? `该部分支持编辑；后续内容当前基于${hasUnconfirmedBreakdownChanges ? '最近一次已确认版本' : '已确认版本'}生成。`
                        : '该部分支持编辑；请先确认研究目标等拆解内容，再生成“结论与优先推荐方向”等后续内容。'
                    }}
                  </p>
                  <div class="innovation-breakdown-actions">
                    <el-button
                      type="primary"
                      :loading="confirmingBreakdown"
                      :disabled="!analysisResult"
                      @click="confirmStructuredBreakdown"
                    >
                      确认拆解并更新后续内容
                    </el-button>
                    <el-button :disabled="!analysisResult" @click="restoreStructuredBreakdown">
                      恢复原始
                    </el-button>
                  </div>
                </div>
                <div class="innovation-breakdown-grid">
                  <article class="innovation-breakdown-card">
                    <h3>研究目标</h3>
                    <el-input
                      v-model="breakdownEditors.researchGoals"
                      type="textarea"
                      :autosize="{ minRows: 4, maxRows: 8 }"
                      resize="none"
                      :placeholder="breakdownPlaceholders.researchGoals"
                    />
                  </article>
                  <article class="innovation-breakdown-card">
                    <h3>研究方向</h3>
                    <el-input
                      v-model="breakdownEditors.researchDirections"
                      type="textarea"
                      :autosize="{ minRows: 4, maxRows: 8 }"
                      resize="none"
                      :placeholder="breakdownPlaceholders.researchDirections"
                    />
                  </article>
                  <article class="innovation-breakdown-card">
                    <h3>评价指标</h3>
                    <el-input
                      v-model="breakdownEditors.evaluationMetrics"
                      type="textarea"
                      :autosize="{ minRows: 4, maxRows: 8 }"
                      resize="none"
                      :placeholder="breakdownPlaceholders.evaluationMetrics"
                    />
                  </article>
                  <article class="innovation-breakdown-card">
                    <h3>创新主张</h3>
                    <el-input
                      v-model="breakdownEditors.innovationClaims"
                      type="textarea"
                      :autosize="{ minRows: 4, maxRows: 8 }"
                      resize="none"
                      :placeholder="breakdownPlaceholders.innovationClaims"
                    />
                  </article>
                </div>
              </section>

              <section class="innovation-report-section">
                <div class="innovation-section-title">研究现状总结</div>
                <article class="innovation-support-card innovation-support-card--full">
                  <h3 class="innovation-support-title">结论与优先推荐方向</h3>
                  <p class="innovation-support-copy">{{ displayedRecommendationConclusion }}</p>
                </article>
                <div class="innovation-status-grid">
                  <article class="innovation-status-card">
                    <h3>已被充分研究的内容</h3>
                    <ul class="innovation-bullet-list">
                      <li v-for="item in displayedStatusSummary.wellStudied" :key="item">{{ item }}</li>
                    </ul>
                  </article>
                  <article class="innovation-status-card">
                    <h3>正在升温的热点内容</h3>
                    <ul class="innovation-bullet-list">
                      <li v-for="item in displayedStatusSummary.risingHotspots" :key="item">{{ item }}</li>
                    </ul>
                  </article>
                  <article class="innovation-status-card">
                    <h3>证据较少但有潜力的内容</h3>
                    <ul class="innovation-bullet-list">
                      <li v-for="item in displayedStatusSummary.promisingLowEvidence" :key="item">{{ item }}</li>
                    </ul>
                  </article>
                  <article class="innovation-status-card">
                    <h3>现有研究分歧点</h3>
                    <ul class="innovation-bullet-list">
                      <li v-for="item in displayedStatusSummary.controversies" :key="item">{{ item }}</li>
                    </ul>
                  </article>
                </div>
              </section>

              <section class="innovation-report-section">
                <div class="innovation-section-title">创新性分析</div>
                <div class="innovation-assessment-grid">
                  <article
                    v-for="item in displayedAssessments"
                    :key="item.dimension"
                    class="innovation-assessment-card"
                  >
                    <h3>{{ assessmentHeading(item.dimension) }}</h3>
                    <p><strong>已有研究：</strong>{{ item.existingResearch }}</p>
                    <p><strong>创新程度分析：</strong>{{ item.innovationDegreeAnalysis }}</p>
                    <p><strong>可行性分析：</strong>{{ item.feasibilityAnalysis }}</p>
                    <p><strong>建议：</strong>{{ item.recommendation }}</p>
                  </article>
                </div>
              </section>

              <section class="innovation-report-section">
                <div class="innovation-section-title">可研究点及其对应科研思路</div>
                <div class="innovation-points-grid">
                  <article
                    v-for="point in displayedResearchPoints"
                    :key="point.title"
                    class="innovation-point-card"
                  >
                    <div class="innovation-point-head">
                      <h3>{{ point.title }}</h3>
                      <span class="innovation-priority-chip">{{ point.priority }}</span>
                    </div>
                    <p><strong>研究价值：</strong>{{ point.value }}</p>
                    <p><strong>科研思路：</strong>{{ point.researchIdea }}</p>
                    <p><strong>对应安全性研究：</strong>{{ point.safetyFocus }}</p>
                    <p><strong>对应经济学研究：</strong>{{ point.economicFocus }}</p>
                  </article>
                </div>
              </section>

              <section class="innovation-report-section innovation-support-grid">
                <article class="innovation-support-card innovation-support-card--full">
                  <h3 class="innovation-support-title">当前研究热点结合建议</h3>
                  <ul class="innovation-bullet-list innovation-support-list">
                    <li v-for="item in displayedHotspotSuggestions" :key="item">{{ item }}</li>
                  </ul>
                </article>
              </section>
            </el-tab-pane>

            <el-tab-pane label="正文预览" name="word">
              <div class="innovation-word-cover">
                <div class="innovation-word-cover-title">科研创新性分析报告</div>
                <div class="innovation-word-cover-line">{{ displayedWordCoverResearchTopic }}</div>
                <div class="innovation-word-cover-line">{{ wordCoverSourceBasis }}</div>
              </div>
              <div class="innovation-word-preview">
                <section
                  v-for="(section, index) in displayedWordSections"
                  :key="section.title"
                  class="innovation-word-section"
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
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ArrowLeft, Delete, Download, RefreshRight, UploadFilled } from '@element-plus/icons-vue';
import ResearchAgentNavStrip from '../components/ResearchAgentNavStrip.vue';
import ResearchTaskHistoryList from '../components/ResearchTaskHistoryList.vue';
import {
  buildResearchUploadLimitMessage,
  formatResearchUploadFileSize,
  splitResearchUploadFilesBySize
} from '../utils/researchUpload';
import {
  confirmResearchInnovationTask,
  deleteResearchInnovationTask,
  exportResearchInnovationDocx,
  fetchResearchInnovationTask,
  fetchResearchInnovationTasks,
  submitResearchInnovationTask,
  type ResearchInnovationAnalysisResponse,
  type ResearchInnovationAssessmentItem,
  type ResearchInnovationCorpusProfile,
  type ResearchInnovationFormPayload,
  type ResearchInnovationPointItem,
  type ResearchInnovationSourceStatusItem,
  type ResearchInnovationStatusSummary,
  type ResearchInnovationStructuredBreakdown,
  type ResearchInnovationTaskHistoryItem,
  type ResearchInnovationWordSectionItem
} from '../services/researchInnovationAnalysisApi';

type LocalUploadItem = {
  id: string;
  file: File;
  name: string;
  sizeLabel: string;
};

type StructuredBreakdownEditors = {
  researchGoals: string;
  researchDirections: string;
  evaluationMetrics: string;
  innovationClaims: string;
};

const router = useRouter();
const PLACEHOLDER = '暂无';

const defaults: ResearchInnovationFormPayload = {
  researchDisease: '特异性皮炎',
  therapyType: '中医',
  syndromePattern: '脾虚湿蕴型',
  tcmDisease: '湿疹',
  westernDisease: '特异性皮炎',
  population: '成年人',
  researchType: '方剂组合规律',
  outputUsage: '科研储备',
  reportMode: 'multi_literature',
  innovationClaim: '围绕成年人特异性皮炎脾虚湿蕴型湿疹，探索核心方药、药对和疗效/安全/经济性的联动关系。'
};

const form = reactive({ ...defaults });
const analysisResult = ref<ResearchInnovationAnalysisResponse | null>(null);
const analysisLoading = ref(false);
const confirmingBreakdown = ref(false);
const analysisError = ref('');
const showFilters = ref(true);
const activeView = ref<'report' | 'word'>('report');
const literatureFiles = ref<LocalUploadItem[]>([]);
const literatureInputRef = ref<HTMLInputElement | null>(null);
const exportLoading = ref(false);
const historyLoading = ref(false);
const deletingTaskId = ref('');
const taskMessage = ref('');
const historyTasks = ref<ResearchInnovationTaskHistoryItem[]>([]);
const selectedHistoryTaskId = ref('');
const currentTaskId = ref('');
const currentTaskStatus = ref<ResearchInnovationTaskHistoryItem['status'] | ''>('');
const confirmedStructuredBreakdown = ref<ResearchInnovationStructuredBreakdown | null>(null);
const breakdownEditors = reactive<StructuredBreakdownEditors>({
  researchGoals: '',
  researchDirections: '',
  evaluationMetrics: '',
  innovationClaims: ''
});
const historyTaskItems = computed(() =>
  historyTasks.value.map((task) => ({
    ...task,
    meta: `文献 ${task.literatureCount ?? 0} 份`,
    deleteDisabled:
      deletingTaskId.value === task.taskId || task.status === 'queued' || task.status === 'running'
  }))
);

let uploadCounter = 0;
let pollTimer: number | null = null;

onMounted(() => {
  void loadHistoryTasks();
});

onBeforeUnmount(() => {
  stopPolling();
});

function validateUploadFiles(files: File[], sourceLabel: string) {
  const { validFiles, oversizedFiles } = splitResearchUploadFilesBySize(files);
  if (oversizedFiles.length) {
    ElMessage.error(buildResearchUploadLimitMessage(sourceLabel, oversizedFiles));
  }
  return validFiles;
}

function createUploadItems(files: File[]) {
  return files.map((file) => {
    uploadCounter += 1;
    return {
      id: `upl-${uploadCounter}`,
      file,
      name: file.name,
      sizeLabel: formatResearchUploadFileSize(file.size)
    };
  });
}

function resetOutput() {
  analysisResult.value = null;
  analysisError.value = '';
  confirmingBreakdown.value = false;
  confirmedStructuredBreakdown.value = null;
  applyBreakdownEditors(null);
}

function normalizeBreakdownList(items: string[]) {
  const unique = new Set<string>();
  items
    .map((item) => item.trim())
    .filter(Boolean)
    .forEach((item) => {
      if (!unique.has(item)) {
        unique.add(item);
      }
    });
  return Array.from(unique);
}

function stringifyBreakdownItems(items: string[]) {
  return normalizeBreakdownList(items).join('\n');
}

function parseBreakdownEditorValue(value: string) {
  return normalizeBreakdownList(
    value
      .split(/\n+/)
      .map((item) => item.replace(/^[0-9]+[.)、\s]+/, '').replace(/^[•·\-]\s*/, '').trim())
      .filter(Boolean)
  );
}

function fallbackStructuredBreakdown(): ResearchInnovationStructuredBreakdown {
  return {
    researchGoals: [],
    researchDirections: [],
    evaluationMetrics: [],
    innovationClaims: []
  };
}

function normalizeStructuredBreakdown(
  breakdown: Partial<ResearchInnovationStructuredBreakdown> | null | undefined
): ResearchInnovationStructuredBreakdown {
  const fallback = fallbackStructuredBreakdown();
  return {
    researchGoals: normalizeBreakdownList(
      breakdown?.researchGoals?.length ? breakdown.researchGoals : fallback.researchGoals
    ),
    researchDirections: normalizeBreakdownList(
      breakdown?.researchDirections?.length ? breakdown.researchDirections : fallback.researchDirections
    ),
    evaluationMetrics: normalizeBreakdownList(
      breakdown?.evaluationMetrics?.length ? breakdown.evaluationMetrics : fallback.evaluationMetrics
    ),
    innovationClaims: normalizeBreakdownList(
      breakdown?.innovationClaims?.length ? breakdown.innovationClaims : fallback.innovationClaims
    )
  };
}

function applyBreakdownEditors(
  breakdown: ResearchInnovationStructuredBreakdown | null | undefined = confirmedStructuredBreakdown.value
) {
  const normalized = normalizeStructuredBreakdown(breakdown ?? fallbackStructuredBreakdown());
  breakdownEditors.researchGoals = stringifyBreakdownItems(normalized.researchGoals);
  breakdownEditors.researchDirections = stringifyBreakdownItems(normalized.researchDirections);
  breakdownEditors.evaluationMetrics = stringifyBreakdownItems(normalized.evaluationMetrics);
  breakdownEditors.innovationClaims = stringifyBreakdownItems(normalized.innovationClaims);
}

function readEditorStructuredBreakdown(): ResearchInnovationStructuredBreakdown {
  return normalizeStructuredBreakdown({
    researchGoals: parseBreakdownEditorValue(breakdownEditors.researchGoals),
    researchDirections: parseBreakdownEditorValue(breakdownEditors.researchDirections),
    evaluationMetrics: parseBreakdownEditorValue(breakdownEditors.evaluationMetrics),
    innovationClaims: parseBreakdownEditorValue(breakdownEditors.innovationClaims)
  });
}

function breakdownSignature(breakdown: ResearchInnovationStructuredBreakdown | null | undefined) {
  const normalized = normalizeStructuredBreakdown(breakdown);
  return JSON.stringify(normalized);
}

function buildRequestPayload(): ResearchInnovationFormPayload {
  return {
    ...form,
    reportMode: autoReportMode.value,
    innovationClaim: autoInnovationClaim.value
  };
}

function onLiteratureChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  if (!files.length) return;
  resetOutput();
  const validFiles = validateUploadFiles(files, '文献');
  if (validFiles.length) {
    literatureFiles.value = [...literatureFiles.value, ...createUploadItems(validFiles)];
  }
  input.value = '';
}

function removeLiteratureFile(id: string) {
  literatureFiles.value = literatureFiles.value.filter((item) => item.id !== id);
  resetOutput();
}

function clearLiteratureFiles() {
  literatureFiles.value = [];
  resetOutput();
}

function resetAll() {
  Object.assign(form, defaults);
  literatureFiles.value = [];
  analysisLoading.value = false;
  taskMessage.value = '';
  selectedHistoryTaskId.value = '';
  currentTaskId.value = '';
  currentTaskStatus.value = '';
  activeView.value = 'report';
  stopPolling();
  resetOutput();
  ElMessage.success('已重置创新性分析任务');
}

const autoReportMode = computed<ResearchInnovationFormPayload['reportMode']>(() => {
  if (literatureFiles.value.length === 1) return 'single_paper';
  if (literatureFiles.value.length >= 3) {
    return 'topic_analysis';
  }
  return 'multi_literature';
});

const autoInnovationClaim = computed(() => {
  const diseaseScope = `${form.population}${form.westernDisease}${form.syndromePattern}`;
  if (form.researchType === '方剂组合规律') {
    return `围绕${diseaseScope}，自动聚焦核心方药、药对结构，以及与疗效、安全性、经济性的联动关系。`;
  }
  return `围绕${diseaseScope}，自动聚焦关键作用机制、证候解释链条，以及面向临床转化的研究路径。`;
});

const directionChips = computed(() => [
  form.researchDisease,
  form.therapyType,
  form.syndromePattern,
  form.population,
  form.researchType
]);

const breakdownPlaceholders = {
  researchGoals: '完成分析后，这里会填充研究目标。',
  researchDirections: '完成分析后，这里会填充研究方向。',
  evaluationMetrics: '完成分析后，这里会填充评价指标。',
  innovationClaims: '完成分析后，这里会填充创新主张。'
} satisfies StructuredBreakdownEditors;

const currentDirectionSummary = computed(
  () =>
    `本轮围绕“${form.population}${form.westernDisease} / ${form.tcmDisease} · ${form.syndromePattern}”开展${form.researchType}科研创新性分析，输出用途为“${form.outputUsage}”。`
);

watch(
  () => analysisResult.value,
  (result) => {
    if (result?.structuredBreakdown) {
      const normalized = normalizeStructuredBreakdown(result.structuredBreakdown);
      confirmedStructuredBreakdown.value = result.analysisStage === 'full_report' ? normalized : null;
      applyBreakdownEditors(normalized);
      return;
    }
    if (!result) {
      confirmedStructuredBreakdown.value = null;
      applyBreakdownEditors(fallbackStructuredBreakdown());
    }
  },
  { immediate: true }
);

const displayedDirectionSummary = computed(
  () => analysisResult.value?.directionSummary || currentDirectionSummary.value
);

const effectiveStructuredBreakdown = computed<ResearchInnovationStructuredBreakdown>(() =>
  normalizeStructuredBreakdown(confirmedStructuredBreakdown.value ?? analysisResult.value?.structuredBreakdown)
);

const displayedStructuredBreakdown = computed<ResearchInnovationStructuredBreakdown>(() =>
  readEditorStructuredBreakdown()
);

const hasConfirmedStructuredBreakdown = computed(() => Boolean(confirmedStructuredBreakdown.value));
const isFullReportStage = computed(() => analysisResult.value?.analysisStage === 'full_report');
const downstreamSectionsReady = computed(() => isFullReportStage.value && Boolean(effectiveAnalysisResult.value));

const hasUnconfirmedBreakdownChanges = computed(
  () => breakdownSignature(displayedStructuredBreakdown.value) !== breakdownSignature(effectiveStructuredBreakdown.value)
);

const effectiveAnalysisResult = computed<ResearchInnovationAnalysisResponse | null>(() => {
  if (!analysisResult.value) {
    return null;
  }
  const structuredBreakdown = effectiveStructuredBreakdown.value;
  const researchPoints = rebuildResearchPoints(analysisResult.value, structuredBreakdown);
  const safetyAnalysis = buildIntegratedSafetyAnalysis(researchPoints, analysisResult.value.safetyAnalysis);
  const economicAnalysis = buildIntegratedEconomicAnalysis(researchPoints, analysisResult.value.economicAnalysis);
  const hotspotSuggestions = buildHotspotSuggestionsFromBreakdown(
    structuredBreakdown,
    analysisResult.value.hotspotSuggestions
  );
  const recommendationConclusion = hasConfirmedStructuredBreakdown.value
    ? buildRecommendationConclusionFromBreakdown(
        researchPoints,
        structuredBreakdown,
        analysisResult.value.recommendationConclusion
      )
    : '';
  const merged = {
    ...analysisResult.value,
    structuredBreakdown,
    researchPoints,
    safetyAnalysis,
    economicAnalysis,
    hotspotSuggestions,
    recommendationConclusion
  };
  return {
    ...merged,
    wordPreviewSections: buildWordPreviewSections(merged, isFullReportStage.value)
  };
});

const displayedSourceStatuses = computed<ResearchInnovationSourceStatusItem[]>(() => {
  if (analysisResult.value?.sourceStatuses?.length) {
    return analysisResult.value.sourceStatuses;
  }
  return [
    {
      id: 'literature',
      label: '上传文献',
      status: literatureFiles.value.length ? 'success' : 'warning',
      detail: literatureFiles.value.length
        ? `已准备 ${literatureFiles.value.length} 份文献资料。`
        : '尚未上传文献资料。',
      itemCount: literatureFiles.value.length
    },
    {
      id: 'analysis',
      label: '创新性综合分析',
      status: analysisLoading.value ? 'running' : 'warning',
      detail: analysisLoading.value
        ? '正在结合文献生成结构化分析与正文预览。'
        : '点击“开始分析”后，将生成结构化分析与正文预览。',
      itemCount: literatureFiles.value.length || 0
    }
  ];
});

const displayedCorpusProfile = computed<ResearchInnovationCorpusProfile>(() => {
  if (effectiveAnalysisResult.value?.corpusProfile) {
    return effectiveAnalysisResult.value.corpusProfile;
  }
  return {
    reportModeLabel: '系统自动判定',
    literatureCount: literatureFiles.value.length,
    literatureSignals: [
      literatureFiles.value.length
        ? `已上传 ${literatureFiles.value.length} 份文献资料，待进入结构化拆解。`
        : '当前未上传文献，研究现状判断会偏保守。'
    ],
    evidenceSummary: '完成分析后，这里会总结文献中的研究集中方向和证据基础。',
    dataSupportSummary: '完成分析后，这里会总结文献层次、研究深度与创新论证的支撑情况。'
  };
});

const displayedStatusSummary = computed<ResearchInnovationStatusSummary>(() => {
  if (downstreamSectionsReady.value && effectiveAnalysisResult.value?.researchStatusSummary) {
    return effectiveAnalysisResult.value.researchStatusSummary;
  }
  return {
    wellStudied: ['完成分析后，这里会显示已被充分研究的内容。'],
    risingHotspots: ['完成分析后，这里会显示正在升温的热点内容。'],
    promisingLowEvidence: ['完成分析后，这里会显示证据较少但有潜力的内容。'],
    controversies: ['完成分析后，这里会显示不同研究之间的分歧点。']
  };
});

const displayedAssessments = computed<ResearchInnovationAssessmentItem[]>(() => {
  if (downstreamSectionsReady.value && effectiveAnalysisResult.value?.innovationAssessments?.length) {
    return effectiveAnalysisResult.value.innovationAssessments;
  }
  return [
    {
      dimension: '理论创新',
      existingResearch: '等待结合文献进行判断。',
      innovationDegreeAnalysis: '完成分析后将判断是否提出了新的病机或证候解释。',
      feasibilityAnalysis: '完成分析后将评估理论创新的可落地性。',
      recommendation: '建议先明确 1 条主创新主张。'
    },
    {
      dimension: '方法创新',
      existingResearch: '等待结合文献进行判断。',
      innovationDegreeAnalysis: '完成分析后将判断是否采用了新模型、新指标或新分析路径。',
      feasibilityAnalysis: '完成分析后将评估字段与方法的匹配度。',
      recommendation: '优先考虑能被当前研究问题直接支撑的方法路径。'
    },
    {
      dimension: '应用创新',
      existingResearch: '等待结合文献进行判断。',
      innovationDegreeAnalysis: '完成分析后将判断是否面向新场景、新人群或新转化路径。',
      feasibilityAnalysis: '完成分析后将评估应用创新的现实支撑。',
      recommendation: '建议锁定具体应用场景，避免泛化表达。'
    }
  ];
});

const displayedResearchPoints = computed<ResearchInnovationPointItem[]>(() => {
  if (downstreamSectionsReady.value && effectiveAnalysisResult.value?.researchPoints?.length) {
    return effectiveAnalysisResult.value.researchPoints;
  }
  return [
    {
      title: '完成分析后生成研究点一',
      value: '这里会填充研究点一的研究价值。',
      researchIdea: '这里会填充研究点一的科研思路。',
      priority: '待分析',
      safetyFocus: '这里会填充对应安全性研究。',
      economicFocus: '这里会填充对应经济学研究。'
    },
    {
      title: '完成分析后生成研究点二',
      value: '这里会填充研究点二的研究价值。',
      researchIdea: '这里会填充研究点二的科研思路。',
      priority: '待分析',
      safetyFocus: '这里会填充对应安全性研究。',
      economicFocus: '这里会填充对应经济学研究。'
    },
    {
      title: '完成分析后生成研究点三',
      value: '这里会填充研究点三的研究价值。',
      researchIdea: '这里会填充研究点三的科研思路。',
      priority: '待分析',
      safetyFocus: '这里会填充对应安全性研究。',
      economicFocus: '这里会填充对应经济学研究。'
    }
  ];
});

const displayedHotspotSuggestions = computed(
  () =>
    (downstreamSectionsReady.value ? effectiveAnalysisResult.value?.hotspotSuggestions : null) || [
      '完成分析后，这里会给出当前研究热点结合建议。'
    ]
);
const displayedRecommendationConclusion = computed(
  () =>
    (downstreamSectionsReady.value ? effectiveAnalysisResult.value?.recommendationConclusion : '') ||
    '请先确认研究目标等结构化拆解内容，随后系统会在研究现状总结后生成优先推荐方向。'
);
const canExportFullReport = computed(() => isFullReportStage.value && Boolean(effectiveAnalysisResult.value));

const displayedWordSections = computed<ResearchInnovationWordSectionItem[]>(() => {
  if (effectiveAnalysisResult.value) {
    return effectiveAnalysisResult.value.wordPreviewSections;
  }
  return [
    {
      title: '研究内容概述',
      paragraphs: ['上传文献并开始分析后，这里会生成完整正文预览。']
    }
  ];
});

const wordCoverResearchTopic = computed(() => buildWordResearchTopic(form));
const displayedWordCoverResearchTopic = computed(() =>
  effectiveAnalysisResult.value ? wordCoverResearchTopic.value : '完成分析后显示研究主题'
);

const wordCoverSourceBasis = computed(() => {
  if (!effectiveAnalysisResult.value) {
    return '文献基础：完成分析后显示';
  }
  const literatureLabel = literatureFiles.value.length
    ? `${literatureFiles.value.map((item) => item.name).join('、')}`
    : analysisResult.value?.corpusProfile?.literatureCount
      ? `已上传 ${analysisResult.value.corpusProfile.literatureCount} 份文献`
      : '暂无文献';
  return `文献基础：${literatureLabel}`;
});

async function confirmStructuredBreakdown() {
  if (!analysisResult.value || !currentTaskId.value) {
    ElMessage.warning('请先完成一轮创新性分析');
    return;
  }
  const confirmedBreakdown = readEditorStructuredBreakdown();
  confirmedStructuredBreakdown.value = confirmedBreakdown;
  analysisLoading.value = true;
  confirmingBreakdown.value = true;
  analysisError.value = '';
  try {
    const response = await confirmResearchInnovationTask(currentTaskId.value, confirmedBreakdown);
    currentTaskStatus.value = response.status;
    taskMessage.value = response.message;
    startPolling(currentTaskId.value);
  } catch (error) {
    console.error(error);
    analysisLoading.value = false;
    confirmingBreakdown.value = false;
    analysisError.value = error instanceof Error ? error.message : '确认拆解后续分析提交失败';
    ElMessage.error(analysisError.value);
  }
}

function restoreStructuredBreakdown() {
  if (!analysisResult.value?.structuredBreakdown) {
    applyBreakdownEditors(fallbackStructuredBreakdown());
    return;
  }
  applyBreakdownEditors(analysisResult.value.structuredBreakdown);
  ElMessage.success('已恢复模型生成的结构化拆解');
}

function buildDefaultResearchPoints(
  breakdown: ResearchInnovationStructuredBreakdown
): ResearchInnovationPointItem[] {
  const directionA = breakdown.researchDirections[0] || '核心方药与药对图谱';
  const directionB = breakdown.researchDirections[1] || '配伍规律与疗效结局联动';
  const directionC = breakdown.researchDirections[2] || '多方法交叉验证与转化评价';
  const metricA = breakdown.evaluationMetrics[0] || '高频药物与药对指标';
  const metricB = breakdown.evaluationMetrics[1] || '疗效、复发和随访指标';
  const metricC = breakdown.evaluationMetrics[2] || '聚类、网络和综合评价指标';
  const claim = breakdown.innovationClaims[0] || autoInnovationClaim.value;

  if (form.researchType === '方剂组合规律') {
    return [
      {
        title: `${form.population}${form.westernDisease}${form.syndromePattern}${directionA}`.replace(/\s+/g, ''),
        value: `围绕${directionA}构建主研究线，可直接形成正式报告中的核心成果模块，并承接“${claim}”这一创新主张。`,
        researchIdea: `优先围绕${metricA}识别核心方药、药对和稳定配伍结构，再结合证候特征完成解释。`,
        priority: '高优先级',
        safetyFocus: '同步核查高频药物和核心药对的不良反应、刺激性表现及禁忌配伍线索，明确推荐组合的安全边界。',
        economicFocus: '比较核心组合的药味数、处方复杂度与基础成本，评估其在成人长期管理中的可及性。'
      },
      {
        title: directionB,
        value: `将${directionB}作为第二研究点，可把组合规律从描述性总结推进到临床价值判断。`,
        researchIdea: `以${metricB}为主线，比对不同核心组合对应的疗效改善、维持期表现和复发控制差异。`,
        priority: '高优先级',
        safetyFocus: '在疗效比较的同时联动不良事件与实验室安全指标，判断高效组合是否同时具备稳定耐受性。',
        economicFocus: '结合治疗周期、复诊频率和潜在费用变化，评估不同组合的长期成本效果。'
      },
      {
        title: directionC,
        value: `通过${directionC}补强方法创新，可提高研究结论的稳定性与发表说服力。`,
        researchIdea: `将${metricC}纳入统一验证链，对同一批方剂数据进行频次统计、关联规则、聚类和网络交叉验证。`,
        priority: '中优先级',
        safetyFocus: '在多方法共同指向的组合中补充安全风险标签和特殊人群限制，使方法结果更接近临床使用场景。',
        economicFocus: '为稳定组合增加成本与实施复杂度标签，筛选兼顾证据强度和资源可承受性的方案。'
      }
    ];
  }

  return [
    {
      title: `${form.population}${form.westernDisease}关键方药/组分作用链条重建`,
      value: `围绕${directionA}明确“为什么有效”，有助于形成理论创新与机制创新并重的主线。`,
      researchIdea: `以${metricA}为抓手，从活性成分、靶点、通路到表型改善构建完整作用链。`,
      priority: '高优先级',
      safetyFocus: '同步梳理关键组分的毒理、安全窗和潜在脱靶风险，确保机制解释不脱离临床安全边界。',
      economicFocus: '补充关键组分来源稳定性、实验成本和后续转化可及性，评估机制研究的现实投入。'
    },
    {
      title: directionB,
      value: `将${directionB}纳入机制研究，可增强方法学创新和证据整合深度。`,
      researchIdea: `基于${metricB}建立跨层证据评分框架，对网络药理、实验验证和临床指标进行整合排序。`,
      priority: '高优先级',
      safetyFocus: '在跨层评分框架中纳入安全性证据权重，比较不同机制路径在有效性与风险之间的平衡情况。',
      economicFocus: '并列展示实验难度、资源投入和转化成本，支持后续课题优先级排序。'
    },
    {
      title: directionC,
      value: `以${directionC}延伸应用创新，可把基础机制更顺畅地转译到临床场景。`,
      researchIdea: `围绕${metricC}把机制发现翻译成成人长期管理、复发控制或转化应用建议。`,
      priority: '中优先级',
      safetyFocus: '针对具体应用场景补充适用人群、安全监测和风险提示，使转化路径更完整。',
      economicFocus: '从应用场景出发评估资源投入、实施成本和预期收益，增强课题的落地说明。'
    }
  ];
}

function uniqueResearchPoints(points: ResearchInnovationPointItem[]) {
  const map = new Map<string, ResearchInnovationPointItem>();
  points.forEach((point) => {
    const key = point.title.trim();
    if (key && !map.has(key)) {
      map.set(key, point);
    }
  });
  return Array.from(map.values()).slice(0, 3);
}

function appendSentence(base: string, extra: string) {
  const primary = pickText(base).trim();
  const secondary = pickText(extra).trim();
  if (!primary) return secondary;
  if (!secondary || primary.includes(secondary)) return primary;
  return `${primary}${/[。！？]$/.test(primary) ? '' : '。'}${secondary}`;
}

function rebuildResearchPoints(
  result: ResearchInnovationAnalysisResponse,
  breakdown: ResearchInnovationStructuredBreakdown
): ResearchInnovationPointItem[] {
  const defaults = buildDefaultResearchPoints(breakdown);
  const sourcePoints = result.researchPoints?.length ? result.researchPoints : defaults;
  const rebuilt = defaults.map((fallbackPoint, index) => {
    const sourcePoint = sourcePoints[index] ?? fallbackPoint;
    const direction = breakdown.researchDirections[index] || breakdown.researchDirections[0] || fallbackPoint.title;
    const metric = breakdown.evaluationMetrics[index] || breakdown.evaluationMetrics[0] || '';
    const claim = breakdown.innovationClaims[index] || breakdown.innovationClaims[0] || '';
    return {
      title: pickText(sourcePoint.title, fallbackPoint.title),
      value: appendSentence(
        pickText(sourcePoint.value, fallbackPoint.value),
        `与已确认研究方向“${direction}”保持一致${claim ? `，并重点承接“${claim}”这一创新主张` : ''}。`
      ),
      researchIdea: appendSentence(
        pickText(sourcePoint.researchIdea, fallbackPoint.researchIdea),
        metric ? `后续验证建议优先围绕${metric}展开。` : ''
      ),
      priority: pickText(sourcePoint.priority, fallbackPoint.priority),
      safetyFocus: pickText(sourcePoint.safetyFocus, fallbackPoint.safetyFocus),
      economicFocus: pickText(sourcePoint.economicFocus, fallbackPoint.economicFocus)
    };
  });
  return uniqueResearchPoints(rebuilt.length ? rebuilt : defaults);
}

function buildIntegratedSafetyAnalysis(points: ResearchInnovationPointItem[], fallback: string) {
  const focus = points.map((point, index) => `${index + 1}）${point.safetyFocus}`).filter(Boolean);
  const merged = focus.length ? `围绕已确认的 3 个研究点，安全性研究建议分别从${focus.join('；')}。` : '';
  return pickText(merged, fallback, '完成分析后，这里会输出安全性研究建议。');
}

function buildIntegratedEconomicAnalysis(points: ResearchInnovationPointItem[], fallback: string) {
  const focus = points.map((point, index) => `${index + 1}）${point.economicFocus}`).filter(Boolean);
  const merged = focus.length ? `围绕已确认的 3 个研究点，经济学研究建议分别从${focus.join('；')}。` : '';
  return pickText(merged, fallback, '完成分析后，这里会输出经济性研究建议。');
}

function buildHotspotSuggestionsFromBreakdown(
  breakdown: ResearchInnovationStructuredBreakdown,
  fallback: string[]
) {
  const suggestions = [
    breakdown.researchDirections[0]
      ? `建议优先把“${breakdown.researchDirections[0]}”写入课题摘要与立项背景，作为主热点方向。`
      : '',
    breakdown.innovationClaims[0]
      ? `建议围绕“${breakdown.innovationClaims[0]}”组织创新表达，避免热点表述过于分散。`
      : '',
    breakdown.evaluationMetrics[0]
      ? `建议优先选择能够直接支持${breakdown.evaluationMetrics[0]}的字段和指标，增强热点方向的数据落地性。`
      : '',
    ...fallback
  ]
    .map((item) => item.trim())
    .filter(Boolean);
  return Array.from(new Set(suggestions)).slice(0, 5);
}

function buildRecommendationConclusionFromBreakdown(
  points: ResearchInnovationPointItem[],
  breakdown: ResearchInnovationStructuredBreakdown,
  fallback: string
) {
  const preferredPoint = points[0]?.title || form.researchType;
  const claim = breakdown.innovationClaims[0] || '当前创新主张';
  const metric = breakdown.evaluationMetrics[0] || '关键评价指标';
  return pickText(
    `综合已确认的结构化拆解内容，当前最优先推荐将“${preferredPoint}”作为主研究点推进；该方向既能承接“${claim}”这一核心创新表达，又能够围绕${metric}形成较完整的验证路径，适合作为后续立项和成果输出的优先方案。`,
    fallback,
    '完成分析后，这里会给出优先推荐方向。'
  );
}

function sourceStatusLabel(status: string) {
  if (status === 'queued') return '排队中';
  if (status === 'running') return '执行中';
  if (status === 'success') return '已完成';
  if (status === 'danger' || status === 'failed') return '失败';
  if (status === 'warning') return '待处理';
  return '处理中';
}

function taskStatusLabel(status: string) {
  if (status === 'queued') return '排队中';
  if (status === 'running') return '分析中';
  if (status === 'completed') return '已完成';
  if (status === 'failed') return '失败';
  return '处理中';
}

function formatNowLabel() {
  const now = new Date();
  const parts = [now.getFullYear(), `${now.getMonth() + 1}`.padStart(2, '0'), `${now.getDate()}`.padStart(2, '0')];
  const time = [`${now.getHours()}`.padStart(2, '0'), `${now.getMinutes()}`.padStart(2, '0')];
  return `${parts.join('-')} ${time.join(':')}`;
}

function buildHistoryTitle(payload: ResearchInnovationFormPayload) {
  return payload.westernDisease || payload.researchDisease || '科研创新分析';
}

function buildHistorySubtitle(payload: ResearchInnovationFormPayload) {
  return `${payload.syndromePattern || PLACEHOLDER} / ${payload.researchType || PLACEHOLDER}`;
}

function toHistoryTaskFromDetail(detail: {
  taskId: string;
  status: ResearchInnovationTaskHistoryItem['status'];
  generatedAt: string;
  updatedAt: string;
  form: ResearchInnovationFormPayload;
  result: ResearchInnovationAnalysisResponse | null;
}) {
  const existing = historyTasks.value.find((item) => item.taskId === detail.taskId);
  return {
    taskId: detail.taskId,
    title: buildHistoryTitle(detail.form),
    subtitle: buildHistorySubtitle(detail.form),
    status: detail.status,
    generatedAt: detail.generatedAt,
    updatedAt: detail.updatedAt,
    literatureCount: existing?.literatureCount ?? detail.result?.corpusProfile?.literatureCount ?? 0
  } satisfies ResearchInnovationTaskHistoryItem;
}

function upsertHistoryTask(task: ResearchInnovationTaskHistoryItem) {
  const next = historyTasks.value.filter((item) => item.taskId !== task.taskId);
  historyTasks.value = [task, ...next];
}

async function runAnalysis() {
  if (!literatureFiles.value.length) {
    ElMessage.warning('请至少上传一份文献文件');
    return;
  }

  analysisLoading.value = true;
  analysisError.value = '';
  analysisResult.value = null;
  confirmedStructuredBreakdown.value = null;
  selectedHistoryTaskId.value = '';
  form.reportMode = autoReportMode.value;
  form.innovationClaim = autoInnovationClaim.value;
  activeView.value = 'report';

  try {
    const response = await submitResearchInnovationTask(buildRequestPayload(), literatureFiles.value.map((item) => item.file));
    currentTaskId.value = response.taskId;
    currentTaskStatus.value = response.status;
    selectedHistoryTaskId.value = response.taskId;
    taskMessage.value = response.message;
    upsertHistoryTask({
      taskId: response.taskId,
      title: buildHistoryTitle(buildRequestPayload()),
      subtitle: buildHistorySubtitle(buildRequestPayload()),
      status: response.status,
      generatedAt: formatNowLabel(),
      updatedAt: formatNowLabel(),
      literatureCount: literatureFiles.value.length
    });
    startPolling(response.taskId);
    await loadHistoryTasks();
  } catch (error) {
    console.error(error);
    analysisLoading.value = false;
    analysisError.value = error instanceof Error ? error.message : '科研创新性分析提交失败，请稍后重试';
    ElMessage.error(analysisError.value || '科研创新性分析提交失败，请稍后重试');
  }
}

async function loadHistoryTasks() {
  historyLoading.value = true;
  try {
    historyTasks.value = await fetchResearchInnovationTasks();
  } catch (error) {
    console.error(error);
  } finally {
    historyLoading.value = false;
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
    const detail = await fetchResearchInnovationTask(taskId);
    selectedHistoryTaskId.value = detail.taskId;
    currentTaskId.value = detail.taskId;
    currentTaskStatus.value = detail.status;
    taskMessage.value = detail.message;
    applyForm(detail.form);
    upsertHistoryTask(toHistoryTaskFromDetail(detail));
    if (detail.result) {
      analysisResult.value = detail.result;
    }
    if (detail.status === 'completed' || detail.status === 'failed') {
      analysisLoading.value = false;
      confirmingBreakdown.value = false;
      stopPolling();
      await loadHistoryTasks();
      if (detail.status === 'completed') {
        ElMessage.success(detail.message || '科研创新性分析任务已完成');
      }
      if (detail.status === 'failed' && !detail.result) {
        analysisError.value = detail.message;
      }
    }
  } catch (error) {
    console.error(error);
    analysisLoading.value = false;
    confirmingBreakdown.value = false;
    analysisError.value = error instanceof Error ? error.message : '获取任务状态失败';
    stopPolling();
  }
}

async function openHistoryTask(taskId: string) {
  analysisError.value = '';
  analysisLoading.value = false;
  confirmingBreakdown.value = false;
  analysisResult.value = null;
  stopPolling();
  try {
    const detail = await fetchResearchInnovationTask(taskId);
    selectedHistoryTaskId.value = detail.taskId;
    currentTaskId.value = detail.taskId;
    currentTaskStatus.value = detail.status;
    taskMessage.value = detail.message;
    applyForm(detail.form);
    upsertHistoryTask(toHistoryTaskFromDetail(detail));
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
    await deleteResearchInnovationTask(taskId);
    if (selectedHistoryTaskId.value === taskId) {
      analysisResult.value = null;
      selectedHistoryTaskId.value = '';
      taskMessage.value = '';
      currentTaskId.value = '';
      currentTaskStatus.value = '';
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

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

async function exportWordDocx() {
  if (!canExportFullReport.value || !effectiveAnalysisResult.value) {
    ElMessage.warning('请先确认拆解并完成后续分析，再导出 Word');
    return;
  }

  exportLoading.value = true;
  try {
    const { blob, fileName } = await exportResearchInnovationDocx({
      ...form,
      literatureFileNames: literatureFiles.value.map((item) => item.name),
      result: effectiveAnalysisResult.value
    });
    triggerBlobDownload(blob, fileName);
    ElMessage.success('Word 已开始下载');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : 'Word 导出失败');
  } finally {
    exportLoading.value = false;
  }
}

function applyForm(payload: ResearchInnovationFormPayload) {
  Object.assign(form, payload);
}

function buildWordResearchTopic(payload: ResearchInnovationFormPayload) {
  const population = payload.population.includes('成年人') ? '成人' : pickText(payload.population, '研究对象');
  const westernDisease = pickText(payload.westernDisease, payload.researchDisease, '研究对象');
  const tcmDisease = pickText(payload.tcmDisease);
  const syndromePattern = pickText(payload.syndromePattern);
  const diseaseText = tcmDisease && tcmDisease !== westernDisease ? `${westernDisease}（${tcmDisease}）` : westernDisease;
  return `${population}${diseaseText}${syndromePattern}的${pickText(payload.researchType, '科研创新性分析')}研究`;
}

function buildWordPreviewSections(result: ResearchInnovationAnalysisResponse, confirmed = false) {
  return [
    {
      title: '研究内容概述',
      paragraphs: [
        `本报告围绕“${buildWordResearchTopic(form)}”开展科研创新性分析，以${pickText(form.outputUsage, '科研储备')}为主要应用场景，重点判断该方向是否具备进一步立项、发表与持续研究的创新空间。`,
        `从当前文献基础看，${joinWordSummary([result.corpusProfile.evidenceSummary, result.corpusProfile.dataSupportSummary])}。其中，文献资料主要提示${joinWordSummary(result.corpusProfile.literatureSignals)}。`,
        `综合结构化拆解结果，当前研究目标主要聚焦${joinWordSummary(result.structuredBreakdown.researchGoals)}；拟优先推进的研究方向包括${joinWordSummary(result.structuredBreakdown.researchDirections)}；建议重点观察${joinWordSummary(result.structuredBreakdown.evaluationMetrics)}，并将${joinWordSummary(result.structuredBreakdown.innovationClaims)}作为创新主张的重点论证内容。`
      ]
    },
    {
      title: '研究现状总结',
      paragraphs: confirmed
        ? [
            `现有研究已较充分覆盖的内容主要包括：${joinWordSummary(result.researchStatusSummary.wellStudied)}。`,
            `近阶段呈现升温趋势的热点内容主要包括：${joinWordSummary(result.researchStatusSummary.risingHotspots)}。`,
            `目前证据相对较少但具备继续延展潜力的内容主要包括：${joinWordSummary(result.researchStatusSummary.promisingLowEvidence)}。`,
            `不同研究之间仍存在一定分歧的重点问题主要包括：${joinWordSummary(result.researchStatusSummary.controversies)}。`
          ]
        : ['请先确认研究目标等结构化拆解内容，随后系统会在本节生成研究现状总结。']
    },
    {
      title: '结论与优先推荐方向',
      paragraphs: [
        confirmed
          ? pickText(result.recommendationConclusion, '暂无')
          : '请先确认研究目标等结构化拆解内容，随后系统会在本节生成优先推荐方向。'
      ]
    },
    {
      title: '创新性分析',
      paragraphs: confirmed
        ? result.innovationAssessments.flatMap((item) => [
            `（${dimensionOrder(item.dimension)}）${item.dimension}`,
            `已有研究主要集中于：${item.existingResearch}`,
            `从创新程度判断：${item.innovationDegreeAnalysis}`,
            `从可行性判断：${item.feasibilityAnalysis}`,
            `综合建议：${item.recommendation}`
          ])
        : ['请先确认研究目标等结构化拆解内容，随后系统会在本节生成创新性分析。']
    },
    {
      title: '可研究点及其对应科研思路',
      paragraphs: confirmed
        ? result.researchPoints.flatMap((point, index) => [
            `${index + 1}. 研究点：${point.title}`,
            `优先级判断：${point.priority}`,
            `研究价值说明：${point.value}`,
            `可采用的科研思路：${point.researchIdea}`,
            `对应安全性研究：${pickText(point.safetyFocus, '暂无')}`,
            `对应经济学研究：${pickText(point.economicFocus, '暂无')}`
          ])
        : ['请先确认研究目标等结构化拆解内容，随后系统会在本节生成可研究点及科研思路。']
    },
    {
      title: '安全性研究',
      paragraphs: [confirmed ? pickText(result.safetyAnalysis, '暂无') : '请先确认研究目标等结构化拆解内容，随后系统会在本节生成安全性研究建议。']
    },
    {
      title: '经济性研究',
      paragraphs: [confirmed ? pickText(result.economicAnalysis, '暂无') : '请先确认研究目标等结构化拆解内容，随后系统会在本节生成经济性研究建议。']
    },
    {
      title: '当前研究热点结合建议',
      paragraphs: confirmed
        ? result.hotspotSuggestions.length
          ? result.hotspotSuggestions
          : ['暂无']
        : ['请先确认研究目标等结构化拆解内容，随后系统会在本节生成热点结合建议。']
    }
  ];
}

function joinWordSummary(items: string[]) {
  const cleaned = items
    .map((item) => (item?.trim?.() ?? '').replace(/[；;。.!！?？、，,]+$/g, ''))
    .filter((item) => item.length > 0);
  return cleaned.length ? cleaned.join('；') : '暂无';
}

function dimensionOrder(dimension: string) {
  if (dimension === '理论创新') return '一';
  if (dimension === '方法创新') return '二';
  if (dimension === '应用创新') return '三';
  return '一';
}

function assessmentHeading(dimension: string) {
  return `（${dimensionOrder(dimension)}）${dimension}`;
}

function formatWordSectionTitle(title: string, index?: number) {
  const order = typeof index === 'number' ? ['一', '二', '三', '四', '五', '六', '七', '八', '九'][index] : '';
  return order ? `${order}、${title}` : title;
}

function pickText(...values: Array<string | undefined | null>) {
  return values.find((value) => typeof value === 'string' && value.trim().length) || '';
}
</script>

<style scoped>
.innovation-page {
  min-height: 100vh;
  padding: 12px;
  background: linear-gradient(180deg, #f5f6f8 0%, #eef2f6 100%);
}

.innovation-shell {
  width: min(1520px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.innovation-topbar {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(28, 53, 82, 0.1);
  box-shadow: 0 10px 24px rgba(32, 45, 64, 0.06);
}

.innovation-topbar-main {
  max-width: 900px;
}

.innovation-topbar-main h1 {
  margin: 2px 0 4px;
  font-size: 28px;
  line-height: 1.18;
  color: #1d2f43;
}

.innovation-topbar-main p {
  margin: 0;
  color: #667788;
  line-height: 1.6;
}

.innovation-topbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 6px;
}

.innovation-eyebrow,
.innovation-section-eyebrow,
.innovation-summary-kicker,
.innovation-block-kicker {
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #5e7389;
  font-weight: 700;
}

.innovation-alert {
  margin: 0;
}

.innovation-workspace {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 8px;
}

.innovation-sidebar,
.innovation-results-panel {
  border-radius: 14px;
  border: 1px solid rgba(28, 53, 82, 0.1);
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 10px 24px rgba(32, 45, 64, 0.06);
}

.innovation-sidebar {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.innovation-sidebar-head,
.innovation-results-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: flex-start;
}

.innovation-sidebar-head h2,
.innovation-results-head h2 {
  margin: 4px 0 0;
  color: #1f3043;
  font-size: 20px;
  line-height: 1.3;
  font-weight: 800;
}

.innovation-section-title,
.innovation-word-section h3 {
  margin: 4px 0 0;
  color: #1f3043;
  font-size: 18px;
  line-height: 1.35;
  font-weight: 800;
}

.innovation-breakdown-card h3,
.innovation-status-card h3,
.innovation-assessment-card h3,
.innovation-point-card h3,
.innovation-profile-card h3,
.innovation-support-title,
.innovation-upload-panel-head h3 {
  margin: 4px 0 0;
  color: #1f3043;
  font-size: 16px;
  line-height: 1.4;
  font-weight: 700;
}

.innovation-form-wrap,
.innovation-upload-card,
.innovation-history-card,
.innovation-summary-card,
.innovation-status-item,
.innovation-profile-card,
.innovation-breakdown-card,
.innovation-status-card,
.innovation-assessment-card,
.innovation-support-card,
.innovation-point-card {
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(247, 249, 252, 0.86);
}

.innovation-form-wrap {
  padding: 12px;
}

.innovation-form {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.innovation-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 10px;
}

.innovation-mode-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.innovation-upload-card,
.innovation-history-card,
.innovation-summary-card {
  padding: 12px;
}

.innovation-upload-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  margin-top: 10px;
  align-items: stretch;
}

.innovation-upload-panel {
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(255, 255, 255, 0.68);
  padding: 12px;
}

.innovation-upload-panel-head {
  min-height: 92px;
}

.innovation-upload-panel-head h3 {
  margin: 0;
}

.innovation-upload-panel-head p {
  margin: 4px 0 0;
  color: #6c7f92;
  font-size: 12px;
  line-height: 1.5;
}

.innovation-upload-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
}

.innovation-upload-action-button,
.innovation-upload-clear-button {
  width: 100%;
}

.innovation-upload-actions :deep(.el-button) {
  width: 100%;
  min-height: 44px;
  margin-left: 0;
}

.innovation-hidden-input {
  display: none;
}

.innovation-upload-footer {
  margin-top: 12px;
}

.innovation-upload-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}

.innovation-upload-empty-state {
  display: grid;
  place-items: center;
  min-height: 64px;
  margin-top: 10px;
  padding: 12px;
  border-radius: 12px;
  border: 1px dashed rgba(28, 53, 82, 0.14);
  background: rgba(248, 251, 252, 0.92);
  color: #6f8090;
  font-size: 13px;
  line-height: 1.5;
  text-align: center;
}

.innovation-upload-item {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(28, 53, 82, 0.08);
}

.innovation-upload-item-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.innovation-upload-item-main strong {
  color: #203447;
  font-size: 13px;
}

.innovation-upload-item-main span,
.innovation-empty-copy,
.innovation-task-note,
.innovation-sidebar-utility,
.innovation-status-item p,
.innovation-profile-card p,
.innovation-breakdown-card li,
.innovation-status-card li,
.innovation-assessment-card p,
.innovation-support-card p,
.innovation-point-card p,
.innovation-word-section p {
  color: #667788;
  line-height: 1.6;
  font-size: 13px;
}

.innovation-task-note {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.innovation-task-submit-copy {
  color: #35536d;
  font-weight: 600;
}

.innovation-history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.innovation-history-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: stretch;
  padding: 8px;
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(255, 255, 255, 0.92);
}

.innovation-history-item.active {
  border-color: rgba(74, 119, 181, 0.28);
  box-shadow: 0 0 0 3px rgba(74, 119, 181, 0.08);
}

.innovation-history-main,
.innovation-history-delete {
  border: 0;
  background: transparent;
  cursor: pointer;
}

.innovation-history-main {
  text-align: left;
  padding: 0;
}

.innovation-history-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
}

.innovation-history-top strong {
  color: #203447;
  font-size: 13px;
}

.innovation-history-top span,
.innovation-history-sub,
.innovation-history-meta {
  color: #6b7c8e;
  font-size: 12px;
  line-height: 1.5;
}

.innovation-history-status-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.innovation-history-status-wrap i {
  font-style: normal;
}

.innovation-history-status {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  background: rgba(145, 157, 171, 0.14);
  color: #6b7a89;
  font-size: 11px;
  font-style: normal;
  font-weight: 700;
  white-space: nowrap;
}

.innovation-history-status.is-queued,
.innovation-history-status.is-running {
  background: rgba(216, 151, 32, 0.16);
  color: #a3670f;
}

.innovation-history-status.is-completed {
  background: rgba(46, 125, 50, 0.14);
  color: #2e7d32;
}

.innovation-history-status.is-failed {
  background: rgba(198, 40, 40, 0.14);
  color: #b43d3d;
}

.innovation-task-status {
  flex: 0 0 auto;
}

.innovation-history-sub,
.innovation-history-meta {
  margin-top: 4px;
}

.innovation-history-delete {
  width: 32px;
  min-width: 32px;
  border: 0;
  border-radius: 10px;
  background: rgba(171, 78, 78, 0.08);
  color: #8e4949;
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease;
}

.innovation-history-delete:hover:not(:disabled) {
  background: rgba(171, 78, 78, 0.14);
}

.innovation-history-delete:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.innovation-upload-remove {
  border: 0;
  background: transparent;
  color: #7b8b99;
  cursor: pointer;
}

.innovation-run-button {
  width: 100%;
  margin-top: 8px;
}

.innovation-summary-copy {
  margin-top: 8px;
  color: #4e6273;
  line-height: 1.7;
  font-size: 14px;
}

.innovation-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.innovation-chip,
.innovation-priority-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(47, 95, 143, 0.12);
  color: #315674;
  font-size: 12px;
  font-weight: 700;
}

.innovation-chip.muted {
  background: rgba(145, 157, 171, 0.14);
  color: #68798a;
}

.innovation-sidebar-utility {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 0 2px;
}

.innovation-status-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.innovation-status-item {
  padding: 10px 12px;
}

.innovation-status-item-top,
.innovation-point-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
}

.innovation-status-chip {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  background: rgba(145, 157, 171, 0.14);
  color: #6b7a89;
  font-size: 11px;
  font-weight: 700;
}

.innovation-status-chip.is-success {
  background: rgba(46, 125, 50, 0.14);
  color: #2e7d32;
}

.innovation-status-chip.is-warning,
.innovation-status-chip.is-running {
  background: rgba(216, 151, 32, 0.16);
  color: #a3670f;
}

.innovation-status-chip.is-danger,
.innovation-status-chip.is-failed {
  background: rgba(198, 40, 40, 0.14);
  color: #b43d3d;
}

.innovation-results-panel {
  padding: 14px;
}

.innovation-results-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.innovation-word-cover {
  margin: 0 0 12px;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: linear-gradient(180deg, rgba(247, 249, 252, 0.96), rgba(255, 255, 255, 0.96));
}

.innovation-word-cover-title {
  color: #203447;
  font-size: 18px;
  line-height: 1.35;
  font-weight: 800;
}

.innovation-word-cover-line {
  margin-top: 6px;
  color: #5e7082;
  line-height: 1.6;
}

.innovation-report-section + .innovation-report-section {
  margin-top: 16px;
}

.innovation-overview-card {
  padding: 16px 18px;
  border-radius: 16px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: linear-gradient(180deg, rgba(247, 249, 252, 0.94), rgba(255, 255, 255, 0.98));
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.04);
}

.innovation-overview-card p {
  margin: 0;
  color: #40576d;
  font-size: 14px;
  line-height: 1.8;
}

.innovation-overview-card p + p {
  margin-top: 10px;
}

.innovation-overview-card .innovation-chip-row {
  margin-top: 12px;
}

.innovation-subsection-title {
  margin: 14px 0 10px;
  color: #3a5874;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.innovation-breakdown-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.innovation-breakdown-note {
  margin: 0;
  color: #617990;
  font-size: 12px;
  line-height: 1.6;
}

.innovation-breakdown-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.innovation-profile-grid,
.innovation-breakdown-grid,
.innovation-status-grid,
.innovation-assessment-grid,
.innovation-support-grid,
.innovation-points-grid {
  display: grid;
  gap: 12px;
}

.innovation-profile-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.innovation-breakdown-grid,
.innovation-status-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.innovation-assessment-grid,
.innovation-points-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.innovation-support-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.innovation-profile-card,
.innovation-breakdown-card,
.innovation-status-card,
.innovation-assessment-card,
.innovation-support-card,
.innovation-point-card {
  padding: 14px;
}

.innovation-support-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.innovation-support-card--full {
  width: 100%;
  margin-bottom: 14px;
}

.innovation-bullet-list {
  margin: 10px 0 0;
  padding-left: 18px;
}

.innovation-word-preview {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.innovation-word-section {
  padding: 14px;
  border-radius: 12px;
  background: rgba(247, 249, 252, 0.86);
  border: 1px solid rgba(28, 53, 82, 0.08);
}

.innovation-support-copy,
.innovation-support-list li {
  color: #667788;
  font-size: 13px;
  line-height: 1.7;
}

.innovation-support-copy {
  margin: 0;
}

.innovation-support-list {
  margin-top: 0;
}

.innovation-support-list li + li {
  margin-top: 6px;
}

.innovation-page :deep(.el-form-item__label) {
  color: #45637f;
  font-weight: 700;
}

.innovation-page :deep(.el-input__wrapper),
.innovation-page :deep(.el-select__wrapper),
.innovation-page :deep(.el-textarea__inner) {
  background: #ffffff;
  color: #243246;
  border-radius: 12px;
  box-shadow: 0 0 0 1px rgba(28, 53, 82, 0.1) inset;
}

.innovation-page :deep(.el-input__inner),
.innovation-page :deep(.el-select__selected-item),
.innovation-page :deep(.el-textarea__inner) {
  color: #243246;
}

.innovation-page :deep(.el-input__inner::placeholder),
.innovation-page :deep(.el-textarea__inner::placeholder),
.innovation-page :deep(.el-select__placeholder) {
  color: #8a97a6;
}

.innovation-page :deep(.el-input__wrapper.is-focus),
.innovation-page :deep(.el-select__wrapper.is-focused),
.innovation-page :deep(.el-textarea__inner:focus) {
  box-shadow:
    0 0 0 1px rgba(74, 119, 181, 0.32) inset,
    0 0 0 3px rgba(74, 119, 181, 0.08);
}

.innovation-page :deep(.el-tabs__nav-wrap::after) {
  background-color: rgba(28, 53, 82, 0.12);
}

.innovation-page :deep(.el-tabs__item) {
  height: 42px;
  font-weight: 700;
}

@media (max-width: 1280px) {
  .innovation-workspace {
    grid-template-columns: 1fr;
  }

  .innovation-profile-grid,
  .innovation-assessment-grid,
  .innovation-points-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .innovation-page {
    padding: 8px;
  }

  .innovation-topbar,
  .innovation-results-panel,
  .innovation-sidebar {
    padding: 12px;
  }

  .innovation-topbar {
    flex-direction: column;
  }

  .innovation-topbar-actions,
  .innovation-results-actions,
  .innovation-upload-actions {
    width: 100%;
  }

  .innovation-form-grid,
  .innovation-upload-grid,
  .innovation-profile-grid,
  .innovation-breakdown-grid,
  .innovation-status-grid,
  .innovation-assessment-grid,
  .innovation-support-grid,
  .innovation-points-grid {
    grid-template-columns: 1fr;
  }
}
</style>
