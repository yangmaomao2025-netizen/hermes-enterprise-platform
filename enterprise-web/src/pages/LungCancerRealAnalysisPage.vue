<template>
  <div class="lung-analysis-page">
    <div class="lung-analysis-shell">
      <header class="lung-analysis-hero">
        <div>
          <div class="lung-analysis-eyebrow">真实数据分析 / 肺癌全样本</div>
          <h1>基于真实肺癌样本宽表，自动生成一版可直接演示的分析图表与方案</h1>
          <p>
            页面直接读取 [docs/肺癌-全样本数据.xlsx] 结构化抽取后的真实结果，当前重点展示肺癌相关病例的人群画像、共病/证候、检查资源、异常化验和高频用药。
          </p>
          <div class="lung-analysis-actions">
            <router-link class="lung-analysis-primary-button" to="/webchat/lung-cancer-research-briefing">
              打开科研汇报 PPT 版
            </router-link>
            <router-link class="lung-analysis-secondary-button" to="/webchat/statistics-delivery-center">
              返回统计交付中心
            </router-link>
            <router-link class="lung-analysis-secondary-button" to="/webchat/statistics-chat-prototype">
              返回聊天式智能体
            </router-link>
          </div>
        </div>

        <div class="lung-analysis-hero-side">
          <article class="lung-analysis-source-card">
            <span>数据源</span>
            <strong>{{ analysisData.sourceFile }}</strong>
            <p>{{ analysisData.cohortDefinition }}</p>
          </article>
          <article class="lung-analysis-source-card">
            <span>生成日期</span>
            <strong>{{ analysisData.generatedAt }}</strong>
            <p>结构化抽取脚本已输出 CSV、JSON 和分析方案 Markdown。</p>
          </article>
        </div>
      </header>

      <section class="lung-analysis-metric-grid">
        <article class="lung-analysis-metric-card">
          <span>原始记录</span>
          <strong>{{ formatNumber(overview.totalRows) }}</strong>
          <p>源表总行数</p>
        </article>
        <article class="lung-analysis-metric-card">
          <span>肺癌相关病例</span>
          <strong>{{ formatNumber(overview.lungRows) }}</strong>
          <p>按肺癌关键词和 ICD C34 规则识别</p>
        </article>
        <article class="lung-analysis-metric-card">
          <span>平均年龄</span>
          <strong>{{ overview.meanAge }} 岁</strong>
          <p>中位年龄 {{ overview.medianAge }} 岁</p>
        </article>
        <article class="lung-analysis-metric-card">
          <span>女性占比</span>
          <strong>{{ overview.femaleShare }}%</strong>
          <p>年龄高峰 {{ overview.topAgeBand }}</p>
        </article>
      </section>

      <section class="lung-analysis-panel">
        <div class="lung-analysis-panel-head">
          <div>
            <div class="lung-analysis-kicker">关键发现</div>
            <h2>这份数据现在已经说明了什么</h2>
          </div>
        </div>
        <div class="lung-analysis-finding-grid">
          <article v-for="item in analysisData.findings" :key="item" class="lung-analysis-finding-card">
            {{ item }}
          </article>
        </div>
      </section>

      <div class="lung-analysis-grid">
        <section class="lung-analysis-panel">
          <div class="lung-analysis-panel-head">
            <div>
              <div class="lung-analysis-kicker">队列画像</div>
              <h2>性别分布</h2>
            </div>
          </div>
          <div class="lung-analysis-bar-list">
            <article v-for="item in sexDistribution" :key="item.label" class="lung-analysis-bar-row">
              <div class="lung-analysis-bar-meta">
                <strong>{{ item.label }}</strong>
                <span>{{ formatNumber(item.value) }} 例 / {{ formatPercent(item.value, overview.lungRows) }}</span>
              </div>
              <div class="lung-analysis-bar-track">
                <div class="lung-analysis-bar-fill tone-coral" :style="{ width: barWidth(item.value, sexMax) }" />
              </div>
            </article>
          </div>
        </section>

        <section class="lung-analysis-panel">
          <div class="lung-analysis-panel-head">
            <div>
              <div class="lung-analysis-kicker">队列画像</div>
              <h2>年龄分层</h2>
            </div>
          </div>
          <div class="lung-analysis-bar-list">
            <article v-for="item in ageBands" :key="item.label" class="lung-analysis-bar-row">
              <div class="lung-analysis-bar-meta">
                <strong>{{ item.label }}</strong>
                <span>{{ formatNumber(item.value) }} 例 / {{ formatPercent(item.value, overview.lungRows) }}</span>
              </div>
              <div class="lung-analysis-bar-track">
                <div class="lung-analysis-bar-fill tone-teal" :style="{ width: barWidth(item.value, ageMax) }" />
              </div>
            </article>
          </div>
        </section>

        <section class="lung-analysis-panel">
          <div class="lung-analysis-panel-head">
            <div>
              <div class="lung-analysis-kicker">共病与证候</div>
              <h2>Top 10 共现诊断</h2>
            </div>
          </div>
          <div class="lung-analysis-bar-list">
            <article v-for="item in topCoDiseases" :key="item.label" class="lung-analysis-bar-row">
              <div class="lung-analysis-bar-meta">
                <strong>{{ item.label }}</strong>
                <span>{{ formatNumber(item.value) }} 次</span>
              </div>
              <div class="lung-analysis-bar-track">
                <div class="lung-analysis-bar-fill tone-amber" :style="{ width: barWidth(item.value, coDiseaseMax) }" />
              </div>
            </article>
          </div>
        </section>

        <section class="lung-analysis-panel">
          <div class="lung-analysis-panel-head">
            <div>
              <div class="lung-analysis-kicker">检查资源</div>
              <h2>Top 10 检查部位</h2>
            </div>
          </div>
          <div class="lung-analysis-bar-list">
            <article v-for="item in topExamParts" :key="item.label" class="lung-analysis-bar-row">
              <div class="lung-analysis-bar-meta">
                <strong>{{ item.label }}</strong>
                <span>{{ formatNumber(item.value) }} 次</span>
              </div>
              <div class="lung-analysis-bar-track">
                <div class="lung-analysis-bar-fill tone-ink" :style="{ width: barWidth(item.value, examMax) }" />
              </div>
            </article>
          </div>
        </section>

        <section class="lung-analysis-panel lung-analysis-panel-wide">
          <div class="lung-analysis-panel-head">
            <div>
              <div class="lung-analysis-kicker">化验异常谱</div>
              <h2>异常率最高的检验项目</h2>
            </div>
          </div>
          <div class="lung-analysis-lab-table">
            <article v-for="item in topAbnormalLabs" :key="item.label" class="lung-analysis-lab-row">
              <div class="lung-analysis-lab-main">
                <strong>{{ item.label }}</strong>
                <span>异常 {{ item.value }} / 总检测 {{ item.total }}</span>
              </div>
              <div class="lung-analysis-lab-visual">
                <div class="lung-analysis-bar-track">
                  <div class="lung-analysis-bar-fill tone-coral" :style="{ width: `${item.abnormal_rate}%` }" />
                </div>
                <em>{{ item.abnormal_rate }}%</em>
              </div>
              <div class="lung-analysis-lab-side">
                <span>高 {{ item.high_count }}</span>
                <span>低 {{ item.low_count }}</span>
              </div>
            </article>
          </div>
        </section>

        <section class="lung-analysis-panel">
          <div class="lung-analysis-panel-head">
            <div>
              <div class="lung-analysis-kicker">用药结构</div>
              <h2>Top 10 高频药物</h2>
            </div>
          </div>
          <div class="lung-analysis-bar-list">
            <article v-for="item in topDrugs" :key="item.label" class="lung-analysis-bar-row">
              <div class="lung-analysis-bar-meta">
                <strong>{{ item.label }}</strong>
                <span>{{ formatNumber(item.value) }} 次</span>
              </div>
              <div class="lung-analysis-bar-track">
                <div class="lung-analysis-bar-fill tone-teal" :style="{ width: barWidth(item.value, drugMax) }" />
              </div>
            </article>
          </div>
        </section>

        <section class="lung-analysis-panel">
          <div class="lung-analysis-panel-head">
            <div>
              <div class="lung-analysis-kicker">方案生成</div>
              <h2>自动推荐的分析路径</h2>
            </div>
          </div>
          <div class="lung-analysis-plan-list">
            <article v-for="item in analysisPlan" :key="item.title" class="lung-analysis-plan-card">
              <div class="lung-analysis-plan-head">
                <strong>{{ item.title }}</strong>
                <span :class="['lung-analysis-status', item.status]">
                  {{ item.status === 'ready' ? '可直接做' : '需补字段' }}
                </span>
              </div>
              <p>{{ item.question }}</p>
              <div class="lung-analysis-inline">方法：{{ item.methods.join(' / ') }}</div>
              <div class="lung-analysis-inline">图表：{{ item.charts.join(' / ') }}</div>
            </article>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import analysisData from '../mock/lungCancerRealAnalysis.json';

