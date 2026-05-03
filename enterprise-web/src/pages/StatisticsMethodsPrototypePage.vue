<template>
  <div class="stats-prototype-page">
    <div class="stats-prototype-shell">
      <header class="stats-hero">
        <div class="stats-hero-copy">
          <div class="stats-hero-eyebrow">独立前端原型 / 常用统计方法智能体</div>
          <h1>用模拟数据串起“研究描述 → 方法推荐 → 图表与数据预览”</h1>
          <p>
            页面直接读取我们刚生成的知识库和 CSV 样例，左侧切换研究场景，中间推进智能体流程，右侧实时展示智能体输出。
          </p>
          <div class="stats-hero-links">
            <router-link class="stats-hero-link" to="/webchat/statistics-chat-prototype">
              切换到聊天式原型
            </router-link>
            <router-link class="stats-hero-link" to="/webchat/statistics-delivery-center">
              查看最终交付中心
            </router-link>
          </div>
        </div>

        <div class="stats-hero-metrics">
          <div class="stats-hero-metric">
            <span>覆盖方法</span>
            <strong>{{ scenarios.length }}</strong>
          </div>
          <div class="stats-hero-metric">
            <span>图表推荐</span>
            <strong>{{ totalChartCount }}</strong>
          </div>
          <div class="stats-hero-metric">
            <span>数据来源</span>
            <strong>15 份 CSV</strong>
          </div>
        </div>
      </header>

      <div class="stats-workflow-strip">
        <button
          v-for="item in workflowSteps"
          :key="item.id"
          type="button"
          class="stats-step-chip"
          :class="{ active: currentStep === item.id, reached: currentStep >= item.id }"
          @click="jumpToStep(item.id)"
        >
          <span class="stats-step-index">0{{ item.id }}</span>
          <span class="stats-step-main">
            <strong>{{ item.label }}</strong>
            <small>{{ item.helper }}</small>
          </span>
        </button>
      </div>

      <div class="stats-layout">
        <aside class="stats-scenario-rail stats-panel">
          <div class="stats-panel-head">
            <div>
              <div class="stats-panel-kicker">模拟案例库</div>
              <h2>研究场景</h2>
            </div>
            <span class="stats-panel-tag">{{ selectedScenario.shortLabel }}</span>
          </div>

          <div class="stats-scenario-list">
            <button
              v-for="scenario in scenarios"
              :key="scenario.id"
              type="button"
              class="stats-scenario-card"
              :class="[`tone-${scenario.tone}`, { active: selectedScenarioId === scenario.id }]"
              @click="selectScenario(scenario.id)"
            >
              <div class="stats-scenario-top">
                <span class="stats-scenario-tag">{{ scenario.shortLabel }}</span>
                <span class="stats-scenario-method">{{ scenario.methodName }}</span>
              </div>
              <div class="stats-scenario-title">{{ scenario.title }}</div>
              <div class="stats-scenario-meta">
                <span>{{ scenario.formPreset.studyType }}</span>
                <span>{{ scenario.formPreset.sampleSize }}</span>
              </div>
            </button>
          </div>
        </aside>

        <main class="stats-main">
          <section class="stats-panel stats-intake-panel" :class="{ unlocked: currentStep >= 1 }">
            <div class="stats-panel-head">
              <div>
                <div class="stats-panel-kicker">Step 01</div>
                <h2>研究信息采集</h2>
              </div>
              <button type="button" class="stats-inline-action" @click="resetFormToScenario">
                重新带入该场景
              </button>
            </div>

            <div class="stats-storyline-card">
              <div class="stats-storyline-title">{{ selectedScenario.title }}</div>
              <p>{{ selectedScenario.storyline }}</p>
              <div class="stats-storyline-tags">
                <span>{{ selectedScenario.useCase }}</span>
                <span>{{ selectedScenario.dataset.fileName }}</span>
              </div>
            </div>

            <div class="stats-form-grid">
              <label class="stats-form-field">
                <span>研究类型</span>
                <select v-model="intakeForm.studyType">
                  <option v-for="item in studyTypeOptions" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>

              <label class="stats-form-field">
                <span>研究目标</span>
                <select v-model="intakeForm.objective">
                  <option v-for="item in objectiveOptions" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>

              <label class="stats-form-field">
                <span>结局变量</span>
                <select v-model="intakeForm.outcomeType">
                  <option v-for="item in outcomeOptions" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>

              <label class="stats-form-field">
                <span>组别关系</span>
                <select v-model="intakeForm.grouping">
                  <option v-for="item in groupingOptions" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>

              <label class="stats-form-field">
                <span>重复测量</span>
                <select v-model="intakeForm.repeatedMeasure">
                  <option v-for="item in repeatedMeasureOptions" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>

              <label class="stats-form-field">
                <span>分布特征</span>
                <input v-model="intakeForm.distribution" type="text" />
              </label>

              <label class="stats-form-field">
                <span>样本量</span>
                <input v-model="intakeForm.sampleSize" type="text" />
              </label>

              <label class="stats-form-field">
                <span>混杂调整</span>
                <select v-model="intakeForm.confounding">
                  <option v-for="item in confoundingOptions" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>
            </div>

            <div class="stats-panel-actions">
              <button type="button" class="stats-primary-button" @click="jumpToStep(2)">
                进入条件澄清
              </button>
              <button type="button" class="stats-secondary-button" @click="jumpToStep(4)">
                直接查看样例数据
              </button>
            </div>
          </section>

          <section class="stats-panel" :class="{ unlocked: currentStep >= 2, locked: currentStep < 2 }">
            <div class="stats-panel-head">
              <div>
                <div class="stats-panel-kicker">Step 02</div>
                <h2>智能体澄清条件</h2>
              </div>
              <span class="stats-panel-tag">规则优先</span>
            </div>

            <template v-if="currentStep >= 2">
              <div class="stats-check-grid">
                <article v-for="item in clarificationCards" :key="item.title" class="stats-check-card">
                  <div class="stats-check-title">{{ item.title }}</div>
                  <div class="stats-check-value">{{ item.value }}</div>
                  <p>{{ item.helper }}</p>
                </article>
              </div>

              <div class="stats-guideline-card">
                <div class="stats-guideline-title">智能体判断顺序</div>
                <ol>
                  <li v-for="item in decisionOrder" :key="item">{{ item }}</li>
                </ol>
              </div>

              <div class="stats-panel-actions">
                <button type="button" class="stats-primary-button" @click="jumpToStep(3)">
                  生成方法推荐
                </button>
              </div>
            </template>
            <div v-else class="stats-locked-copy">
              先完成研究信息采集，智能体才会根据研究设计、结局类型和数据结构做规则判断。
            </div>
          </section>

          <section class="stats-panel" :class="{ unlocked: currentStep >= 3, locked: currentStep < 3 }">
            <div class="stats-panel-head">
              <div>
                <div class="stats-panel-kicker">Step 03</div>
                <h2>统计方法与图表推荐</h2>
              </div>
              <span class="stats-panel-tag">{{ selectedMethod.method_name }}</span>
            </div>

            <template v-if="currentStep >= 3">
              <div class="stats-recommendation-hero">
                <div>
                  <div class="stats-recommendation-kicker">优先推荐</div>
                  <h3>{{ selectedMethod.method_name }}</h3>
                  <p>{{ selectedMethod.primary_question }}</p>
                </div>
                <div class="stats-recommendation-tags">
                  <span v-for="item in selectedMethod.recommended_charts" :key="item">{{ item }}</span>
                </div>
              </div>

              <div class="stats-output-grid">
                <article class="stats-output-card">
                  <div class="stats-output-title">适用前提</div>
                  <ul>
                    <li v-for="item in selectedMethod.key_conditions" :key="item">{{ item }}</li>
                  </ul>
                </article>

                <article class="stats-output-card">
                  <div class="stats-output-title">常见输出</div>
                  <ul>
                    <li v-for="item in selectedMethod.common_outputs" :key="item">{{ item }}</li>
                  </ul>
                </article>

                <article class="stats-output-card">
                  <div class="stats-output-title">替代方法</div>
                  <ul v-if="selectedMethod.alternative_methods.length">
                    <li v-for="item in selectedMethod.alternative_methods" :key="item">{{ item }}</li>
                  </ul>
                  <p v-else>当前原型中不展示明确替代方案。</p>
                </article>
              </div>

              <div class="stats-chart-grid">
                <article v-for="chart in selectedScenario.charts" :key="chart.chart_name" class="stats-chart-card">
                  <div class="stats-chart-name">{{ chart.chart_name }}</div>
                  <div class="stats-chart-role">{{ chart.chart_role }}</div>
                  <div class="stats-chart-fields">字段：{{ chart.x_field }} → {{ chart.y_field }}</div>
                  <p>{{ chart.suitable_when }}</p>
                </article>
              </div>

              <div class="stats-panel-actions">
                <button type="button" class="stats-primary-button" @click="jumpToStep(4)">
                  查看图表和 CSV 片段
                </button>
              </div>
            </template>
            <div v-else class="stats-locked-copy">
              推荐区会在澄清完成后输出方法、前提、替代方法和图表建议。
            </div>
          </section>

          <section class="stats-panel" :class="{ unlocked: currentStep >= 4, locked: currentStep < 4 }">
            <div class="stats-panel-head">
              <div>
                <div class="stats-panel-kicker">Step 04</div>
                <h2>模拟数据与页面落点</h2>
              </div>
              <span class="stats-panel-tag">{{ selectedScenario.dataset.rows.length }} rows</span>
            </div>

            <template v-if="currentStep >= 4">
              <div class="stats-preview-summary">
                <div class="stats-preview-card">
                  <span>CSV 文件</span>
                  <strong>{{ selectedScenario.dataset.fileName }}</strong>
                </div>
                <div class="stats-preview-card">
                  <span>字段数</span>
                  <strong>{{ selectedScenario.dataset.headers.length }}</strong>
                </div>
                <div class="stats-preview-card">
                  <span>流程演示重点</span>
                  <strong>{{ selectedScenario.chartFocus }}</strong>
                </div>
              </div>

              <StatisticsChartPreviewGallery :cards="chartPreviewCards" />

              <div class="stats-table-shell">
                <table class="stats-preview-table">
                  <thead>
                    <tr>
                      <th v-for="header in selectedScenario.dataset.headers" :key="header">{{ header }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, index) in datasetPreviewRows" :key="`${selectedScenario.id}-${index}`">
                      <td v-for="header in selectedScenario.dataset.headers" :key="header">{{ row[header] }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div class="stats-note-strip">
                <div class="stats-note-card">
                  <div class="stats-note-title">页面用途</div>
                  <p>适合给业务方演示“场景切换、方法推荐、图表解释、数据样例联动”的完整闭环。</p>
                </div>
                <div class="stats-note-card">
                  <div class="stats-note-title">数据来源</div>
                  <p>当前原型直接读取仓库里的模拟 CSV 和结构化知识库，后续可替换成接口返回。</p>
                </div>
              </div>
            </template>
            <div v-else class="stats-locked-copy">
              最后一步会把对应 CSV 片段和推荐图表落到页面，方便你演示“数据怎么进、结果怎么出”。
            </div>
          </section>
        </main>

        <aside class="stats-inspector stats-panel">
          <div class="stats-panel-head">
            <div>
              <div class="stats-panel-kicker">智能体输出</div>
              <h2>右侧摘要</h2>
            </div>
            <span class="stats-panel-tag">实时联动</span>
          </div>

          <div class="stats-thread">
            <article v-for="item in conversationItems" :key="item.title" class="stats-thread-item" :class="item.role">
              <div class="stats-thread-meta">
                <span>{{ item.title }}</span>
                <small>{{ item.role === 'user' ? '研究者' : '统计智能体' }}</small>
              </div>
              <p>{{ item.body }}</p>
            </article>
          </div>

          <div class="stats-aside-card">
            <div class="stats-aside-title">当前推荐</div>
            <strong>{{ selectedMethod.method_name }}</strong>
            <p>{{ selectedScenario.question }}</p>
          </div>

          <div class="stats-aside-card">
            <div class="stats-aside-title">风险提醒</div>
            <ul>
              <li v-for="item in selectedMethod.cautions" :key="item">{{ item }}</li>
            </ul>
          </div>

          <div class="stats-aside-card">
            <div class="stats-aside-title">数据快照</div>
            <div class="stats-mini-metrics">
              <div>
                <span>样本记录</span>
                <strong>{{ selectedScenario.dataset.rows.length }}</strong>
              </div>
              <div>
                <span>研究类型</span>
                <strong>{{ intakeForm.studyType }}</strong>
              </div>
              <div>
                <span>结局类型</span>
                <strong>{{ intakeForm.outcomeType }}</strong>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import StatisticsChartPreviewGallery from '../components/StatisticsChartPreviewGallery.vue';
import { buildChartPreviewCards } from './statisticsChartPreview';
import {
  confoundingOptions,
  groupingOptions,
  objectiveOptions,
  outcomeOptions,
  repeatedMeasureOptions,
  statisticsKnowledgeBase,
  statisticsPrototypeScenarios,
  studyTypeOptions,
  workflowSteps
} from './statisticsPrototypeData';

const scenarios = statisticsPrototypeScenarios;
const selectedScenarioId = ref(scenarios[0].id);
const currentStep = ref(1);

const intakeForm = reactive({
  studyType: '',
  objective: '',
  outcomeType: '',
  grouping: '',
  repeatedMeasure: '',
  distribution: '',
  sampleSize: '',
  confounding: ''
});

const selectedScenario = computed(
  () => scenarios.find((item) => item.id === selectedScenarioId.value) ?? scenarios[0]
);

const selectedMethod = computed(() => selectedScenario.value.method);
const totalChartCount = computed(() => scenarios.reduce((sum, item) => sum + item.charts.length, 0));
const decisionOrder = statisticsKnowledgeBase.decision_order;

function applyScenarioPreset() {
  Object.assign(intakeForm, selectedScenario.value.formPreset);
}

watch(
  selectedScenario,
  () => {
    applyScenarioPreset();
  },
  { immediate: true }
);

function selectScenario(id: string) {
  selectedScenarioId.value = id;
  currentStep.value = 1;
}

function jumpToStep(step: number) {
  currentStep.value = step;
}

function resetFormToScenario() {
  applyScenarioPreset();
}

const clarificationCards = computed(() => [
  {
    title: '研究设计',
    value: intakeForm.studyType,
    helper: '先识别研究属于 RCT、队列、横断面、诊断研究还是前后对照。'
  },
  {
    title: '结局变量',
    value: intakeForm.outcomeType,
    helper: '再判断是连续、分类、多分类、时间-事件还是相关性问题。'
  },
  {
    title: '组别结构',
    value: intakeForm.grouping,
    helper: '这是决定独立样本、配对样本、重复测量还是多因素模型的关键。'
  },
  {
    title: '数据条件',
    value: `${intakeForm.distribution} / ${intakeForm.sampleSize}`,
    helper: '正态性、样本量和是否删失会直接影响推荐方法。'
  }
]);

const datasetPreviewRows = computed(() => selectedScenario.value.dataset.rows.slice(0, 6));
const chartPreviewCards = computed(() => buildChartPreviewCards(selectedScenario.value.charts, selectedScenario.value.dataset));

const conversationItems = computed(() => {
  const items = [
    {
      role: 'user',
      title: '需求输入',
      body: selectedScenario.value.question
    },
    {
      role: 'assistant',
      title: '条件澄清',
      body: `当前识别为${intakeForm.studyType}，结局是${intakeForm.outcomeType}，组别结构为${intakeForm.grouping}。`
    }
  ];

  if (currentStep.value >= 3) {
    items.push({
      role: 'assistant',
      title: '方法推荐',
      body: `优先推荐 ${selectedMethod.value.method_name}。核心原因：${selectedMethod.value.primary_question}。`
    });
  }

  if (currentStep.value >= 4) {
    items.push({
      role: 'assistant',
      title: '图表与数据样例',
      body: `已载入 ${selectedScenario.value.dataset.fileName}，并匹配 ${selectedScenario.value.charts
        .map((item) => item.chart_name)
        .join('、')}。`
    });
  }

  return items;
});
</script>

<style scoped>
.stats-prototype-page {
  min-height: 100vh;
  color: #1e2a32;
  background:
    radial-gradient(circle at top left, rgba(228, 117, 76, 0.22), transparent 24%),
    radial-gradient(circle at top right, rgba(52, 143, 129, 0.18), transparent 26%),
    linear-gradient(180deg, #f8f1e6 0%, #f4f0eb 46%, #eef3f1 100%);
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
}

.stats-prototype-shell {
  width: min(1480px, calc(100vw - 40px));
  margin: 0 auto;
  padding: 28px 0 40px;
}

.stats-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(320px, 0.8fr);
  gap: 18px;
  padding: 28px;
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 28px;
  background:
    linear-gradient(135deg, rgba(255, 251, 246, 0.92), rgba(238, 246, 243, 0.9)),
    #ffffff;
  box-shadow: 0 18px 60px rgba(78, 64, 44, 0.08);
}

.stats-hero-eyebrow,
.stats-panel-kicker {
  color: #9d6142;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.stats-hero h1 {
  margin: 10px 0 12px;
  font-size: clamp(32px, 5vw, 48px);
  line-height: 1.06;
  color: #16232d;
}

.stats-hero p {
  max-width: 760px;
  margin: 0;
  color: #586874;
  font-size: 16px;
  line-height: 1.7;
}

.stats-hero-links {
  margin-top: 16px;
}

.stats-hero-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 16px;
  border: 1px solid rgba(57, 77, 90, 0.14);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.78);
  color: #334856;
  font-size: 14px;
  font-weight: 600;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}

