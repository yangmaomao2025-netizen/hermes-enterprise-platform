<template>
  <div class="stats-workspace-page">
    <div class="stats-workspace-shell">
      <header class="stats-workspace-topbar">
        <div class="stats-workspace-topbar-main">
          <div class="stats-workspace-eyebrow">智能体工作台原型 / 科研统计分析智能体</div>
          <div class="stats-workspace-title-row">
            <h1>科研统计分析智能体工作台</h1>
            <span class="stats-workspace-stage" :class="`is-${currentRun?.status || 'idle'}`">
              {{ currentRun ? runStatusLabel(currentRun.status) : '待启动' }}
            </span>
          </div>
          <div class="stats-workspace-meta">
            <span>当前任务：{{ currentRun?.title || '-' }}</span>
            <span>病种方向：{{ currentRun?.research.diseaseArea || '-' }}</span>
            <span>数据集：{{ currentRun?.research.datasetName || '-' }}</span>
            <span>主要终点：{{ currentRun?.research.primaryQuestion || '-' }}</span>
          </div>
        </div>

        <div class="stats-workspace-topbar-actions">
          <router-link class="stats-action-button is-primary" to="/webchat/lung-cancer-real-analysis">
            查看真实分析页
          </router-link>
          <router-link class="stats-action-button" to="/webchat/lung-cancer-research-briefing">
            查看科研汇报页
          </router-link>
          <button type="button" class="stats-action-button" @click="resetWorkspace">重置原型</button>
          <button
            v-if="pageMode === 'workspace' && currentRun?.status === 'waiting_input'"
            type="button"
            class="stats-action-button"
            @click="resolveWaitingInput('按推荐自动完成：中文期刊 + SCI + 答辩PPT')"
          >
            一键继续执行
          </button>
          <button v-if="pageMode === 'artifact_edit'" type="button" class="stats-action-button" @click="pageMode = 'workspace'">
            返回工作台
          </button>
        </div>
      </header>

      <div class="stats-workspace-layout">
        <aside class="stats-workspace-left">
          <section class="stats-panel">
            <div class="stats-panel-head">
              <div>
                <div class="stats-panel-title">智能体功能区</div>
                <div class="stats-panel-subtitle">围绕“数据 → 推荐 → 图表 → 论文/PPT”链路组织任务入口。</div>
              </div>
            </div>

            <div class="stats-agent-groups">
              <div v-for="group in agentGroups" :key="group.agent" class="stats-agent-group">
                <div class="stats-agent-group-head">
                  <strong>{{ group.agent }}</strong>
                  <span>{{ group.summary }}</span>
                </div>

                <button
                  v-for="entry in group.entries"
                  :key="entry.id"
                  type="button"
                  class="stats-entry-card"
                  @click="applyTemplate(entry)"
                >
                  <div class="stats-entry-row">
                    <span class="stats-entry-name">{{ entry.name }}</span>
                    <span v-if="entry.recommended" class="stats-entry-badge">推荐</span>
                  </div>
                  <div class="stats-entry-summary">{{ entry.summary }}</div>
                  <div class="stats-entry-meta">{{ entry.outputs.join(' / ') }}</div>
                </button>
              </div>
            </div>
          </section>

          <section class="stats-panel">
            <div class="stats-panel-head">
              <div>
                <div class="stats-panel-title">任务历史</div>
                <div class="stats-panel-subtitle">一次性任务沉淀交付版本，周期任务沉淀自动刷新定义。</div>
              </div>
            </div>

            <div class="stats-history-section">
              <div class="stats-history-group-title">一次性任务</div>
              <button
                v-for="run in oneOffRuns"
                :key="run.id"
                type="button"
                class="stats-history-item"
                :class="{ active: currentRunId === run.id }"
                @click="selectRun(run.id)"
              >
                <div class="stats-history-main">
                  <strong>{{ run.title }}</strong>
                  <span>{{ runStatusLabel(run.status) }} / {{ run.updatedAt }}</span>
                </div>
                <div class="stats-history-meta">{{ run.research.projectName }}</div>
              </button>
            </div>

            <div class="stats-history-section">
              <div class="stats-history-group-title">周期任务</div>
              <div v-for="run in recurringRuns" :key="run.id" class="stats-recurring-card">
                <button
                  type="button"
                  class="stats-history-item recurring"
                  :class="{ active: currentRunId === run.id }"
                  @click="selectRun(run.id)"
                >
                  <div class="stats-history-main">
                    <strong>{{ run.title }}</strong>
                    <span>{{ run.enabled ? '已启用' : '已暂停' }} / 下次：{{ run.nextRunAt || '-' }}</span>
                  </div>
                  <div class="stats-history-meta">{{ run.research.projectName }}</div>
                </button>

                <div class="stats-run-history">
                  <div v-for="item in run.runHistory" :key="item.id" class="stats-run-history-item">
                    <span>{{ item.time }}</span>
                    <span>{{ item.result }}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </aside>

        <section class="stats-workspace-center stats-panel">
          <template v-if="pageMode === 'workspace' && currentRun">
            <header class="stats-center-head">
              <div>
                <div class="stats-panel-title">研究协同区</div>
                <div class="stats-panel-subtitle">承接数据摘要、统计推荐、系统追问与科研表达确认。</div>
              </div>
              <div class="stats-center-meta">
                <span>{{ currentRun.agent }}</span>
                <span>{{ currentRun.taskKind === 'recurring' ? '周期任务定义' : '一次性任务实例' }}</span>
              </div>
            </header>

            <div class="stats-center-stage">
              <section class="stats-project-card">
                <div class="stats-project-main">
                  <div class="stats-project-kicker">课题概览</div>
                  <h2>{{ currentRun.research.projectName }}</h2>
                  <p>{{ currentRun.research.summary }}</p>
                  <div class="stats-chip-row">
                    <span v-for="tag in currentRun.research.summaryTags" :key="tag" class="stats-chip">
                      {{ tag }}
                    </span>
                  </div>
                </div>

                <div class="stats-project-grid">
                  <div class="stats-key-metric">
                    <span>原始记录</span>
                    <strong>{{ currentRun.research.totalRows }}</strong>
                  </div>
                  <div class="stats-key-metric">
                    <span>纳入样本</span>
                    <strong>{{ currentRun.research.cohortRows }}</strong>
                  </div>
                  <div class="stats-key-metric">
                    <span>当前阶段</span>
                    <strong>{{ currentRun.research.currentStage }}</strong>
                  </div>
                  <div class="stats-key-metric">
                    <span>目标交付</span>
                    <strong>{{ currentRun.research.outputFocus }}</strong>
                  </div>
                </div>
              </section>

              <section class="stats-briefing-grid">
                <article class="stats-briefing-card">
                  <div class="stats-briefing-title">当前推荐</div>
                  <ul class="stats-briefing-list">
                    <li v-for="item in currentRun.recommendation.recommendedMethods" :key="item">{{ item }}</li>
                  </ul>
                  <div class="stats-briefing-subtitle">推荐图表</div>
                  <div class="stats-chip-row soft">
                    <span v-for="chart in currentRun.recommendation.recommendedCharts" :key="chart" class="stats-chip soft">
                      {{ chart }}
                    </span>
                  </div>
                </article>

                <article class="stats-briefing-card">
                  <div class="stats-briefing-title">当前不建议</div>
                  <ul class="stats-briefing-list">
                    <li v-for="item in currentRun.recommendation.notRecommendedYet" :key="item">{{ item }}</li>
                  </ul>
                  <div class="stats-briefing-subtitle">待补充字段</div>
                  <div class="stats-chip-row alert">
                    <span v-for="field in currentRun.research.pendingDecisions" :key="field" class="stats-chip warning">
                      {{ field }}
                    </span>
                  </div>
                </article>

                <article class="stats-briefing-card">
                  <div class="stats-briefing-title">目标交付</div>
                  <ul class="stats-briefing-list">
                    <li v-for="item in currentRun.research.deliverables" :key="item">{{ item }}</li>
                  </ul>
                  <div class="stats-briefing-subtitle">数据范围</div>
                  <div class="stats-briefing-copy">{{ currentRun.research.datasetScope }}</div>
                </article>
              </section>

              <section class="stats-thread">
                <div
                  v-for="message in currentRun.messages"
                  :key="message.id"
                  class="stats-thread-item"
                  :class="`is-${message.role}`"
                >
                  <div class="stats-message-card">
                    <div class="stats-message-meta">
                      <strong>{{ message.role === 'user' ? '研究者' : message.role === 'system' ? '系统' : currentRun.agent }}</strong>
                      <span>{{ message.time }}</span>
                    </div>
                    <div class="stats-message-content">{{ message.content }}</div>
                    <div v-if="message.attachments?.length" class="stats-attachment-row">
                      <span v-for="item in message.attachments" :key="item" class="stats-attachment-chip">{{ item }}</span>
                    </div>
                    <div v-if="message.quickReplies?.length" class="stats-quick-replies">
                      <button
                        v-for="reply in message.quickReplies"
                        :key="reply"
                        type="button"
                        class="stats-reply-button"
                        @click="resolveWaitingInput(reply)"
                      >
                        {{ reply }}
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              <footer class="stats-composer">
                <div class="stats-composer-presets">
                  <button type="button" class="stats-preset-chip" @click="appendPreset('请按中文期刊风格继续生成。')">
                    中文期刊风
                  </button>
                  <button type="button" class="stats-preset-chip" @click="appendPreset('请同步输出 SCI 风图注与结果段。')">
                    SCI 图注
                  </button>
                  <button type="button" class="stats-preset-chip" @click="appendPreset('请补一版 5-8 分钟答辩 PPT。')">
                    答辩版 PPT
                  </button>
                </div>
                <div class="stats-composer-box">
                  <textarea v-model="composerValue" placeholder="继续补充研究口径、终点定义、图表偏好或导出要求…" />
                  <button type="button" class="stats-send-button" @click="sendComposerMessage">发送</button>
                </div>
              </footer>
            </div>
          </template>

          <template v-else-if="pageMode === 'artifact_edit' && activeArtifact">
            <header class="stats-center-head">
              <div>
                <div class="stats-panel-title">成果物编辑模式</div>
                <div class="stats-panel-subtitle">模拟在工作台中继续加工论文、PPT 或图表说明。</div>
              </div>
              <div class="stats-center-meta">
                <span>{{ artifactTypeLabel(activeArtifact.type) }}</span>
                <span>{{ activeArtifact.name }}</span>
              </div>
            </header>

            <div class="stats-editor-stage">
              <div class="stats-editor-toolbar">
                <span class="stats-editor-chip">在线成果物编辑区（原型）</span>
                <div class="stats-editor-actions">
                  <button type="button" class="stats-action-button">保存版本</button>
                  <button type="button" class="stats-action-button">导出文件</button>
                </div>
              </div>

              <div class="stats-editor-surface">
                <div class="stats-editor-header">
                  <strong>{{ activeArtifact.previewTitle }}</strong>
                  <span>{{ activeArtifact.previewSummary }}</span>
                </div>
                <div v-if="activeArtifact.previewImage" class="stats-editor-image-wrap">
                  <img :src="activeArtifact.previewImage" :alt="activeArtifact.name" />
                </div>
                <div v-else class="stats-editor-sections">
                  <section v-for="section in activeArtifact.sections" :key="section.title" class="stats-editor-section">
                    <h3>{{ section.title }}</h3>
                    <p>{{ section.body }}</p>
                  </section>
                </div>
              </div>
            </div>
          </template>
        </section>

        <aside class="stats-workspace-right">
          <section class="stats-panel stats-steps-panel">
            <div class="stats-panel-head">
              <div>
                <div class="stats-panel-title">任务步骤</div>
                <div class="stats-panel-subtitle">用工作台标准步骤承载科研交付链路。</div>
              </div>
            </div>

            <div v-if="currentRun" class="stats-step-list">
              <div
                v-for="(step, index) in currentRun.steps"
                :key="step.id"
                class="stats-step-item"
                :class="`is-${step.status}`"
              >
                <div class="stats-step-index">{{ index + 1 }}</div>
                <div class="stats-step-main">
                  <div class="stats-step-row">
                    <strong>{{ step.title }}</strong>
                    <span>{{ stepStatusLabel(step.status) }}</span>
                  </div>
                  <div class="stats-step-copy">{{ step.detail }}</div>
                  <div v-if="step.metric" class="stats-step-metric">{{ step.metric }}</div>
                </div>
              </div>
            </div>
          </section>

          <section class="stats-panel stats-artifacts-panel">
            <div class="stats-panel-head">
              <div>
                <div class="stats-panel-title">成果物</div>
                <div class="stats-panel-subtitle">论文、PPT、图表和结构化数据都在这里沉淀。</div>
              </div>
            </div>

            <div v-if="currentRun" class="stats-artifact-list">
              <button
                v-for="artifact in currentRun.artifacts"
                :key="artifact.id"
                type="button"
                class="stats-artifact-item"
                :class="{ active: activeArtifactId === artifact.id }"
                @click="selectArtifact(artifact.id)"
              >
                <div class="stats-artifact-main">
                  <div class="stats-artifact-row">
                    <strong>{{ artifact.name }}</strong>
                    <span class="stats-artifact-type">{{ artifactTypeLabel(artifact.type) }}</span>
                  </div>
                  <div class="stats-artifact-copy">{{ artifact.summary }}</div>
                  <div class="stats-artifact-meta">
                    <span>{{ artifactStatusLabel(artifact.status) }}</span>
                    <span>{{ artifact.updatedAt }}</span>
                  </div>
                </div>
                <div class="stats-artifact-actions">
                  <span @click.stop="pageMode = artifact.editable ? 'artifact_edit' : 'workspace'">
                    {{ artifact.editable ? '编辑' : '预览' }}
                  </span>
                  <span>导出</span>
                </div>
              </button>
            </div>

            <div v-if="activeArtifact" class="stats-artifact-preview">
              <div class="stats-artifact-preview-head">
                <strong>{{ activeArtifact.previewTitle }}</strong>
                <span>{{ artifactTypeLabel(activeArtifact.type) }}</span>
              </div>
              <p>{{ activeArtifact.previewSummary }}</p>
              <div class="stats-chip-row soft">
                <span v-for="tag in activeArtifact.tags" :key="tag" class="stats-chip soft">
                  {{ tag }}
                </span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import analysisData from '../mock/lungCancerRealAnalysis.json';
