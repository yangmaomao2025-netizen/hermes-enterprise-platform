import type { ChartCatalogRow, ParsedDataset } from './statisticsPrototypeData';

export type PreviewKind =
  | 'box'
  | 'errorbar'
  | 'paired-line'
  | 'line'
  | 'stacked-bar'
  | 'flow'
  | 'forest'
  | 'survival'
  | 'scatter'
  | 'heatmap'
  | 'roc';

export interface PreviewPoint {
  x: number;
  y: number;
}

export interface PreviewBoxGroup {
  label: string;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
}

export interface PreviewErrorBar {
  label: string;
  mean: number;
  low: number;
  high: number;
}

export interface PreviewSeries {
  label: string;
  color: string;
  points: PreviewPoint[];
}

export interface PreviewScatterPoint extends PreviewPoint {
  color: string;
}

export interface PreviewStackedBarGroup {
  label: string;
  segments: Array<{ label: string; value: number; color: string }>;
}

export interface PreviewFlowLink {
  from: string;
  to: string;
  count: number;
  sourceIndex: number;
  targetIndex: number;
}

export interface PreviewForestItem {
  label: string;
  estimate: number;
  low: number;
  high: number;
}

export interface PreviewHeatCell {
  x: number;
  y: number;
  value: number;
  intensity: number;
}

export interface PreviewPairedLine {
  id: string;
  before: number;
  after: number;
}

export interface ChartPreviewCard {
  chartName: string;
  chartRole: string;
  chartFields: string;
  kind: PreviewKind;
  caption: string;
  valueLabel: string;
  xLabels?: string[];
  boxGroups?: PreviewBoxGroup[];
  errorBars?: PreviewErrorBar[];
  lineSeries?: PreviewSeries[];
  scatterPoints?: PreviewScatterPoint[];
  referenceLine?: number;
  regressionLine?: { start: PreviewPoint; end: PreviewPoint };
  stackedGroups?: PreviewStackedBarGroup[];
  flowSourceLabels?: string[];
  flowTargetLabels?: string[];
  flowLinks?: PreviewFlowLink[];
  forestItems?: PreviewForestItem[];
  heatLabelsX?: string[];
  heatLabelsY?: string[];
  heatCells?: PreviewHeatCell[];
  pairedLines?: PreviewPairedLine[];
}

const palette = ['#d96f44', '#348f81', '#d7a048', '#3b5564', '#9d6142', '#6585ff'];

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function toNumber(value: string | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function quantile(values: number[], q: number) {
  if (!values.length) {
    return 0;
  }
  const sorted = [...values].sort((left, right) => left - right);
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sorted[base + 1] ?? sorted[base];
  return sorted[base] + rest * (next - sorted[base]);
}

function mean(values: number[]) {
  if (!values.length) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values: number[]) {
  if (values.length <= 1) {
    return 0;
  }
  const avg = mean(values);
  const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function orderedUnique(values: string[]) {
  return values.filter((value, index) => values.indexOf(value) === index);
}

function getNumericColumns(dataset: ParsedDataset) {
  return dataset.headers.filter((header) =>
    dataset.rows.some((row) => typeof row[header] === 'string' && toNumber(row[header]) !== null)
  );
}

function getCategoryColumns(dataset: ParsedDataset) {
  return dataset.headers.filter((header) => !getNumericColumns(dataset).includes(header));
}

function getValueRange(values: number[]) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return { min: 0, max: 1 };
  }
  if (min === max) {
    return { min: min - 1, max: max + 1 };
  }
  return { min, max };
}

function formatLabel(label: string) {
  return label.split('_').join(' ');
}

function normalizeX(index: number, count: number) {
  if (count <= 1) {
    return 0.5;
  }
  return index / (count - 1);
}

function projectY(value: number, min: number, max: number) {
  if (max === min) {
    return 0.5;
  }
  return 1 - clamp((value - min) / (max - min));
}

