<template>
  <div class="stats-chat-page">
    <div class="stats-chat-shell">
      <header class="stats-chat-hero">
        <div>
          <div class="stats-chat-eyebrow">聊天式原型 / 统计方法智能体</div>
          <h1>让统计方法推荐看起来更像一个真正会追问的智能体</h1>
          <p>
            这个版本会按研究设计、结局类型、组别关系和数据条件逐轮追问，再把方法推荐、图表缩略预览和数据样例回填到对话结果中。
          </p>
        </div>

        <div class="stats-chat-hero-actions">
          <router-link class="stats-chat-secondary-button" to="/webchat/statistics-methods-prototype">
            查看流程版原型
          </router-link>
          <router-link class="stats-chat-secondary-button" to="/webchat/statistics-delivery-center">
            查看最终交付中心
          </router-link>
          <button type="button" class="stats-chat-primary-button" @click="restartConversation">
            重新开始当前会话
          </button>
        </div>
      </header>

      <div class="stats-chat-layout">
        <aside class="stats-chat-sidebar">
          <section class="stats-chat-panel">
            <div class="stats-chat-panel-head">
              <div>
                <div class="stats-chat-panel-kicker">自由输入</div>
                <h2>智能识别</h2>
              </div>
            </div>

            <div class="stats-chat-smart-match">
              <textarea
                v-model="customQuestionInput"
                class="stats-chat-smart-textarea"
                placeholder="直接描述研究问题，例如：我有一个随机对照试验，比较干预组和对照组末次血压均值差异，样本量72例……"
              />
              <button type="button" class="stats-chat-primary-button" @click="applySmartMatch">
                智能识别并开始会话
              </button>
            </div>
          </section>

          <section class="stats-chat-panel">
            <div class="stats-chat-panel-head">
              <div>
                <div class="stats-chat-panel-kicker">模拟会话</div>
                <h2>案例列表</h2>
              </div>
              <span class="stats-chat-panel-tag">{{ scenarios.length }} 个</span>
            </div>

            <div class="stats-chat-session-list">
              <button
                v-for="scenario in scenarios"
                :key="scenario.id"
                type="button"
                class="stats-chat-session-card"
                :class="{ active: scenario.id === selectedScenario.id }"
                @click="switchScenario(scenario.id)"
              >
                <div class="stats-chat-session-top">
                  <span>{{ scenario.shortLabel }}</span>
                  <small>{{ scenario.methodName }}</small>
                </div>
                <strong>{{ scenario.title }}</strong>
                <p>{{ scenario.useCase }}</p>
              </button>
            </div>
          </section>

          <section class="stats-chat-panel">
            <div class="stats-chat-panel-head">
              <div>
                <div class="stats-chat-panel-kicker">当前采集</div>
                <h2>结构化字段</h2>
              </div>
            </div>

            <div class="stats-chat-field-list">
              <div v-for="field in intakeFieldSummary" :key="field.label" class="stats-chat-field-row">
                <span>{{ field.label }}</span>
                <strong>{{ field.value || '待追问' }}</strong>
              </div>
            </div>
          </section>
        </aside>

        <main class="stats-chat-main">
          <section class="stats-chat-thread-panel">
            <header class="stats-chat-thread-head">
              <div>
                <div class="stats-chat-thread-title">{{ selectedScenario.title }}</div>
                <div class="stats-chat-thread-subtitle">
                  {{ selectedScenario.storyline }}
                </div>
              </div>
              <span class="stats-chat-thread-badge">
                {{ currentPrompt ? `第 ${currentPromptIndex + 1} 轮追问` : '推荐已生成' }}
              </span>
            </header>

            <div class="stats-chat-thread">
              <article
                v-for="message in conversation"
                :key="message.id"
                class="stats-chat-message"
                :class="`role-${message.role}`"
              >
                <div class="stats-chat-message-head">
                  <span>{{ message.role === 'user' ? '研究者' : '统计方法智能体' }}</span>
                  <small>{{ message.time }}</small>
                </div>

                <div v-if="message.type === 'text'" class="stats-chat-bubble">
                  {{ message.content }}
                </div>

                <div v-else-if="message.type === 'recommendation'" class="stats-chat-artifact">
                  <div class="stats-chat-artifact-top">
                    <div>
                      <div class="stats-chat-artifact-kicker">推荐结果</div>
                      <h3>{{ displayedMethod.method_name }}</h3>
                    </div>
                    <div class="stats-chat-chip-row">
                      <span v-for="item in displayedMethod.recommended_charts" :key="item">{{ item }}</span>
                    </div>
                  </div>

                  <div class="stats-chat-candidate-row">
                    <button
                      v-for="candidate in candidateMethods"
                      :key="candidate.name"
                      type="button"
                      class="stats-chat-candidate-chip"
                      :class="{ active: candidate.name === activeMethodName, unavailable: !candidate.available }"
                      :disabled="!candidate.available"
                      @click="activateMethod(candidate.name)"
                    >
                      {{ candidate.name }}
                    </button>
                  </div>

                  <div class="stats-chat-reco-grid">
                    <article class="stats-chat-info-card">
                      <div class="stats-chat-info-title">推荐理由</div>
                      <p>{{ displayedMethod.primary_question }}</p>
                    </article>
                    <article class="stats-chat-info-card">
                      <div class="stats-chat-info-title">适用前提</div>
                      <ul>
                        <li v-for="item in displayedMethod.key_conditions" :key="item">{{ item }}</li>
                      </ul>
                    </article>
                    <article class="stats-chat-info-card">
                      <div class="stats-chat-info-title">风险提醒</div>
                      <ul>
                        <li v-for="item in displayedMethod.cautions" :key="item">{{ item }}</li>
                      </ul>
                    </article>
                  </div>

                  <div class="stats-chat-artifact-actions">
                    <button type="button" class="stats-chat-secondary-button" @click="insertReportCard">
                      生成汇报卡
                    </button>
                    <button type="button" class="stats-chat-secondary-button" @click="downloadReportCard">
                      下载 Markdown
                    </button>
                  </div>
                </div>

                <div v-else-if="message.type === 'charts'" class="stats-chat-artifact">
                  <div class="stats-chat-artifact-kicker">推荐图表示例</div>
                  <StatisticsChartPreviewGallery :cards="chartPreviewCards" />
                </div>

                <div v-else-if="message.type === 'dataset'" class="stats-chat-artifact">
                  <div class="stats-chat-artifact-kicker">CSV 样例片段</div>
                  <div class="stats-chat-table-shell">
                    <table class="stats-chat-table">
                      <thead>
                        <tr>
                          <th v-for="header in displayedScenario.dataset.headers" :key="header">{{ header }}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="(row, index) in displayedScenario.dataset.rows.slice(0, 5)" :key="`${message.id}-${index}`">
                          <td v-for="header in displayedScenario.dataset.headers" :key="header">{{ row[header] }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div v-else-if="message.type === 'report'" class="stats-chat-artifact">
                  <div class="stats-chat-artifact-top">
                    <div>
                      <div class="stats-chat-artifact-kicker">汇报卡</div>
                      <h3>统计方法建议摘要</h3>
                    </div>
                    <button type="button" class="stats-chat-secondary-button" @click="downloadReportCard">
                      下载 Markdown
                    </button>
                  </div>
                  <pre class="stats-chat-report">{{ reportMarkdown }}</pre>
                </div>
              </article>
            </div>

            <div v-if="currentPrompt" class="stats-chat-quick-replies">
              <button
                v-for="item in currentQuickReplies"
                :key="item"
                type="button"
                class="stats-chat-chip"
                @click="submitAnswer(item)"
              >
                {{ item }}
              </button>
            </div>

            <footer class="stats-chat-composer">
              <textarea
                v-model="draft"
                class="stats-chat-textarea"
                :placeholder="currentPrompt ? currentPrompt.placeholder : '已经生成推荐结果，可切换场景重新演示'"
                :disabled="!currentPrompt"
                @keydown.enter.exact.prevent="submitDraft"
              />
              <button
                type="button"
                class="stats-chat-send"
                :disabled="!currentPrompt || !draft.trim()"
                @click="submitDraft"
              >
                发送
              </button>
            </footer>
          </section>
        </main>

        <aside class="stats-chat-inspector">
          <section class="stats-chat-panel">
            <div class="stats-chat-panel-head">
              <div>
                <div class="stats-chat-panel-kicker">当前命中</div>
                <h2>规则路由</h2>
              </div>
              <span class="stats-chat-panel-tag">{{ displayedMethod.method_name }}</span>
            </div>

            <div class="stats-chat-rule-list">
              <div v-for="item in statisticsKnowledgeBase.decision_order" :key="item" class="stats-chat-rule-item">
                {{ item }}
              </div>
            </div>
          </section>

          <section class="stats-chat-panel">
            <div class="stats-chat-panel-head">
              <div>
                <div class="stats-chat-panel-kicker">推荐产物</div>
                <h2>结果摘要</h2>
              </div>
            </div>

            <div class="stats-chat-summary-card">
              <span>研究问题</span>
              <strong>{{ activeQuestion }}</strong>
            </div>
            <div class="stats-chat-summary-card">
              <span>CSV 文件</span>
              <strong>{{ displayedScenario.dataset.fileName }}</strong>
            </div>
            <div class="stats-chat-summary-card">
              <span>演示重点</span>
              <strong>{{ displayedScenario.chartFocus }}</strong>
            </div>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import StatisticsChartPreviewGallery from '../components/StatisticsChartPreviewGallery.vue';
import { buildChartPreviewCards } from './statisticsChartPreview';
import {
  statisticsKnowledgeBase,
  statisticsPrototypeScenarios,
  type KnowledgeMethod
} from './statisticsPrototypeData';

type IntakeKey =
  | 'studyType'
  | 'objective'
  | 'outcomeType'
  | 'grouping'
  | 'repeatedMeasure'
  | 'distribution'
  | 'sampleSize'
  | 'confounding';

interface PromptStep {
  key: IntakeKey;
  question: string;
  placeholder: string;
  alternatives: string[];
}

interface ConversationMessage {
  id: string;
  role: 'assistant' | 'user';
  type: 'text' | 'recommendation' | 'charts' | 'dataset' | 'report';
  content?: string;
  time: string;
}

interface MethodCandidate {
  name: string;
  available: boolean;
  method?: KnowledgeMethod;
}

const scenarios = statisticsPrototypeScenarios;
const selectedScenarioId = ref(scenarios[0].id);
const draft = ref('');
const customQuestionInput = ref(scenarios[0].question);
const activeQuestion = ref(scenarios[0].question);
const activeMethodName = ref(scenarios[0].methodName);
const currentPromptIndex = ref(0);
const reportInserted = ref(false);
const collectedAnswers = ref<Record<IntakeKey, string>>({
  studyType: '',
  objective: '',
  outcomeType: '',
  grouping: '',
  repeatedMeasure: '',
  distribution: '',
  sampleSize: '',
  confounding: ''
});
const conversation = ref<ConversationMessage[]>([]);

const selectedScenario = computed(
  () => scenarios.find((item) => item.id === selectedScenarioId.value) ?? scenarios[0]
);

const displayedScenario = computed(
  () => scenarios.find((item) => item.methodName === activeMethodName.value) ?? selectedScenario.value
);
const displayedMethod = computed(
  () =>
    statisticsKnowledgeBase.methods.find((item) => item.method_name === activeMethodName.value) ??
    selectedScenario.value.method
);
const chartPreviewCards = computed(() =>
  buildChartPreviewCards(displayedScenario.value.charts, displayedScenario.value.dataset)
);
const candidateMethods = computed<MethodCandidate[]>(() => {
  const methodNames = Array.from(
    new Set([selectedScenario.value.method.method_name, ...selectedScenario.value.method.alternative_methods])
  );
  return methodNames.map((name) => {
    const method = statisticsKnowledgeBase.methods.find((item) => item.method_name === name);
    return {
      name,
      available: Boolean(method),
      method
    };
  });
});

const promptSteps = computed<PromptStep[]>(() => [
  {
    key: 'studyType',
    question: '先确认一下，这项研究属于什么设计？',
    placeholder: '例如：随机对照试验、队列研究、前后对照研究……',
    alternatives: [selectedScenario.value.formPreset.studyType, '横断面研究', '诊断准确性研究']
  },
  {
    key: 'outcomeType',
    question: '这次主要结局变量是什么类型？',
    placeholder: '例如：连续变量、二分类变量、时间-事件数据……',
    alternatives: [selectedScenario.value.formPreset.outcomeType, '二分类变量', '连续变量']
  },
  {
    key: 'grouping',
    question: '组别关系是独立样本、配对样本，还是重复测量？',
    placeholder: '例如：两组独立样本、同一对象前后配对……',
    alternatives: [selectedScenario.value.formPreset.grouping, '两组独立样本', '同一对象前后配对']
  },
  {
    key: 'distribution',
    question: '数据分布和样本量大概是什么情况？',
    placeholder: '例如：近似正态，72例；偏态分布，小样本……',
    alternatives: [
      `${selectedScenario.value.formPreset.distribution}，${selectedScenario.value.formPreset.sampleSize}`,
      '近似正态，中等样本量',
      '偏态分布，小样本'
    ]
  },
  {
    key: 'confounding',
    question: '这次是否需要控制混杂因素，还是先做单因素比较就够？',
    placeholder: '例如：需要控制年龄、BMI 等混杂因素',
    alternatives: [selectedScenario.value.formPreset.confounding, '否', '是']
  }
]);

const currentPrompt = computed(() => promptSteps.value[currentPromptIndex.value] ?? null);
const currentQuickReplies = computed(() =>
  currentPrompt.value ? Array.from(new Set(currentPrompt.value.alternatives.filter(Boolean))) : []
);

const intakeFieldSummary = computed(() => [
  { label: '研究类型', value: collectedAnswers.value.studyType },
  { label: '研究目标', value: collectedAnswers.value.objective || selectedScenario.value.formPreset.objective },
  { label: '结局变量', value: collectedAnswers.value.outcomeType },
  { label: '组别关系', value: collectedAnswers.value.grouping },
  { label: '重复测量', value: collectedAnswers.value.repeatedMeasure || selectedScenario.value.formPreset.repeatedMeasure },
  { label: '数据条件', value: collectedAnswers.value.distribution },
  { label: '混杂调整', value: collectedAnswers.value.confounding }
]);
const reportMarkdown = computed(() => {
  const lines = [
    '# 统计方法建议摘要',
    '',
    `- 研究问题：${activeQuestion.value}`,
    `- 推荐方法：${displayedMethod.value.method_name}`,
    `- 研究类型：${collectedAnswers.value.studyType || selectedScenario.value.formPreset.studyType}`,
    `- 结局变量：${collectedAnswers.value.outcomeType || selectedScenario.value.formPreset.outcomeType}`,
    `- 组别关系：${collectedAnswers.value.grouping || selectedScenario.value.formPreset.grouping}`,
    `- 数据条件：${collectedAnswers.value.distribution || selectedScenario.value.formPreset.distribution}`,
    `- 混杂调整：${collectedAnswers.value.confounding || selectedScenario.value.formPreset.confounding}`,
    '',
    '## 推荐理由',
    displayedMethod.value.primary_question,
    '',
    '## 适用前提'
  ];

  displayedMethod.value.key_conditions.forEach((item) => {
    lines.push(`- ${item}`);
  });

  lines.push('', '## 推荐图表');
  displayedMethod.value.recommended_charts.forEach((item) => {
    lines.push(`- ${item}`);
  });

  lines.push('', '## 风险提醒');
  displayedMethod.value.cautions.forEach((item) => {
    lines.push(`- ${item}`);
  });

  return lines.join('\n');
});

const scenarioKeywordMap: Record<string, string[]> = {
  'independent-t': ['两组', '均值', '血压', '对照组', '干预组', 't检验'],
  'paired-t': ['前后', '治疗前后', '糖化血红蛋白', 'hba1c', '配对'],
  anova: ['三组', '多组', '药物方案', '方差分析', '反应评分'],
  'repeated-anova': ['随访', '多时间点', '趋势', '时间效应', '交互作用'],
  nonparametric: ['偏态', '疼痛评分', '等级', '非参数'],
  'chi-square': ['有效率', '构成比', '率', '卡方'],
  fisher: ['小样本', '2x2', '阳性率', 'fisher'],
  mcnemar: ['前后阳性', '配对二分类', 'mcnemar'],
  logistic: ['并发症', '风险因素', '多因素', '逻辑回归', '混杂'],
  cox: ['生存', '复发时间', '删失', 'cox', '时间-事件'],
  linear: ['连续结局', '回归系数', '随访血压', '线性回归'],
  pearson: ['相关性', '运动时长', '胆固醇', 'pearson'],
  spearman: ['秩相关', '睡眠', '疲劳评分', 'spearman'],
  kappa: ['一致性', '评价者', 'kappa', '病理分级'],
  roc: ['诊断', 'auc', 'roc', '截断值', '生物标志物'],
  bowker: ['多分类', '迁移', '轻度', '中度', '重度', 'bowker']
};

function timestamp() {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date());
}