interface ChartRow {
  label: string;
  value: number;
}

interface LabRow extends ChartRow {
  total: number;
  abnormal_rate: number;
  high_count: number;
  low_count: number;
}

interface PlanRow {
  title: string;
  question: string;
  methods: string[];
  charts: string[];
  status: 'ready' | 'need_more_fields';
}

const overview = analysisData.overview;
const sexDistribution = analysisData.charts.sexDistribution as ChartRow[];
const ageBands = analysisData.charts.ageBands.filter((item) => item.value > 0) as ChartRow[];
const topCoDiseases = analysisData.charts.topCoDiseases as ChartRow[];
const topExamParts = analysisData.charts.topExamParts as ChartRow[];
const topDrugs = analysisData.charts.topDrugs as ChartRow[];
const topAbnormalLabs = analysisData.charts.topAbnormalLabs as LabRow[];
const analysisPlan = analysisData.analysisPlan as PlanRow[];

const sexMax = maxValue(sexDistribution);
const ageMax = maxValue(ageBands);
const coDiseaseMax = maxValue(topCoDiseases);
const examMax = maxValue(topExamParts);
const drugMax = maxValue(topDrugs);

function maxValue(items: ChartRow[]) {
  return Math.max(...items.map((item) => item.value), 1);
}

function barWidth(value: number, max: number) {
  return `${Math.max((value / max) * 100, 4)}%`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(value);
}

