<template>
  <div class="stats-report-page">
    <div class="stats-report-shell">
      <header class="stats-report-hero">
        <div>
          <div class="stats-report-eyebrow">最终产出 / 报告预览页</div>
          <h1>把统计方法推荐组织成一份可直接汇报的结果页面</h1>
          <p>
            这个页面模拟智能体完成分析后的报告预览：研究摘要、关键结论、图表区块、导出动作和素材清单都集中在一页里。
          </p>
          <div class="stats-report-nav">
            <router-link
              v-for="item in deliverableRoutes"
              :key="item.to"
              class="stats-report-link"
              :class="{ active: item.to === '/webchat/statistics-report-showcase' }"
              :to="item.to"
            >
              {{ item.label }}
            </router-link>
          </div>
        </div>

        <div class="stats-report-hero-side">
          <label class="stats-report-select">
            <span>演示场景</span>
            <select v-model="selectedScenarioId">
              <option v-for="scenario in scenarios" :key="scenario.id" :value="scenario.id">{{ scenario.title }}</option>
            </select>
          </label>
        </div>
      </header>

      <div class="stats-report-grid">
        <section class="stats-report-summary-card">
          <div class="stats-report-kicker">研究摘要</div>
          <h2>{{ narrative.headline }}</h2>
          <p>{{ narrative.summary }}</p>
          <div class="stats-report-chip-row">
            <span>{{ selectedScenario.formPreset.studyType }}</span>
            <span>{{ selectedScenario.formPreset.outcomeType }}</span>
            <span>{{ selectedScenario.formPreset.grouping }}</span>
            <span>{{ selectedScenario.formPreset.sampleSize }}</span>
          </div>
        </section>

        <section class="stats-report-metric-card">
          <div class="stats-report-kicker">推荐方法</div>
          <strong>{{ selectedScenario.method.method_name }}</strong>
          <p>{{ selectedScenario.method.primary_question }}</p>
        </section>

        <section class="stats-report-metric-card">
          <div class="stats-report-kicker">数据资产</div>
          <strong>{{ selectedScenario.dataset.fileName }}</strong>
          <p>{{ selectedScenario.dataset.rows.length }} 行样例数据 / {{ selectedScenario.dataset.headers.length }} 个字段</p>
        </section>

        <section class="stats-report-panel report-main">
          <div class="stats-report-panel-head">
            <div>
              <div class="stats-report-kicker">关键发现</div>
              <h3>结论页示例</h3>
            </div>
            <div class="stats-report-actions">
              <button type="button" class="stats-report-primary-button">导出 Word</button>
              <button type="button" class="stats-report-secondary-button">导出 PPT</button>
            </div>
          </div>

          <div class="stats-report-findings">
            <article v-for="item in narrative.findings" :key="item" class="stats-report-finding-card">
              {{ item }}
            </article>
          </div>

          <div class="stats-report-chart-panel">
            <div class="stats-report-subhead">
              <strong>推荐图表</strong>
              <span>可直接进入报告正文或汇报稿</span>
            </div>
            <StatisticsChartPreviewGallery :cards="chartCards" />
          </div>
        </section>

        <section class="stats-report-panel">
          <div class="stats-report-panel-head">
            <div>
              <div class="stats-report-kicker">方法说明</div>
              <h3>适用前提与输出指标</h3>
            </div>
          </div>

          <div class="stats-report-columns">
            <div class="stats-report-block">
              <strong>适用前提</strong>
              <ul>
                <li v-for="item in selectedScenario.method.key_conditions" :key="item">{{ item }}</li>
              </ul>
            </div>
            <div class="stats-report-block">
              <strong>常见输出</strong>
              <ul>
                <li v-for="item in selectedScenario.method.common_outputs" :key="item">{{ item }}</li>
              </ul>
            </div>
            <div class="stats-report-block">
              <strong>风险提醒</strong>
              <ul>
                <li v-for="item in selectedScenario.method.cautions" :key="item">{{ item }}</li>
              </ul>
            </div>
          </div>
        </section>

        <section class="stats-report-panel">
          <div class="stats-report-panel-head">
            <div>
              <div class="stats-report-kicker">素材清单</div>
              <h3>已准备交付包</h3>
            </div>
          </div>

          <div class="stats-report-bundle-list">
            <article v-for="item in bundle" :key="item.id" class="stats-report-bundle-item">
              <div>
                <strong>{{ item.name }}</strong>
                <span>{{ item.type }} / {{ item.size }}</span>
              </div>
              <span class="stats-report-status" :class="`is-${item.status}`">
                {{ statusLabel(item.status) }}
              </span>
            </article>
          </div>
        </section>

        <section class="stats-report-panel">
          <div class="stats-report-panel-head">
            <div>
              <div class="stats-report-kicker">下一步</div>
              <h3>确认导出方案</h3>
            </div>
          </div>

          <div class="stats-report-next-grid">
            <article class="stats-report-next-card">
              <strong>报告页已准备好什么</strong>
              <p>摘要、关键发现、图表区块和素材清单都已经组织完成，下一步可以选择导出格式并执行打包。</p>
            </article>
            <div class="stats-report-next-actions">
              <router-link class="stats-report-primary-button" to="/webchat/statistics-export-workbench">
                去导出中心页
              </router-link>
              <router-link class="stats-report-secondary-button" to="/webchat/statistics-chart-studio">
                返回图表产出页
              </router-link>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import StatisticsChartPreviewGallery from '../components/StatisticsChartPreviewGallery.vue';