function pushMessage(message: Omit<ConversationMessage, 'id' | 'time'>) {
  conversation.value.push({
    ...message,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    time: timestamp()
  });
}

function defaultSeedAnswers(partial: Partial<Record<IntakeKey, string>> = {}) {
  return {
    studyType: '',
    objective: selectedScenario.value.formPreset.objective,
    outcomeType: '',
    grouping: '',
    repeatedMeasure: selectedScenario.value.formPreset.repeatedMeasure,
    distribution: '',
    sampleSize: selectedScenario.value.formPreset.sampleSize,
    confounding: '',
    ...partial
  };
}

function nextPromptIndexFor(answers: Record<IntakeKey, string>) {
  return promptSteps.value.findIndex((item) => !String(answers[item.key] || '').trim());
}

function recognitionSummary(answers: Partial<Record<IntakeKey, string>>) {
  const labelMap: Record<IntakeKey, string> = {
    studyType: '研究类型',
    objective: '研究目标',
    outcomeType: '结局类型',
    grouping: '组别关系',
    repeatedMeasure: '重复测量',
    distribution: '数据条件',
    sampleSize: '样本量',
    confounding: '混杂调整'
  };
  return (Object.keys(answers) as IntakeKey[])
    .filter((key) => String(answers[key] || '').trim())
    .map((key) => `${labelMap[key]}：${answers[key]}`)
    .join('；');
}