import figure1 from '../../docs/lung-cancer-analysis/charts/Figure1_clinicodemographic_profile.png';
import figure2 from '../../docs/lung-cancer-analysis/charts/Figure2_comorbidity_exam_patterns.png';
import figure3 from '../../docs/lung-cancer-analysis/charts/Figure3_lab_abnormality_landscape.png';
import figure4 from '../../docs/lung-cancer-analysis/charts/Figure4_medication_framework.png';

type RunStatus = 'running' | 'waiting_input' | 'success';
type StepStatus = 'pending' | 'running' | 'waiting_input' | 'success';
type ArtifactType = 'word' | 'ppt' | 'image' | 'json' | 'csv';
type ArtifactStatus = 'draft' | 'ready';
type TaskKind = 'one_off' | 'recurring';
type PageMode = 'workspace' | 'artifact_edit';
type MessageRole = 'user' | 'assistant' | 'system';

interface AgentEntry {
  id: string;
  name: string;
  summary: string;
  outputs: string[];
  recommended?: boolean;
  presetRunId: string;
}

interface AgentGroup {
  agent: string;
  summary: string;
  entries: AgentEntry[];
}

interface MessageItem {
  id: string;
  role: MessageRole;
  time: string;
  content: string;
  attachments?: string[];
  quickReplies?: string[];
}