function buildBoxPreview(chart: ChartCatalogRow, dataset: ParsedDataset): ChartPreviewCard {
  const groups: PreviewBoxGroup[] = [];
  const xField = chart.x_field;
  const yField = chart.y_field;

  if (xField.includes('|')) {
    xField.split('|').forEach((field) => {
      const values = dataset.rows.map((row) => toNumber(row[field])).filter((value): value is number => value !== null);
      groups.push({
        label: formatLabel(field),
        min: Math.min(...values),
        q1: quantile(values, 0.25),
        median: quantile(values, 0.5),
        q3: quantile(values, 0.75),
        max: Math.max(...values)
      });
    });
  } else {
    const groupLabels = orderedUnique(dataset.rows.map((row) => row[xField])).slice(0, 4);
    groupLabels.forEach((label) => {
      const values = dataset.rows
        .filter((row) => row[xField] === label)
        .map((row) => toNumber(row[yField]))
        .filter((value): value is number => value !== null);
      if (values.length) {
        groups.push({
          label: formatLabel(label),
          min: Math.min(...values),
          q1: quantile(values, 0.25),
          median: quantile(values, 0.5),
          q3: quantile(values, 0.75),
          max: Math.max(...values)
        });
      }
    });
  }

  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `${chart.x_field} → ${chart.y_field}`,
    kind: 'box',
    caption: groups.map((group) => `${group.label}中位数 ${group.median.toFixed(1)}`).join(' / '),
    valueLabel: '分布差异',
    boxGroups: groups
  };
}

function buildErrorBarPreview(chart: ChartCatalogRow, dataset: ParsedDataset): ChartPreviewCard {
  const groups = orderedUnique(dataset.rows.map((row) => row[chart.x_field])).slice(0, 4).map((label) => {
    const values = dataset.rows
      .filter((row) => row[chart.x_field] === label)
      .map((row) => toNumber(row[chart.y_field]))
      .filter((value): value is number => value !== null);
    const avg = mean(values);
    const margin = standardDeviation(values) / Math.sqrt(Math.max(values.length, 1));
    return {
      label: formatLabel(label),
      mean: avg,
      low: avg - margin,
      high: avg + margin
    };
  });

  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `${chart.x_field} → ${chart.y_field}`,
    kind: 'errorbar',
    caption: groups.map((group) => `${group.label}均值 ${group.mean.toFixed(1)}`).join(' / '),
    valueLabel: '均值与误差',
    errorBars: groups
  };
}

function buildPairedLinePreview(chart: ChartCatalogRow, dataset: ParsedDataset): ChartPreviewCard {
  const [beforeField, afterField] = chart.x_field.split('|');
  const pairedLines = dataset.rows.slice(0, 12).map((row, index) => ({
    id: row[dataset.headers[0]] || `pair-${index}`,
    before: toNumber(row[beforeField]) ?? 0,
    after: toNumber(row[afterField]) ?? 0
  }));

  const beforeMean = mean(pairedLines.map((item) => item.before));
  const afterMean = mean(pairedLines.map((item) => item.after));

  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `${beforeField} → ${afterField}`,
    kind: 'paired-line',
    caption: `前后均值 ${beforeMean.toFixed(1)} → ${afterMean.toFixed(1)}`,
    valueLabel: '个体变化',
    pairedLines
  };
}