function finalizeRecommendation() {
  currentPromptIndex.value = promptSteps.value.length;
  pushMessage({
    role: 'assistant',
    type: 'text',
    content: `信息够了，我已经把场景识别为“${collectedAnswers.value.studyType || selectedScenario.value.formPreset.studyType} + ${collectedAnswers.value.outcomeType || selectedScenario.value.formPreset.outcomeType} + ${collectedAnswers.value.grouping || selectedScenario.value.formPreset.grouping}”。下面给出推荐结果。`
  });
  pushMessage({
    role: 'assistant',
    type: 'recommendation'
  });
  pushMessage({
    role: 'assistant',
    type: 'charts'
  });
  pushMessage({
    role: 'assistant',
    type: 'dataset'
  });
}

function seedConversation(
  question = selectedScenario.value.question,
  partial: Partial<Record<IntakeKey, string>> = {}
) {
  conversation.value = [];
  reportInserted.value = false;
  activeQuestion.value = question;
  customQuestionInput.value = question;
  activeMethodName.value = selectedScenario.value.methodName;
  collectedAnswers.value = defaultSeedAnswers(partial);
  const initialPromptIndex = nextPromptIndexFor(collectedAnswers.value);
  currentPromptIndex.value = initialPromptIndex >= 0 ? initialPromptIndex : promptSteps.value.length;

  pushMessage({
    role: 'user',
    type: 'text',
    content: question
  });

  if (initialPromptIndex >= 0) {
    const recognized = recognitionSummary(partial);
    pushMessage({
      role: 'assistant',
      type: 'text',
      content: `我先帮你判断统计方法。为了避免误判，我会按研究设计、结局类型、组别关系和数据条件逐步确认。${recognized ? `我先从你的描述里识别到：${recognized}。` : ''}${promptSteps.value[initialPromptIndex].question}`
    });
    return;
  }

  finalizeRecommendation();
}