.stats-hero-link:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 26px rgba(78, 64, 44, 0.08);
}

.stats-hero-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  align-items: stretch;
}

.stats-hero-metric {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 130px;
  padding: 18px;
  border-radius: 22px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(255, 248, 240, 0.7));
  border: 1px solid rgba(151, 104, 74, 0.14);
}

.stats-hero-metric span,
.stats-preview-card span,
.stats-mini-metrics span {
  color: #72808b;
  font-size: 12px;
}

.stats-hero-metric strong {
  margin-top: 18px;
  color: #16232d;
  font-size: 28px;
  line-height: 1.1;
}

.stats-workflow-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.stats-step-chip {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 16px 18px;
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}

.stats-step-chip:hover,
.stats-scenario-card:hover,
.stats-inline-action:hover,
.stats-primary-button:hover,
.stats-secondary-button:hover {
  transform: translateY(-2px);
}

.stats-step-chip.active,
.stats-step-chip.reached {
  border-color: rgba(228, 117, 76, 0.4);
  box-shadow: 0 14px 34px rgba(193, 120, 73, 0.1);
}

.stats-step-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: #192831;
  color: #fffaf5;
  font-size: 13px;
  font-weight: 700;
}

.stats-step-main {
  display: flex;
  flex-direction: column;
  text-align: left;
}

