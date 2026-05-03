<template>
  <div class="stats-preview-gallery">
    <article v-for="preview in cards" :key="preview.chartName" class="stats-preview-chart-card">
      <div class="stats-preview-chart-head">
        <div>
          <div class="stats-preview-chart-name">{{ preview.chartName }}</div>
          <div class="stats-preview-chart-fields">{{ preview.chartFields }}</div>
        </div>
        <span class="stats-preview-chart-tag">{{ preview.valueLabel }}</span>
      </div>

      <div class="stats-preview-chart-canvas">
        <svg viewBox="0 0 240 148" aria-hidden="true">
          <rect x="16" y="12" width="208" height="120" rx="16" fill="rgba(248, 241, 230, 0.82)" />
          <line x1="24" y1="128" x2="216" y2="128" stroke="rgba(58, 78, 90, 0.18)" />
          <line x1="24" y1="20" x2="24" y2="128" stroke="rgba(58, 78, 90, 0.18)" />

          <template v-if="preview.kind === 'box' && preview.boxGroups">
            <g v-for="(group, index) in preview.boxGroups" :key="group.label">
              <line
                :x1="48 + index * 44"
                :y1="scalePreviewValue(group.min, boxRange(preview).min, boxRange(preview).max)"
                :x2="48 + index * 44"
                :y2="scalePreviewValue(group.max, boxRange(preview).min, boxRange(preview).max)"
                stroke="#3b5564"
                stroke-width="1.5"
              />
              <rect
                :x="36 + index * 44"
                :y="scalePreviewValue(group.q3, boxRange(preview).min, boxRange(preview).max)"
                width="24"
                :height="Math.max(8, scalePreviewValue(group.q1, boxRange(preview).min, boxRange(preview).max) - scalePreviewValue(group.q3, boxRange(preview).min, boxRange(preview).max))"
                rx="8"
                fill="rgba(217, 111, 68, 0.22)"
                stroke="#d96f44"
              />
              <line
                :x1="36 + index * 44"
                :y1="scalePreviewValue(group.median, boxRange(preview).min, boxRange(preview).max)"
                :x2="60 + index * 44"
                :y2="scalePreviewValue(group.median, boxRange(preview).min, boxRange(preview).max)"
                stroke="#16232d"
                stroke-width="2"
              />
            </g>
          </template>

          <template v-else-if="preview.kind === 'errorbar' && preview.errorBars">
            <g v-for="(bar, index) in preview.errorBars" :key="bar.label">
              <line
                :x1="48 + index * 44"
                :y1="scalePreviewValue(bar.low, errorRange(preview).min, errorRange(preview).max)"
                :x2="48 + index * 44"
                :y2="scalePreviewValue(bar.high, errorRange(preview).min, errorRange(preview).max)"
                stroke="#3b5564"
                stroke-width="2"
              />
              <line
                :x1="39 + index * 44"
                :y1="scalePreviewValue(bar.low, errorRange(preview).min, errorRange(preview).max)"
                :x2="57 + index * 44"
                :y2="scalePreviewValue(bar.low, errorRange(preview).min, errorRange(preview).max)"
                stroke="#3b5564"
              />
              <line
                :x1="39 + index * 44"
                :y1="scalePreviewValue(bar.high, errorRange(preview).min, errorRange(preview).max)"
                :x2="57 + index * 44"
                :y2="scalePreviewValue(bar.high, errorRange(preview).min, errorRange(preview).max)"
                stroke="#3b5564"
              />
              <circle
                :cx="48 + index * 44"
                :cy="scalePreviewValue(bar.mean, errorRange(preview).min, errorRange(preview).max)"
                r="5"
                fill="#d96f44"
              />
            </g>
          </template>

          <template v-else-if="preview.kind === 'paired-line' && preview.pairedLines">
            <g v-for="item in preview.pairedLines" :key="item.id">
              <line
                x1="74"
                :y1="scalePreviewValue(item.before, pairedRange(preview).min, pairedRange(preview).max)"
                x2="166"
                :y2="scalePreviewValue(item.after, pairedRange(preview).min, pairedRange(preview).max)"
                stroke="rgba(52, 143, 129, 0.32)"
                stroke-width="2"
              />
              <circle cx="74" :cy="scalePreviewValue(item.before, pairedRange(preview).min, pairedRange(preview).max)" r="3.5" fill="#3b5564" />
              <circle cx="166" :cy="scalePreviewValue(item.after, pairedRange(preview).min, pairedRange(preview).max)" r="3.5" fill="#d96f44" />
            </g>
          </template>

          <template v-else-if="(preview.kind === 'line' || preview.kind === 'survival' || preview.kind === 'roc') && preview.lineSeries">
            <g v-for="series in preview.lineSeries" :key="series.label">
              <path :d="buildSvgLine(series.points)" fill="none" :stroke="series.color" stroke-width="3" stroke-linecap="round" />
              <circle
                v-for="(point, index) in series.points"
                :key="`${series.label}-${index}`"
                :cx="24 + point.x * 192"
                :cy="20 + point.y * 108"
                r="3.5"
                :fill="series.color"
              />
            </g>
            <line v-if="preview.kind === 'roc'" x1="24" y1="128" x2="216" y2="20" stroke="rgba(58, 78, 90, 0.2)" stroke-dasharray="5 5" />
          </template>

          <template v-else-if="preview.kind === 'stacked-bar' && preview.stackedGroups">
            <g v-for="(group, index) in preview.stackedGroups" :key="group.label">
              <rect
                v-for="(segment, segmentIndex) in group.segments"
                :key="segment.label"
                :x="34 + index * 46"
                :y="stackedSegmentY(group.segments, segmentIndex)"
                width="26"
                :height="stackedSegmentHeight(segment.value)"
                rx="6"
                :fill="segment.color"
                opacity="0.85"
              />
            </g>
          </template>

          <template v-else-if="preview.kind === 'flow' && preview.flowLinks && preview.flowSourceLabels && preview.flowTargetLabels">
            <g v-for="link in preview.flowLinks" :key="`${link.from}-${link.to}`">
              <path
                :d="buildFlowPath(link, preview.flowSourceLabels.length, preview.flowTargetLabels.length)"
                fill="none"
                stroke="rgba(217, 111, 68, 0.34)"
                :stroke-width="flowStrokeWidth(preview.flowLinks, link.count)"
                stroke-linecap="round"
              />
            </g>
            <g v-for="label in preview.flowSourceLabels" :key="label">
              <rect x="28" :y="flowNodeY(preview.flowSourceLabels, label)" width="20" height="14" rx="7" fill="#3b5564" />
            </g>
            <g v-for="label in preview.flowTargetLabels" :key="label">
              <rect x="192" :y="flowNodeY(preview.flowTargetLabels, label)" width="20" height="14" rx="7" fill="#d96f44" />
            </g>
          </template>

          <template v-else-if="preview.kind === 'forest' && preview.forestItems">
            <line x1="120" y1="20" x2="120" y2="128" stroke="rgba(58, 78, 90, 0.22)" stroke-dasharray="5 5" />
            <g v-for="(item, index) in preview.forestItems" :key="item.label">
              <line
                :x1="forestX(item.low, forestRange(preview).min, forestRange(preview).max)"
                :y1="32 + index * 24"
                :x2="forestX(item.high, forestRange(preview).min, forestRange(preview).max)"
                :y2="32 + index * 24"
                stroke="#3b5564"
                stroke-width="2"
              />
              <circle
                :cx="forestX(item.estimate, forestRange(preview).min, forestRange(preview).max)"
                :cy="32 + index * 24"
                r="4.5"
                fill="#d96f44"
              />
            </g>
          </template>

          <template v-else-if="preview.kind === 'scatter' && preview.scatterPoints">
            <line
              v-if="preview.regressionLine"
              :x1="24 + preview.regressionLine.start.x * 192"
              :y1="20 + preview.regressionLine.start.y * 108"
              :x2="24 + preview.regressionLine.end.x * 192"
              :y2="20 + preview.regressionLine.end.y * 108"
              stroke="#d96f44"
              stroke-width="3"
            />
            <circle
              v-for="(point, index) in preview.scatterPoints"
              :key="`${preview.chartName}-${index}`"
              :cx="24 + point.x * 192"
              :cy="20 + point.y * 108"
              r="3.2"
              :fill="point.color"
              opacity="0.75"
            />
          </template>

          <template v-else-if="preview.kind === 'heatmap' && preview.heatCells">
            <rect
              v-for="cell in preview.heatCells"
              :key="`${cell.x}-${cell.y}`"
              :x="32 + cell.x * 40"
              :y="24 + cell.y * 24"
              width="34"
              height="18"
              rx="4"
              :fill="heatFill(cell.intensity)"
            />
          </template>
        </svg>
      </div>

      <div class="stats-preview-chart-role">{{ preview.chartRole }}</div>
      <p class="stats-preview-chart-caption">{{ preview.caption }}</p>
    </article>
  </div>