function switchScenario(id: string) {
  selectedScenarioId.value = id;
  draft.value = '';
  customQuestionInput.value = scenarios.find((item) => item.id === id)?.question ?? '';
  seedConversation(customQuestionInput.value);
}

function restartConversation() {
  draft.value = '';
  seedConversation(activeQuestion.value);
}

function activateMethod(methodName: string) {
  activeMethodName.value = methodName;
}

function smartMatchScenario(text: string) {
  const source = text.toLowerCase();
  let bestScenario = selectedScenario.value;
  let bestScore = -1;

  scenarios.forEach((scenario) => {
    const keywords = [
      ...(scenarioKeywordMap[scenario.id] ?? []),
      scenario.title,
      scenario.shortLabel,
      scenario.methodName,
      scenario.formPreset.studyType,
      scenario.formPreset.outcomeType,
      scenario.formPreset.grouping
    ];
    const score = keywords.reduce((sum, keyword) => sum + (source.includes(keyword.toLowerCase()) ? keyword.length : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      bestScenario = scenario;
    }
  });

  return bestScenario;
}

function extractHintsFromText(text: string): Partial<Record<IntakeKey, string>> {
  const hints: Partial<Record<IntakeKey, string>> = {};
  const source = text.toLowerCase();

  if (source.includes('随机对照') || source.includes('rct')) hints.studyType = '随机对照试验';
  else if (source.includes('队列')) hints.studyType = '队列研究';
  else if (source.includes('横断面')) hints.studyType = '横断面研究';
  else if (source.includes('诊断')) hints.studyType = '诊断准确性研究';
  else if (source.includes('前后') || source.includes('配对')) hints.studyType = '自身前后对照研究';
  else if (source.includes('随访')) hints.studyType = '纵向随访研究';
  else if (source.includes('一致性') || source.includes('评价者')) hints.studyType = '信度研究';

  if (source.includes('生存') || source.includes('复发') || source.includes('删失')) hints.outcomeType = '时间-事件数据';
  else if (source.includes('阳性') || source.includes('有效率') || source.includes('二分类') || source.includes('并发症')) hints.outcomeType = '二分类变量';
  else if (source.includes('轻度') || source.includes('中度') || source.includes('重度') || source.includes('多分类')) hints.outcomeType = '多分类变量';
  else if (source.includes('roc') || source.includes('auc') || source.includes('截断值')) hints.outcomeType = '连续指标 + 二分类金标准';
  else if (source.includes('评分') || source.includes('等级')) hints.outcomeType = '有序分类 / 评分变量';
  else if (source.includes('相关')) hints.outcomeType = '两个连续变量';
  else if (source.includes('血压') || source.includes('hba1c') || source.includes('胆固醇') || source.includes('连续')) hints.outcomeType = '连续变量';

  if (source.includes('前后') || source.includes('配对')) hints.grouping = '同一对象前后配对';
  else if (source.includes('重复测量') || source.includes('多时间点') || source.includes('随访')) hints.grouping = '两组，多时间点重复测量';
  else if (source.includes('三组') || source.includes('多组')) hints.grouping = '三组独立样本';
  else if (source.includes('两组') || source.includes('对照组') || source.includes('干预组')) hints.grouping = '两组独立样本';
  else if (source.includes('评价者')) hints.grouping = '同一对象多评价者';
  else if (source.includes('患病') || source.includes('未患病')) hints.grouping = '患病 / 未患病';

  if (source.includes('偏态') || source.includes('非正态')) hints.distribution = '非正态，偏态明显';
  else if (source.includes('正态')) hints.distribution = '近似正态';
  else if (source.includes('删失')) hints.distribution = '含删失数据';

  if (source.includes('混杂') || source.includes('校正') || source.includes('控制') || source.includes('多因素') || source.includes('回归')) {
    hints.confounding = '是';
  } else if (source.includes('单因素')) {
    hints.confounding = '否';
  }

  const sampleMatch = text.match(/(\d+)\s*(例|人|名|条)/);
  if (sampleMatch) {
    hints.sampleSize = `${sampleMatch[1]}${sampleMatch[2]}`;
  }

  return hints;
}

function applySmartMatch() {
  const question = customQuestionInput.value.trim();
  if (!question) {
    return;
  }
  const matchedScenario = smartMatchScenario(question);
  selectedScenarioId.value = matchedScenario.id;
  const hints = extractHintsFromText(question);
  draft.value = '';
  seedConversation(question, hints);
}

function advanceConversation(answer: string) {
  const prompt = currentPrompt.value;
  if (!prompt) {
    return;
  }

  if (prompt.key === 'distribution') {
    const [distributionPart, sampleSizePart] = answer.split(/[，,]/);
    collectedAnswers.value.distribution = distributionPart?.trim() || answer.trim();
    if (sampleSizePart?.trim()) {
      collectedAnswers.value.sampleSize = sampleSizePart.trim();
    }
  } else {
    collectedAnswers.value[prompt.key] = answer.trim();
  }

  if (prompt.key === 'studyType') {
    collectedAnswers.value.objective = selectedScenario.value.formPreset.objective;
  }

  const nextIndex = nextPromptIndexFor(collectedAnswers.value);

  if (nextIndex >= 0) {
    currentPromptIndex.value = nextIndex;
    pushMessage({
      role: 'assistant',
      type: 'text',
      content: `${selectedScenario.value.walkthrough[Math.min(nextIndex - 1, selectedScenario.value.walkthrough.length - 1)] || '已记录。'} ${promptSteps.value[nextIndex].question}`
    });
    return;
  }

  finalizeRecommendation();
}

function submitAnswer(answer: string) {
  if (!currentPrompt.value) {
    return;
  }
  pushMessage({
    role: 'user',
    type: 'text',
    content: answer
  });
  draft.value = '';
  advanceConversation(answer);
}

function submitDraft() {
  if (!draft.value.trim() || !currentPrompt.value) {
    return;
  }
  submitAnswer(draft.value.trim());
}

function insertReportCard() {
  if (reportInserted.value) {
    return;
  }
  reportInserted.value = true;
  pushMessage({
    role: 'assistant',
    type: 'report'
  });
}

function downloadReportCard() {
  if (typeof window === 'undefined') {
    return;
  }
  const blob = new Blob([reportMarkdown.value], { type: 'text/markdown;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = `${displayedMethod.value.method_name}-summary.md`;
  anchor.click();
  window.URL.revokeObjectURL(url);
}

seedConversation(activeQuestion.value);
</script>

<style scoped>
.stats-chat-page {
  min-height: 100vh;
  color: #182731;
  background:
    radial-gradient(circle at top left, rgba(217, 111, 68, 0.18), transparent 22%),
    radial-gradient(circle at bottom right, rgba(52, 143, 129, 0.16), transparent 24%),
    linear-gradient(180deg, #f7f2ea 0%, #eef3f2 52%, #edf0f5 100%);
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
}

.stats-chat-shell {
  width: min(1520px, calc(100vw - 36px));
  margin: 0 auto;
  padding: 24px 0 36px;
}

.stats-chat-hero {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 26px 28px;
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 28px;
  background: linear-gradient(135deg, rgba(255, 251, 246, 0.94), rgba(237, 245, 243, 0.9));
  box-shadow: 0 18px 48px rgba(78, 64, 44, 0.08);
}

.stats-chat-eyebrow,
.stats-chat-panel-kicker,
.stats-chat-artifact-kicker {
  color: #9d6142;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.stats-chat-hero h1 {
  margin: 10px 0 12px;
  font-size: clamp(30px, 5vw, 46px);
  line-height: 1.08;
}

.stats-chat-hero p {
  max-width: 820px;
  margin: 0;
  color: #5a6b77;
  line-height: 1.7;
}

.stats-chat-hero-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 210px;
}

.stats-chat-primary-button,
.stats-chat-secondary-button,
.stats-chat-send,
.stats-chat-chip,
.stats-chat-session-card {
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}

.stats-chat-primary-button,
.stats-chat-secondary-button,
.stats-chat-send {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 16px;
  border-radius: 14px;
  text-decoration: none;
  cursor: pointer;
}

.stats-chat-primary-button,
.stats-chat-send {
  border: 0;
  background: linear-gradient(135deg, #d96f44, #c45342);
  color: #fff9f5;
  box-shadow: 0 14px 26px rgba(196, 83, 66, 0.18);
}

.stats-chat-secondary-button {
  border: 1px solid rgba(57, 77, 90, 0.14);
  background: rgba(255, 255, 255, 0.88);
  color: #334856;
}

.stats-chat-primary-button:hover,
.stats-chat-secondary-button:hover,
.stats-chat-send:hover,
.stats-chat-chip:hover,
.stats-chat-session-card:hover {
  transform: translateY(-2px);
}

.stats-chat-layout {
  display: grid;
  grid-template-columns: 290px minmax(0, 1fr) 300px;
  gap: 16px;
  margin-top: 18px;
}

.stats-chat-sidebar,
.stats-chat-inspector {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stats-chat-panel,
.stats-chat-thread-panel {
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 26px;
  background: rgba(255, 255, 255, 0.82);
  box-shadow: 0 16px 40px rgba(70, 61, 48, 0.06);
  backdrop-filter: blur(14px);
}

.stats-chat-panel-head,
.stats-chat-thread-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 22px 22px 0;
}

.stats-chat-panel-head h2,
.stats-chat-thread-title {
  margin: 8px 0 0;
  font-size: 22px;
}

.stats-chat-panel-tag,
.stats-chat-thread-badge {
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(17, 34, 44, 0.08);
  color: #38505d;
  font-size: 12px;
  font-weight: 700;
}

.stats-chat-session-list,
.stats-chat-field-list,
.stats-chat-rule-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px 18px 20px;
}

.stats-chat-smart-match {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 18px 20px;
}

.stats-chat-smart-textarea {
  min-height: 136px;
  padding: 14px 16px;
  border: 1px solid rgba(57, 77, 90, 0.14);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.94);
  color: #20313a;
  resize: vertical;
  font: inherit;
  line-height: 1.7;
}

.stats-chat-session-card {
  width: 100%;
  padding: 14px;
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(255, 249, 242, 0.96), rgba(255, 255, 255, 0.92));
  text-align: left;
  cursor: pointer;
}

.stats-chat-session-card.active {
  border-color: rgba(217, 111, 68, 0.42);
  box-shadow: 0 12px 30px rgba(196, 83, 66, 0.12);
}

.stats-chat-session-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: #6f7f89;
  font-size: 12px;
}