interface StepItem {
  id: string;
  title: string;
  detail: string;
  metric?: string;
  status: StepStatus;
}

interface ArtifactSection {
  title: string;
  body: string;
}

interface ArtifactItem {
  id: string;
  name: string;
  type: ArtifactType;
  status: ArtifactStatus;
  updatedAt: string;
  summary: string;
  tags: string[];
  editable: boolean;
  previewTitle: string;
  previewSummary: string;
  previewImage?: string;
  sections: ArtifactSection[];
}

interface ResearchContext {
  projectName: string;
  diseaseArea: string;
  datasetName: string;
  primaryQuestion: string;
  summary: string;
  summaryTags: string[];
  datasetScope: string;
  totalRows: string;
  cohortRows: string;
  currentStage: string;
  outputFocus: string;
  pendingDecisions: string[];
  deliverables: string[];
}

interface RecommendationContext {
  recommendedMethods: string[];
  recommendedCharts: string[];
  notRecommendedYet: string[];
}

interface RunHistoryItem {
  id: string;
  time: string;
  result: string;
}

interface RunItem {
  id: string;
  title: string;
  agent: string;
  status: RunStatus;
  updatedAt: string;
  taskKind: TaskKind;
  enabled?: boolean;
  nextRunAt?: string;
  runHistory: RunHistoryItem[];
  research: ResearchContext;
  recommendation: RecommendationContext;
  messages: MessageItem[];
  steps: StepItem[];
  artifacts: ArtifactItem[];
}

const agentGroups: AgentGroup[] = [
  {
    agent: '数据理解智能体',
    summary: '负责识别字段、队列和研究上下文',
    entries: [
      {
        id: 'entry-dataset-intake',
        name: '导入数据并识别研究字段',
        summary: '读取 Excel/CSV，输出字段摘要、可用变量和缺失风险。',
        outputs: ['字段摘要', '队列识别', '变量映射'],
        recommended: true,
        presetRunId: 'run-lung-waiting'
      },
      {
        id: 'entry-cohort-screen',
        name: '构建单病种分析队列',
        summary: '识别病种病例，形成纳入样本与基础统计摘要。',
        outputs: ['病例筛选', '纳入摘要', '统计底稿'],
        presetRunId: 'run-lung-waiting'
      }
    ]
  },
  {
    agent: '方法推荐智能体',
    summary: '根据变量和研究目标给出统计路径',
    entries: [
      {
        id: 'entry-method-recommend',
        name: '推荐统计分析方法与图表',
        summary: '判断当前适合的统计方法、图表和不建议直接开展的分析。',
        outputs: ['方法推荐', '图表推荐', '风险提醒'],
        recommended: true,
        presetRunId: 'run-lung-waiting'
      }
    ]
  },
  {
    agent: '科研图表智能体',
    summary: '生成论文风图表与组合图',
    entries: [
      {
        id: 'entry-figure-bundle',
        name: '生成科研图表包',
        summary: '输出单图、组合图、图注和图表说明。',
        outputs: ['组合图', '图注', '图表素材包'],
        presetRunId: 'run-lung-success'
      }
    ]
  },
  {
    agent: '科研写作与导出智能体',
    summary: '负责论文、汇报稿和答辩材料交付',
    entries: [
      {
        id: 'entry-manuscript',
        name: '生成中文期刊稿 / SCI 稿',
        summary: '输出中文论文稿、SCI 风结果稿和图表说明。',
        outputs: ['中文论文稿', 'SCI稿', 'Word导出'],
        presetRunId: 'run-lung-success'
      },
      {
        id: 'entry-defense-ppt',
        name: '生成答辩 PPT',
        summary: '输出正式科研汇报版和 5-8 分钟中文论文答辩版 PPT。',
        outputs: ['科研汇报PPT', '答辩版PPT'],
        recommended: true,
        presetRunId: 'run-lung-success'
      }
    ]
  }
];

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function nowLabel() {
  return '刚刚';
}

