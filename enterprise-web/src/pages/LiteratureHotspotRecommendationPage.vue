<template>
  <div class="literature-agent-page">
    <div class="literature-agent-shell">
      <header class="literature-agent-topbar panel light">
        <div class="literature-agent-topbar-main">
          <div class="literature-agent-eyebrow">智能体工作台 / 研究热点推荐相关文献智能体</div>
          <h1>研究热点推荐相关文献智能体</h1>
        </div>

        <div class="literature-agent-topbar-actions">
          <el-button plain @click="router.push('/webchat/research-agents')">
            <el-icon><ArrowLeft /></el-icon>
            返回导航首页
          </el-button>
          <el-button @click="resetForm">
            <el-icon><RefreshRight /></el-icon>
            恢复默认表单
          </el-button>
          <el-button plain @click="showSourceDialog = true">
            检索数据源
          </el-button>
        </div>
      </header>

      <ResearchAgentNavStrip active-key="hotspot" />

      <el-alert
        v-if="searchError"
        class="literature-alert"
        type="warning"
        :closable="false"
        show-icon
        :title="searchError"
      />

      <section class="literature-workspace">
        <aside class="panel light literature-sidebar">
          <div class="literature-sidebar-head">
            <div>
              <div class="literature-section-eyebrow">研究设定</div>
              <h2>当前任务口径</h2>
            </div>
            <el-button text @click="showFilters = !showFilters">
              {{ showFilters ? '收起表单' : '展开表单' }}
            </el-button>
          </div>

          <el-collapse-transition>
            <div v-show="showFilters" class="literature-sidebar-form-wrap">
              <el-form label-position="top" class="literature-form">
                <div class="literature-form-grid">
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
                  <el-form-item label="核心要素">
                    <el-input v-model="form.coreElements" />
                  </el-form-item>
                  <el-form-item label="限定检索时间范围">
                    <el-input v-model="form.timeRange" />
                  </el-form-item>
                  <el-form-item label="检索文献类型" class="literature-form-item-wide">
                    <el-input v-model="form.literatureTypes" type="textarea" :rows="2" resize="none" />
                  </el-form-item>
                </div>

                <el-form-item label="限定研究设计类型">
                  <el-input v-model="form.studyDesignTypes" type="textarea" :rows="3" resize="none" />
                </el-form-item>
              </el-form>

              <div class="literature-sidebar-search">
                <el-button type="primary" :loading="searchLoading" @click="runRealSearch">
                  <el-icon><Search /></el-icon>
                  开始搜索
                </el-button>
              </div>
            </div>
          </el-collapse-transition>

          <div class="literature-profile-card">
            <div class="literature-profile-kicker">任务摘要</div>
            <div class="literature-profile-summary">{{ displayedDirectionSummary }}</div>
            <div class="literature-chip-row">
              <span v-for="chip in directionChips" :key="chip" class="literature-chip">{{ chip }}</span>
            </div>
          </div>

          <div v-if="selectedHistoryTaskId || selectedTaskStatus !== 'idle'" class="literature-task-state-card">
            <div class="literature-task-state-top">
              <strong>任务状态</strong>
              <span class="literature-task-state-badge" :class="`is-${selectedTaskStatus}`">
                {{ taskStatusLabel(selectedTaskStatus) }}
              </span>
            </div>
            <div class="literature-task-state-message">
              {{ selectedTaskMessage || '任务已接入后台执行，页面切换后也会继续保留状态。' }}
            </div>
            <div class="literature-task-state-meta">
              <span v-if="selectedTaskGeneratedAt">生成：{{ selectedTaskGeneratedAt }}</span>
              <span v-if="selectedTaskUpdatedAt">更新：{{ selectedTaskUpdatedAt }}</span>
            </div>
          </div>

          <div class="literature-sidebar-utility">
            <span>已返回 {{ hotspotResultCount }}/5 个热点</span>
            <span>真实文献 {{ realPaperResultCount }}/25</span>
            <span v-if="placeholderPaperCount > 0">待补充 {{ placeholderPaperCount }}</span>
            <span v-if="generatedAt">最近生成：{{ generatedAt }}</span>
          </div>

          <div class="literature-sidebar-history">
            <ResearchTaskHistoryList
              :items="historyTaskItems"
              :active-id="selectedHistoryTaskId"
              empty-text="暂无历史任务，完成一次真实搜索后会自动记录。"
              @open="openHistoryTask($event.taskId)"
              @delete-task="removeHistoryTask($event)"
            />
          </div>

          <div class="literature-sidebar-framework">
            <div class="literature-sidebar-block-title">推荐逻辑</div>
            <div class="literature-priority-list compact">
              <article
                v-for="(item, index) in literaturePriorityFramework"
                :key="item"
                class="literature-priority-card"
              >
                <span class="literature-priority-index">0{{ index + 1 }}</span>
                <div>{{ item }}</div>
              </article>
            </div>
          </div>
        </aside>

        <section class="panel light literature-results-panel">
          <div class="literature-results-head">
            <div>
              <div class="literature-section-eyebrow">结果面板</div>
              <h2>研究热点推荐相关文献分析报告</h2>
            </div>
            <div class="literature-results-actions">
              <el-button plain @click="showSourceDialog = true">
                检索数据源
              </el-button>
              <el-button :loading="exportLoading" :disabled="!hasResult" @click="downloadWordDoc">
                <el-icon><Download /></el-icon>
                下载 Word
              </el-button>
            </div>
          </div>

          <section v-if="showPendingState" class="literature-pending-card">
            <div class="literature-section-eyebrow">任务执行中</div>
            <h3>结构化分析框架已生成</h3>
            <p>{{ selectedTaskMessage || '系统正在执行真实检索，并同步整理结构化分析与正文预览内容。' }}</p>
          </section>

          <el-tabs v-model="activeView" class="literature-results-tabs">
            <el-tab-pane label="结构化分析" name="report">
              <section class="literature-report-stage">
                <section class="literature-report-section">
                  <div class="literature-report-title">研究背景与总体证据格局</div>
                  <article class="literature-hotspot-meta-block literature-report-intro-card">
                    <p v-for="paragraph in reportOpeningParagraphs" :key="paragraph">{{ paragraph }}</p>
                  </article>
                </section>

                <section class="literature-report-section">
                  <div class="literature-report-title">重点研究热点与代表文献</div>

                  <div class="literature-hotspot-nav literature-hotspot-nav-report">
                    <button
                      v-for="hotspot in displayedHotspots"
                      :key="hotspot.id"
                      type="button"
                      class="literature-hotspot-nav-card"
                      :class="{ active: selectedHotspot?.id === hotspot.id }"
                      @click="selectHotspot(hotspot.id)"
                    >
                      <span>热点 {{ hotspot.order }}</span>
                      <strong>{{ hotspot.title }}</strong>
                      <small>{{ hotspot.focus }}</small>
                    </button>
                  </div>

                  <template v-if="selectedHotspot && selectedStructuredHotspotSection">
                    <section class="literature-hotspot-hero">
                      <div class="literature-hotspot-title-wrap">
                        <div>
                          <h3>{{ selectedStructuredHotspotSection.sectionTitle }}</h3>
                          <p>{{ selectedStructuredHotspotSection.narrative }}</p>
                        </div>
                      </div>
                      <div class="literature-hotspot-focus">
                        <span>Focus</span>
                        <strong>{{ selectedHotspot.focus }}</strong>
                      </div>
                    </section>

                    <div class="literature-hotspot-note">
                      当前仅展示“热点 {{ selectedHotspot.order }}”的 5 个文献槽位，其他 4 个热点请点击上方卡片切换查看。
                    </div>

                    <div class="literature-paper-workspace">
                      <div class="literature-paper-list">
                        <article
                          v-for="(paper, index) in selectedHotspot.papers"
                          :key="paper.id"
                          class="literature-paper-list-item"
                          :class="{ active: selectedPaper?.id === paper.id }"
                          role="button"
                          tabindex="0"
                          @click="selectPaper(paper.id)"
                          @keydown.enter.prevent="selectPaper(paper.id)"
                          @keydown.space.prevent="selectPaper(paper.id)"
                        >
                          <div class="literature-paper-list-top">
                            <span class="literature-paper-rank">推荐 {{ index + 1 }}</span>
                            <span class="literature-paper-type">{{ paper.articleType }}</span>
                          </div>
                          <strong>
                            <a
                              v-if="paperViewUrl(selectedHotspot.id, paper)"
                              class="literature-paper-title-link"
                              :href="paperViewUrl(selectedHotspot.id, paper)"
                              target="_blank"
                              rel="noreferrer"
                              @click.stop
                            >
                              {{ paper.title }}
                            </a>
                            <span v-else>{{ paper.title }}</span>
                          </strong>
                          <small>{{ paper.citation }}</small>
                        </article>
                      </div>

                      <article v-if="selectedPaper" class="literature-paper-detail">
                        <div class="literature-paper-top">
                          <span class="literature-paper-type">{{ selectedPaper.articleType }}</span>
                        </div>
                        <h4>
                          <a
                            v-if="paperViewUrl(selectedHotspot.id, selectedPaper)"
                            class="literature-paper-title-link"
                            :href="paperViewUrl(selectedHotspot.id, selectedPaper)"
                            target="_blank"
                            rel="noreferrer"
                          >
                            {{ selectedPaper.title }}
                          </a>
                          <span v-else>{{ selectedPaper.title }}</span>
                        </h4>
                        <div class="literature-paper-citation">{{ selectedPaper.citation }}</div>
                        <div class="literature-paper-meta">
                          <span>研究设计：{{ selectedPaper.studyDesign }}</span>
                          <span>研究对象：{{ selectedPaper.population }}</span>
                        </div>
                        <div class="literature-paper-takeaway">{{ selectedPaper.takeaway }}</div>
                        <div class="literature-paper-recommend-block">
                          <div class="literature-paper-recommend-title">推荐理由</div>
                          <p>{{ buildPaperApplicationReason(selectedHotspot, selectedPaper) }}</p>
                        </div>
                        <div class="literature-paper-narrative">
                          {{ buildPaperNarrative(selectedHotspot, selectedPaper) }}
                        </div>
                        <div class="literature-paper-reason-grid">
                          <article class="literature-paper-reason-item">
                            <span>研究目标匹配</span>
                            <p>{{ selectedPaper.matchReason }}</p>
                          </article>
                          <article class="literature-paper-reason-item">
                            <span>热点方向匹配</span>
                            <p>{{ selectedPaper.topicReason }}</p>
                          </article>
                          <article class="literature-paper-reason-item">
                            <span>结局指标参考</span>
                            <p>{{ selectedPaper.outcomeReason }}</p>
                          </article>
                          <article class="literature-paper-reason-item">
                            <span>证据等级判断</span>
                            <p>{{ selectedPaper.evidenceReason }}</p>
                          </article>
                          <article class="literature-paper-reason-item">
                            <span>发表时效性</span>
                            <p>{{ selectedPaper.recencyReason }}</p>
                          </article>
                        </div>
                      </article>
                    </div>
                  </template>
                </section>

                <section class="literature-report-section">
                  <div class="literature-report-title">小结</div>
                  <article class="literature-hotspot-meta-block literature-report-intro-card">
                    <p v-for="paragraph in closingParagraphs" :key="paragraph">{{ paragraph }}</p>
                  </article>
                </section>
              </section>
            </el-tab-pane>

            <el-tab-pane label="正文预览" name="word">
              <section class="literature-word-card">
                <div class="literature-word-scroll">
                  <div class="literature-word-paper">
                    <header class="literature-word-paper-header">
                      <h2>研究热点与文献述评</h2>
                    </header>
                    <section
                      v-for="section in displayedWordPreviewSections"
                      :key="section.title"
                      class="literature-word-section"
                    >
                      <h4 v-if="section.title">{{ section.title }}</h4>
                      <p v-for="paragraph in section.paragraphs" :key="paragraph">
                        {{ paragraph }}
                      </p>
                    </section>
                  </div>
                </div>
              </section>
            </el-tab-pane>
          </el-tabs>
        </section>
      </section>

      <el-dialog
        v-model="showSourceDialog"
        title="检索数据源清单"
        width="920px"
        destroy-on-close
        class="literature-source-dialog-shell"
      >
        <div class="literature-source-dialog">
          <section class="literature-source-dialog-section">
            <div class="literature-source-note">
              {{ sourceDialogNote }}
            </div>

            <div v-if="displayedSourceStatuses.length" class="literature-source-list">
              <article v-for="source in displayedSourceStatuses" :key="source.id" class="literature-source-item">
                <div class="literature-source-item-top">
                  <strong>{{ source.label }}</strong>
                  <span class="literature-source-item-badge" :class="`is-${source.status}`">
                    {{ sourceStatusLabel(source.status) }}
                  </span>
                </div>
                <p>{{ source.detail }}</p>
                <div class="literature-source-item-bottom">
                  <span>{{ sourceScopeLabel(source.id) }}</span>
                  <span v-if="source.itemCount != null">条目 {{ source.itemCount }}</span>
                </div>
                <a
                  v-if="source.actionUrl"
                  class="literature-source-item-link"
                  :href="source.actionUrl"
                  target="_blank"
                  rel="noreferrer"
                >
                  {{ source.actionLabel || '打开来源' }}
                </a>
              </article>
            </div>
            <div v-else class="literature-source-empty">
              当前尚未执行检索任务。提交任务后，这里只展示本轮真实访问过的数据源状态，不再预填规划信息。
            </div>
          </section>
        </div>

        <template #footer>
          <div class="literature-source-dialog-footer">
            <el-button @click="showSourceDialog = false">关闭</el-button>
          </div>
        </template>
      </el-dialog>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { ArrowLeft, Download, RefreshRight, Search } from '@element-plus/icons-vue';