function buildLinePreview(chart: ChartCatalogRow, dataset: ParsedDataset): ChartPreviewCard {
  const xField = chart.chart_name === '概率曲线图' ? 'age' : chart.x_field;
  const yField = chart.chart_name === '概率曲线图' ? 'complication' : chart.y_field;
  const groupingField = ['group', 'treatment_group'].find((field) => dataset.headers.includes(field));
  const xLabels = orderedUnique(dataset.rows.map((row) => row[xField]));
  const groupLabels = groupingField ? orderedUnique(dataset.rows.map((row) => row[groupingField])).slice(0, 3) : ['overall'];

  const series = groupLabels.map((label, index) => {
    const scopedRows = groupingField ? dataset.rows.filter((row) => row[groupingField] === label) : dataset.rows;
    let points: PreviewPoint[];

    if (chart.chart_name === '概率曲线图') {
      const sorted = [...scopedRows]
        .map((row) => ({
          x: toNumber(row.age),
          y: row.complication === 'yes' ? 1 : 0
        }))
        .filter((item): item is { x: number; y: number } => item.x !== null)
        .sort((left, right) => left.x - right.x);
      const bucketSize = Math.max(10, Math.floor(sorted.length / 5));
      points = Array.from({ length: Math.ceil(sorted.length / bucketSize) }, (_, bucketIndex) => {
        const chunk = sorted.slice(bucketIndex * bucketSize, (bucketIndex + 1) * bucketSize);
        return {
          x: mean(chunk.map((item) => item.x)),
          y: mean(chunk.map((item) => item.y))
        };
      });
    } else {
      points = xLabels.map((xLabel) => {
        const values = scopedRows
          .filter((row) => row[xField] === xLabel)
          .map((row) => toNumber(row[yField]))
          .filter((value): value is number => value !== null);
        return {
          x: xLabels.indexOf(xLabel),
          y: mean(values)
        };
      });
    }

    return {
      label: formatLabel(label),
      color: palette[index % palette.length],
      points
    };
  });

  const allY = series.flatMap((item) => item.points.map((point) => point.y));
  const range = getValueRange(allY);
  const normalizedSeries = series.map((item) => ({
    ...item,
    points: item.points.map((point, pointIndex) => ({
      x: chart.chart_name === '概率曲线图' ? normalizeX(pointIndex, item.points.length) : normalizeX(point.x, Math.max(xLabels.length, 2)),
      y: projectY(point.y, range.min, range.max)
    }))
  }));

  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `${chart.x_field} → ${chart.y_field}`,
    kind: 'line',
    caption: chart.chart_name === '概率曲线图' ? '按年龄分箱后的并发症预测概率' : '按时间或分组维度聚合后的均值趋势',
    valueLabel: chart.chart_name === '概率曲线图' ? '预测概率' : '均值趋势',
    xLabels: chart.chart_name === '概率曲线图' ? ['低', '中', '高'] : xLabels.slice(0, 6).map(formatLabel),
    lineSeries: normalizedSeries
  };
}

function buildStackedBarPreview(chart: ChartCatalogRow, dataset: ParsedDataset): ChartPreviewCard {
  const xLabels = orderedUnique(dataset.rows.map((row) => row[chart.x_field])).slice(0, 4);
  const segmentLabels = orderedUnique(dataset.rows.map((row) => row[chart.y_field])).slice(0, 4);
  const stackedGroups = xLabels.map((label) => {
    const total = dataset.rows.filter((row) => row[chart.x_field] === label).length;
    return {
      label: formatLabel(label),
      segments: segmentLabels.map((segmentLabel, index) => {
        const value = dataset.rows.filter(
          (row) => row[chart.x_field] === label && row[chart.y_field] === segmentLabel
        ).length;
        return {
          label: formatLabel(segmentLabel),
          value: total ? value / total : 0,
          color: palette[index % palette.length]
        };
      })
    };
  });

  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `${chart.x_field} → ${chart.y_field}`,
    kind: 'stacked-bar',
    caption: `${xLabels.length} 组构成比对比，适合看分类结局差异`,
    valueLabel: '构成比',
    stackedGroups
  };
}

function buildFlowPreview(chart: ChartCatalogRow, dataset: ParsedDataset): ChartPreviewCard {
  const sourceLabels = orderedUnique(dataset.rows.map((row) => row[chart.x_field]));
  const targetLabels = orderedUnique(dataset.rows.map((row) => row[chart.y_field]));
  const flowLinks = sourceLabels.flatMap((sourceLabel, sourceIndex) =>
    targetLabels
      .map((targetLabel, targetIndex) => ({
        from: formatLabel(sourceLabel),
        to: formatLabel(targetLabel),
        count: dataset.rows.filter(
          (row) => row[chart.x_field] === sourceLabel && row[chart.y_field] === targetLabel
        ).length,
        sourceIndex,
        targetIndex
      }))
      .filter((item) => item.count > 0)
  );

  const totalFlow = flowLinks.reduce((sum, item) => sum + item.count, 0);

  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `${chart.x_field} → ${chart.y_field}`,
    kind: 'flow',
    caption: `共 ${totalFlow} 条配对迁移记录，适合讲变化方向`,
    valueLabel: '迁移流向',
    flowSourceLabels: sourceLabels.map(formatLabel),
    flowTargetLabels: targetLabels.map(formatLabel),
    flowLinks
  };
}