import { buildChartPreviewCards } from './statisticsChartPreview';
import {
  defaultDeliverableScenario,
  deliverableRoutes,
  reportNarrative,
  scenarioDeliveryBundle
} from './statisticsDeliverablesData';
import { statisticsPrototypeScenarios } from './statisticsPrototypeData';

const scenarios = statisticsPrototypeScenarios;
const selectedScenarioId = ref(defaultDeliverableScenario.id);

const selectedScenario = computed(
  () => scenarios.find((item) => item.id === selectedScenarioId.value) ?? defaultDeliverableScenario
);
const chartCards = computed(() => buildChartPreviewCards(selectedScenario.value.charts, selectedScenario.value.dataset));
const narrative = computed(() => reportNarrative(selectedScenario.value));
const bundle = computed(() => scenarioDeliveryBundle(selectedScenario.value));

function statusLabel(status: 'ready' | 'generating' | 'queued') {
  if (status === 'ready') return '已就绪';
  if (status === 'generating') return '生成中';
  return '排队中';
}
</script>

<style scoped>
.stats-report-page {
  min-height: 100vh;
  color: #182731;
  background:
    radial-gradient(circle at top left, rgba(217, 111, 68, 0.16), transparent 24%),
    radial-gradient(circle at bottom right, rgba(52, 143, 129, 0.14), transparent 24%),
    linear-gradient(180deg, #f8f2e8 0%, #eef2f4 100%);
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
}

.stats-report-shell {
  width: min(1520px, calc(100vw - 36px));
  margin: 0 auto;
  padding: 24px 0 36px;
}

.stats-report-hero,
.stats-report-summary-card,
.stats-report-metric-card,
.stats-report-panel {
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 26px;
  background: rgba(255, 255, 255, 0.84);
  box-shadow: 0 16px 40px rgba(70, 61, 48, 0.06);
}

.stats-report-hero {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 26px 28px;
}

.stats-report-eyebrow,
.stats-report-kicker {
  color: #9d6142;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.stats-report-hero h1 {
  margin: 10px 0 12px;
  font-size: clamp(30px, 5vw, 44px);
  line-height: 1.08;
}

.stats-report-hero p,
.stats-report-summary-card p,
.stats-report-metric-card p {
  margin: 0;
  color: #5b6b77;
  line-height: 1.7;
}

.stats-report-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.stats-report-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 16px;
  border: 1px solid rgba(57, 77, 90, 0.14);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.82);
  color: #334856;
  font-weight: 600;
}