import ResearchTaskHistoryList from '../components/ResearchTaskHistoryList.vue';
import ResearchAgentNavStrip from '../components/ResearchAgentNavStrip.vue';
import {
  literaturePriorityFramework,
  literatureSearchFormDefaults
} from './literatureHotspotRecommendationData';
import {
  buildLiteratureHotspotPaperSourceUrl,
  deleteLiteratureHotspotTask,
  exportLiteratureRecommendationsDocx,
  fetchLiteratureHotspotTask,
  fetchLiteratureHotspotTasks,
  submitLiteratureHotspotTask,
  type LiteratureHotspotItem,
  type LiteratureRecommendationResponse,
  type LiteratureRecommendedPaperItem,
  type LiteratureSearchFormPayload,
  type LiteratureSourceStatusItem,
  type LiteratureWordPreviewSectionItem,
  type LiteratureHotspotTaskHistoryItem,
  type LiteratureHotspotTaskStatusResponse
} from '../services/literatureHotspotApi';

const router = useRouter();
const form = reactive({ ...literatureSearchFormDefaults });
const generatedResult = ref<LiteratureRecommendationResponse | null>(null);
const searchLoading = ref(false);
const exportLoading = ref(false);
const searchError = ref('');
const showFilters = ref(true);
const activeView = ref<'report' | 'word'>('report');
const showSourceDialog = ref(false);
const searchSubmitted = ref(false);
const selectedHotspotId = ref('');
const selectedPaperId = ref('');
const submittedDirectionSummary = ref('');
const selectedHistoryTaskId = ref('');
const selectedTaskStatus = ref<'idle' | 'queued' | 'running' | 'completed' | 'failed'>('idle');
const selectedTaskMessage = ref('');
const selectedTaskUpdatedAt = ref('');
const selectedTaskGeneratedAt = ref('');
const historyTasks = ref<LiteratureHotspotTaskHistoryItem[]>([]);
const deletingTaskId = ref('');
const PLACEHOLDER_TEXT = '暂无';
const SELECTED_TASK_STORAGE_KEY = 'literature-hotspot-selected-task-id-v1';
let taskPollingTimer: number | null = null;

const historyTaskItems = computed(() =>
  historyTasks.value.map((task) => ({
    ...task,
    meta: task.status === 'completed' ? '结果页按热点查看，每次展示当前热点的 5 个槽位。' : '',
    deleteDisabled:
      deletingTaskId.value === task.taskId || task.status === 'queued' || task.status === 'running'
  }))
);

type StructuredPaperNarrativeItem = {
  id: string;
  order: number;
  text: string;
};

type StructuredHotspotSectionItem = {
  id: string;
  sectionTitle: string;
  narrative: string;
  paperNarratives: StructuredPaperNarrativeItem[];
};

const hotspotBlueprints = [
  {
    id: 'precision-treatment',
    order: 1,
    title: '成人特应性皮炎分层个体化治疗',
    focus: '分层治疗、系统治疗路径、指南、共识、核心终点'
  },
  {
    id: 'syndrome-phenotype',
    order: 2,
    title: '脾虚湿蕴型证候与临床表型对应',
    focus: '脾虚湿蕴型、证候特征、临床表型、睡眠、病机客观化'
  },
  {
    id: 'tcm-evidence',
    order: 3,
    title: '中药治疗特应性皮炎的循证证据',
    focus: '中药、系统评价、Meta分析、RCT、内治外治'
  },
  {
    id: 'integrative-real-world',
    order: 4,
    title: '中西医结合与真实世界研究',
    focus: '中西医结合、真实世界、前瞻性队列、长期疗效、安全性'
  },
  {
    id: 'patient-centered',
    order: 5,
    title: '患者中心结局、睡眠与生活质量评价',
    focus: '瘙痒、睡眠、DLQI、PRO、复发、生活质量'
  }
] as const;

const defaultSourceStatuses: LiteratureSourceStatusItem[] = [
  {
    id: 'local-library',
    label: '本地文献库',
    status: 'idle',
    detail: '优先检索项目目录中的本地文献库，用于补充高相关中文研究与历史沉淀资料。',
    actionLabel: '查看本地文献库'
  },
  {
    id: 'pubmed',
    label: 'PubMed',
    status: 'idle',
    detail: '用于检索国际公开医学文献，优先补充指南、系统评价、随机对照试验与真实世界研究。',
    actionLabel: '打开 PubMed',
    actionUrl: 'https://pubmed.ncbi.nlm.nih.gov/'
  },
  {
    id: 'cnki',
    label: 'CNKI',
    status: 'idle',
    detail: '用于检索中文期刊与学位论文，补充中医药方向的高相关本土研究。',
    actionLabel: '打开 CNKI',
    actionUrl: 'https://kns.cnki.net/kns8s/defaultresult/index'
  },
  {
    id: 'wanfang',
    label: '万方',
    status: 'idle',
    detail: '用于中文真实建议词与补充文献检索，辅助发现证候、病机与临床研究相关文章。',
    actionLabel: '打开万方',
    actionUrl: 'https://s.wanfangdata.com.cn/paper'
  },
  {
    id: 'cqvip',
    label: '维普',
    status: 'idle',
    detail: '用于补充中文期刊检索入口，覆盖部分 CNKI / 万方未完整命中的中文来源。',
    actionLabel: '打开维普',
    actionUrl: 'https://www.cqvip.com/search'
  },
  {
    id: 'sinomed',
    label: 'SinoMed',
    status: 'idle',
    detail: '用于补充中文生物医学文献，适合加强临床研究和中西医结合证据的发现。',
    actionLabel: '打开 SinoMed',
    actionUrl: 'https://www.sinomed.ac.cn/'
  },
  {
    id: 'chictr',
    label: 'ChiCTR',
    status: 'idle',
    detail: '用于检索临床试验注册信息，辅助判断前瞻性研究、方案设计与进行中的证据布局。',
    actionLabel: '打开 ChiCTR',
    actionUrl: 'https://www.chictr.org.cn/searchproj.html'
  },
  {
    id: 'itmctr',
    label: 'ITMCTR',
    status: 'idle',
    detail: '用于补充中医药临床试验注册信息，帮助识别中医特色方案与研究趋势。',
    actionLabel: '打开 ITMCTR',
    actionUrl: 'http://itmctr.ccebtcm.org.cn/Search%20Trials.html'
  },
  {
    id: 'hermes',
    label: 'Hermes',
    status: 'idle',
    detail: '用于对真实检索结果做结构化归纳与热点提炼，不直接替代文献来源本身。',
    actionLabel: '结果归纳'
  }
];