const seedRuns: RunItem[] = [
  {
    id: 'run-lung-waiting',
    title: '肺癌真实数据科研交付链（待确认输出风格）',
    agent: '科研统计分析智能体',
    status: 'waiting_input',
    updatedAt: '10 分钟前',
    taskKind: 'one_off',
    runHistory: [],
    research: {
      projectName: '肺癌全样本真实世界数据的结构化统计分析',
      diseaseArea: '肺癌 / 真实世界研究',
      datasetName: analysisData.sourceFile,
      primaryQuestion: '当前数据适合做什么统计分析，并如何生成论文/PPT交付物',
      summary: '系统已识别肺癌相关样本，并完成字段抽取与初步统计建议。当前卡在输出风格确认：是只出图表，还是同步生成中文期刊稿、SCI稿和答辩PPT。',
      summaryTags: ['真实世界数据', '单病种分析', '统计推荐', '论文导出'],
      datasetScope: '原始记录 20966 行，肺癌相关病例 8106 例，覆盖人口学、诊断、检查、检验和药品字段。',
      totalRows: String(analysisData.overview.totalRows),
      cohortRows: String(analysisData.overview.lungRows),
      currentStage: '图表方案确认',
      outputFocus: '中文期刊稿 / SCI稿 / 答辩PPT',
      pendingDecisions: ['确认输出风格', '确认是否同步生成 PPT', '确认论文口径是中文期刊还是 SCI'],
      deliverables: ['图表组合图', '中文论文稿', 'SCI 风结果稿', '答辩 PPT']
    },
    recommendation: {
      recommendedMethods: ['描述性统计', '构成比分析', 'Top-N 频数分析', '异常率分析', '结构化探索'],
      recommendedCharts: ['环形图', '分层柱状图', '棒棒糖图', '排名点图', '堆叠条形图', '热力图', 'Treemap', '桑基图'],
      notRecommendedYet: ['卡方检验（缺稳定分组定义）', 'Logistic 回归（缺明确结局字段）', '生存分析（缺随访时间与结局）']
    },
    messages: [
      {
        id: 'msg-1',
        role: 'user',
        time: '09:18',
        content: '请基于肺癌全样本数据，推荐适合的统计分析和图表，并生成论文与汇报材料。',
        attachments: ['docs/肺癌-全样本数据.xlsx']
      },
      {
        id: 'msg-2',
        role: 'assistant',
        time: '09:19',
        content: '已识别肺癌相关样本 8106 例，当前最适合描述性统计、频数分析和结构化图表表达。已准备人口学、共病/证候、检查模式、化验异常和用药结构 5 个分析主题。'
      },
      {
        id: 'msg-3',
        role: 'system',
        time: '09:21',
        content: '系统提示：当前已可以生成科研图表与论文/PPT 初稿，请确认导出风格。',
        quickReplies: ['中文期刊稿 + 答辩PPT', 'SCI稿 + 科研汇报PPT', '全部都生成']
      }
    ],
    steps: [
      { id: 'step-1', title: '数据接入', detail: '成功读取 Excel 并完成字段扫描。', metric: '已识别 20,966 行', status: 'success' },
      { id: 'step-2', title: '队列识别与字段抽取', detail: '识别肺癌相关病例并抽取人口学、检查、检验和药品字段。', metric: '纳入 8,106 例', status: 'success' },
      { id: 'step-3', title: '统计方法推荐', detail: '已形成适合开展与暂不推荐开展的方法清单。', metric: '推荐 5 类分析', status: 'success' },
      { id: 'step-4', title: '图表方案确认', detail: '等待确认导出风格与图表交付范围。', metric: '等待 1 次用户确认', status: 'waiting_input' },
      { id: 'step-5', title: '图表生成', detail: '将在确认后生成组合图与单图。', metric: '待执行', status: 'pending' },
      { id: 'step-6', title: '论文文稿生成', detail: '将在确认后生成中文期刊稿和/或 SCI 风结果稿。', metric: '待执行', status: 'pending' },
      { id: 'step-7', title: '汇报/PPT 生成', detail: '将在确认后生成正式汇报版与答辩版 PPT。', metric: '待执行', status: 'pending' }
    ],
    artifacts: [
      {
        id: 'artifact-plan',
        name: 'analysis_plan.md',
        type: 'json',
        status: 'ready',
        updatedAt: '09:20',
        summary: '当前适合分析主题、方法与图表的结构化说明。',
        tags: ['方法推荐', '图表建议', 'Markdown'],
        editable: false,
        previewTitle: '分析建议与图表说明',
        previewSummary: '已经完成推荐方法和推荐图表清单，可作为后续文稿与 PPT 的基础。',
        sections: [
          { title: '当前推荐', body: '描述性统计、Top-N 频数分析、异常率分析和结构化图形表达。' },
          { title: '当前限制', body: '暂不适合直接做回归和生存分析，需要补充分期、结局和随访时间。' }
        ]
      }
    ]
  },
  {
    id: 'run-lung-success',
    title: '肺癌真实数据科研交付包（已完成）',
    agent: '科研统计分析智能体',
    status: 'success',
    updatedAt: '2 分钟前',
    taskKind: 'one_off',
    runHistory: [],
    research: {
      projectName: '肺癌全样本真实世界数据的结构化统计分析',
      diseaseArea: '肺癌 / 真实世界研究',
      datasetName: analysisData.sourceFile,
      primaryQuestion: '当前数据适合做什么统计分析，并如何形成图、文、PPT 交付',
      summary: '已完成从真实数据识别、统计分析推荐、科研图表生成到中文期刊稿、SCI 风文稿和答辩 PPT 的完整交付链。',
      summaryTags: ['图表已生成', '论文已生成', 'PPT已生成', '可继续编辑'],
      datasetScope: '已输出组合图 4 张、中文论文稿 1 份、SCI 风汇报稿 1 份、正式 PPT 1 份、答辩版 PPT 1 份。',
      totalRows: String(analysisData.overview.totalRows),
      cohortRows: String(analysisData.overview.lungRows),
      currentStage: '导出完成',
      outputFocus: '中文期刊稿 / SCI / PPT 双版本',
      pendingDecisions: ['如需更深分析，补充分期与随访字段'],
      deliverables: ['中文论文稿', 'SCI 稿', '科研汇报 PPT', '中文论文答辩版 PPT']
    },
    recommendation: {
      recommendedMethods: ['描述性统计', '结构化队列画像', '实验室异常谱分析', '图文一体科研表达'],
      recommendedCharts: ['Figure 1-4 组合图', '单图附录', '论文式图注', '答辩版结论页'],
      notRecommendedYet: ['Cox 回归（待补随访）', 'Logistic 回归（待补稳定结局）']
    },
    messages: [
      {
        id: 'msg-4',
        role: 'assistant',
        time: '09:29',
        content: '已完成 4 张组合科研图、中文期刊稿、SCI 风文稿、科研汇报 PPT 和中文论文答辩版 PPT 的生成。'
      },
      {
        id: 'msg-5',
        role: 'user',
        time: '09:31',
        content: '请再补一版更适合 5 到 8 分钟汇报的中文论文答辩版 PPT。'
      },
      {
        id: 'msg-6',
        role: 'assistant',
        time: '09:33',
        content: '已补生成“中文论文答辩版”PPT，并把封面、研究设计、4 张核心图和总结页收敛成适合短答辩节奏的表达。'
      }
    ],
    steps: [
      { id: 'step-8', title: '数据接入', detail: '已完成真实数据读取与扫描。', metric: '20,966 行', status: 'success' },
      { id: 'step-9', title: '队列识别与字段抽取', detail: '已形成肺癌病例队列与结构化字段。', metric: '8,106 例', status: 'success' },
      { id: 'step-10', title: '统计方法推荐', detail: '已完成方法、图表和限制条件推荐。', metric: '方法推荐完成', status: 'success' },
      { id: 'step-11', title: '图表方案确认', detail: '已确认科研图风格和论文表达风格。', metric: '图表组合 4 张', status: 'success' },
      { id: 'step-12', title: '图表生成', detail: '已输出单图与组合图。', metric: '4 张组合图', status: 'success' },
      { id: 'step-13', title: '论文文稿生成', detail: '已输出中文期刊稿和 SCI 风稿。', metric: '2 份 Word', status: 'success' },
      { id: 'step-14', title: '汇报/PPT 生成', detail: '已输出正式汇报版与答辩版 PPT。', metric: '2 份 PPT', status: 'success' }
    ],
    artifacts: [
      {
        id: 'artifact-figure-1',
        name: 'Figure1_clinicodemographic_profile.png',
        type: 'image',
        status: 'ready',
        updatedAt: '09:24',
        summary: '人口学与年龄分层组合图。',
        tags: ['Figure 1', '人群画像', '科研图'],
        editable: true,
        previewTitle: 'Figure 1 人群画像组合图',
        previewSummary: '用于说明样本以老年患者为主，女性略高于男性。',
        previewImage: figure1,
        sections: []
      },
      {
        id: 'artifact-figure-2',
        name: 'Figure2_comorbidity_exam_patterns.png',
        type: 'image',
        status: 'ready',
        updatedAt: '09:24',
        summary: '共病/证候与检查模式组合图。',
        tags: ['Figure 2', '共病/证候', '检查模式'],
        editable: true,
        previewTitle: 'Figure 2 共病/证候与检查模式',
        previewSummary: '用于说明临床负担和检查资源使用模式。',
        previewImage: figure2,
        sections: []
      },
      {
        id: 'artifact-figure-3',
        name: 'Figure3_lab_abnormality_landscape.png',
        type: 'image',
        status: 'ready',
        updatedAt: '09:25',
        summary: '实验室异常谱组合图。',
        tags: ['Figure 3', '实验室异常', '热力图'],
        editable: true,
        previewTitle: 'Figure 3 实验室异常谱',
        previewSummary: '用于说明脂代谢、营养状态和肾功能相关异常的重点分布。',
        previewImage: figure3,
        sections: []
      },
      {
        id: 'artifact-figure-4',
        name: 'Figure4_medication_framework.png',
        type: 'image',
        status: 'ready',
        updatedAt: '09:25',
        summary: '用药结构与分析框架组合图。',
        tags: ['Figure 4', '用药结构', '桑基框架'],
        editable: true,
        previewTitle: 'Figure 4 用药结构与分析框架',
        previewSummary: '用于说明高频药物结构和整体科研交付链路。',
        previewImage: figure4,
        sections: []
      },
      {
        id: 'artifact-cn-manuscript',
        name: '肺癌全样本统计分析中文论文稿.docx',
        type: 'word',
        status: 'ready',
        updatedAt: '09:26',
        summary: '中文期刊风论文稿，包含结构式摘要、结果、图注和参考文献占位。',
        tags: ['中文期刊稿', 'Word', '可继续改稿'],
        editable: true,
        previewTitle: '中文期刊稿预览',
        previewSummary: '已包含结构式摘要、三线表表题、图注和参考文献占位。',
        sections: [
          { title: '摘要', body: '目的、方法、结果、结论结构已生成，可直接在此基础上改作者信息与单位。' },
          { title: '结果', body: '已形成基线特征、人口学画像、共病/证候、实验室异常谱和用药结构结果段。' },
          { title: '讨论与结论', body: '已收束到当前数据适合描述性统计，后续补充分期与随访后可升级推断性研究。' }
        ]
      },
      {
        id: 'artifact-sci-report',
        name: '肺癌全样本统计分析科研汇报稿.docx',
        type: 'word',
        status: 'ready',
        updatedAt: '09:27',
        summary: 'SCI 风结果稿，强调 Figure 1-4 组合图与英文图注风格。',
        tags: ['SCI风', 'Word', 'Figure 1-4'],
        editable: true,
        previewTitle: 'SCI 风结果稿预览',
        previewSummary: '适合继续用于英文汇报或 SCI 风文稿基础修改。',
        sections: [
          { title: 'Abstract', body: '已完成英文化摘要表达和 Figure 1-4 对应的结果叙事。' },
          { title: 'Results', body: '重点围绕 cohort profile、comorbidity/exam patterns、lab abnormality landscape 和 medication framework。' },
          { title: 'Discussion', body: '已突出真实世界宽表数据的当前价值和未来升级方向。' }
        ]
      },
      {
        id: 'artifact-ppt-report',
        name: '肺癌全样本统计分析科研汇报稿.pptx',
        type: 'ppt',
        status: 'ready',
        updatedAt: '09:28',
        summary: '正式科研汇报版 PPT，共 7 页。',
        tags: ['PPT', '正式汇报', '7页'],
        editable: true,
        previewTitle: '科研汇报版 PPT',
        previewSummary: '包含封面、研究设计、4 张核心图和总结页，适合正式课题汇报。',
        sections: [
          { title: '页序结构', body: '封面、研究设计、Figure1、Figure2、Figure3、Figure4、总结。' },
          { title: '汇报节奏', body: '适合较正式的课题组汇报或科研周会演示。' }
        ]
      },
      {
        id: 'artifact-ppt-defense',
        name: '肺癌全样本统计分析中文论文答辩版.pptx',
        type: 'ppt',
        status: 'ready',
        updatedAt: '09:33',
        summary: '5 到 8 分钟中文论文答辩版 PPT，共 7 页。',
        tags: ['答辩版', 'PPT', '5-8分钟'],
        editable: true,
        previewTitle: '中文论文答辩版 PPT',
        previewSummary: '更适合短时答辩，文字更收敛，答辩提示更聚焦。',
        sections: [
          { title: '答辩风格', body: '每页文字更短，适合 5 到 8 分钟内完成完整汇报。' },
          { title: '使用建议', body: '优先讲 4 张组合图，最后用总结页收束研究价值和后续工作。' }
        ]
      }
    ]
  },
  {
    id: 'run-lung-recurring',
    title: '肺癌科研月报自动刷新',
    agent: '科研统计分析智能体',
    status: 'success',
    updatedAt: '今天',
    taskKind: 'recurring',
    enabled: true,
    nextRunAt: '2026-05-01 09:00',
    runHistory: [
      { id: 'history-1', time: '04-01 09:00', result: '已输出图表与月报' },
      { id: 'history-2', time: '03-01 09:00', result: '已输出图表与月报' }
    ],
    research: {
      projectName: '肺癌真实数据科研月报',
      diseaseArea: '肺癌 / 自动刷新',
      datasetName: '肺癌月度增量数据',
      primaryQuestion: '按月自动刷新队列画像、异常谱和汇报材料',
      summary: '用于每月自动更新同一病种的关键科研图表和简报，适合科室固定例会或项目跟踪。',
      summaryTags: ['周期任务', '自动刷新', '图表月报'],
      datasetScope: '每月读取增量数据后自动重跑描述性分析与图表导出。',
      totalRows: '自动读取',
      cohortRows: '自动计算',
      currentStage: '待下次执行',
      outputFocus: '月报图表 + 简要 Word / PPT',
      pendingDecisions: ['若字段变化需人工确认映射'],
      deliverables: ['月报图表', '简版 Word', '简版 PPT']
    },
    recommendation: {
      recommendedMethods: ['描述性统计', '趋势对比', '自动图表刷新'],
      recommendedCharts: ['月度柱状图', '热力图', '组合简报图'],
      notRecommendedYet: ['复杂推断性分析不建议放在周期任务自动链路']
    },
    messages: [
      {
        id: 'msg-7',
        role: 'system',
        time: '昨天',
        content: '周期任务已启用。下次将按月自动刷新图表与科研简报。'
      }
    ],
    steps: [
      { id: 'step-15', title: '数据接入', detail: '等待下次自动执行。', metric: '计划任务', status: 'success' },
      { id: 'step-16', title: '队列识别与字段抽取', detail: '按既有规则自动运行。', metric: '自动继承', status: 'success' },
      { id: 'step-17', title: '统计方法推荐', detail: '采用固定月报模板。', metric: '已固化', status: 'success' },
      { id: 'step-18', title: '图表方案确认', detail: '按固定模板输出。', metric: '无需人工确认', status: 'success' },
      { id: 'step-19', title: '图表生成', detail: '将在下次执行时自动刷新。', metric: '周期输出', status: 'success' },
      { id: 'step-20', title: '论文文稿生成', detail: '输出简版月报文稿。', metric: '简版', status: 'success' },
      { id: 'step-21', title: '汇报/PPT 生成', detail: '输出月度简报 PPT。', metric: '简版', status: 'success' }
    ],
    artifacts: [
      {
        id: 'artifact-monthly-json',
        name: 'lung_cancer_monthly_report_schema.json',
        type: 'json',
        status: 'ready',
        updatedAt: '昨天',
        summary: '周期任务使用的月报渲染 schema。',
        tags: ['周期任务', 'JSON', 'schema'],
        editable: false,
        previewTitle: '科研月报 Schema',
        previewSummary: '供月度自动任务调用的固定模板。',
        sections: [
          { title: '任务范围', body: '固定刷新队列画像、异常谱和导出版简报。' },
          { title: '风险提醒', body: '如字段结构变化，系统应切回 waiting_input。' }
        ]
      }
    ]
  }
];

