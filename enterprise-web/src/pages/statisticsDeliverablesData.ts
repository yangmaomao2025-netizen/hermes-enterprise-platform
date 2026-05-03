import { buildChartPreviewCards } from './statisticsChartPreview';
import { statisticsPrototypeScenarios, type StatisticsScenario } from './statisticsPrototypeData';

export interface ExportOption {
  id: string;
  title: string;
  format: string;
  summary: string;
  includes: string[];
  bestFor: string;
  eta: string;
  tone: 'coral' | 'teal' | 'amber' | 'ink';
}

export interface DeliveryBundleItem {
  id: string;
  name: string;
  type: string;
  size: string;
  status: 'ready' | 'generating' | 'queued';
}

export interface DeliverableRouteItem {
  to: string;
  label: string;
  eyebrow: string;
  summary: string;
}

export const deliverableRoutes: DeliverableRouteItem[] = [
  {
    to: '/webchat/statistics-delivery-center',
    label: '交付总览',
    eyebrow: '入口',
    summary: '先看本次场景会交付什么，再决定先做图表、报告还是导出。'
  },
  {
    to: '/webchat/statistics-chart-studio',
    label: '图表产出',
    eyebrow: 'Step 01',
    summary: '按推荐方法生成图表清单、缩略图、文件命名与投递目标。'
  },
  {
    to: '/webchat/statistics-report-showcase',
    label: '报告预览',
    eyebrow: 'Step 02',
    summary: '把图表与统计结论拼成一页式汇报材料和研究摘要。'
  },
  {
    to: '/webchat/statistics-export-workbench',
    label: '导出中心',
    eyebrow: 'Step 03',
    summary: '按交付格式打包图表、报告、数据与渲染 schema。'
  }
];

export const exportOptions: ExportOption[] = [
  {
    id: 'word-report',
    title: '研究报告（Word）',
    format: '.docx',
    summary: '适合提交课题组、伦理材料或论文附录，保留图表说明与方法解释。',
    includes: ['封面与摘要', '统计方法说明', '图表与结论段落', '局限性与风险提醒'],
    bestFor: '正式文档流转',
    eta: '约 15 秒',
    tone: 'coral'
  },
  {
    id: 'ppt-briefing',
    title: '汇报稿（PPT）',
    format: '.pptx',
    summary: '适合例会和课题答辩，图表比例更大，文字更收敛。',
    includes: ['封面', '研究设计页', '关键图表页', '建议与后续计划'],
    bestFor: '汇报演示',
    eta: '约 10 秒',
    tone: 'amber'
  },
  {
    id: 'markdown-pack',
    title: '分析摘要（Markdown）',
    format: '.md',
    summary: '适合在 AI 工作流和知识库里继续流转，也方便版本管理。',
    includes: ['结构化摘要', '方法推荐', '图表占位', '导出记录'],
    bestFor: '智能体工作流',
    eta: '约 3 秒',
    tone: 'ink'
  },
  {
    id: 'figure-bundle',
    title: '图表打包（PNG/SVG）',
    format: '.zip',
    summary: '单独导出图表素材和命名规范，方便塞进论文、PPT 或后台系统。',
    includes: ['高清 PNG', '可编辑 SVG', '图注清单', '配色说明'],
    bestFor: '设计与排版协同',
    eta: '约 8 秒',
    tone: 'teal'
  },
  {
    id: 'data-api',
    title: '数据与元数据（CSV/JSON）',
    format: '.zip / API',
    summary: '导出图表数据、字段字典与前端渲染 schema，方便继续二次开发。',
    includes: ['原始样例 CSV', '图表数据 JSON', '字段映射', '渲染 schema'],
    bestFor: '前端/接口联调',
    eta: '约 5 秒',
    tone: 'ink'
  }
];

export function scenarioChartAssets(scenario: StatisticsScenario) {
  return buildChartPreviewCards(scenario.charts, scenario.dataset).map((card, index) => ({
    id: `${scenario.id}-${index}`,
    title: card.chartName,
    caption: card.caption,
    role: card.chartRole,
    fields: card.chartFields,
    suggestedFileName: `${scenario.id}-${index + 1}-${card.chartName}.png`,
    exportTargets: exportOptions
      .filter((option) =>
        option.id === 'figure-bundle' ||
        option.id === 'ppt-briefing' ||
        option.id === 'word-report' ||
        (card.chartName === 'ROC曲线' && option.id === 'markdown-pack')
      )
      .map((option) => option.title),
    card
  }));
}

export function scenarioDeliveryBundle(scenario: StatisticsScenario): DeliveryBundleItem[] {
  const chartAssets = scenarioChartAssets(scenario);
  return [
    {
      id: `${scenario.id}-summary`,
      name: `${scenario.title}-统计摘要.md`,
      type: 'Markdown',
      size: '18 KB',
      status: 'ready'
    },
    {
      id: `${scenario.id}-report`,
      name: `${scenario.title}-研究报告.docx`,
      type: 'Word',
      size: '1.2 MB',
      status: 'ready'
    },
    {
      id: `${scenario.id}-slides`,
      name: `${scenario.title}-汇报稿.pptx`,
      type: 'PPT',
      size: '2.4 MB',
      status: 'generating'
    },
    {
      id: `${scenario.id}-figures`,
      name: `${scenario.title}-图表素材.zip`,
      type: 'Zip',
      size: `${Math.max(3, chartAssets.length * 2)}.8 MB`,
      status: 'queued'
    },
    {
      id: `${scenario.id}-data`,
      name: `${scenario.title}-render-schema.json`,
      type: 'JSON',
      size: '24 KB',
      status: 'ready'
    }
  ];
}

export function reportNarrative(scenario: StatisticsScenario) {
  return {
    headline: `${scenario.title}：${scenario.method.method_name} 推荐结果已完成`,
    summary: `系统根据 ${scenario.formPreset.studyType}、${scenario.formPreset.outcomeType} 和 ${scenario.formPreset.grouping} 自动命中 ${scenario.method.method_name}，并已生成图表建议与导出交付方案。`,
    findings: [
      `主推荐方法为 ${scenario.method.method_name}，重点回答“${scenario.method.primary_question}”。`,
      `优先图表包括 ${scenario.method.recommended_charts.join('、')}，适合支撑当前研究场景的结果表达。`,
      `已准备导出 ${scenario.dataset.fileName} 对应的数据样例和图表素材包。`
    ]
  };
}

export const defaultDeliverableScenario = statisticsPrototypeScenarios[0];
