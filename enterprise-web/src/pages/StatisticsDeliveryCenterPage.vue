<template>
  <div class="stats-center-page">
    <div class="stats-center-shell">
      <header class="stats-center-hero">
        <div>
          <div class="stats-center-eyebrow">最终交付 / 总览入口</div>
          <h1>把统计智能体的推荐结果收口成一个可演示、可交付的流程中心</h1>
          <p>
            这里是最终原型的总入口：先确认当前研究场景和将要产出的材料，再继续进入图表生成、报告预览和导出打包页面。
          </p>

          <div class="stats-center-actions">
            <router-link class="stats-center-primary-button" to="/webchat/statistics-chart-studio">
              进入图表产出
            </router-link>
            <router-link class="stats-center-secondary-button" to="/webchat/lung-cancer-real-analysis">
              查看肺癌真实分析
            </router-link>
            <router-link class="stats-center-secondary-button" to="/webchat/statistics-chat-prototype">
              返回聊天式智能体
            </router-link>
          </div>
        </div>

        <div class="stats-center-hero-side">
          <label class="stats-center-select">
            <span>演示场景</span>
            <select v-model="selectedScenarioId">
              <option v-for="scenario in scenarios" :key="scenario.id" :value="scenario.id">{{ scenario.title }}</option>
            </select>
          </label>
          <div class="stats-center-mini-metrics">
            <article class="stats-center-mini-card">
              <span>推荐方法</span>
              <strong>{{ selectedScenario.method.method_name }}</strong>
            </article>
            <article class="stats-center-mini-card">
              <span>推荐图表</span>
              <strong>{{ chartAssets.length }} 张</strong>
            </article>
            <article class="stats-center-mini-card">
              <span>交付文件</span>
              <strong>{{ deliveryBundle.length }} 份</strong>
            </article>
          </div>
        </div>
      </header>

      <section class="stats-center-route-strip">
        <router-link
          v-for="item in deliverableRoutes"
          :key="item.to"
          class="stats-center-route-card"
          :class="{ active: item.to === '/webchat/statistics-delivery-center' }"
          :to="item.to"
        >
          <span>{{ item.eyebrow }}</span>
          <strong>{{ item.label }}</strong>
          <p>{{ item.summary }}</p>
        </router-link>
      </section>

      <div class="stats-center-layout">
        <section class="stats-center-panel stats-center-panel-feature">
          <div class="stats-center-panel-head">
            <div>
              <div class="stats-center-kicker">当前场景</div>
              <h2>{{ selectedScenario.title }}</h2>
            </div>
            <span class="stats-center-tag">{{ selectedScenario.methodName }}</span>
          </div>

          <div class="stats-center-summary-grid">
            <article class="stats-center-summary-card">
              <strong>研究设定</strong>
              <p>{{ selectedScenario.storyline }}</p>
              <div class="stats-center-chip-row">
                <span>{{ selectedScenario.formPreset.studyType }}</span>
                <span>{{ selectedScenario.formPreset.outcomeType }}</span>
                <span>{{ selectedScenario.formPreset.grouping }}</span>
              </div>
            </article>

            <article class="stats-center-summary-card">
              <strong>建议交付</strong>
              <ul>
                <li>图表工作台：确认图表组合、命名与投递目标</li>
                <li>报告预览：输出结论摘要、方法说明和图表版位</li>
                <li>导出中心：打包 Word、PPT、Markdown、PNG/SVG 和数据 JSON</li>
              </ul>
            </article>
          </div>
        </section>

        <section class="stats-center-panel">
          <div class="stats-center-panel-head">
            <div>
              <div class="stats-center-kicker">流程分发</div>
              <h2>三步完成最终交付</h2>
            </div>
          </div>

          <div class="stats-center-step-grid">
            <article v-for="item in stepCards" :key="item.to" class="stats-center-step-card">
              <div class="stats-center-step-top">
                <span>{{ item.eyebrow }}</span>
                <strong>{{ item.label }}</strong>
              </div>
              <p>{{ item.summary }}</p>
              <div class="stats-center-inline">输出：{{ item.outputs }}</div>
              <router-link class="stats-center-step-link" :to="item.to">
                打开该页面
              </router-link>
            </article>
          </div>
        </section>

        <section class="stats-center-panel">
          <div class="stats-center-panel-head">
            <div>
              <div class="stats-center-kicker">图表样例</div>
              <h2>本次将生成的缩略预览</h2>
            </div>
          </div>

          <div class="stats-center-chart-grid">
            <StatisticsChartPreviewGallery :cards="chartCards" />
          </div>
        </section>

        <section class="stats-center-panel">
          <div class="stats-center-panel-head">
            <div>
              <div class="stats-center-kicker">交付清单</div>
              <h2>示例输出包</h2>
            </div>
          </div>

          <div class="stats-center-bundle-list">
            <article v-for="item in deliveryBundle" :key="item.id" class="stats-center-bundle-card">
              <div>
                <strong>{{ item.name }}</strong>
                <span>{{ item.type }} / {{ item.size }}</span>
              </div>
              <span class="stats-center-status" :class="`is-${item.status}`">
                {{ statusLabel(item.status) }}
              </span>
            </article>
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
  scenarioChartAssets,
  scenarioDeliveryBundle
} from './statisticsDeliverablesData';
import { statisticsPrototypeScenarios } from './statisticsPrototypeData';