function nonBlank(...values: Array<string | null | undefined>) {
  return values.map((value) => (value || '').trim()).find(Boolean) || '';
}

function sanitizeDisplayText(value?: string) {
  const normalized = (value || '').trim();
  if (!normalized) {
    return '';
  }
  return normalized
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function normalizePopulationForNarrative(value?: string, short = false) {
  const normalized = (value || '').trim();
  if (!normalized) {
    return short ? '成人' : '成年人';
  }
  if (short) {
    if (/成年人/.test(normalized)) return normalized.replace(/成年人/g, '成人');
    return normalized;
  }
  return normalized;
}

function extractYear(value?: string) {
  const match = (value || '').match(/(20\d{2}|19\d{2})/);
  return match ? Number(match[1]) : 0;
}

function buildOpeningParagraph() {
  return `本研究拟聚焦${normalizePopulationForNarrative(form.population)}${normalizedDiseaseLabel.value}，结合${form.therapyType}${form.syndromePattern}这一核心辨证分层，围绕${nonBlank(form.tcmDisease, '湿疹')}/${normalizedDiseaseLabel.value}的中医药干预与临床评价展开。结合${nonBlank(form.timeRange, '近5年')}相关文献可见，当前该领域的研究重点已由单纯皮损控制逐步扩展至分层个体化治疗、证候与临床表型对应、中药循证评价、中西医结合真实世界研究以及患者中心结局等方向。为保证推荐文献与本课题高度匹配，本次文献述评按“与研究目标匹配度、与指定研究方向匹配度、与结局指标匹配度、文献类型权重、发表时间新近性”的优先级进行筛选与整理。`;
}

function buildEvidenceLandscapeParagraph() {
  return `从总体证据格局看，严格同时满足“${normalizePopulationForNarrative(form.population, true)}${normalizedDiseaseLabel.value}、${form.syndromePattern}、${form.therapyType}干预、${nonBlank(form.timeRange, '近5年')}、较高质量设计”的直接证据仍然有限，因此现阶段文献基础呈现“双层结构”：一层是与本课题完全或高度匹配的中医辨证研究与中西医结合临床研究，另一层是与${normalizePopulationForNarrative(form.population, true)}${normalizedDiseaseLabel.value}结局设置、现代治疗背景和研究设计紧密相关的高等级指南、系统评价和真实世界研究。基于这一特点，以下归纳出5个最值得纳入开题报告的研究热点，并对代表性文献作针对性述评。`;
}

function resolveReferenceSectionTitle(hotspot: LiteratureHotspotItem) {
  switch (hotspot.id) {
    case 'precision-treatment':
      return '1. 成人特应性皮炎分层个体化治疗是研究设计的重要现代医学基础';
    case 'syndrome-phenotype':
      return '2. 脾虚湿蕴型证候特征与临床表型对应是与本课题最直接匹配的核心热点';
    case 'tcm-evidence':
      return '3. 中药治疗特应性皮炎的循证证据正在积累，但成人分证高质量证据仍不足';
    case 'integrative-real-world':
      return '4. 中西医结合与真实世界研究是当前最具转化价值的临床热点';
    case 'patient-centered':
      return '5. 患者中心结局、睡眠与生活质量评价正在重塑特应性皮炎疗效评价体系';
    default:
      return `${hotspot.order}. ${hotspot.title}`;
  }
}

function buildHotspotNarrative(hotspot: LiteratureHotspotItem) {
  switch (hotspot.id) {
    case 'precision-treatment':
      return '近5年成人特应性皮炎研究最显著的趋势，是在病情严重度、既往用药史、共病状态和长期安全性基础上实施分层个体化治疗。该方向虽然并不直接对应脾虚湿蕴型，但与本课题的现代医学诊断依据、背景治疗设定、对照方案选择和主要结局判定密切相关，因此属于开题报告中必须交代的基础热点。';
    case 'syndrome-phenotype':
      return '在中医研究领域，当前更受关注的不再只是泛泛的辨证论治，而是证候分型与皮损特点、病程阶段、伴随症状和现代临床指标之间的对应关系。对于本课题而言，脾虚湿蕴型是研究对象界定的核心，因此凡是直接涉及该证型的研究，其优先级应显著高于一般性AD中医理论文献。';
    case 'tcm-evidence':
      return '从近5年的证据类型看，中药治疗AD的高质量证据主要集中于系统评价、Meta分析及部分随机对照研究整合。此类研究虽然多数未严格限定“脾虚湿蕴型成人患者”，但在疾病一致性、中医干预方式和疗效终点方面与本课题具有较高相关性，尤其适合用于立项论证、研究现状总结和方案可行性说明。';
    case 'integrative-real-world':
      return '由于现代治疗手段持续更新，当前中医药研究越来越强调在生物制剂、JAK抑制剂或标准化基础治疗背景下评价增效、减毒、改善症状和长期管理价值。因此，中西医结合临床观察、真实世界队列和前瞻性随访已成为近年非常重要的研究方向。这一热点与本课题未来若开展真实世界研究或前瞻性干预研究具有高度一致性。';
    case 'patient-centered':
      return '近年来，成人特应性皮炎研究已从单纯关注皮损改善转向综合评价瘙痒、睡眠、生活质量、复发与长期疾病负担。对中医药研究而言，这一趋势尤其重要，因为中医干预常在缓解症状、改善生活质量和降低复发方面体现优势。因而，与结局指标高度匹配的文献，应在开题报告中作为重要支撑。';
    default:
      return nonBlank(hotspot.summary, '当前热点暂无补充说明。');
  }
}

function buildReferenceStyleNarrative(paperId: string) {
  switch ((paperId || '').trim()) {
    case 'seed-manual-precision-1':
      return '该文献聚焦特应性皮炎，与本课题研究疾病完全一致；属于国内权威专家共识，可作为疾病定义、药物路径和疗效评价的规范依据，且发表时间新近，具有较强现实指导意义。';
    case 'seed-36641009':
      return '研究对象明确为成人特应性皮炎患者，与目标人群完全一致；文献类型为指南，证据等级高，适合用于基础治疗和背景治疗设置参考。';
    case 'seed-37943240':
      return '该指南聚焦成人AD系统治疗路径，与研究疾病和研究人群高度一致；同时覆盖疗效与安全监测，对研究方案设计、分层分析和对照选择具有直接参考价值。';
    case 'seed-38108679':
      return '该文献为国际权威指南，能反映当前国际研究和诊疗趋势；适合用于补充现代医学证据框架和提高开题报告的规范性。';
    case 'seed-39018058':
      return '该研究属于系统评价与网状Meta分析，证据层级高；可用于说明当前系统治疗的整体疗效格局和研究趋势，适合作为研究背景和立项依据。';
    case 'seed-manual-syndrome-1':
      return '该研究直接围绕脾虚湿蕴证患者展开，与本课题研究疾病、辨证分型和研究目标完全一致，匹配度最高；适合用于纳排标准、证候定义、临床表型分析及讨论部分引用。';
    case 'seed-manual-syndrome-2':
      return '该文献聚焦特应性皮炎的中医病机，与研究疾病高度一致；虽然不局限于单一证型，但对脾虚湿蕴型的病机逻辑和辨治基础具有重要支撑作用。';
    case 'seed-manual-syndrome-3':
      return '该文献来自核心期刊，内容贴近中医皮肤科临床实践；其对缓解期脾虚湿蕴证的辨治经验，与本课题证型研究具有较高参考价值。';
    case 'seed-manual-syndrome-4':
      return '该研究同时涉及中医证候和睡眠障碍，与本课题可能纳入的睡眠结局具有较强匹配度；适合用于构建中医证候与患者中心结局的联系。';
    case 'seed-manual-syndrome-5':
      return '该文献并非专门聚焦脾虚湿蕴型，但属于近年中医辨治AD的重要经验总结，可作为病机演变、病位层次和分期治疗的补充证据。';
    case 'seed-36238577':
      return '该文献聚焦特应性皮炎，与本课题疾病完全一致；整合高质量RCT，证据层级较高，适合用于说明中药治疗的有效性和安全性基础。';
    case 'seed-37328084':
      return '该研究同时兼顾疗效评价与核心药物探索，和本课题的中医药研究方向高度一致；适合作为方药构成和干预路径讨论参考。';
    case 'seed-38585491':
      return '该文献发表于近年，时效性较强；系统总结亚洲范围内草药治疗AD的总体证据，适合用于把握当前中药研究趋势。';
    case 'seed-39352611':
      return '该文献类型为系统评价/Meta分析，证据等级较高；可帮助快速把握草药治疗AD的证据强弱、常见终点和研究不足。';
    case 'seed-38963342':
      return '该研究同时纳入成人和儿童患者，成人部分与本课题研究人群具有直接相关性；适合比较不同年龄层干预效果与证据结构。';
    case 'seed-manual-integrative-1':
      return '该研究同时具备特应性皮炎、中西医结合和临床疗效评价三重匹配；文中涉及EASI、瘙痒、DLQI和皮肤屏障等结局，对本课题终点设置具有直接参考价值。';
    case 'seed-39555081':
      return '该研究为中国真实世界前瞻性队列，研究对象与中国临床环境一致；适合借鉴长期疗效、安全性和随访设计。';
    case 'seed-37930745':
      return '该研究聚焦中国患者，并重点报告瘙痒改善和早期疗效，与本课题结局设置高度契合。';
    case 'seed-38425152':
      return '该研究提供中国真实世界数据，虽涵盖全年龄段，但成人部分对本课题仍有较强参考价值，适合补充国内临床实践证据。';
    case 'seed-38037822':
      return '该研究以成人AD系统治疗比较为核心，与现代对照治疗设定直接相关；有助于本课题在中西医结合背景下确定参照框架。';
    case 'seed-36111032':
      return '该研究系统总结AD患者报告结局工具，与本课题可能采用的EASI、DLQI、POEM等评价体系高度相关，适合用于结局选择依据。';
    case 'seed-39315915':
      return '该文献研究对象为成人特应性皮炎患者，与研究人群完全一致；重点关注睡眠和生活质量，适合直接借鉴患者中心结局设置。';
    case 'seed-38643989':
      return '该综述虽偏机制，但与皮损、瘙痒及疾病持续性关系密切，可为解释症状改善和客观指标变化提供支持。';
    case 'seed-39202657':
      return '该研究将现代治疗与皮肤屏障修复联系起来，适合构建“主观症状 + 客观屏障指标”的综合评价框架。';
    case 'seed-39797102':
      return '该文献明确聚焦成人AD，属于近年快速升温的微生态热点；适合作为机制拓展和研究创新点储备。';
    default:
      return '';
  }
}

function buildPaperApplicationReason(hotspot: LiteratureHotspotItem, paper: LiteratureRecommendedPaperItem) {
  switch (hotspot.id) {
    case 'precision-treatment':
      return '适合用于现代诊疗框架、背景治疗和主要终点设计参考';
    case 'syndrome-phenotype':
      return '适合用于脾虚湿蕴型界定、证候特征分析及病证结合讨论';
    case 'tcm-evidence':
      return '适合用于中药干预有效性、安全性及方案可行性论证';
    case 'integrative-real-world':
      return '适合用于中西医结合路径、长期疗效观察与真实世界设计参考';
    case 'patient-centered':
      return '适合用于瘙痒、睡眠、生活质量和复发等结局指标设置参考';
    default:
      return nonBlank(paper.outcomeReason, paper.takeaway, '适合纳入开题报告正文作为参考依据');
  }
}

function buildPaperNarrative(hotspot: LiteratureHotspotItem, paper: LiteratureRecommendedPaperItem) {
  const title = (paper.title || '').trim();
  const prefix = !title || title === PLACEHOLDER_TEXT ? '文献' : `《${title}》`;
  const referenceNarrative = buildReferenceStyleNarrative(paper.id);
  const sourceUrl = paperReferenceUrl(paper);
  if (referenceNarrative) {
    return `${prefix}：${referenceNarrative}${sourceUrl ? `链接：${sourceUrl}` : ''}`;
  }
  const year = extractYear(paper.citation);
  const clauses = [
    (paper.matchReason || '').replace(/[。；;]+$/g, ''),
    (paper.evidenceReason || '').replace(/[。；;]+$/g, ''),
    buildPaperApplicationReason(hotspot, paper).replace(/[。；;]+$/g, ''),
    year >= 2024 ? '发表时间新近，具有较强现实参考价值' : ''
  ].filter(Boolean);
  return `${prefix}：${clauses.join('；')}。${sourceUrl ? `链接：${sourceUrl}` : ''}`;
}

function createSkeletonWordPreviewSections(): LiteratureWordPreviewSectionItem[] {
  return [
    { title: '1. 研究背景与述评总述', paragraphs: ['提交任务并完成真实检索后，这里将生成研究背景、热点格局与纳入文献概况。'] },
    { title: '2. 热点一', paragraphs: ['分析完成后，这里将填充第一个热点方向的综述正文。'] },
    { title: '3. 热点二', paragraphs: ['分析完成后，这里将填充第二个热点方向的综述正文。'] },
    { title: '4. 热点三', paragraphs: ['分析完成后，这里将填充第三个热点方向的综述正文。'] },
    { title: '5. 热点四', paragraphs: ['分析完成后，这里将填充第四个热点方向的综述正文。'] },
    { title: '6. 热点五', paragraphs: ['分析完成后，这里将填充第五个热点方向的综述正文。'] },
    { title: '7. 小结', paragraphs: ['分析完成后，这里将给出综合判断和选题应用建议。'] }
  ];
}

function createEmptyRecommendationResponse(): LiteratureRecommendationResponse {
  return {
    generatedAt: '',
    normalizationNote: '当前已生成结构化分析框架。任务提交后，系统将基于真实检索结果归纳研究热点、推荐代表文献，并同步生成正文预览。',
    directionSummary: '当前为预分析骨架。完成任务提交后，系统将围绕研究方向、热点格局、代表文献和正文述评进行填充。',
    sourceStatuses: [],
    hotspots: [],
    wordPreviewSections: createSkeletonWordPreviewSections()
  };
}

function createSkeletonHotspot(order: number): LiteratureHotspotItem {
  return {
    id: `skeleton-hotspot-${order}`,
    order,
    title: `待分析热点 ${order}`,
    summary: '提交任务并完成真实检索后，这里将填充该热点的研究现状、价值判断与纳入理由。',
    focus: '开始搜索后生成',
    searchKeywords: ['待生成'],
    hotspotReasons: ['分析完成后，这里将填充该热点的推荐依据。'],
    papers: Array.from({ length: 5 }, (_, paperIndex) => placeholderPaper(order, paperIndex + 1))
  };
}

const report = computed(() => generatedResult.value ?? createEmptyRecommendationResponse());
const hasResult = computed(() => Boolean(generatedResult.value?.hotspots?.length));
const shouldShowSkeletonState = computed(() => !hasResult.value);
const showPendingState = computed(() =>
  Boolean(!hasResult.value && (searchLoading.value || selectedTaskStatus.value === 'queued' || selectedTaskStatus.value === 'running'))
);

function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function normalizeDiseaseDisplay(value?: string) {
  return /特异性皮炎|特应性皮炎|atopic dermatitis/i.test(value || '') ? '特应性皮炎' : value || '';
}

function normalizeAnalysisMode(
  value?: string
): LiteratureSearchFormPayload['analysisMode'] {
  return value === 'reference_aligned' ? 'reference_aligned' : 'real_model';
}

function resetGeneratedState() {
  generatedResult.value = null;
  selectedHistoryTaskId.value = '';
  submittedDirectionSummary.value = '';
  searchSubmitted.value = false;
  searchError.value = '';
  activeView.value = 'report';
  selectedTaskStatus.value = 'idle';
  selectedTaskMessage.value = '';
  selectedTaskUpdatedAt.value = '';
  selectedTaskGeneratedAt.value = '';
  stopTaskPolling();
  saveSelectedTaskId();
}

function taskStatusLabel(status: string) {
  switch (status) {
    case 'queued':
      return '排队中';
    case 'running':
      return '执行中';
    case 'completed':
      return '已完成';
    case 'failed':
      return '失败';
    default:
      return '未知';
  }
}

function saveSelectedTaskId() {
  try {
    if (selectedHistoryTaskId.value) {
      window.localStorage.setItem(SELECTED_TASK_STORAGE_KEY, selectedHistoryTaskId.value);
    } else {
      window.localStorage.removeItem(SELECTED_TASK_STORAGE_KEY);
    }
  } catch (error) {
    console.error(error);
  }
}

function loadSelectedTaskId() {
  try {
    return window.localStorage.getItem(SELECTED_TASK_STORAGE_KEY) || '';
  } catch (error) {
    console.error(error);
    return '';
  }
}

function stopTaskPolling() {
  if (taskPollingTimer !== null) {
    window.clearTimeout(taskPollingTimer);
    taskPollingTimer = null;
  }
}

function scheduleTaskPolling(taskId: string) {
  stopTaskPolling();
  taskPollingTimer = window.setTimeout(() => {
    refreshTaskDetail(taskId);
  }, 2200);
}

function updateTaskStateFromDetail(detail: LiteratureHotspotTaskStatusResponse) {
  selectedHistoryTaskId.value = detail.taskId;
  saveSelectedTaskId();
  if (detail.form) {
    Object.assign(form, cloneValue(detail.form));
  }
  selectedTaskStatus.value = detail.status;
  selectedTaskMessage.value = detail.message || '';
  selectedTaskUpdatedAt.value = detail.updatedAt || '';
  selectedTaskGeneratedAt.value = detail.generatedAt || '';
  searchLoading.value = detail.status === 'queued' || detail.status === 'running';
  searchSubmitted.value = true;
  searchError.value = detail.status === 'failed' ? detail.message || '研究热点检索失败' : '';
  submittedDirectionSummary.value = detail.result?.directionSummary || submittedDirectionSummary.value || currentDirectionSummary.value;

  if (detail.result) {
    generatedResult.value = cloneValue(detail.result);
    if (detail.result.directionSummary) {
      submittedDirectionSummary.value = detail.result.directionSummary;
    }
  } else if (detail.status === 'failed') {
    generatedResult.value = null;
  }
}

function applyTaskDetail(detail: LiteratureHotspotTaskStatusResponse, notify = true) {
  updateTaskStateFromDetail(detail);
  activeView.value = 'report';
  if (notify) {
    ElMessage.success(detail.status === 'completed' ? '已切换到历史任务结果' : `任务状态：${taskStatusLabel(detail.status)}`);
  }
}

async function refreshHistoryTasks() {
  try {
    historyTasks.value = await fetchLiteratureHotspotTasks();
  } catch (error) {
    console.error(error);
  }
}

async function refreshTaskDetail(taskId: string, notify = false) {
  try {
    const detail = await fetchLiteratureHotspotTask(taskId);
    applyTaskDetail(detail, notify);
    if (detail.status === 'queued' || detail.status === 'running') {
      scheduleTaskPolling(taskId);
    } else {
      stopTaskPolling();
      await refreshHistoryTasks();
    }
  } catch (error) {
    console.error(error);
    stopTaskPolling();
    searchLoading.value = false;
  }
}

async function openHistoryTask(taskId: string, notify = true) {
  await refreshTaskDetail(taskId, notify);
}

async function removeHistoryTask(task: { taskId: string; title: string }) {
  if (deletingTaskId.value) {
    return;
  }
  try {
    await ElMessageBox.confirm(`确认删除任务“${task.title}”吗？删除后将从历史清单中移除。`, '删除任务', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    });
  } catch {
    return;
  }

  try {
    deletingTaskId.value = task.taskId;
    await deleteLiteratureHotspotTask(task.taskId);
    await refreshHistoryTasks();
    if (task.taskId === selectedHistoryTaskId.value) {
      resetGeneratedState();
    }
    ElMessage.success('历史任务已删除');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : '删除失败');
  } finally {
    deletingTaskId.value = '';
  }
}