const workspaceRuns = ref<RunItem[]>(clone(seedRuns));
const currentRunId = ref('run-lung-waiting');
const activeArtifactId = ref('artifact-plan');
const pageMode = ref<PageMode>('workspace');
const composerValue = ref('');

const currentRun = computed(() => workspaceRuns.value.find((item) => item.id === currentRunId.value) ?? null);
const oneOffRuns = computed(() => workspaceRuns.value.filter((item) => item.taskKind === 'one_off'));
const recurringRuns = computed(() => workspaceRuns.value.filter((item) => item.taskKind === 'recurring'));
const activeArtifact = computed(() => currentRun.value?.artifacts.find((item) => item.id === activeArtifactId.value) ?? null);

function selectRun(runId: string) {
  currentRunId.value = runId;
  pageMode.value = 'workspace';
  const run = workspaceRuns.value.find((item) => item.id === runId);
  activeArtifactId.value = run?.artifacts[0]?.id ?? '';
}

function selectArtifact(artifactId: string) {
  activeArtifactId.value = artifactId;
}

function applyTemplate(entry: AgentEntry) {
  selectRun(entry.presetRunId);
  composerValue.value = `请执行任务：${entry.name}`;
}

function appendPreset(value: string) {
  composerValue.value = value;
}

function sendComposerMessage() {
  if (!composerValue.value.trim() || !currentRun.value) return;
  currentRun.value.messages.push({
    id: `user-${Date.now()}`,
    role: 'user',
    time: nowLabel(),
    content: composerValue.value.trim()
  });
  currentRun.value.updatedAt = nowLabel();
  currentRun.value.messages.push({
    id: `assistant-${Date.now()}`,
    role: 'assistant',
    time: nowLabel(),
    content: '已收到新的科研补充要求，系统会在后续步骤中重新整理方法推荐、图表和导出成果物。'
  });
  composerValue.value = '';
}