const scenarios = statisticsPrototypeScenarios;
const selectedScenarioId = ref(defaultDeliverableScenario.id);

const selectedScenario = computed(
  () => scenarios.find((item) => item.id === selectedScenarioId.value) ?? defaultDeliverableScenario
);
const chartCards = computed(() => buildChartPreviewCards(selectedScenario.value.charts, selectedScenario.value.dataset));
const chartAssets = computed(() => scenarioChartAssets(selectedScenario.value));
const deliveryBundle = computed(() => scenarioDeliveryBundle(selectedScenario.value));
const stepCards = deliverableRoutes
  .filter((item) => item.to !== '/webchat/statistics-delivery-center')
  .map((item) => ({
    ...item,
    outputs:
      item.to === '/webchat/statistics-chart-studio'
        ? '图表缩略图、文件命名、图表投递目标'
        : item.to === '/webchat/statistics-report-showcase'
          ? '摘要卡、关键发现、报告版式'
          : '导出格式、目录规范、交付包状态'
  }));

function statusLabel(status: 'ready' | 'generating' | 'queued') {
  if (status === 'ready') return '已就绪';
  if (status === 'generating') return '生成中';
  return '排队中';
}
</script>

<style scoped>
.stats-center-page {
  min-height: 100vh;
  color: #182731;
  background:
    radial-gradient(circle at top left, rgba(217, 111, 68, 0.18), transparent 22%),
    radial-gradient(circle at bottom right, rgba(52, 143, 129, 0.16), transparent 24%),
    linear-gradient(180deg, #f8f1e6 0%, #ecf1f3 100%);
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
}

.stats-center-shell {
  width: min(1520px, calc(100vw - 36px));
  margin: 0 auto;
  padding: 24px 0 36px;
}

.stats-center-hero,
.stats-center-panel,
.stats-center-route-card {
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.84);
  box-shadow: 0 16px 40px rgba(70, 61, 48, 0.06);
}

.stats-center-hero {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 28px;
}

.stats-center-eyebrow,
.stats-center-kicker,
.stats-center-step-top span,
.stats-center-route-card span {
  color: #9d6142;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.stats-center-hero h1 {
  margin: 10px 0 12px;
  font-size: clamp(30px, 5vw, 46px);
  line-height: 1.08;
}

.stats-center-hero p,
.stats-center-summary-card p,
.stats-center-step-card p {
  margin: 0;
  color: #5b6b77;
  line-height: 1.7;
}

.stats-center-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}

.stats-center-primary-button,
.stats-center-secondary-button,
.stats-center-step-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 16px;
  border-radius: 14px;
  font-weight: 600;
}