function computeBinaryRatio(successA: number, totalA: number, successB: number, totalB: number) {
  const a = successA + 0.5;
  const b = totalA - successA + 0.5;
  const c = successB + 0.5;
  const d = totalB - successB + 0.5;
  return (c / d) / (a / b);
}

function buildForestPreview(chart: ChartCatalogRow, dataset: ParsedDataset): ChartPreviewCard {
  const outcomeField = dataset.headers.includes('complication') ? 'complication' : 'event';
  const predictors = dataset.headers.filter(
    (field) => !['patient_id', 'subject_id', 'case_id', outcomeField, 'time_months'].includes(field)
  );
  const items = predictors.slice(0, 4).map((field) => {
    const numeric = dataset.rows.every((row) => row[field] !== '' && toNumber(row[field]) !== null);
    let estimate = 1;

    if (numeric) {
      const values = dataset.rows.map((row) => toNumber(row[field]) ?? 0);
      const threshold = quantile(values, 0.5);
      const lowRows = dataset.rows.filter((row) => (toNumber(row[field]) ?? 0) <= threshold);
      const highRows = dataset.rows.filter((row) => (toNumber(row[field]) ?? 0) > threshold);
      const lowSuccess = lowRows.filter((row) => row[outcomeField] === 'yes' || row[outcomeField] === '1' || row[outcomeField] === 1 as unknown as string).length;
      const highSuccess = highRows.filter((row) => row[outcomeField] === 'yes' || row[outcomeField] === '1' || row[outcomeField] === 1 as unknown as string).length;
      estimate = computeBinaryRatio(lowSuccess, lowRows.length, highSuccess, highRows.length);
    } else {
      const categories = orderedUnique(dataset.rows.map((row) => row[field])).slice(0, 2);
      const rowsA = dataset.rows.filter((row) => row[field] === categories[0]);
      const rowsB = dataset.rows.filter((row) => row[field] === categories[1]);
      const successA = rowsA.filter((row) => row[outcomeField] === 'yes' || row[outcomeField] === '1').length;
      const successB = rowsB.filter((row) => row[outcomeField] === 'yes' || row[outcomeField] === '1').length;
      estimate = computeBinaryRatio(successA, rowsA.length, successB, rowsB.length);
    }

    return {
      label: formatLabel(field),
      estimate,
      low: Math.max(0.45, estimate * 0.75),
      high: estimate * 1.28
    };
  });

  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `${predictors.slice(0, 4).join(', ')} → ${outcomeField}`,
    kind: 'forest',
    caption: `基于原始样例数据估算的 ${chart.chart_name.includes('HR') ? '风险比' : '优势比'} 预览`,
    valueLabel: chart.chart_name.includes('HR') ? 'HR proxy' : 'OR proxy',
    forestItems: items
  };
}