.stats-report-link.active {
  border-color: rgba(217, 111, 68, 0.4);
  background: rgba(217, 111, 68, 0.12);
  color: #9b5f41;
}

.stats-report-hero-side {
  min-width: 240px;
}

.stats-report-select {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stats-report-select span {
  color: #536672;
  font-size: 13px;
  font-weight: 700;
}

.stats-report-select select {
  padding: 12px 14px;
  border: 1px solid rgba(57, 77, 90, 0.14);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.96);
  color: #20313a;
  font: inherit;
}

.stats-report-grid {
  display: grid;
  grid-template-columns: 1.4fr 0.7fr 0.7fr;
  gap: 16px;
  margin-top: 18px;
}

.stats-report-summary-card,
.stats-report-metric-card,
.stats-report-panel {
  padding: 22px;
}

.stats-report-summary-card h2,
.stats-report-metric-card strong {
  margin: 10px 0 12px;
}

.stats-report-summary-card h2 {
  font-size: 28px;
  line-height: 1.2;
}

.stats-report-metric-card strong {
  display: block;
  font-size: 22px;
}

.stats-report-chip-row,
.stats-report-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.stats-report-chip-row span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 11px;
  border-radius: 999px;
  background: rgba(217, 111, 68, 0.12);
  color: #9b5f41;
  font-size: 12px;
  font-weight: 700;
}

.report-main {
  grid-column: 1 / 3;
}

.stats-report-panel-head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
}

.stats-report-panel-head h3 {
  margin: 8px 0 0;
  font-size: 22px;
}

.stats-report-primary-button,
.stats-report-secondary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 16px;
  border-radius: 14px;
  font: inherit;
  cursor: pointer;
}

.stats-report-primary-button {
  border: 0;
  background: linear-gradient(135deg, #d96f44, #c45342);
  color: #fffaf5;
}

.stats-report-secondary-button {
  border: 1px solid rgba(57, 77, 90, 0.14);
  background: rgba(255, 255, 255, 0.9);
  color: #334856;
}

.stats-report-findings {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.stats-report-finding-card,
.stats-report-block,
.stats-report-bundle-item {
  padding: 14px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.9);
}

.stats-report-chart-panel {
  margin-top: 18px;
}

.stats-report-subhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.stats-report-subhead span {
  color: #6e7c87;
  font-size: 13px;
}

.stats-report-columns {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.stats-report-block strong,
.stats-report-bundle-item strong {
  display: block;
}

.stats-report-block ul {
  margin: 10px 0 0;
  padding-left: 18px;
  color: #5c6c77;
  line-height: 1.7;
}

.stats-report-bundle-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 18px;
}

.stats-report-bundle-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.stats-report-bundle-item span {
  display: block;
  margin-top: 6px;
  color: #6e7c87;
  font-size: 12px;
}

.stats-report-next-grid {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 12px;
  margin-top: 18px;
}

.stats-report-next-card {
  padding: 14px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.9);
}

.stats-report-next-card strong {
  display: block;
}

.stats-report-next-card p {
  margin: 8px 0 0;
  color: #62727d;
  line-height: 1.6;
}

.stats-report-next-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stats-report-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  height: fit-content;
}

.stats-report-status.is-ready {
  background: rgba(52, 143, 129, 0.12);
  color: #348f81;
}

.stats-report-status.is-generating {
  background: rgba(215, 160, 72, 0.14);
  color: #b27f23;
}

.stats-report-status.is-queued {
  background: rgba(59, 85, 100, 0.12);
  color: #3b5564;
}

@media (max-width: 1220px) {
  .stats-report-grid,
  .stats-report-findings,
  .stats-report-columns,
  .stats-report-next-grid {
    grid-template-columns: 1fr;
  }

  .report-main {
    grid-column: auto;
  }

  .stats-report-hero {
    flex-direction: column;
  }
}
</style>