.stats-step-main strong {
  color: #16232d;
  font-size: 15px;
}

.stats-step-main small {
  margin-top: 4px;
  color: #6f7f89;
  font-size: 12px;
}

.stats-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr) 330px;
  gap: 16px;
  margin-top: 18px;
}

.stats-panel {
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 26px;
  background: rgba(255, 255, 255, 0.78);
  box-shadow: 0 18px 42px rgba(70, 61, 48, 0.06);
  backdrop-filter: blur(18px);
}

.stats-panel.locked {
  opacity: 0.7;
}

.stats-panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 22px 22px 0;
}

.stats-panel-head h2 {
  margin: 8px 0 0;
  color: #16232d;
  font-size: 24px;
}

.stats-panel-tag {
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(17, 34, 44, 0.08);
  color: #38505d;
  font-size: 12px;
  font-weight: 700;
}

.stats-scenario-rail,
.stats-inspector {
  position: sticky;
  top: 18px;
  align-self: start;
}

.stats-scenario-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px 18px 20px;
}

.stats-scenario-card {
  width: 100%;
  padding: 14px;
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 18px;
  background: #fffdfa;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;
}

.stats-scenario-card.active {
  border-color: rgba(228, 117, 76, 0.45);
  box-shadow: 0 14px 34px rgba(193, 120, 73, 0.12);
}