function buildSurvivalPreview(chart: ChartCatalogRow, dataset: ParsedDataset): ChartPreviewCard {
  const groupingField = dataset.headers.includes('treatment_group') ? 'treatment_group' : 'stage';
  const groupLabels = orderedUnique(dataset.rows.map((row) => row[groupingField])).slice(0, 3);

  const series = groupLabels.map((label, index) => {
    const rows = dataset.rows
      .filter((row) => row[groupingField] === label)
      .map((row) => ({
        time: toNumber(row.time_months) ?? 0,
        event: Number(row.event)
      }))
      .sort((left, right) => left.time - right.time);
    const eventTimes = orderedUnique(rows.filter((row) => row.event === 1).map((row) => row.time.toFixed(2))).map(Number);
    let survival = 1;
    const points: PreviewPoint[] = [{ x: 0, y: 0 }];
    eventTimes.forEach((time) => {
      const atRisk = rows.filter((row) => row.time >= time).length;
      const events = rows.filter((row) => row.time === time && row.event === 1).length;
      survival *= 1 - events / Math.max(atRisk, 1);
      points.push({ x: time, y: 1 - survival });
    });
    const xRange = getValueRange(points.map((point) => point.x));
    return {
      label: formatLabel(label),
      color: palette[index % palette.length],
      points: points.map((point) => ({
        x: clamp((point.x - xRange.min) / (xRange.max - xRange.min || 1)),
        y: point.y
      }))
    };
  });

  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `time_months → survival_probability`,
    kind: 'survival',
    caption: '按治疗组估计的生存概率下降曲线',
    valueLabel: '生存概率',
    lineSeries: series
  };
}

function linearRegression(points: Array<{ x: number; y: number }>) {
  const xMean = mean(points.map((point) => point.x));
  const yMean = mean(points.map((point) => point.y));
  const numerator = points.reduce((sum, point) => sum + (point.x - xMean) * (point.y - yMean), 0);
  const denominator = points.reduce((sum, point) => sum + (point.x - xMean) ** 2, 0) || 1;
  const slope = numerator / denominator;
  const intercept = yMean - slope * xMean;
  return { slope, intercept };
}

function buildScatterPreview(chart: ChartCatalogRow, dataset: ParsedDataset): ChartPreviewCard {
  const numericColumns = getNumericColumns(dataset).filter((field) => !field.endsWith('_id'));
  let xField = chart.x_field;
  let yField = chart.y_field;

  if (!dataset.headers.includes(xField) || !dataset.headers.includes(yField)) {
    [xField, yField] = numericColumns.slice(0, 2);
  }

  const rawPoints =
    chart.chart_name === '残差图'
      ? dataset.rows
          .map((row) => ({
            x: toNumber(row.baseline_bp),
            y: toNumber(row.followup_bp)
          }))
          .filter((point): point is { x: number; y: number } => point.x !== null && point.y !== null)
      : dataset.rows
          .map((row) => ({
            x: toNumber(row[xField]),
            y: toNumber(row[yField])
          }))
          .filter((point): point is { x: number; y: number } => point.x !== null && point.y !== null);

  const sample = rawPoints.slice(0, 36);
  const baseModel = linearRegression(sample);
  const scatterSource =
    chart.chart_name === '残差图'
      ? sample.map((point) => {
          const fitted = baseModel.slope * point.x + baseModel.intercept;
          return { x: fitted, y: point.y - fitted };
        })
      : sample;

  const xRange = getValueRange(scatterSource.map((point) => point.x));
  const yRange = getValueRange(scatterSource.map((point) => point.y));
  const scatterPoints = scatterSource.map((point) => ({
    x: clamp((point.x - xRange.min) / (xRange.max - xRange.min || 1)),
    y: projectY(point.y, yRange.min, yRange.max),
    color: '#348f81'
  }));

  const regressionPoints =
    chart.chart_name === '残差图'
      ? {
          start: { x: 0, y: projectY(0, yRange.min, yRange.max) },
          end: { x: 1, y: projectY(0, yRange.min, yRange.max) }
        }
      : {
          start: {
            x: 0,
            y: projectY(baseModel.slope * xRange.min + baseModel.intercept, yRange.min, yRange.max)
          },
          end: {
            x: 1,
            y: projectY(baseModel.slope * xRange.max + baseModel.intercept, yRange.min, yRange.max)
          }
        };

  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `${xField} → ${yField}`,
    kind: 'scatter',
    caption: chart.chart_name === '残差图' ? '回归残差围绕 0 线分布' : '从样例数据抽样绘制的散点关系',
    valueLabel: chart.chart_name === '残差图' ? '残差' : '散点关系',
    scatterPoints,
    regressionLine: regressionPoints,
    referenceLine: chart.chart_name === '残差图' ? regressionPoints.start.y : undefined
  };
}

