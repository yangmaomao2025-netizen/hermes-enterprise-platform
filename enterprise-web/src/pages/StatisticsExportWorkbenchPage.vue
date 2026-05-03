<template>
  <div class="stats-export-page">
    <div class="stats-export-shell">
      <header class="stats-export-hero">
        <div>
          <div class="stats-export-eyebrow">最终产出 / 导出中心页</div>
          <h1>让统计方法智能体的结果可以真正被打包、下载和继续流转</h1>
          <p>
            这个页面模拟交付阶段的导出中心：选择导出格式、查看交付包、确认命名规范，并把图表、报告和数据一起打包输出。
          </p>
          <div class="stats-export-nav">
            <router-link
              v-for="item in deliverableRoutes"
              :key="item.to"
              class="stats-export-link"
              :class="{ active: item.to === '/webchat/statistics-export-workbench' }"
              :to="item.to"
            >
              {{ item.label }}
            </router-link>
          </div>
        </div>

        <div class="stats-export-hero-side">
          <label class="stats-export-select">
            <span>选择场景</span>
            <select v-model="selectedScenarioId">
              <option v-for="scenario in scenarios" :key="scenario.id" :value="scenario.id">{{ scenario.title }}</option>
            </select>
          </label>
        </div>
      </header>

      <div class="stats-export-layout">
        <section class="stats-export-panel">
          <div class="stats-export-panel-head">
            <div>
              <div class="stats-export-kicker">导出格式</div>
              <h2>推荐方案</h2>
            </div>
            <span class="stats-export-tag">{{ exportOptions.length }} 种</span>
          </div>

          <div class="stats-export-option-grid">
            <article v-for="option in exportOptions" :key="option.id" class="stats-export-option-card" :class="`tone-${option.tone}`">
              <div class="stats-export-option-top">
                <div>
                  <strong>{{ option.title }}</strong>
                  <span>{{ option.format }}</span>
                </div>
                <span class="stats-export-badge">{{ option.eta }}</span>
              </div>
              <p>{{ option.summary }}</p>
              <div class="stats-export-inline">适合：{{ option.bestFor }}</div>
              <ul>
                <li v-for="item in option.includes" :key="item">{{ item }}</li>
              </ul>
            </article>
          </div>
        </section>

        <section class="stats-export-panel">
          <div class="stats-export-panel-head">
            <div>
              <div class="stats-export-kicker">交付包</div>
              <h2>本次输出</h2>
            </div>
          </div>

          <div class="stats-export-bundle-list">
            <article v-for="item in bundle" :key="item.id" class="stats-export-bundle-card">
              <div>
                <strong>{{ item.name }}</strong>
                <span>{{ item.type }} / {{ item.size }}</span>
              </div>
              <span class="stats-export-status" :class="`is-${item.status}`">{{ statusLabel(item.status) }}</span>
            </article>
          </div>
        </section>

        <section class="stats-export-panel">
          <div class="stats-export-panel-head">
            <div>
              <div class="stats-export-kicker">命名与目录</div>
              <h2>交付规范</h2>
            </div>
          </div>

          <div class="stats-export-spec-grid">
            <article class="stats-export-spec-card">
              <strong>目录结构</strong>
              <pre>{{ directoryPreview }}</pre>
            </article>
            <article class="stats-export-spec-card">
              <strong>命名约定</strong>
              <ul>
                <li>场景ID + 图表序号 + 图表名</li>
                <li>报告与PPT统一带日期和版本号</li>
                <li>数据包内同时保留 CSV 和 render schema</li>
              </ul>
            </article>
          </div>
        </section>

        <section class="stats-export-panel export-wide">
          <div class="stats-export-panel-head">
            <div>
              <div class="stats-export-kicker">导出前预览</div>
              <h2>图表素材与数据联动</h2>
            </div>
          </div>

          <div class="stats-export-chart-grid">
            <StatisticsChartPreviewGallery :cards="chartCards" />
          </div>

          <div class="stats-export-footer">
            <button type="button" class="stats-export-primary-button">打包全部导出</button>
            <button type="button" class="stats-export-secondary-button">仅导出图表素材</button>
            <button type="button" class="stats-export-secondary-button">仅导出 Markdown 摘要</button>
          </div>
        </section>

        <section class="stats-export-panel export-wide">
          <div class="stats-export-panel-head">
            <div>
              <div class="stats-export-kicker">流程完成</div>
              <h2>返回总览或重新进入智能体</h2>
            </div>
          </div>

          <div class="stats-export-finish-grid">
            <article class="stats-export-finish-card">
              <strong>当前原型已覆盖</strong>
              <p>从方法推荐、图表预览、报告组织到最终导出打包，这套页面已经可以完整演示统计智能体的前端交付闭环。</p>
            </article>
            <div class="stats-export-finish-actions">
              <router-link class="stats-export-primary-button" to="/webchat/statistics-delivery-center">
                返回交付总览
              </router-link>
              <router-link class="stats-export-secondary-button" to="/webchat/statistics-chat-prototype">
                返回聊天式智能体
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
  exportOptions,
  scenarioDeliveryBundle
} from './statisticsDeliverablesData';
import { statisticsPrototypeScenarios } from './statisticsPrototypeData';