function ensureArtifact(run: RunItem, artifact: ArtifactItem) {
  if (run.artifacts.some((item) => item.id === artifact.id)) return;
  run.artifacts.push(artifact);
}

function resolveWaitingInput(reply: string) {
  const run = currentRun.value;
  if (!run || run.status !== 'waiting_input') return;

  run.messages.push({
    id: `user-choice-${Date.now()}`,
    role: 'user',
    time: nowLabel(),
    content: reply
  });
  run.messages.push({
    id: `assistant-choice-${Date.now() + 1}`,
    role: 'assistant',
    time: nowLabel(),
    content: '已确认导出风格。系统继续生成科研图表、论文文稿和 PPT 成果物，并将结果沉淀到工作台成果物区。'
  });

  run.status = 'success';
  run.updatedAt = nowLabel();
  run.research.currentStage = '导出完成';
  run.research.outputFocus = reply;
  run.research.pendingDecisions = ['如需更深分析，请补充分期与随访字段'];

  run.steps = run.steps.map((step) => {
    if (step.status === 'waiting_input') {
      return { ...step, status: 'success', detail: `已确认输出风格：${reply}`, metric: '确认完成' };
    }
    if (step.status === 'pending') {
      const metric =
        step.title === '图表生成' ? '4 张组合图' : step.title === '论文文稿生成' ? '2 份 Word' : '2 份 PPT';
      return { ...step, status: 'success', detail: `${step.title}已执行完成。`, metric };
    }
    return step;
  });

  ensureArtifact(run, clone(seedRuns[1].artifacts[0]));
  ensureArtifact(run, clone(seedRuns[1].artifacts[1]));
  ensureArtifact(run, clone(seedRuns[1].artifacts[2]));
  ensureArtifact(run, clone(seedRuns[1].artifacts[3]));
  ensureArtifact(run, clone(seedRuns[1].artifacts[4]));
  ensureArtifact(run, clone(seedRuns[1].artifacts[5]));
  ensureArtifact(run, clone(seedRuns[1].artifacts[6]));
  ensureArtifact(run, clone(seedRuns[1].artifacts[7]));

  activeArtifactId.value = run.artifacts[0]?.id ?? '';
}

function resetWorkspace() {
  workspaceRuns.value = clone(seedRuns);
  currentRunId.value = 'run-lung-waiting';
  activeArtifactId.value = 'artifact-plan';
  composerValue.value = '';
  pageMode.value = 'workspace';
}

function runStatusLabel(status: RunStatus) {
  if (status === 'running') return '运行中';
  if (status === 'waiting_input') return '等待补充';
  return '已完成';
}

function stepStatusLabel(status: StepStatus) {
  if (status === 'pending') return '待执行';
  if (status === 'running') return '执行中';
  if (status === 'waiting_input') return '待确认';
  return '已完成';
}

function artifactTypeLabel(type: ArtifactType) {
  if (type === 'word') return 'Word';
  if (type === 'ppt') return 'PPT';
  if (type === 'image') return '图片';
  if (type === 'csv') return 'CSV';
  return 'JSON';
}

function artifactStatusLabel(status: ArtifactStatus) {
  return status === 'ready' ? '已就绪' : '草稿';
}
</script>