</template>

<script setup lang="ts">
import type { ChartPreviewCard } from '../pages/statisticsChartPreview';
import { buildFlowPath, buildSvgLine } from '../pages/statisticsChartPreview';

defineProps<{
  cards: ChartPreviewCard[];
}>();

function scalePreviewValue(value: number, min: number, max: number) {
  if (max === min) {
    return 74;
  }
  return 20 + (1 - (value - min) / (max - min)) * 108;
}

function boxRange(preview: ChartPreviewCard) {
  const values = preview.boxGroups?.flatMap((item) => [item.min, item.q1, item.median, item.q3, item.max]) ?? [0, 1];
  return {
    min: Math.min(...values),
    max: Math.max(...values)
  };
}

function errorRange(preview: ChartPreviewCard) {
  const values = preview.errorBars?.flatMap((item) => [item.low, item.mean, item.high]) ?? [0, 1];
  return {
    min: Math.min(...values),
    max: Math.max(...values)
  };
}

function pairedRange(preview: ChartPreviewCard) {
  const values = preview.pairedLines?.flatMap((item) => [item.before, item.after]) ?? [0, 1];
  return {
    min: Math.min(...values),
    max: Math.max(...values)
  };
}

function forestRange(preview: ChartPreviewCard) {
  const values = preview.forestItems?.flatMap((item) => [item.low, item.estimate, item.high, 1]) ?? [0.5, 1.5];
  return {
    min: Math.min(...values),
    max: Math.max(...values)
  };
}