.stats-chat-session-card strong {
  display: block;
  margin-top: 10px;
  font-size: 16px;
}

.stats-chat-session-card p,
.stats-chat-thread-subtitle,
.stats-chat-info-card p,
.stats-chat-message ul,
.stats-chat-summary-card strong {
  margin: 8px 0 0;
  color: #62727d;
  line-height: 1.6;
}

.stats-chat-field-row,
.stats-chat-rule-item,
.stats-chat-summary-card {
  padding: 12px 14px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.86);
}

.stats-chat-field-row span,
.stats-chat-summary-card span {
  display: block;
  color: #75838d;
  font-size: 12px;
}

.stats-chat-field-row strong,
.stats-chat-summary-card strong {
  display: block;
  margin-top: 6px;
  color: #182731;
}

.stats-chat-thread-panel {
  display: flex;
  flex-direction: column;
  min-height: 760px;
}

.stats-chat-thread {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 22px;
  min-height: 0;
  flex: 1;
}

.stats-chat-message {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stats-chat-message.role-user {
  align-items: flex-end;
}

.stats-chat-message.role-assistant {
  align-items: flex-start;
}

.stats-chat-message-head {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #6e7c87;
  font-size: 12px;
}

.stats-chat-bubble,
.stats-chat-artifact {
  max-width: min(840px, 100%);
  padding: 16px 18px;
  border-radius: 22px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  line-height: 1.75;
}

.stats-chat-message.role-user .stats-chat-bubble {
  background: linear-gradient(135deg, #1d2e38, #314551);
  color: #fffaf5;
}

.stats-chat-message.role-assistant .stats-chat-bubble,
.stats-chat-artifact {
  background: rgba(255, 255, 255, 0.92);
}

.stats-chat-artifact-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.stats-chat-artifact-top h3 {
  margin: 8px 0 0;
  font-size: 26px;
}

.stats-chat-chip-row,
.stats-chat-quick-replies {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.stats-chat-candidate-row,
.stats-chat-artifact-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.stats-chat-chip-row span,
.stats-chat-chip {
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(217, 111, 68, 0.11);
  color: #9b5f41;
  font-size: 12px;
  font-weight: 700;
}

.stats-chat-candidate-chip {
  padding: 8px 12px;
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  color: #405462;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}

.stats-chat-candidate-chip.active {
  border-color: rgba(217, 111, 68, 0.4);
  background: rgba(217, 111, 68, 0.12);
  color: #9b5f41;
}

.stats-chat-candidate-chip.unavailable,
.stats-chat-candidate-chip:disabled {
  cursor: not-allowed;
  opacity: 0.48;
  transform: none;
}

.stats-chat-candidate-chip:not(:disabled):hover {
  transform: translateY(-2px);
}

.stats-chat-chip {
  border: 1px solid rgba(217, 111, 68, 0.14);
  cursor: pointer;
}

.stats-chat-reco-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.stats-chat-info-card {
  padding: 14px;
  border-radius: 18px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  background: rgba(252, 248, 243, 0.9);
}

.stats-chat-info-title {
  color: #9d6142;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.stats-chat-info-card ul {
  margin: 10px 0 0;
  padding-left: 18px;
  color: #62727d;
  line-height: 1.7;
}

.stats-chat-quick-replies {
  padding: 0 22px 12px;
}

.stats-chat-composer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
  padding: 0 22px 22px;
}

.stats-chat-textarea {
  min-height: 92px;
  padding: 14px 16px;
  border: 1px solid rgba(57, 77, 90, 0.14);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.92);
  color: #20313a;
  resize: none;
  font: inherit;
}

.stats-chat-send:disabled,
.stats-chat-chip:disabled {
  cursor: not-allowed;
  opacity: 0.55;
  transform: none;
}

.stats-chat-table-shell {
  margin-top: 10px;
  overflow-x: auto;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 16px;
}

.stats-chat-table {
  width: 100%;
  min-width: 680px;
  border-collapse: collapse;
}

.stats-chat-table th,
.stats-chat-table td {
  padding: 10px 12px;
  border-bottom: 1px solid rgba(57, 77, 90, 0.08);
  text-align: left;
  white-space: nowrap;
}

.stats-chat-table th {
  background: #fbf5ee;
  color: #445865;
  font-size: 12px;
}

.stats-chat-table td {
  color: #5a6b77;
  font-size: 13px;
}

.stats-chat-report {
  margin: 14px 0 0;
  padding: 16px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 18px;
  background: rgba(248, 244, 238, 0.92);
  color: #334856;
  font-family: 'SFMono-Regular', 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
}

@media (max-width: 1280px) {
  .stats-chat-layout {
    grid-template-columns: 260px minmax(0, 1fr);
  }

  .stats-chat-inspector {
    grid-column: 1 / -1;
  }
}

@media (max-width: 980px) {
  .stats-chat-shell {
    width: min(100vw - 24px, 1520px);
    padding-top: 18px;
  }

  .stats-chat-hero,
  .stats-chat-layout,
  .stats-chat-reco-grid,
  .stats-chat-composer {
    grid-template-columns: 1fr;
    flex-direction: column;
  }

  .stats-chat-hero-actions {
    min-width: 0;
  }
}
</style>