function formatPercent(value: number, total: number) {
  if (!total) return '0.0%';
  return `${((value / total) * 100).toFixed(1)}%`;
}
</script>

<style scoped>
.lung-analysis-page {
  min-height: 100vh;
  color: #182731;
  background:
    radial-gradient(circle at top left, rgba(214, 99, 75, 0.18), transparent 22%),
    radial-gradient(circle at top right, rgba(49, 135, 124, 0.16), transparent 22%),
    linear-gradient(180deg, #f7f0e6 0%, #edf2f4 100%);
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
}

.lung-analysis-shell {
  width: min(1520px, calc(100vw - 36px));
  margin: 0 auto;
  padding: 24px 0 36px;
}

.lung-analysis-hero,
.lung-analysis-panel,
.lung-analysis-metric-card {
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.84);
  box-shadow: 0 16px 40px rgba(70, 61, 48, 0.06);
}

.lung-analysis-hero {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 28px;
}

.lung-analysis-eyebrow,
.lung-analysis-kicker {
  color: #9d6142;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.lung-analysis-hero h1 {
  margin: 10px 0 12px;
  font-size: clamp(30px, 5vw, 46px);
  line-height: 1.08;
}

.lung-analysis-hero p,
.lung-analysis-finding-card,
.lung-analysis-plan-card p,
.lung-analysis-source-card p {
  margin: 0;
  color: #5b6b77;
  line-height: 1.7;
}

.lung-analysis-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}

.lung-analysis-primary-button,
.lung-analysis-secondary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 16px;
  border-radius: 14px;
  font-weight: 600;
}