const scenarios = statisticsPrototypeScenarios;
const selectedScenarioId = ref(defaultDeliverableScenario.id);

const selectedScenario = computed(
  () => scenarios.find((item) => item.id === selectedScenarioId.value) ?? defaultDeliverableScenario
);
const chartCards = computed(() => buildChartPreviewCards(selectedScenario.value.charts, selectedScenario.value.dataset));
const bundle = computed(() => scenarioDeliveryBundle(selectedScenario.value));
const directoryPreview = computed(
  () => `/${selectedScenario.value.id}/\n  /figures/\n  /report/\n  /slides/\n  /data/\n  manifest.json`
);

function statusLabel(status: 'ready' | 'generating' | 'queued') {
  if (status === 'ready') return '已就绪';
  if (status === 'generating') return '生成中';
  return '排队中';
}
</script>

<style scoped>
.stats-export-page {
  min-height: 100vh;
  color: #182731;
  background:
    radial-gradient(circle at top left, rgba(217, 111, 68, 0.15), transparent 24%),
    radial-gradient(circle at top right, rgba(52, 143, 129, 0.16), transparent 24%),
    linear-gradient(180deg, #f8f3e9 0%, #edf2f5 100%);
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
}

.stats-export-shell {
  width: min(1520px, calc(100vw - 36px));
  margin: 0 auto;
  padding: 24px 0 36px;
}

.stats-export-hero,
.stats-export-panel {
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 26px;
  background: rgba(255, 255, 255, 0.84);
  box-shadow: 0 16px 40px rgba(70, 61, 48, 0.06);
}

.stats-export-hero {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 26px 28px;
}

.stats-export-eyebrow,
.stats-export-kicker {
  color: #9d6142;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.stats-export-hero h1 {
  margin: 10px 0 12px;
  font-size: clamp(30px, 5vw, 44px);
  line-height: 1.08;
}

.stats-export-hero p {
  max-width: 780px;
  margin: 0;
  color: #5b6b77;
  line-height: 1.7;
}

.stats-export-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.stats-export-link {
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

.stats-export-link.active {
  border-color: rgba(217, 111, 68, 0.4);
  background: rgba(217, 111, 68, 0.12);
  color: #9b5f41;
}

.stats-export-hero-side {
  min-width: 240px;
}

.stats-export-select {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stats-export-select span {
  color: #536672;
  font-size: 13px;
  font-weight: 700;
}

.stats-export-select select {
  padding: 12px 14px;
  border: 1px solid rgba(57, 77, 90, 0.14);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.96);
  color: #20313a;
  font: inherit;
}

.stats-export-layout {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-top: 18px;
}

.stats-export-panel {
  padding: 22px;
}

.stats-export-panel-head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
}

.stats-export-panel-head h2 {
  margin: 8px 0 0;
  font-size: 22px;
}

.stats-export-tag,
.stats-export-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 11px;
  border-radius: 999px;
  background: rgba(217, 111, 68, 0.12);
  color: #9b5f41;
  font-size: 12px;
  font-weight: 700;
  height: fit-content;
}

