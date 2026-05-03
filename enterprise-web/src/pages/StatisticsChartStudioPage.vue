<template>
  <div class="stats-delivery-page">
    <div class="stats-delivery-shell">
      <header class="stats-delivery-hero">
        <div>
          <div class="stats-delivery-eyebrow">最终产出 / 图表产出页</div>
          <h1>把推荐图表真正变成可交付的图表资产</h1>
          <p>
            这个页面模拟统计智能体完成推荐后的图表产出工作台：按研究场景生成图表列表、文件命名、导出去向和交付状态。
          </p>
          <div class="stats-delivery-nav">
            <router-link
              v-for="item in deliverableRoutes"
              :key="item.to"
              class="stats-delivery-link"
              :class="{ active: item.to === '/webchat/statistics-chart-studio' }"
              :to="item.to"
            >
              {{ item.label }}
            </router-link>
          </div>
        </div>

        <div class="stats-delivery-meta">
          <div class="stats-delivery-metric">
            <span>当前场景</span>
            <strong>{{ selectedScenario.title }}</strong>
          </div>
          <div class="stats-delivery-metric">
            <span>图表数量</span>
            <strong>{{ chartAssets.length }}</strong>
          </div>
          <div class="stats-delivery-metric">
            <span>导出目标</span>
            <strong>{{ exportOptions.length }}</strong>
          </div>
        </div>
      </header>

      <div class="stats-delivery-layout">
        <aside class="stats-delivery-sidebar">
          <section class="stats-delivery-panel">
            <div class="stats-delivery-panel-head">
              <div>
                <div class="stats-delivery-kicker">场景切换</div>
                <h2>研究案例</h2>
              </div>
            </div>

            <div class="stats-delivery-scenario-list">
              <button
                v-for="scenario in scenarios"
                :key="scenario.id"
                type="button"
                class="stats-delivery-scenario"
                :class="{ active: scenario.id === selectedScenarioId }"
                @click="selectedScenarioId = scenario.id"
              >
                <strong>{{ scenario.title }}</strong>
                <span>{{ scenario.methodName }}</span>
              </button>
            </div>
          </section>

          <section class="stats-delivery-panel">
            <div class="stats-delivery-panel-head">
              <div>
                <div class="stats-delivery-kicker">导出目标</div>
                <h2>图表投递</h2>
              </div>
            </div>

            <div class="stats-delivery-targets">
              <div v-for="option in exportOptions" :key="option.id" class="stats-delivery-target-card" :class="`tone-${option.tone}`">
                <strong>{{ option.title }}</strong>
                <span>{{ option.format }}</span>
                <p>{{ option.bestFor }}</p>
              </div>
            </div>
          </section>
        </aside>

        <main class="stats-delivery-main">
          <section class="stats-delivery-panel">
            <div class="stats-delivery-panel-head">
              <div>
                <div class="stats-delivery-kicker">图表预览</div>
                <h2>生成结果</h2>
              </div>
              <span class="stats-delivery-tag">{{ selectedScenario.methodName }}</span>
            </div>

            <div class="stats-delivery-gallery">
              <StatisticsChartPreviewGallery :cards="chartCards" />
            </div>
          </section>

          <section class="stats-delivery-panel">
            <div class="stats-delivery-panel-head">
              <div>
                <div class="stats-delivery-kicker">图表资产</div>
                <h2>文件与投递方案</h2>
              </div>
            </div>

            <div class="stats-delivery-asset-list">
              <article v-for="asset in chartAssets" :key="asset.id" class="stats-delivery-asset-card">
                <div class="stats-delivery-asset-head">
                  <div>
                    <strong>{{ asset.title }}</strong>
                    <span>{{ asset.suggestedFileName }}</span>
                  </div>
                  <span class="stats-delivery-chip">{{ asset.card.valueLabel }}</span>
                </div>
                <p>{{ asset.role }}</p>
                <div class="stats-delivery-field">{{ asset.fields }}</div>
                <div class="stats-delivery-chip-row">
                  <span v-for="target in asset.exportTargets" :key="target">{{ target }}</span>
                </div>
              </article>
            </div>
          </section>

          <section class="stats-delivery-panel">
            <div class="stats-delivery-panel-head">
              <div>
                <div class="stats-delivery-kicker">下一步</div>
                <h2>进入报告预览</h2>
              </div>
            </div>

            <div class="stats-delivery-journey">
              <article class="stats-delivery-journey-card">
                <strong>当前已完成</strong>
                <p>图表缩略预览、图表命名、投递目标和样例资产已经准备好，可以继续拼装成完整汇报页面。</p>
              </article>
              <div class="stats-delivery-journey-actions">
                <router-link class="stats-delivery-primary-button" to="/webchat/statistics-report-showcase">
                  去报告预览页
                </router-link>
                <router-link class="stats-delivery-secondary-button" to="/webchat/statistics-delivery-center">
                  返回交付总览
                </router-link>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import StatisticsChartPreviewGallery from '../components/StatisticsChartPreviewGallery.vue';
import { buildChartPreviewCards } from './statisticsChartPreview';
import { defaultDeliverableScenario, deliverableRoutes, exportOptions, scenarioChartAssets } from './statisticsDeliverablesData';
import { statisticsPrototypeScenarios } from './statisticsPrototypeData';

const scenarios = statisticsPrototypeScenarios;
const selectedScenarioId = ref(defaultDeliverableScenario.id);

const selectedScenario = computed(
  () => scenarios.find((item) => item.id === selectedScenarioId.value) ?? defaultDeliverableScenario
);
const chartCards = computed(() => buildChartPreviewCards(selectedScenario.value.charts, selectedScenario.value.dataset));
const chartAssets = computed(() => scenarioChartAssets(selectedScenario.value));
</script>