function placeholderPaper(hotspotOrder: number, paperOrder: number): LiteratureRecommendedPaperItem {
  return {
    id: `placeholder-${hotspotOrder}-${paperOrder}`,
    title: `待分析代表文献 ${paperOrder}`,
    citation: '分析完成后填充引文信息。',
    articleType: '待分析',
    studyDesign: '待分析',
    population: '待分析',
    takeaway: '分析完成后，这里将提炼该文献的核心结论与引用价值。',
    matchReason: '分析完成后填充研究目标匹配依据。',
    topicReason: '分析完成后填充热点方向匹配依据。',
    outcomeReason: '分析完成后填充结局指标参考价值。',
    evidenceReason: '分析完成后填充证据等级判断。',
    recencyReason: '分析完成后填充发表时效性判断。'
  };
}

function normalizePaper(
  paper: LiteratureRecommendedPaperItem | undefined,
  hotspotOrder: number,
  paperOrder: number
): LiteratureRecommendedPaperItem {
  if (!paper) {
    return placeholderPaper(hotspotOrder, paperOrder);
  }
  return {
    ...paper,
    title: sanitizeDisplayText(paper.title) || PLACEHOLDER_TEXT,
    citation: sanitizeDisplayText(paper.citation) || PLACEHOLDER_TEXT,
    articleType: sanitizeDisplayText(paper.articleType) || PLACEHOLDER_TEXT,
    studyDesign: sanitizeDisplayText(paper.studyDesign) || PLACEHOLDER_TEXT,
    population: sanitizeDisplayText(paper.population) || PLACEHOLDER_TEXT,
    takeaway: sanitizeDisplayText(paper.takeaway) || PLACEHOLDER_TEXT,
    matchReason: sanitizeDisplayText(paper.matchReason) || PLACEHOLDER_TEXT,
    topicReason: sanitizeDisplayText(paper.topicReason) || PLACEHOLDER_TEXT,
    outcomeReason: sanitizeDisplayText(paper.outcomeReason) || PLACEHOLDER_TEXT,
    evidenceReason: sanitizeDisplayText(paper.evidenceReason) || PLACEHOLDER_TEXT,
    recencyReason: sanitizeDisplayText(paper.recencyReason) || PLACEHOLDER_TEXT
  };
}