.stats-scenario-card.tone-coral {
  background: linear-gradient(180deg, rgba(255, 246, 239, 0.96), rgba(255, 255, 255, 0.9));
}

.stats-scenario-card.tone-teal {
  background: linear-gradient(180deg, rgba(241, 250, 248, 0.98), rgba(255, 255, 255, 0.92));
}

.stats-scenario-card.tone-amber {
  background: linear-gradient(180deg, rgba(255, 249, 238, 0.96), rgba(255, 255, 255, 0.9));
}

.stats-scenario-card.tone-ink {
  background: linear-gradient(180deg, rgba(245, 248, 250, 0.98), rgba(255, 255, 255, 0.9));
}

.stats-scenario-top,
.stats-scenario-meta,
.stats-storyline-tags,
.stats-recommendation-tags,
.stats-panel-actions,
.stats-note-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.stats-scenario-top {
  justify-content: space-between;
}

.stats-scenario-tag,
.stats-recommendation-tags span,
.stats-storyline-tags span {
  padding: 5px 9px;
  border-radius: 999px;
  background: rgba(228, 117, 76, 0.1);
  color: #9b5f41;
  font-size: 11px;
  font-weight: 700;
}

.stats-scenario-method {
  color: #6a7883;
  font-size: 11px;
}

.stats-scenario-title,
.stats-storyline-title,
.stats-recommendation-hero h3 {
  margin-top: 10px;
  color: #16232d;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.4;
}