<style scoped>
.stats-workspace-page {
  min-height: 100vh;
  color: #18262f;
  background:
    radial-gradient(circle at top left, rgba(212, 138, 83, 0.16), transparent 22%),
    radial-gradient(circle at top right, rgba(82, 134, 126, 0.12), transparent 24%),
    linear-gradient(180deg, #f6f1e8 0%, #eef2f1 100%);
  font-family: 'Avenir Next', 'PingFang SC', sans-serif;
}

.stats-workspace-shell {
  width: min(1560px, calc(100vw - 28px));
  margin: 0 auto;
  padding: 20px 0 28px;
}

.stats-workspace-topbar {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  padding: 22px 24px;
  border: 1px solid rgba(34, 43, 52, 0.08);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 18px 44px rgba(67, 60, 48, 0.08);
}

.stats-workspace-eyebrow,
.stats-project-kicker {
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-weight: 800;
  color: #a0633b;
}

.stats-workspace-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
}

.stats-workspace-title-row h1 {
  margin: 0;
  font-size: clamp(32px, 4.2vw, 44px);
  line-height: 1.02;
  font-family: 'Iowan Old Style', 'Songti SC', serif;
}

.stats-workspace-stage {
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 800;
}

.stats-workspace-stage.is-success {
  color: #20604c;
  background: rgba(92, 176, 140, 0.16);
}

.stats-workspace-stage.is-waiting_input {
  color: #935c1f;
  background: rgba(214, 163, 75, 0.18);
}

.stats-workspace-stage.is-running {
  color: #274c70;
  background: rgba(86, 141, 209, 0.18);
}

.stats-workspace-meta,
.stats-center-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
  color: #62727c;
  font-size: 13px;
}

.stats-workspace-topbar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-content: flex-start;
  gap: 10px;
}

.stats-action-button {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  border-radius: 14px;
  border: 1px solid rgba(38, 55, 66, 0.12);
  background: rgba(244, 248, 247, 0.92);
  color: #27424a;
  text-decoration: none;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stats-action-button.is-primary {
  color: #fff;
  background: linear-gradient(135deg, #aa5f38 0%, #d8874b 100%);
  box-shadow: 0 12px 26px rgba(170, 95, 56, 0.22);
}

.stats-action-button:hover,
.stats-entry-card:hover,
.stats-history-item:hover,
.stats-reply-button:hover,
.stats-preset-chip:hover,
.stats-artifact-item:hover {
  transform: translateY(-1px);
}

.stats-workspace-layout {
  display: grid;
  grid-template-columns: 290px minmax(0, 1fr) 360px;
  gap: 18px;
  margin-top: 18px;
}

.stats-panel {
  border: 1px solid rgba(34, 43, 52, 0.08);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 18px 44px rgba(67, 60, 48, 0.08);
}

.stats-workspace-left,
.stats-workspace-right {
  display: grid;
  gap: 18px;
  align-self: start;
}

.stats-panel-head,
.stats-center-head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: start;
  padding: 20px 20px 0;
}

.stats-panel-title {
  font-size: 17px;
  font-weight: 800;
}

.stats-panel-subtitle {
  margin-top: 6px;
  color: #6a7982;
  line-height: 1.6;
  font-size: 13px;
}

.stats-agent-groups,
.stats-history-section,
.stats-step-list,
.stats-artifact-list {
  padding: 18px 20px 20px;
}

.stats-agent-group + .stats-agent-group,
.stats-history-section + .stats-history-section {
  margin-top: 16px;
}

.stats-agent-group-head {
  margin-bottom: 10px;
}

.stats-agent-group-head strong,
.stats-history-group-title {
  display: block;
  font-size: 15px;
}

.stats-agent-group-head span {
  display: block;
  margin-top: 4px;
  color: #6c7a82;
  font-size: 13px;
  line-height: 1.55;
}

.stats-entry-card,
.stats-history-item,
.stats-reply-button,
.stats-preset-chip,
.stats-artifact-item {
  width: 100%;
  border: 1px solid rgba(39, 51, 62, 0.08);
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(246, 242, 235, 0.98));
  cursor: pointer;
}

.stats-entry-card {
  padding: 14px;
  text-align: left;
}

.stats-entry-card + .stats-entry-card {
  margin-top: 10px;
}

.stats-entry-row,
.stats-artifact-row,
.stats-step-row,
.stats-history-main {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: start;
}

.stats-entry-name {
  font-weight: 800;
}

.stats-entry-badge {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 9px;
  border-radius: 999px;
  background: rgba(217, 136, 75, 0.18);
  color: #915923;
  font-size: 12px;
  font-weight: 800;
}

.stats-entry-summary,
.stats-entry-meta,
.stats-history-meta,
.stats-artifact-copy,
.stats-artifact-meta,
.stats-step-copy,
.stats-step-metric,
.stats-briefing-copy,
.stats-message-content,
.stats-editor-header span {
  color: #64747e;
  line-height: 1.65;
}

.stats-entry-summary,
.stats-history-meta,
.stats-artifact-copy {
  margin-top: 8px;
}

.stats-entry-meta,
.stats-artifact-meta {
  margin-top: 6px;
  font-size: 12px;
}

.stats-history-item {
  padding: 13px 14px;
  text-align: left;
}

.stats-history-item + .stats-history-item {
  margin-top: 10px;
}

.stats-history-item.active,
.stats-artifact-item.active {
  border-color: rgba(170, 95, 56, 0.3);
  box-shadow: 0 12px 22px rgba(170, 95, 56, 0.1);
}

.stats-run-history {
  display: grid;
  gap: 6px;
  padding: 10px 12px 0;
}

.stats-run-history-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: #687780;
  font-size: 12px;
}

.stats-center-stage {
  padding: 18px 20px 20px;
}

.stats-project-card {
  padding: 20px;
  border-radius: 24px;
  background:
    radial-gradient(circle at top right, rgba(216, 136, 75, 0.14), transparent 26%),
    linear-gradient(180deg, rgba(252, 247, 240, 0.98), rgba(244, 249, 247, 0.98));
  border: 1px solid rgba(39, 52, 63, 0.08);
}

.stats-project-main h2 {
  margin: 10px 0 8px;
  font-size: 28px;
  line-height: 1.1;
  font-family: 'Iowan Old Style', 'Songti SC', serif;
}

.stats-project-main p {
  margin: 0;
  color: #617079;
  line-height: 1.75;
}

.stats-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.stats-chip {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  background: rgba(41, 57, 69, 0.08);
  font-size: 13px;
  font-weight: 700;
}

.stats-chip.soft {
  background: rgba(62, 95, 105, 0.09);
}

.stats-chip.warning {
  background: rgba(216, 136, 75, 0.14);
  color: #925d2d;
}

.stats-project-grid,
.stats-briefing-grid {
  display: grid;
  gap: 14px;
  margin-top: 16px;
}

.stats-project-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.stats-key-metric,
.stats-briefing-card,
.stats-message-card,
.stats-editor-surface,
.stats-artifact-preview,
.stats-editor-section {
  border-radius: 20px;
  border: 1px solid rgba(35, 44, 53, 0.08);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.97), rgba(248, 245, 239, 0.97));
}

.stats-key-metric {
  padding: 14px 16px;
}

.stats-key-metric span,
.stats-briefing-title,
.stats-briefing-subtitle,
.stats-editor-chip,
.stats-editor-header strong {
  display: block;
  font-weight: 800;
}