function normalizeHotspot(hotspot: LiteratureHotspotItem | undefined, order: number): LiteratureHotspotItem {
  const blueprint = hotspotBlueprints[order - 1];
  return {
    id: hotspot?.id || blueprint?.id || `placeholder-hotspot-${order}`,
    order,
    title: sanitizeDisplayText(hotspot?.title) || blueprint?.title || `待分析热点 ${order}`,
    summary: sanitizeDisplayText(hotspot?.summary) || '分析完成后，这里将填充该热点的研究现状、价值判断与推荐理由。',
    focus: sanitizeDisplayText(hotspot?.focus) || blueprint?.focus || '待分析聚焦方向',
    searchKeywords:
      hotspot?.searchKeywords?.map((item) => sanitizeDisplayText(item)).filter(Boolean).length
        ? hotspot.searchKeywords.map((item) => sanitizeDisplayText(item)).filter(Boolean)
        : ['待分析关键词'],
    hotspotReasons:
      hotspot?.hotspotReasons?.map((item) => sanitizeDisplayText(item)).filter(Boolean).length
        ? hotspot.hotspotReasons.map((item) => sanitizeDisplayText(item)).filter(Boolean)
      : ['分析完成后，这里将填充该热点的推荐依据。'],
    papers: Array.from({ length: 5 }, (_, paperIndex) => normalizePaper(hotspot?.papers?.[paperIndex], order, paperIndex + 1))
  };
}

const hotspotResultCount = computed(() => generatedResult.value?.hotspots?.length ?? 0);

const paperResultCount = computed(() =>
  generatedResult.value?.hotspots?.reduce((sum, hotspot) => sum + hotspot.papers.length, 0) ?? 0
);

const realPaperResultCount = computed(() =>
  generatedResult.value?.hotspots?.reduce(
    (sum, hotspot) => sum + hotspot.papers.filter((paper) => !paper.id.startsWith('placeholder-')).length,
    0
  ) ?? 0
);

const placeholderPaperCount = computed(() => Math.max(0, paperResultCount.value - realPaperResultCount.value));

const directionChips = computed(() => [
  form.researchDisease,
  form.therapyType,
  form.syndromePattern,
  form.tcmDisease,
  form.population,
  form.coreElements,
  form.timeRange
]);

const normalizedDiseaseLabel = computed(() =>
  normalizeDiseaseDisplay(form.westernDisease || form.researchDisease)
);

const currentDirectionSummary = computed(
  () =>
    `本轮真实检索围绕“${form.population}${normalizedDiseaseLabel.value}（检索按特应性皮炎标准术语执行）”展开，重点聚焦 ${form.therapyType}${form.syndromePattern}${form.coreElements ? `，核心要素为 ${form.coreElements}` : ''}，兼顾 ${form.literatureTypes}，优先关注 ${form.studyDesignTypes}。`
);

const displayedDirectionSummary = computed(() => {
  if (!searchSubmitted.value && !generatedResult.value) {
    return '点击“开始搜索”后，这里将显示本轮真实检索的任务摘要与限定口径。';
  }
  if (generatedResult.value?.directionSummary) {
    return generatedResult.value.directionSummary;
  }
  if (submittedDirectionSummary.value) {
    return submittedDirectionSummary.value;
  }
  return '点击“开始搜索”后，将基于左侧表单生成任务摘要并触发真实检索。';
});

const displayedSourceStatuses = computed(() => {
  if (generatedResult.value?.sourceStatuses?.length) {
    return generatedResult.value.sourceStatuses;
  }
  return defaultSourceStatuses;
});

const sourceDialogNote = computed(() => {
  if (!generatedResult.value?.sourceStatuses?.length) {
    return '默认展示本轮将使用的数据源清单。提交任务并完成真实检索后，下方卡片会更新为真实访问状态与返回情况。';
  }
  return '当前链路：PubMed 真实检索、中文数据源真实入口探测、Hermes 结果归纳。';
});

const displayedHotspots = computed(() => {
  if (shouldShowSkeletonState.value) {
    return Array.from({ length: 5 }, (_, index) => createSkeletonHotspot(index + 1));
  }
  return Array.from({ length: 5 }, (_, index) => normalizeHotspot(report.value.hotspots?.[index], index + 1));
});

const reportOpeningParagraphs = computed(() => {
  if (shouldShowSkeletonState.value) {
    return [
      '提交任务并完成真实检索后，这里将生成研究背景、证据格局与纳入文献范围的结构化总述。',
      '系统将结合研究疾病、辨证分型、研究人群、文献类型与研究设计等限定条件，自动归纳最值得纳入开题报告的 5 个研究热点。'
    ];
  }
  return [buildOpeningParagraph(), buildEvidenceLandscapeParagraph()];
});

const structuredHotspotSections = computed<StructuredHotspotSectionItem[]>(() =>
  displayedHotspots.value.map((hotspot) => ({
    id: hotspot.id,
    sectionTitle: resolveReferenceSectionTitle(hotspot),
    narrative: buildHotspotNarrative(hotspot),
    paperNarratives: hotspot.papers.map((paper, index) => ({
      id: paper.id,
      order: index + 1,
      text: buildPaperNarrative(hotspot, paper)
    }))
  }))
);

const selectedHotspot = computed(() => {
  const hotspots = displayedHotspots.value;
  return hotspots.find((item) => item.id === selectedHotspotId.value) || hotspots[0] || null;
});

const selectedStructuredHotspotSection = computed(() => {
  const hotspot = selectedHotspot.value;
  if (!hotspot) {
    return null;
  }
  return structuredHotspotSections.value.find((item) => item.id === hotspot.id) || null;
});

const selectedPaper = computed(() => {
  const hotspot = selectedHotspot.value;
  if (!hotspot) {
    return null;
  }
  return hotspot.papers.find((item) => item.id === selectedPaperId.value) || hotspot.papers[0] || null;
});