function correlation(valuesA: number[], valuesB: number[]) {
  const meanA = mean(valuesA);
  const meanB = mean(valuesB);
  const numerator = valuesA.reduce((sum, value, index) => sum + (value - meanA) * (valuesB[index] - meanB), 0);
  const denominator = Math.sqrt(
    valuesA.reduce((sum, value) => sum + (value - meanA) ** 2, 0) *
      valuesB.reduce((sum, value) => sum + (value - meanB) ** 2, 0)
  );
  return denominator ? numerator / denominator : 0;
}

function buildHeatmapPreview(chart: ChartCatalogRow, dataset: ParsedDataset): ChartPreviewCard {
  if (chart.chart_name === '相关矩阵热图') {
    const numericColumns = getNumericColumns(dataset).filter((field) => !field.endsWith('_id')).slice(0, 4);
    const heatCells: PreviewHeatCell[] = [];
    numericColumns.forEach((rowField, rowIndex) => {
      numericColumns.forEach((columnField, columnIndex) => {
        const paired = dataset.rows
          .map((row) => ({
            a: toNumber(row[rowField]),
            b: toNumber(row[columnField])
          }))
          .filter((item): item is { a: number; b: number } => item.a !== null && item.b !== null);
        const value = correlation(
          paired.map((item) => item.a),
          paired.map((item) => item.b)
        );
        heatCells.push({
          x: columnIndex,
          y: rowIndex,
          value,
          intensity: Math.abs(value)
        });
      });
    });

    return {
      chartName: chart.chart_name,
      chartRole: chart.chart_role,
      chartFields: numericColumns.join(' / '),
      kind: 'heatmap',
      caption: '相关矩阵适合一次浏览多个变量的方向与强度',
      valueLabel: '相关强度',
      heatLabelsX: numericColumns.map(formatLabel),
      heatLabelsY: numericColumns.map(formatLabel),
      heatCells
    };
  }

  const xLabels = orderedUnique(dataset.rows.map((row) => row[chart.x_field])).slice(0, 4);
  const yLabels = orderedUnique(dataset.rows.map((row) => row[chart.y_field])).slice(0, 4);
  const maxCount = Math.max(
    ...xLabels.flatMap((xLabel) =>
      yLabels.map(
        (yLabel) => dataset.rows.filter((row) => row[chart.x_field] === xLabel && row[chart.y_field] === yLabel).length
      )
    ),
    1
  );
  const heatCells = yLabels.flatMap((yLabel, rowIndex) =>
    xLabels.map((xLabel, columnIndex) => {
      const value = dataset.rows.filter((row) => row[chart.x_field] === xLabel && row[chart.y_field] === yLabel).length;
      return {
        x: columnIndex,
        y: rowIndex,
        value,
        intensity: value / maxCount
      };
    })
  );

  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `${chart.x_field} ↔ ${chart.y_field}`,
    kind: 'heatmap',
    caption: '把列联结果压成矩阵，更容易看集中在哪些格子',
    valueLabel: '频数矩阵',
    heatLabelsX: xLabels.map(formatLabel),
    heatLabelsY: yLabels.map(formatLabel),
    heatCells
  };
}