.stats-scenario-meta {
  margin-top: 10px;
  color: #71808b;
  font-size: 12px;
}

.stats-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stats-storyline-card,
.stats-guideline-card,
.stats-recommendation-hero,
.stats-aside-card,
.stats-note-card,
.stats-preview-card,
.stats-check-card,
.stats-chart-card,
.stats-output-card {
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.86);
}

.stats-storyline-card {
  margin: 0 22px;
  padding: 18px;
}

.stats-storyline-card p,
.stats-chart-card p,
.stats-output-card p,
.stats-note-card p,
.stats-thread-item p,
.stats-aside-card p {
  margin: 10px 0 0;
  color: #5f707c;
  line-height: 1.7;
}

.stats-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  padding: 18px 22px 0;
}

.stats-form-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stats-form-field span {
  color: #415563;
  font-size: 13px;
  font-weight: 700;
}

.stats-form-field select,
.stats-form-field input {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid rgba(84, 104, 118, 0.18);
  border-radius: 14px;
  background: #fffdfa;
  color: #21323b;
  font-size: 14px;
}

.stats-panel-actions {
  padding: 18px 22px 22px;
}

.stats-primary-button,
.stats-secondary-button,
.stats-inline-action {
  border-radius: 14px;
  cursor: pointer;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}