const closingParagraphs = computed(() => {
  if (shouldShowSkeletonState.value) {
    return ['分析完成后，这里将输出综合判断、选题价值与后续写作建议。'];
  }
  const sections = generatedResult.value?.wordPreviewSections || [];
  const lastSection = sections[sections.length - 1];
  if (lastSection?.paragraphs?.filter(Boolean).length) {
    return lastSection.paragraphs.filter(Boolean);
  }
  return [
    '综合近5年文献可以看出，成人特应性皮炎研究的主要发展方向已较为清晰：一是现代医学层面的分层个体化治疗逐步成为标准路径；二是中医研究正由泛化辨证转向证候与临床表型对应；三是中药治疗的总体循证证据持续积累，但成人脾虚湿蕴型的高质量分证研究仍显不足；四是中西医结合与真实世界研究更贴近当前中国临床实践；五是患者中心结局、睡眠与生活质量已成为重要评价终点。',
    `基于此，围绕${normalizePopulationForNarrative(form.population)}${normalizedDiseaseLabel.value}${form.syndromePattern}开展临床研究，若能进一步强化辨证客观化、规范疗效终点设置，并结合真实世界随访设计与患者中心结局评价，将具有较高的临床价值、研究可行性与发表潜力。`
  ];
});

const displayedWordPreviewSections = computed<LiteratureWordPreviewSectionItem[]>(() => {
  if (shouldShowSkeletonState.value) {
    return createSkeletonWordPreviewSections();
  }
  return [
    {
      title: '',
      paragraphs: reportOpeningParagraphs.value
    },
    ...structuredHotspotSections.value.map((section) => ({
      title: section.sectionTitle,
      paragraphs: [section.narrative, ...section.paperNarratives.map((item) => `${item.order}. ${item.text}`)]
    })),
    {
      title: '小结',
      paragraphs: closingParagraphs.value
    }
  ];
});

const generatedAt = computed(() => generatedResult.value?.generatedAt || '');
const displayedGeneratedAt = computed(() => generatedAt.value || '尚未生成');

watch(
  displayedHotspots,
  (hotspots) => {
    if (!hotspots.length) {
      selectedHotspotId.value = '';
      selectedPaperId.value = '';
      return;
    }
    if (!hotspots.some((item) => item.id === selectedHotspotId.value)) {
      selectedHotspotId.value = hotspots[0].id;
    }
    const papers = hotspots.find((item) => item.id === selectedHotspotId.value)?.papers || hotspots[0].papers;
    if (!papers.some((item) => item.id === selectedPaperId.value)) {
      selectedPaperId.value = papers[0]?.id || '';
    }
  },
  { immediate: true }
);

watch(
  selectedHotspot,
  (hotspot) => {
    if (!hotspot) {
      selectedPaperId.value = '';
      return;
    }
    if (!hotspot.papers.some((item) => item.id === selectedPaperId.value)) {
      selectedPaperId.value = hotspot.papers[0]?.id || '';
    }
  },
  { immediate: true }
);

function selectHotspot(hotspotId: string) {
  const hotspot = displayedHotspots.value.find((item) => item.id === hotspotId);
  if (!hotspot) {
    return;
  }
  selectedHotspotId.value = hotspot.id;
  selectedPaperId.value = hotspot.papers[0]?.id || '';
}

function selectPaper(paperId: string) {
  selectedPaperId.value = paperId;
}

function resetForm() {
  Object.assign(form, literatureSearchFormDefaults);
  ElMessage.success('已恢复默认表单');
}

async function runRealSearch() {
  stopTaskPolling();
  searchLoading.value = true;
  searchError.value = '';
  searchSubmitted.value = true;
  submittedDirectionSummary.value = currentDirectionSummary.value;
  generatedResult.value = null;
  activeView.value = 'report';
  selectedTaskStatus.value = 'queued';
  selectedTaskMessage.value = '任务已提交，正在排队检索。';
  selectedTaskUpdatedAt.value = '';
  selectedTaskGeneratedAt.value = '';
  try {
    const payload = { ...form, analysisMode: 'real_model' as const };
    const submission = await submitLiteratureHotspotTask(payload);
    selectedHistoryTaskId.value = submission.taskId;
    saveSelectedTaskId();
    await refreshHistoryTasks();
    await refreshTaskDetail(submission.taskId);
    ElMessage.success('任务已提交，正在执行真实检索');
  } catch (error) {
    console.error(error);
    searchError.value = error instanceof Error ? error.message : '真实检索生成失败，请稍后重试';
    selectedTaskStatus.value = 'failed';
    selectedTaskMessage.value = searchError.value;
    ElMessage.error('真实检索生成失败');
    searchLoading.value = false;
  }
}

function activeTaskId() {
  return selectedHistoryTaskId.value;
}

function paperReferenceUrl(paper: LiteratureRecommendedPaperItem) {
  if (paper.id.startsWith('placeholder-') || paper.title === PLACEHOLDER_TEXT) {
    return '';
  }
  if (paper.sourceUrl && !paper.sourceUrl.startsWith('file://')) {
    return paper.sourceUrl;
  }
  if (paper.source === 'PubMed' && /^\d+$/.test(paper.id)) {
    return `https://pubmed.ncbi.nlm.nih.gov/${paper.id}/`;
  }
  return resolvedSearchUrl(paper);
}

function paperViewUrl(hotspotId: string, paper: LiteratureRecommendedPaperItem) {
  if (paper.id.startsWith('placeholder-') || paper.title === PLACEHOLDER_TEXT) {
    return '';
  }
  if ((paper.source === '本地文献库' || paper.sourceUrl?.startsWith('file://')) && activeTaskId()) {
    return buildLiteratureHotspotPaperSourceUrl(activeTaskId()!, hotspotId, paper.id);
  }
  return paperReferenceUrl(paper);
}

function resolvedSearchUrl(paper: LiteratureRecommendedPaperItem) {
  if (paper.title === PLACEHOLDER_TEXT) {
    return '';
  }
  const keyword = encodeURIComponent(paper.title?.trim() || '');
  if (!keyword) {
    return '';
  }
  if (paper.source === 'PubMed' || !paper.source) {
    return `https://pubmed.ncbi.nlm.nih.gov/?term=${keyword}`;
  }
  return '';
}

function sourceStatusLabel(status: string) {
  switch (status) {
    case 'success':
      return '已接入';
    case 'idle':
      return '待执行';
    case 'warning':
      return '待复核';
    case 'danger':
      return '异常';
    default:
      return '未知';
  }
}

function sourceScopeLabel(id: string) {
  switch (id) {
    case 'pubmed':
      return '真实检索';
    case 'cnki':
      return '中文入口';
    case 'wanfang':
      return '真实建议词';
    case 'cqvip':
    case 'sinomed':
      return '中文文献';
    case 'chictr':
    case 'itmctr':
      return '试验注册';
    case 'hermes':
      return '结果归纳';
    default:
      return '数据源';
  }
}

async function downloadWordDoc() {
  if (!generatedResult.value) {
    ElMessage.warning('请先完成检索或先打开一条历史任务结果，再导出 Word');
    return;
  }
  exportLoading.value = true;
  try {
    const payload = { ...form, result: generatedResult.value };
    const { blob, fileName } = await exportLiteratureRecommendationsDocx(payload);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    ElMessage.success('Word 文档已开始下载');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : 'Word 导出失败');
  } finally {
    exportLoading.value = false;
  }
}

async function initializeTaskWorkspace() {
  await refreshHistoryTasks();
  if (!historyTasks.value.length) {
    resetGeneratedState();
    return;
  }

  const storedTaskId = loadSelectedTaskId();
  const resolvedTaskId =
    historyTasks.value.find((item) => item.taskId === storedTaskId)?.taskId
      || historyTasks.value.find((item) => item.status === 'queued' || item.status === 'running')?.taskId
      || historyTasks.value.find((item) => item.status === 'completed')?.taskId
      || '';

  if (!resolvedTaskId) {
    resetGeneratedState();
    return;
  }

  await refreshTaskDetail(resolvedTaskId);
}

onMounted(() => {
  initializeTaskWorkspace();
});

onBeforeUnmount(() => {
  stopTaskPolling();
});

</script>