.lung-analysis-primary-button {
  background: linear-gradient(135deg, #d96f44, #c45342);
  color: #fffaf5;
}

.lung-analysis-secondary-button {
  border: 1px solid rgba(57, 77, 90, 0.14);
  background: rgba(255, 255, 255, 0.92);
  color: #334856;
}

.lung-analysis-hero-side {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  min-width: 360px;
}

.lung-analysis-source-card {
  padding: 18px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.9);
}

.lung-analysis-source-card span,
.lung-analysis-metric-card span,
.lung-analysis-bar-meta span,
.lung-analysis-lab-row span {
  color: #72828d;
  font-size: 12px;
}

.lung-analysis-source-card strong,
.lung-analysis-metric-card strong,
.lung-analysis-bar-meta strong,
.lung-analysis-lab-main strong,
.lung-analysis-plan-card strong {
  display: block;
}

.lung-analysis-source-card strong {
  margin: 10px 0 8px;
  font-size: 20px;
  line-height: 1.4;
}

.lung-analysis-metric-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.lung-analysis-metric-card {
  padding: 18px;
}

.lung-analysis-metric-card strong {
  margin-top: 16px;
  font-size: 30px;
}

.lung-analysis-metric-card p {
  margin: 8px 0 0;
  color: #61717c;
}

.lung-analysis-panel {
  padding: 22px;
}

.lung-analysis-panel-head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
}

.lung-analysis-panel-head h2 {
  margin: 8px 0 0;
  font-size: 24px;
}

.lung-analysis-finding-grid,
.lung-analysis-grid {
  display: grid;
  gap: 16px;
  margin-top: 18px;
}

.lung-analysis-finding-grid {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.lung-analysis-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.lung-analysis-finding-card,
.lung-analysis-plan-card {
  padding: 16px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.9);
}

.lung-analysis-bar-list,
.lung-analysis-lab-table,
.lung-analysis-plan-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 18px;
}

.lung-analysis-bar-row,
.lung-analysis-lab-row {
  display: grid;
  gap: 10px;
}

.lung-analysis-bar-meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.lung-analysis-bar-track {
  overflow: hidden;
  height: 12px;
  border-radius: 999px;
  background: rgba(221, 228, 232, 0.8);
}

.lung-analysis-bar-fill {
  height: 100%;
  border-radius: 999px;
}

.lung-analysis-bar-fill.tone-coral {
  background: linear-gradient(90deg, #d96f44, #d18b58);
}

.lung-analysis-bar-fill.tone-teal {
  background: linear-gradient(90deg, #348f81, #67b2a0);
}

.lung-analysis-bar-fill.tone-amber {
  background: linear-gradient(90deg, #c88830, #e0b066);
}

.lung-analysis-bar-fill.tone-ink {
  background: linear-gradient(90deg, #4a6271, #7e94a1);
}

.lung-analysis-panel-wide {
  grid-column: 1 / -1;
}

.lung-analysis-lab-row {
  grid-template-columns: 1.1fr 1fr 120px;
  align-items: center;
  padding: 14px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.9);
}

.lung-analysis-lab-main strong {
  margin-bottom: 6px;
}

.lung-analysis-lab-visual {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
}

.lung-analysis-lab-visual em {
  color: #9b5f41;
  font-style: normal;
  font-weight: 700;
}

.lung-analysis-lab-side {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.lung-analysis-plan-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.lung-analysis-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  height: fit-content;
}

.lung-analysis-status.ready {
  background: rgba(52, 143, 129, 0.12);
  color: #348f81;
}

.lung-analysis-status.need_more_fields {
  background: rgba(215, 160, 72, 0.14);
  color: #b27f23;
}

.lung-analysis-inline {
  margin-top: 10px;
  color: #435764;
  font-size: 13px;
}

@media (max-width: 1220px) {
  .lung-analysis-hero,
  .lung-analysis-grid,
  .lung-analysis-metric-grid,
  .lung-analysis-finding-grid {
    grid-template-columns: 1fr;
    flex-direction: column;
  }

  .lung-analysis-hero-side {
    min-width: 0;
  }

  .lung-analysis-lab-row {
    grid-template-columns: 1fr;
  }

  .lung-analysis-lab-side {
    justify-content: flex-start;
  }
}
</style>