.stats-center-primary-button {
  background: linear-gradient(135deg, #d96f44, #c45342);
  color: #fffaf5;
}

.stats-center-secondary-button,
.stats-center-step-link {
  border: 1px solid rgba(57, 77, 90, 0.14);
  background: rgba(255, 255, 255, 0.92);
  color: #334856;
}

.stats-center-hero-side {
  min-width: 340px;
}

.stats-center-select {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stats-center-select span {
  color: #536672;
  font-size: 13px;
  font-weight: 700;
}

.stats-center-select select {
  padding: 12px 14px;
  border: 1px solid rgba(57, 77, 90, 0.14);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.96);
  color: #20313a;
  font: inherit;
}

.stats-center-mini-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 14px;
}

.stats-center-mini-card {
  min-height: 110px;
  padding: 16px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(255, 251, 246, 0.98), rgba(255, 255, 255, 0.92));
}

.stats-center-mini-card span,
.stats-center-bundle-card span {
  color: #72828d;
  font-size: 12px;
}

.stats-center-mini-card strong {
  display: block;
  margin-top: 16px;
  font-size: 22px;
  line-height: 1.3;
}

.stats-center-route-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.stats-center-route-card {
  display: block;
  padding: 18px;
}

.stats-center-route-card strong,
.stats-center-summary-card strong,
.stats-center-step-card strong,
.stats-center-bundle-card strong {
  display: block;
}

.stats-center-route-card strong {
  margin-top: 8px;
  font-size: 18px;
}

.stats-center-route-card p {
  margin: 10px 0 0;
  color: #61717c;
  line-height: 1.6;
}

.stats-center-route-card.active {
  border-color: rgba(217, 111, 68, 0.42);
  background: linear-gradient(135deg, rgba(255, 244, 236, 0.96), rgba(255, 255, 255, 0.9));
}

.stats-center-layout {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-top: 18px;
}

.stats-center-panel {
  padding: 22px;
}

.stats-center-panel-feature {
  grid-column: 1 / -1;
}

.stats-center-panel-head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
}

.stats-center-panel-head h2 {
  margin: 8px 0 0;
  font-size: 24px;
}

.stats-center-tag,
.stats-center-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  height: fit-content;
}

.stats-center-tag {
  background: rgba(217, 111, 68, 0.12);
  color: #9b5f41;
}

.stats-center-summary-grid,
.stats-center-step-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.stats-center-summary-card,
.stats-center-step-card,
.stats-center-bundle-card {
  padding: 16px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.9);
}

.stats-center-summary-card ul {
  margin: 10px 0 0;
  padding-left: 18px;
  color: #5c6c77;
  line-height: 1.7;
}

.stats-center-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.stats-center-chip-row span {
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

.stats-center-step-top strong {
  margin-top: 6px;
  font-size: 20px;
}

.stats-center-inline {
  margin-top: 12px;
  color: #435764;
  font-size: 13px;
}

.stats-center-step-link {
  margin-top: 16px;
}

.stats-center-chart-grid,
.stats-center-bundle-list {
  margin-top: 18px;
}

.stats-center-bundle-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stats-center-bundle-card {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.stats-center-bundle-card span {
  display: block;
  margin-top: 6px;
}

.stats-center-status.is-ready {
  background: rgba(52, 143, 129, 0.12);
  color: #348f81;
}

.stats-center-status.is-generating {
  background: rgba(215, 160, 72, 0.14);
  color: #b27f23;
}

.stats-center-status.is-queued {
  background: rgba(59, 85, 100, 0.12);
  color: #3b5564;
}

@media (max-width: 1220px) {
  .stats-center-hero,
  .stats-center-layout,
  .stats-center-route-strip,
  .stats-center-summary-grid,
  .stats-center-step-grid,
  .stats-center-mini-metrics {
    grid-template-columns: 1fr;
    flex-direction: column;
  }

  .stats-center-hero-side {
    min-width: 0;
  }
}
</style>