.stats-export-option-grid,
.stats-export-bundle-list,
.stats-export-spec-grid,
.stats-export-chart-grid {
  margin-top: 18px;
}

.stats-export-option-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.stats-export-option-card,
.stats-export-bundle-card,
.stats-export-spec-card {
  padding: 14px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.9);
}

.stats-export-option-card.tone-coral {
  background: linear-gradient(180deg, rgba(255, 247, 240, 0.96), rgba(255, 255, 255, 0.92));
}

.stats-export-option-card.tone-teal {
  background: linear-gradient(180deg, rgba(242, 250, 248, 0.98), rgba(255, 255, 255, 0.92));
}

.stats-export-option-card.tone-amber {
  background: linear-gradient(180deg, rgba(255, 249, 238, 0.96), rgba(255, 255, 255, 0.92));
}

.stats-export-option-card.tone-ink {
  background: linear-gradient(180deg, rgba(245, 248, 250, 0.98), rgba(255, 255, 255, 0.92));
}

.stats-export-option-top,
.stats-export-bundle-card {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.stats-export-option-card strong,
.stats-export-bundle-card strong,
.stats-export-spec-card strong {
  display: block;
}

.stats-export-option-card span,
.stats-export-bundle-card span {
  display: block;
  margin-top: 6px;
  color: #6e7c87;
  font-size: 12px;
}

.stats-export-option-card p {
  margin: 8px 0 0;
  color: #62727d;
  line-height: 1.6;
}

.stats-export-inline {
  margin-top: 10px;
  color: #435764;
  font-size: 13px;
}

.stats-export-option-card ul,
.stats-export-spec-card ul {
  margin: 10px 0 0;
  padding-left: 18px;
  color: #5c6c77;
  line-height: 1.7;
}

.stats-export-bundle-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stats-export-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  height: fit-content;
}

.stats-export-status.is-ready {
  background: rgba(52, 143, 129, 0.12);
  color: #348f81;
}

.stats-export-status.is-generating {
  background: rgba(215, 160, 72, 0.14);
  color: #b27f23;
}

.stats-export-status.is-queued {
  background: rgba(59, 85, 100, 0.12);
  color: #3b5564;
}

.stats-export-spec-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.stats-export-spec-card pre {
  margin: 10px 0 0;
  padding: 14px;
  border-radius: 14px;
  background: rgba(246, 241, 234, 0.92);
  color: #344853;
  overflow: auto;
  font-size: 12px;
  line-height: 1.7;
}

.export-wide {
  grid-column: 1 / -1;
}

.stats-export-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}

.stats-export-finish-grid {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 12px;
  margin-top: 18px;
}

.stats-export-finish-card {
  padding: 14px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.9);
}

.stats-export-finish-card strong {
  display: block;
}

.stats-export-finish-card p {
  margin: 8px 0 0;
  color: #62727d;
  line-height: 1.6;
}

.stats-export-finish-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stats-export-primary-button,
.stats-export-secondary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 16px;
  border-radius: 14px;
  font: inherit;
  cursor: pointer;
}

.stats-export-primary-button {
  border: 0;
  background: linear-gradient(135deg, #d96f44, #c45342);
  color: #fffaf5;
}

.stats-export-secondary-button {
  border: 1px solid rgba(57, 77, 90, 0.14);
  background: rgba(255, 255, 255, 0.9);
  color: #334856;
}

@media (max-width: 1220px) {
  .stats-export-layout,
  .stats-export-option-grid,
  .stats-export-spec-grid,
  .stats-export-finish-grid {
    grid-template-columns: 1fr;
  }

  .stats-export-hero {
    flex-direction: column;
  }
}
</style>