.stats-primary-button {
  padding: 12px 18px;
  border: 0;
  background: linear-gradient(135deg, #d96f44, #c45342);
  color: #fffaf5;
  box-shadow: 0 14px 30px rgba(196, 83, 66, 0.2);
}

.stats-secondary-button,
.stats-inline-action {
  padding: 12px 16px;
  border: 1px solid rgba(57, 77, 90, 0.14);
  background: rgba(255, 255, 255, 0.9);
  color: #334856;
}

.stats-check-grid,
.stats-output-grid,
.stats-chart-grid,
.stats-preview-summary,
.stats-preview-gallery {
  display: grid;
  gap: 12px;
  padding: 18px 22px 0;
}

.stats-check-grid,
.stats-output-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.stats-chart-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.stats-preview-summary {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.stats-preview-gallery {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.stats-check-card,
.stats-output-card,
.stats-chart-card,
.stats-preview-card,
.stats-preview-chart-card,
.stats-note-card,
.stats-aside-card {
  padding: 16px;
}

.stats-check-title,
.stats-output-title,
.stats-note-title,
.stats-aside-title {
  color: #8b593f;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.stats-check-value,
.stats-chart-name,
.stats-preview-card strong,
.stats-aside-card strong {
  margin-top: 10px;
  color: #182731;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.5;
}

.stats-guideline-card {
  margin: 12px 22px 0;
  padding: 18px;
}

.stats-guideline-title {
  color: #182731;
  font-weight: 700;
}

.stats-guideline-card ol {
  margin: 12px 0 0;
  padding-left: 18px;
  color: #5f707c;
  line-height: 1.8;
}

.stats-locked-copy {
  padding: 18px 22px 24px;
  color: #6d7d87;
  line-height: 1.7;
}

.stats-recommendation-hero {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin: 0 22px;
  padding: 18px;
}

.stats-recommendation-kicker {
  color: #9d6142;
  font-size: 12px;
  font-weight: 700;
}

.stats-recommendation-hero h3 {
  margin-bottom: 8px;
}

.stats-recommendation-hero p {
  margin: 0;
  color: #5f707c;
}

.stats-output-card ul,
.stats-aside-card ul {
  margin: 10px 0 0;
  padding-left: 18px;
  color: #5f707c;
  line-height: 1.8;
}

.stats-chart-role,
.stats-chart-fields {
  margin-top: 8px;
  color: #5d6d78;
  line-height: 1.6;
}

.stats-preview-chart-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.stats-preview-chart-name {
  color: #182731;
  font-size: 17px;
  font-weight: 700;
}

.stats-preview-chart-fields {
  margin-top: 6px;
  color: #71808b;
  font-size: 12px;
}

.stats-preview-chart-tag {
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(217, 111, 68, 0.12);
  color: #9b5f41;
  font-size: 11px;
  font-weight: 700;
}

.stats-preview-chart-canvas {
  margin-top: 14px;
  padding: 10px;
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(255, 249, 242, 0.95), rgba(244, 249, 247, 0.92));
  border: 1px solid rgba(57, 77, 90, 0.08);
}

.stats-preview-chart-canvas svg {
  display: block;
  width: 100%;
  height: auto;
}

.stats-preview-chart-role {
  margin-top: 14px;
  color: #425562;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.6;
}

.stats-preview-chart-caption {
  margin: 10px 0 0;
  color: #62727d;
  line-height: 1.7;
}

.stats-table-shell {
  margin: 16px 22px 0;
  overflow-x: auto;
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 18px;
  background: #fffdfa;
}

.stats-preview-table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
}

.stats-preview-table th,
.stats-preview-table td {
  padding: 12px 14px;
  border-bottom: 1px solid rgba(57, 77, 90, 0.08);
  text-align: left;
  white-space: nowrap;
}

.stats-preview-table th {
  position: sticky;
  top: 0;
  background: #fbf5ee;
  color: #415563;
  font-size: 12px;
  text-transform: uppercase;
}

.stats-preview-table td {
  color: #536671;
  font-size: 13px;
}

.stats-thread {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px 18px 0;
}

.stats-thread-item {
  padding: 14px;
  border-radius: 18px;
  border: 1px solid rgba(57, 77, 90, 0.12);
}

.stats-thread-item.user {
  background: linear-gradient(180deg, rgba(25, 40, 49, 0.96), rgba(37, 52, 62, 0.94));
  color: #fffaf5;
}

.stats-thread-item.user p,
.stats-thread-item.user .stats-thread-meta small,
.stats-thread-item.user .stats-thread-meta span {
  color: inherit;
}

.stats-thread-item.assistant {
  background: rgba(255, 250, 244, 0.9);
}

.stats-thread-meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: #405461;
  font-size: 12px;
  font-weight: 700;
}

.stats-mini-metrics {
  display: grid;
  gap: 12px;
  margin-top: 12px;
}

.stats-mini-metrics strong {
  display: block;
  margin-top: 4px;
  color: #182731;
  line-height: 1.5;
}

@media (max-width: 1280px) {
  .stats-layout {
    grid-template-columns: 250px minmax(0, 1fr);
  }

  .stats-inspector {
    position: static;
    grid-column: 1 / -1;
  }
}

@media (max-width: 980px) {
  .stats-prototype-shell {
    width: min(100vw - 24px, 1480px);
    padding-top: 18px;
  }

  .stats-hero,
  .stats-layout,
  .stats-workflow-strip,
  .stats-check-grid,
  .stats-output-grid,
  .stats-chart-grid,
  .stats-preview-summary,
  .stats-preview-gallery,
  .stats-form-grid {
    grid-template-columns: 1fr;
  }

  .stats-scenario-rail {
    position: static;
  }

  .stats-recommendation-hero {
    flex-direction: column;
  }
}
</style>