<style scoped>
.stats-delivery-page {
  min-height: 100vh;
  color: #182731;
  background:
    radial-gradient(circle at top left, rgba(217, 111, 68, 0.18), transparent 22%),
    radial-gradient(circle at top right, rgba(52, 143, 129, 0.16), transparent 24%),
    linear-gradient(180deg, #f7f1e7 0%, #eef3f2 56%, #edf0f5 100%);
  font-family: 'Avenir Next', 'Segoe UI', 'PingFang SC', sans-serif;
}

.stats-delivery-shell {
  width: min(1520px, calc(100vw - 36px));
  margin: 0 auto;
  padding: 24px 0 36px;
}

.stats-delivery-hero {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 26px 28px;
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 28px;
  background: linear-gradient(135deg, rgba(255, 251, 246, 0.94), rgba(237, 245, 243, 0.9));
  box-shadow: 0 18px 48px rgba(78, 64, 44, 0.08);
}

.stats-delivery-eyebrow,
.stats-delivery-kicker {
  color: #9d6142;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.stats-delivery-hero h1 {
  margin: 10px 0 12px;
  font-size: clamp(30px, 5vw, 46px);
  line-height: 1.08;
}

.stats-delivery-hero p {
  max-width: 780px;
  margin: 0;
  color: #5a6b77;
  line-height: 1.7;
}

.stats-delivery-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.stats-delivery-link {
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

.stats-delivery-link.active {
  border-color: rgba(217, 111, 68, 0.4);
  background: rgba(217, 111, 68, 0.12);
  color: #9b5f41;
}

.stats-delivery-meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  min-width: 360px;
}

.stats-delivery-metric {
  min-height: 132px;
  padding: 18px;
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.78);
}

.stats-delivery-metric span {
  color: #73828d;
  font-size: 12px;
}

.stats-delivery-metric strong {
  display: block;
  margin-top: 18px;
  font-size: 26px;
  line-height: 1.2;
}

.stats-delivery-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 16px;
  margin-top: 18px;
}

.stats-delivery-sidebar,
.stats-delivery-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stats-delivery-panel {
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 26px;
  background: rgba(255, 255, 255, 0.82);
  box-shadow: 0 16px 40px rgba(70, 61, 48, 0.06);
  backdrop-filter: blur(14px);
}

.stats-delivery-panel-head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  padding: 22px 22px 0;
}

.stats-delivery-panel-head h2 {
  margin: 8px 0 0;
  font-size: 22px;
}

.stats-delivery-tag,
.stats-delivery-chip,
.stats-delivery-chip-row span {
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

.stats-delivery-scenario-list,
.stats-delivery-targets,
.stats-delivery-gallery,
.stats-delivery-asset-list {
  padding: 18px 18px 20px;
}

.stats-delivery-scenario-list,
.stats-delivery-targets,
.stats-delivery-asset-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stats-delivery-scenario {
  width: 100%;
  padding: 14px;
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.9);
  text-align: left;
  cursor: pointer;
}

.stats-delivery-scenario.active {
  border-color: rgba(217, 111, 68, 0.42);
  box-shadow: 0 12px 30px rgba(196, 83, 66, 0.12);
}

.stats-delivery-scenario strong,
.stats-delivery-target-card strong,
.stats-delivery-asset-card strong {
  display: block;
}

.stats-delivery-scenario span,
.stats-delivery-target-card span,
.stats-delivery-asset-head span {
  display: block;
  margin-top: 6px;
  color: #6e7c87;
  font-size: 12px;
}

.stats-delivery-target-card,
.stats-delivery-asset-card {
  padding: 14px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.88);
}

.stats-delivery-target-card p,
.stats-delivery-asset-card p {
  margin: 8px 0 0;
  color: #62727d;
  line-height: 1.6;
}

.stats-delivery-target-card.tone-coral {
  background: linear-gradient(180deg, rgba(255, 247, 240, 0.96), rgba(255, 255, 255, 0.92));
}

.stats-delivery-target-card.tone-teal {
  background: linear-gradient(180deg, rgba(242, 250, 248, 0.98), rgba(255, 255, 255, 0.92));
}

.stats-delivery-target-card.tone-amber {
  background: linear-gradient(180deg, rgba(255, 249, 238, 0.96), rgba(255, 255, 255, 0.92));
}

.stats-delivery-target-card.tone-ink {
  background: linear-gradient(180deg, rgba(245, 248, 250, 0.98), rgba(255, 255, 255, 0.92));
}

.stats-delivery-asset-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.stats-delivery-field {
  margin-top: 10px;
  color: #455964;
  font-size: 13px;
}

.stats-delivery-journey {
  padding: 18px 18px 20px;
}

.stats-delivery-journey-card {
  padding: 16px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.9);
}

.stats-delivery-journey-card strong {
  display: block;
}

.stats-delivery-journey-card p {
  margin: 8px 0 0;
  color: #62727d;
  line-height: 1.6;
}

.stats-delivery-journey-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
}

.stats-delivery-primary-button,
.stats-delivery-secondary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 16px;
  border-radius: 14px;
  font-weight: 600;
}

.stats-delivery-primary-button {
  background: linear-gradient(135deg, #d96f44, #c45342);
  color: #fffaf5;
}

.stats-delivery-secondary-button {
  border: 1px solid rgba(57, 77, 90, 0.14);
  background: rgba(255, 255, 255, 0.92);
  color: #334856;
}

.stats-delivery-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

@media (max-width: 1180px) {
  .stats-delivery-layout,
  .stats-delivery-meta,
  .stats-delivery-hero {
    grid-template-columns: 1fr;
    flex-direction: column;
  }

  .stats-delivery-meta {
    min-width: 0;
  }
}
</style>