function forestX(value: number, min: number, max: number) {
  if (max === min) {
    return 120;
  }
  return 24 + ((value - min) / (max - min)) * 192;
}

function stackedSegmentHeight(value: number) {
  return Math.max(10, value * 84);
}

function stackedSegmentY(
  segments: Array<{ label: string; value: number; color: string }>,
  segmentIndex: number
) {
  const below = segments.slice(segmentIndex + 1).reduce((sum, item) => sum + item.value, 0);
  return 34 + (1 - below - segments[segmentIndex].value) * 84;
}

function flowStrokeWidth(links: Array<{ count: number }>, count: number) {
  const max = Math.max(...links.map((item) => item.count), 1);
  return 3 + (count / max) * 12;
}

function flowNodeY(labels: string[], label: string) {
  const index = labels.indexOf(label);
  return 24 + index * (92 / Math.max(labels.length, 1));
}

function heatFill(intensity: number) {
  const alpha = 0.18 + intensity * 0.68;
  return `rgba(52, 143, 129, ${alpha.toFixed(3)})`;
}
</script>

<style scoped>
.stats-preview-gallery {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.stats-preview-chart-card {
  padding: 16px;
  border: 1px solid rgba(57, 77, 90, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.86);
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

@media (max-width: 980px) {
  .stats-preview-gallery {
    grid-template-columns: 1fr;
  }
}
</style>