<style scoped>
.literature-agent-page {
  min-height: 100vh;
  padding: 12px;
  background: linear-gradient(180deg, #f5f6f8 0%, #eef2f6 100%);
}

.literature-agent-shell {
  width: min(1440px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.literature-agent-topbar {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(28, 53, 82, 0.1);
  box-shadow: 0 10px 24px rgba(32, 45, 64, 0.06);
}

.literature-agent-topbar-main {
  max-width: 840px;
}

.literature-agent-eyebrow,
.literature-section-eyebrow,
.literature-word-paper-kicker,
.literature-profile-kicker {
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #5e7389;
  font-weight: 700;
}

.literature-agent-topbar-main h1 {
  margin: 2px 0 4px;
  font-size: 28px;
  line-height: 1.18;
  color: #1d2f43;
}

.literature-agent-topbar-main p,
.literature-hotspot-hero p,
.literature-section-note,
.literature-word-card-head p {
  margin: 0;
  color: #667788;
  line-height: 1.6;
  font-size: 15px;
}

.literature-agent-topbar-actions {
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: wrap;
}

.literature-alert {
  border-radius: 12px;
}

.literature-paper-link,
.literature-hotspot-nav-card,
.literature-paper-list-item {
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    background 0.18s ease,
    border-color 0.18s ease;
}

.literature-paper-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid rgba(47, 95, 143, 0.18);
  background: rgba(47, 95, 143, 0.08);
  color: #315674;
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
}

.literature-paper-link:hover {
  background: rgba(47, 95, 143, 0.14);
}

.literature-workspace {
  display: grid;
  grid-template-columns: minmax(320px, 360px) minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}

.literature-sidebar,
.literature-results-panel,
.literature-word-card {
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(28, 53, 82, 0.1);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 8px 20px rgba(32, 45, 64, 0.05);
}

.literature-sidebar {
  position: sticky;
  top: 10px;
}

.literature-sidebar-head,
.literature-results-head,
.literature-hotspot-hero,
.literature-word-card-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.literature-paper-rank,
.literature-paper-type {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.literature-sidebar-head h2,
.literature-results-head h2,
.literature-hotspot-hero h3,
.literature-word-card-head h3 {
  margin: 2px 0 4px;
  color: #1d2f43;
}

.literature-sidebar-head h2,
.literature-results-head h2 {
  font-size: 20px;
}

.literature-form {
  margin-top: 10px;
}

.literature-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
}

.literature-form-item-wide {
  grid-column: 1 / -1;
}

.literature-mode-group {
  display: inline-flex;
  flex-wrap: wrap;
}

.literature-profile-card {
  margin-top: 8px;
  padding: 10px;
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(244, 247, 250, 0.96);
}

.literature-profile-summary {
  margin-top: 4px;
  font-size: 15px;
  line-height: 1.6;
  color: #506276;
}

.literature-task-state-card {
  margin-top: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.96);
  border: 1px solid rgba(28, 53, 82, 0.08);
}

.literature-task-state-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.literature-task-state-top strong {
  color: #1d2f43;
  font-size: 13px;
}

.literature-task-state-badge,
.literature-history-status {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid transparent;
  font-size: 11px;
  font-weight: 700;
}

.literature-task-state-badge.is-queued,
.literature-history-status.is-queued {
  background: rgba(145, 157, 171, 0.12);
  color: #68798a;
  border-color: rgba(145, 157, 171, 0.16);
}

.literature-task-state-badge.is-running,
.literature-history-status.is-running {
  background: rgba(74, 119, 181, 0.12);
  color: #355c96;
  border-color: rgba(74, 119, 181, 0.16);
}

.literature-task-state-badge.is-completed,
.literature-history-status.is-completed {
  background: rgba(47, 95, 143, 0.1);
  color: #315674;
  border-color: rgba(47, 95, 143, 0.14);
}

.literature-task-state-badge.is-failed,
.literature-history-status.is-failed {
  background: rgba(171, 78, 78, 0.12);
  color: #8e4949;
  border-color: rgba(171, 78, 78, 0.16);
}

.literature-task-state-message {
  margin-top: 6px;
  color: #506276;
  font-size: 13px;
  line-height: 1.6;
}

.literature-task-state-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-top: 6px;
  color: #6b7a89;
  font-size: 12px;
}

.literature-sidebar-utility {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-top: 8px;
  color: #6b7a89;
  font-size: 13px;
}

.literature-source-note {
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.96);
  border: 1px solid rgba(28, 53, 82, 0.08);
  color: #5f7286;
  font-size: 12px;
  line-height: 1.65;
}

.literature-source-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.literature-source-empty {
  padding: 14px 16px;
  border-radius: 14px;
  border: 1px dashed rgba(28, 53, 82, 0.12);
  background: rgba(248, 250, 252, 0.96);
  color: #6b7a89;
  font-size: 12px;
  line-height: 1.7;
}

.literature-source-item {
  padding: 13px 14px;
  border-radius: 14px;
  border: 1px solid rgba(28, 53, 82, 0.09);
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 10px 24px rgba(26, 40, 56, 0.05);
}

.literature-source-item-top,
.literature-source-item-bottom {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
}

.literature-source-item-top strong {
  color: #1d2f43;
  font-size: 14px;
}

.literature-source-item p {
  margin: 8px 0 0;
  color: #506276;
  font-size: 12px;
  line-height: 1.65;
}

.literature-source-item-bottom {
  margin-top: 8px;
  color: #8a98a8;
  font-size: 11px;
}

.literature-source-item-badge {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
}

.literature-source-item-badge.is-success {
  background: rgba(47, 95, 143, 0.12);
  color: #315674;
}

.literature-source-item-badge.is-idle {
  background: rgba(230, 236, 244, 0.92);
  color: #5f7388;
}

.literature-source-item-badge.is-warning {
  background: rgba(145, 157, 171, 0.14);
  color: #68798a;
}

.literature-source-item-badge.is-danger {
  background: rgba(171, 78, 78, 0.14);
  color: #8e4949;
}

.literature-source-item-link {
  display: inline-flex;
  margin-top: 8px;
  color: #406a91;
  font-size: 12px;
  text-decoration: none;
}

.literature-source-item-link:hover {
  text-decoration: underline;
}

.literature-source-dialog {
  display: grid;
  gap: 14px;
}

.literature-source-dialog-section {
  display: grid;
  gap: 10px;
}

.literature-source-dialog-section .literature-source-list {
  margin-top: 0;
}

.literature-source-dialog-footer {
  display: flex;
  justify-content: flex-end;
}

:deep(.literature-source-dialog-shell .el-overlay-dialog) {
  backdrop-filter: blur(6px);
}

:deep(.literature-source-dialog-shell .el-dialog) {
  border-radius: 22px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background:
    linear-gradient(180deg, rgba(252, 253, 255, 0.99) 0%, rgba(246, 249, 252, 0.99) 100%);
  box-shadow: 0 24px 64px rgba(23, 37, 52, 0.16);
}

:deep(.literature-source-dialog-shell .el-dialog__header) {
  margin-right: 0;
  padding: 20px 22px 10px;
  border-bottom: 1px solid rgba(28, 53, 82, 0.08);
}

:deep(.literature-source-dialog-shell .el-dialog__title) {
  color: #1d2f43;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.01em;
}

:deep(.literature-source-dialog-shell .el-dialog__headerbtn) {
  top: 18px;
  right: 18px;
}

:deep(.literature-source-dialog-shell .el-dialog__close) {
  color: #6f8090;
}

:deep(.literature-source-dialog-shell .el-dialog__body) {
  padding: 16px 22px 18px;
}

:deep(.literature-source-dialog-shell .el-dialog__footer) {
  padding: 0 22px 20px;
}

.literature-sidebar-history {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(28, 53, 82, 0.08);
}

.literature-sidebar-head.compact h2 {
  font-size: 16px;
}

.literature-history-list {
  display: grid;
  gap: 6px;
  margin-top: 8px;
}

@media (min-width: 900px) {
  .literature-source-dialog-section .literature-source-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .literature-source-group-items {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.literature-history-item {
  display: flex;
  align-items: stretch;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(247, 249, 252, 0.92);
  transition:
    border-color 0.16s ease,
    background 0.16s ease,
    transform 0.16s ease;
}

.literature-history-item-main {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: none;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.literature-history-item:hover {
  border-color: rgba(47, 95, 143, 0.16);
  background: rgba(255, 255, 255, 0.98);
}

.literature-history-item.active {
  border-color: rgba(47, 95, 143, 0.24);
  background: linear-gradient(135deg, rgba(47, 95, 143, 0.12), rgba(248, 250, 252, 0.98));
}

.literature-history-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.literature-history-item-top strong {
  min-width: 0;
  color: #1d2f43;
  font-size: 13px;
  line-height: 1.5;
}

.literature-history-item-top span,
.literature-history-item-sub,
.literature-history-empty {
  color: #6b7a89;
  font-size: 12px;
  line-height: 1.5;
}

.literature-history-item-sub {
  margin-top: 4px;
}

.literature-history-delete {
  flex: 0 0 auto;
  align-self: center;
  min-width: 44px;
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid rgba(186, 76, 76, 0.18);
  background: rgba(255, 242, 242, 0.9);
  color: #a64747;
  font-size: 12px;
  cursor: pointer;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease;
}

.literature-history-delete:hover {
  border-color: rgba(186, 76, 76, 0.28);
  background: rgba(255, 233, 233, 0.96);
  color: #963535;
}

.literature-history-empty {
  margin-top: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(244, 247, 250, 0.96);
}

.literature-sidebar-form-wrap {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(28, 53, 82, 0.08);
}

.literature-sidebar-search {
  margin-top: 6px;
  display: flex;
  justify-content: flex-start;
}

.literature-sidebar-framework {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(28, 53, 82, 0.08);
}

.literature-sidebar-block-title,
.literature-hotspot-meta-title {
  font-size: 14px;
  font-weight: 700;
  color: #1d2f43;
}

.literature-chip-row,
.literature-search-keywords {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.literature-chip,
.literature-keyword {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  padding: 0 14px;
  border-radius: 999px;
  background: rgba(76, 104, 134, 0.08);
  color: #45637f;
  font-size: 13px;
  line-height: 1.4;
}

.literature-chip.muted,
.literature-keyword {
  background: rgba(145, 157, 171, 0.14);
  color: #68798a;
}

.literature-priority-list {
  display: grid;
  gap: 6px;
  margin-top: 8px;
}

.literature-priority-card {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.96);
  color: #506276;
}

.literature-priority-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: #406a91;
  color: #fff;
  font-weight: 700;
}

.literature-results-head {
  align-items: center;
}

.literature-results-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.literature-results-tabs {
  margin-top: 10px;
}

.literature-pending-card {
  margin-top: 10px;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(244, 247, 250, 0.92);
}

.literature-pending-card h3 {
  margin: 6px 0 4px;
  color: #1d2f43;
  font-size: 20px;
}

.literature-pending-card p {
  margin: 0;
  color: #667788;
  line-height: 1.6;
}

.literature-report-stage {
  display: grid;
  gap: 12px;
}

.literature-report-section {
  margin-top: 0;
  padding: 18px 20px;
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 10px 24px rgba(26, 40, 56, 0.04);
}

.literature-report-title {
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(28, 53, 82, 0.1);
  font-size: 18px;
  font-weight: 700;
  color: #1d2f43;
  line-height: 1.55;
}

.literature-report-intro-card {
  margin-top: 12px;
  padding: 0;
  border-radius: 0;
  background: transparent;
}

.literature-report-intro-card p {
  margin: 0;
  color: #32475b;
  font-size: 15px;
  line-height: 1.9;
  text-align: justify;
  text-indent: 2em;
}

.literature-report-intro-card p + p {
  margin-top: 10px;
}

.literature-hotspot-nav-report {
  margin-top: 14px;
}

.literature-report-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-top: 10px;
  color: #667788;
  font-size: 14px;
  line-height: 1.6;
}

.literature-reference-list {
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 0;
}

.literature-reference-item {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr);
  gap: 8px;
  align-items: start;
  padding: 10px 0;
  border-bottom: 1px dashed rgba(28, 53, 82, 0.12);
}