function buildRocPreview(chart: ChartCatalogRow, dataset: ParsedDataset): ChartPreviewCard {
  const statusField = dataset.headers.includes('disease_status') ? 'disease_status' : 'event';
  const markerField = dataset.headers.includes('biomarker_value')
    ? 'biomarker_value'
    : getNumericColumns(dataset).find((field) => field !== 'time_months') || dataset.headers[1];
  const rows = dataset.rows
    .map((row) => ({
      status: Number(row[statusField]),
      marker: toNumber(row[markerField]) ?? 0
    }))
    .sort((left, right) => right.marker - left.marker);
  const thresholds = orderedUnique(rows.map((row) => row.marker.toFixed(2))).map(Number).slice(0, 18);
  const positives = rows.filter((row) => row.status === 1).length || 1;
  const negatives = rows.filter((row) => row.status === 0).length || 1;
  const points: PreviewPoint[] = [{ x: 0, y: 1 }];

  thresholds.forEach((threshold) => {
    const tp = rows.filter((row) => row.marker >= threshold && row.status === 1).length;
    const fp = rows.filter((row) => row.marker >= threshold && row.status === 0).length;
    points.push({
      x: fp / negatives,
      y: 1 - tp / positives
    });
  });

  points.push({ x: 1, y: 0 });

  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `${markerField} → ${statusField}`,
    kind: 'roc',
    caption: '阈值变化带来的灵敏度 / 特异度权衡',
    valueLabel: 'AUC 预览',
    lineSeries: [
      {
        label: 'ROC',
        color: '#d96f44',
        points
      }
    ]
  };
}

function fallbackPreview(chart: ChartCatalogRow): ChartPreviewCard {
  return {
    chartName: chart.chart_name,
    chartRole: chart.chart_role,
    chartFields: `${chart.x_field} → ${chart.y_field}`,
    kind: 'line',
    caption: '当前图表暂用通用结构预览表示',
    valueLabel: '结构预览',
    lineSeries: [
      {
        label: 'preview',
        color: '#3b5564',
        points: [
          { x: 0, y: 0.8 },
          { x: 0.4, y: 0.5 },
          { x: 0.7, y: 0.45 },
          { x: 1, y: 0.2 }
        ]
      }
    ]
  };
}

export function buildChartPreviewCards(charts: ChartCatalogRow[], dataset: ParsedDataset) {
  return charts.map((chart) => {
    if (chart.chart_name.includes('箱线图') || chart.chart_name === '小提琴图') {
      return buildBoxPreview(chart, dataset);
    }
    if (chart.chart_name === '均值误差棒图') {
      return buildErrorBarPreview(chart, dataset);
    }
    if (chart.chart_name === '配对连线图') {
      return buildPairedLinePreview(chart, dataset);
    }
    if (
      ['折线图', '交互作用图', '概率曲线图'].includes(chart.chart_name)
    ) {
      return buildLinePreview(chart, dataset);
    }
    if (['堆叠柱状图', '2x2列联图', '马赛克图'].includes(chart.chart_name)) {
      return buildStackedBarPreview(chart, dataset);
    }
    if (['前后分类流向图', 'Sankey图'].includes(chart.chart_name)) {
      return buildFlowPreview(chart, dataset);
    }
    if (['OR森林图', 'HR森林图'].includes(chart.chart_name)) {
      return buildForestPreview(chart, dataset);
    }
    if (chart.chart_name === 'Kaplan-Meier生存曲线') {
      return buildSurvivalPreview(chart, dataset);
    }
    if (['散点图', '散点图+回归线', '残差图'].includes(chart.chart_name)) {
      return buildScatterPreview(chart, dataset);
    }
    if (['相关矩阵热图', '一致性热图', '配对列联热图'].includes(chart.chart_name)) {
      return buildHeatmapPreview(chart, dataset);
    }
    if (chart.chart_name === 'ROC曲线') {
      return buildRocPreview(chart, dataset);
    }
    return fallbackPreview(chart);
  });
}

export function buildSvgLine(points: PreviewPoint[]) {
  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${24 + point.x * 192} ${20 + point.y * 108}`)
    .join(' ');
}

export function buildFlowPath(link: PreviewFlowLink, sourceCount: number, targetCount: number) {
  const startX = 56;
  const endX = 184;
  const startY = 28 + ((link.sourceIndex + 0.5) / Math.max(sourceCount, 1)) * 92;
  const endY = 28 + ((link.targetIndex + 0.5) / Math.max(targetCount, 1)) * 92;
  return `M ${startX} ${startY} C 96 ${startY}, 144 ${endY}, ${endX} ${endY}`;
}