.stats-key-metric span {
  color: #7b6a59;
  font-size: 12px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.stats-key-metric strong {
  display: block;
  margin-top: 10px;
  font-size: 24px;
}

.stats-briefing-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.stats-briefing-card {
  padding: 18px;
}

.stats-briefing-title {
  font-size: 16px;
}

.stats-briefing-subtitle {
  margin-top: 12px;
  color: #7f6c5c;
  font-size: 13px;
}

.stats-briefing-list {
  margin: 10px 0 0;
  padding-left: 18px;
  color: #5f6e77;
  line-height: 1.7;
}

.stats-thread {
  display: grid;
  gap: 12px;
  margin-top: 16px;
}

.stats-thread-item.is-user {
  justify-self: end;
}

.stats-message-card {
  width: min(760px, 100%);
  padding: 16px 18px;
}

.stats-thread-item.is-user .stats-message-card {
  background: linear-gradient(180deg, rgba(236, 246, 244, 0.98), rgba(226, 241, 238, 0.98));
}

.stats-thread-item.is-system .stats-message-card {
  background: linear-gradient(180deg, rgba(250, 246, 235, 0.98), rgba(247, 239, 221, 0.98));
}

.stats-message-meta,
.stats-attachment-row,
.stats-quick-replies,
.stats-composer-presets,
.stats-editor-toolbar,
.stats-artifact-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.stats-message-meta {
  justify-content: space-between;
  color: #6b7983;
  font-size: 12px;
}

.stats-message-content {
  margin-top: 10px;
}

.stats-attachment-row {
  margin-top: 10px;
}

.stats-attachment-chip {
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(40, 56, 67, 0.08);
  font-size: 12px;
  font-weight: 700;
}

.stats-quick-replies {
  margin-top: 12px;
}

.stats-reply-button,
.stats-preset-chip {
  width: auto;
  padding: 0 12px;
  min-height: 38px;
  font-weight: 700;
}

.stats-composer {
  margin-top: 16px;
  padding: 16px;
  border-radius: 24px;
  background: rgba(245, 249, 248, 0.95);
  border: 1px solid rgba(36, 51, 61, 0.08);
}

.stats-composer-box {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 100px;
  gap: 12px;
  margin-top: 12px;
}

.stats-composer-box textarea {
  min-height: 96px;
  border-radius: 18px;
  border: 1px solid rgba(38, 53, 63, 0.12);
  background: #fff;
  padding: 14px 16px;
  font: inherit;
  color: #24323b;
  resize: vertical;
}

.stats-send-button {
  border: 0;
  border-radius: 18px;
  background: linear-gradient(135deg, #26414a 0%, #45636e 100%);
  color: #fff;
  font-weight: 800;
  cursor: pointer;
}

.stats-step-item {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid rgba(36, 47, 56, 0.08);
}

.stats-step-item:last-child {
  border-bottom: 0;
}

.stats-step-index {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 34px;
  height: 34px;
  border-radius: 12px;
  background: rgba(42, 57, 68, 0.08);
  font-size: 13px;
  font-weight: 800;
}

.stats-step-item.is-success .stats-step-index {
  background: rgba(95, 176, 140, 0.18);
  color: #22624e;
}

.stats-step-item.is-waiting_input .stats-step-index {
  background: rgba(216, 136, 75, 0.18);
  color: #945d28;
}

.stats-step-main strong {
  font-size: 15px;
}

.stats-step-main span {
  color: #6e7c84;
  font-size: 12px;
}

.stats-step-copy {
  margin-top: 6px;
}

.stats-step-metric {
  margin-top: 6px;
  font-size: 12px;
  font-weight: 700;
}

.stats-artifact-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  padding: 14px;
  text-align: left;
}

.stats-artifact-item + .stats-artifact-item {
  margin-top: 10px;
}

.stats-artifact-type {
  font-size: 12px;
  color: #8a654d;
  font-weight: 800;
}

.stats-artifact-actions {
  align-content: flex-start;
  color: #8f5f39;
  font-size: 12px;
  font-weight: 800;
}

.stats-artifact-preview {
  margin: 0 20px 20px;
  padding: 16px;
}

.stats-artifact-preview-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.stats-artifact-preview p {
  margin: 10px 0 0;
  color: #64747e;
  line-height: 1.7;
}

.stats-editor-stage {
  padding: 18px 20px 20px;
}

.stats-editor-toolbar {
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.stats-editor-chip {
  padding: 10px 12px;
  border-radius: 999px;
  background: rgba(37, 58, 68, 0.08);
  font-size: 12px;
  letter-spacing: 0.04em;
}

.stats-editor-actions {
  display: flex;
  gap: 10px;
}

.stats-editor-surface {
  padding: 20px;
}

.stats-editor-header strong {
  font-size: 22px;
}

.stats-editor-header span {
  display: block;
  margin-top: 8px;
}

.stats-editor-image-wrap {
  margin-top: 16px;
  padding: 14px;
  border-radius: 20px;
  background: rgba(243, 238, 228, 0.85);
}

.stats-editor-image-wrap img {
  display: block;
  width: 100%;
  border-radius: 16px;
}

.stats-editor-sections {
  display: grid;
  gap: 14px;
  margin-top: 16px;
}

.stats-editor-section {
  padding: 16px;
}

.stats-editor-section h3 {
  margin: 0 0 8px;
  font-size: 18px;
}

.stats-editor-section p {
  margin: 0;
  color: #5e6d75;
  line-height: 1.75;
}

@media (max-width: 1320px) {
  .stats-workspace-layout {
    grid-template-columns: 280px minmax(0, 1fr);
  }

  .stats-workspace-right {
    grid-column: 1 / -1;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .stats-briefing-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 980px) {
  .stats-workspace-topbar,
  .stats-panel-head,
  .stats-center-head,
  .stats-project-grid,
  .stats-composer-box,
  .stats-workspace-layout,
  .stats-workspace-right {
    grid-template-columns: 1fr;
  }

  .stats-workspace-topbar,
  .stats-workspace-title-row,
  .stats-workspace-topbar-actions,
  .stats-panel-head,
  .stats-center-head,
  .stats-editor-toolbar {
    flex-direction: column;
    align-items: start;
  }

  .stats-workspace-layout {
    display: grid;
  }

  .stats-workspace-left,
  .stats-workspace-right {
    grid-template-columns: 1fr;
  }

  .stats-project-grid {
    display: grid;
  }

  .stats-composer-box {
    display: grid;
  }
}

@media (max-width: 760px) {
  .stats-workspace-shell {
    width: min(100vw - 16px, 100%);
    padding: 10px 0 20px;
  }

  .stats-workspace-topbar,
  .stats-center-stage,
  .stats-agent-groups,
  .stats-history-section,
  .stats-step-list,
  .stats-artifact-list,
  .stats-editor-stage {
    padding-left: 16px;
    padding-right: 16px;
  }

  .stats-project-card,
  .stats-composer {
    padding: 16px;
  }

  .stats-workspace-title-row h1 {
    font-size: 28px;
  }

  .stats-project-main h2 {
    font-size: 24px;
  }

  .stats-message-card {
    width: 100%;
  }
}
</style>