.literature-reference-item:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.literature-reference-index {
  display: block;
  color: #1d2f43;
  font-weight: 700;
  font-size: 15px;
  line-height: 1.9;
}

.literature-reference-body p {
  margin: 0;
  color: #32475b;
  font-size: 15px;
  line-height: 1.9;
  text-align: justify;
}

.literature-source-inline-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;
}

.literature-source-inline-card {
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(28, 53, 82, 0.08);
}

.literature-source-inline-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.literature-source-inline-card p {
  margin: 6px 0 0;
  color: #667788;
  line-height: 1.6;
  font-size: 14px;
}

.literature-hotspot-nav {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.literature-hotspot-nav-card {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.1);
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 6px 14px rgba(32, 45, 64, 0.04);
  text-align: left;
  cursor: pointer;
}

.literature-hotspot-nav-card span,
.literature-hotspot-nav-card small {
  display: block;
}

.literature-hotspot-nav-card span {
  font-size: 12px;
  color: #6b7a89;
}

.literature-hotspot-nav-card strong {
  display: block;
  margin-top: 4px;
  color: #1d2f43;
  line-height: 1.5;
}

.literature-hotspot-nav-card small {
  margin-top: 4px;
  color: #68798a;
  line-height: 1.5;
}

.literature-hotspot-nav-card.active {
  border-color: rgba(47, 95, 143, 0.24);
  background: linear-gradient(135deg, rgba(47, 95, 143, 0.1), rgba(248, 250, 252, 0.98));
  box-shadow: 0 10px 18px rgba(32, 45, 64, 0.08);
  transform: translateY(-1px);
}

.literature-hotspot-hero {
  align-items: flex-start;
  margin-top: 16px;
  padding: 16px 18px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.76);
}

.literature-hotspot-title-wrap {
  display: flex;
  gap: 8px;
  align-items: flex-start;
}

.literature-hotspot-title-wrap h3 {
  margin: 0;
  color: #1d2f43;
  font-size: 18px;
  line-height: 1.65;
}

.literature-hotspot-title-wrap p {
  margin: 8px 0 0;
  color: #506276;
  font-size: 14px;
  line-height: 1.8;
  text-align: justify;
}

.literature-hotspot-focus {
  min-width: 200px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.96);
  color: #506276;
}

.literature-hotspot-focus span {
  display: block;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.literature-hotspot-focus strong {
  display: block;
  margin-top: 4px;
  line-height: 1.6;
  font-size: 15px;
}

.literature-hotspot-note {
  margin-top: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.9);
  color: #667788;
  font-size: 12px;
  line-height: 1.6;
}

.literature-hotspot-meta-block {
  padding: 12px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.96);
}

.literature-hotspot-meta-block p {
  margin: 8px 0 0;
  color: #506276;
  font-size: 14px;
  line-height: 1.8;
  text-align: justify;
}

.literature-paper-workspace {
  display: grid;
  grid-template-columns: minmax(280px, 320px) minmax(0, 1fr);
  gap: 10px;
  margin-top: 8px;
}

.literature-paper-list {
  display: grid;
  gap: 6px;
  align-content: start;
}

.literature-paper-list-item {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.1);
  background: rgba(255, 255, 255, 0.98);
  text-align: left;
  cursor: pointer;
}

.literature-paper-list-item.active {
  border-color: rgba(47, 95, 143, 0.24);
  box-shadow: 0 10px 18px rgba(32, 45, 64, 0.08);
  transform: translateY(-1px);
}

.literature-paper-list-top,
.literature-paper-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.literature-paper-list-item strong {
  display: block;
  margin-top: 6px;
  color: #1d2f43;
  line-height: 1.6;
}

.literature-paper-list-item small {
  display: block;
  margin-top: 4px;
  color: #6b7a89;
  line-height: 1.5;
}

.literature-paper-detail {
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(28, 53, 82, 0.1);
  background: rgba(255, 255, 255, 0.98);
}

.literature-paper-rank {
  min-width: 72px;
  height: 30px;
  padding: 0 12px;
  background: rgba(47, 95, 143, 0.1);
  color: #315674;
}

.literature-paper-type {
  min-width: 74px;
  height: 30px;
  padding: 0 12px;
  background: rgba(145, 157, 171, 0.14);
  color: #68798a;
}

.literature-paper-detail h4 {
  margin: 8px 0 6px;
  font-size: 18px;
  line-height: 1.55;
  color: #1d2f43;
}

.literature-paper-title-link {
  color: inherit;
  text-decoration: none;
}

.literature-paper-title-link:hover {
  color: #406a91;
  text-decoration: underline;
}

.literature-paper-citation,
.literature-paper-meta {
  color: #6b7a89;
  font-size: 13px;
  line-height: 1.6;
}

.literature-paper-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-top: 6px;
}

.literature-paper-link-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
}

.literature-paper-link-primary {
  background: #406a91;
  color: #fff;
  border-color: #406a91;
}

.literature-paper-link-primary:hover {
  background: #345876;
}

.literature-paper-takeaway {
  margin: 8px 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.96);
  color: #506276;
  line-height: 1.65;
  font-size: 14px;
}

.literature-paper-recommend-block {
  margin: 8px 0 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.96);
}

.literature-paper-recommend-title {
  color: #5f7286;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.06em;
}

.literature-paper-recommend-block p {
  margin: 4px 0 0;
  color: #506276;
  font-size: 14px;
  line-height: 1.65;
}

.literature-paper-narrative {
  margin: 8px 0 0;
  color: #32475b;
  font-size: 14px;
  line-height: 1.8;
  text-align: justify;
}

.literature-paper-reason-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 2px;
}

.literature-paper-reason-item {
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.96);
}

.literature-paper-reason-item span {
  display: block;
  font-size: 12px;
  font-weight: 700;
  color: #506276;
}

.literature-paper-reason-item p {
  margin: 4px 0 0;
  color: #667788;
  line-height: 1.65;
  font-size: 14px;
}

.literature-word-card {
  padding: 0;
  border: none;
  box-shadow: none;
  background: transparent;
}

.literature-word-scroll {
  margin-top: 2px;
  max-height: 70vh;
  overflow: auto;
  padding-right: 2px;
}

.literature-word-paper {
  max-width: 920px;
  margin: 0 auto;
  padding: 44px 56px 48px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.99);
  border: 1px solid rgba(28, 53, 82, 0.1);
  box-shadow: 0 16px 36px rgba(26, 40, 56, 0.08);
}

.literature-word-paper-header {
  margin-bottom: 28px;
  text-align: center;
}

.literature-word-paper-header h2 {
  margin: 0;
  color: #1d2f43;
  font-size: 26px;
  line-height: 1.4;
  letter-spacing: 0.02em;
}

.literature-word-section {
  margin-top: 0;
}

.literature-word-section + .literature-word-section {
  margin-top: 24px;
}

.literature-word-section h4 {
  margin: 0 0 14px;
  font-size: 18px;
  font-weight: 700;
  color: #1d2f43;
  line-height: 1.65;
}

.literature-word-section p {
  margin: 0 0 12px;
  color: #314557;
  font-size: 15px;
  line-height: 2;
  text-align: justify;
  text-indent: 2em;
}

.literature-agent-page :deep(.el-form-item__label) {
  color: #45637f;
  font-weight: 700;
}

.literature-agent-page :deep(.el-input__wrapper),
.literature-agent-page :deep(.el-textarea__inner) {
  background: #ffffff;
  color: #243246;
  border-radius: 12px;
  box-shadow: 0 0 0 1px rgba(28, 53, 82, 0.1) inset;
}

.literature-agent-page :deep(.el-input__inner),
.literature-agent-page :deep(.el-textarea__inner) {
  color: #243246;
}

.literature-agent-page :deep(.el-input__inner::placeholder),
.literature-agent-page :deep(.el-textarea__inner::placeholder) {
  color: #8a97a6;
}

.literature-agent-page :deep(.el-input__wrapper.is-focus),
.literature-agent-page :deep(.el-textarea__inner:focus) {
  box-shadow:
    0 0 0 1px rgba(74, 119, 181, 0.32) inset,
    0 0 0 3px rgba(74, 119, 181, 0.08);
}

.literature-agent-page :deep(.el-tabs__nav-wrap::after) {
  background-color: rgba(28, 53, 82, 0.12);
}

.literature-agent-page :deep(.el-tabs__item) {
  height: 42px;
  font-weight: 700;
}

@media (max-width: 1280px) {
  .literature-workspace,
  .literature-hotspot-nav,
  .literature-source-inline-list,
  .literature-paper-workspace,
  .literature-paper-reason-grid {
    grid-template-columns: 1fr;
  }

  .literature-sidebar {
    position: static;
  }

  .literature-hotspot-focus {
    min-width: 0;
  }
}

@media (max-width: 900px) {
  .literature-agent-page {
    padding: 8px;
  }

  .literature-agent-topbar,
  .literature-sidebar-head,
  .literature-results-head,
  .literature-hotspot-hero,
  .literature-hotspot-title-wrap {
    flex-direction: column;
  }

  .literature-form-grid {
    grid-template-columns: 1fr;
  }

  .literature-word-paper {
    padding: 22px 18px;
  }
}
</style>
