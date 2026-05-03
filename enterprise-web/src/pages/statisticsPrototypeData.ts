import knowledgeBaseData from '../../docs/statistics-agent-sample-data/statistics_agent_knowledge_base.json';
import chartCatalogRaw from '../../docs/statistics-agent-sample-data/chart_catalog.csv?raw';
import dataset01Raw from '../../docs/statistics-agent-sample-data/01_independent_t_test_blood_pressure.csv?raw';
import dataset02Raw from '../../docs/statistics-agent-sample-data/02_paired_t_test_hba1c.csv?raw';
import dataset03Raw from '../../docs/statistics-agent-sample-data/03_anova_three_drug_response.csv?raw';
import dataset04Raw from '../../docs/statistics-agent-sample-data/04_repeated_measures_blood_pressure.csv?raw';
import dataset05Raw from '../../docs/statistics-agent-sample-data/05_nonparametric_pain_scores.csv?raw';
import dataset06Raw from '../../docs/statistics-agent-sample-data/06_chi_square_treatment_outcome.csv?raw';
import dataset07Raw from '../../docs/statistics-agent-sample-data/07_fisher_exact_small_sample.csv?raw';
import dataset08Raw from '../../docs/statistics-agent-sample-data/08_mcnemar_binary_paired.csv?raw';
import dataset09Raw from '../../docs/statistics-agent-sample-data/09_logistic_regression_complication.csv?raw';
import dataset10Raw from '../../docs/statistics-agent-sample-data/10_cox_survival_time.csv?raw';
import dataset11Raw from '../../docs/statistics-agent-sample-data/11_linear_regression_followup_bp.csv?raw';
import dataset12Raw from '../../docs/statistics-agent-sample-data/12_correlation_pearson_spearman.csv?raw';
import dataset13Raw from '../../docs/statistics-agent-sample-data/13_kappa_rater_agreement.csv?raw';
import dataset14Raw from '../../docs/statistics-agent-sample-data/14_roc_diagnostic_test.csv?raw';
import dataset15Raw from '../../docs/statistics-agent-sample-data/15_mcnemar_bowker_multiclass.csv?raw';

export interface KnowledgeMethod {
  method_name: string;
  aliases: string[];
  dataset_file: string;
  research_types: string[];
  outcome_type: string;
  key_conditions: string[];
  primary_question: string;
  recommended_charts: string[];
  alternative_methods: string[];
  common_outputs: string[];
  cautions: string[];
}

interface KnowledgeBase {
  agent_name: string;
  agent_scope: string;
  decision_order: string[];
  methods: KnowledgeMethod[];
}

export interface ChartCatalogRow {
  method_name: string;
  dataset_file: string;
  chart_name: string;
  chart_role: string;
  x_field: string;
  y_field: string;
  suitable_when: string;
  not_suitable_when: string;
}

export interface ParsedDataset {
  fileName: string;
  headers: string[];
  rows: Array<Record<string, string>>;
}

export interface ScenarioFormPreset {
  studyType: string;
  objective: string;
  outcomeType: string;
  grouping: string;
  repeatedMeasure: string;
  distribution: string;
  sampleSize: string;
  confounding: string;
}

export interface StatisticsScenario {
  id: string;
  title: string;
  shortLabel: string;
  methodName: string;
  tone: 'coral' | 'teal' | 'amber' | 'ink';
  useCase: string;
  question: string;
  storyline: string;
  walkthrough: string[];
  chartFocus: string;
  formPreset: ScenarioFormPreset;
  dataset: ParsedDataset;
  method: KnowledgeMethod;
  charts: ChartCatalogRow[];
}

interface ScenarioDefinition {
  id: string;
  title: string;
  shortLabel: string;
  methodName: string;
  tone: 'coral' | 'teal' | 'amber' | 'ink';
  useCase: string;
  question: string;
  storyline: string;
  walkthrough: string[];
  chartFocus: string;
  formPreset: ScenarioFormPreset;
}

const datasetSourceMap: Record<string, string> = {
  '01_independent_t_test_blood_pressure.csv': dataset01Raw,
  '02_paired_t_test_hba1c.csv': dataset02Raw,
  '03_anova_three_drug_response.csv': dataset03Raw,
  '04_repeated_measures_blood_pressure.csv': dataset04Raw,
  '05_nonparametric_pain_scores.csv': dataset05Raw,
  '06_chi_square_treatment_outcome.csv': dataset06Raw,
  '07_fisher_exact_small_sample.csv': dataset07Raw,
  '08_mcnemar_binary_paired.csv': dataset08Raw,
  '09_logistic_regression_complication.csv': dataset09Raw,
  '10_cox_survival_time.csv': dataset10Raw,
  '11_linear_regression_followup_bp.csv': dataset11Raw,
  '12_correlation_pearson_spearman.csv': dataset12Raw,
  '13_kappa_rater_agreement.csv': dataset13Raw,
  '14_roc_diagnostic_test.csv': dataset14Raw,
  '15_mcnemar_bowker_multiclass.csv': dataset15Raw
};

function parseCsvLine(line: string) {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const nextChar = line[index + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === ',' && !inQuotes) {
      cells.push(current);
      current = '';
      continue;
    }

    current += char;
  }

  cells.push(current);
  return cells;
}

function parseCsv(raw: string, fileName: string): ParsedDataset {
  const normalized = raw.replace(/^\uFEFF/, '').trim();
  const lines = normalized.split(/\r?\n/).filter(Boolean);
  const headers = parseCsvLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    return headers.reduce<Record<string, string>>((record, header, index) => {
      record[header] = values[index] ?? '';
      return record;
    }, {});
  });

  return {
    fileName,
    headers,
    rows
  };
}

function parseChartCatalog(raw: string) {
  const parsed = parseCsv(raw, 'chart_catalog.csv');
  return parsed.rows.map((row) => ({
    method_name: row.method_name,
    dataset_file: row.dataset_file,
    chart_name: row.chart_name,
    chart_role: row.chart_role,
    x_field: row.x_field,
    y_field: row.y_field,
    suitable_when: row.suitable_when,
    not_suitable_when: row.not_suitable_when
  }));
}

const knowledgeBase = knowledgeBaseData as KnowledgeBase;
const chartCatalog = parseChartCatalog(chartCatalogRaw);

const datasetMap = Object.fromEntries(
  Object.entries(datasetSourceMap).map(([fileName, raw]) => [fileName, parseCsv(raw, fileName)])
) as Record<string, ParsedDataset>;

const methodMap = Object.fromEntries(
  knowledgeBase.methods.map((method) => [method.method_name, method])
) as Record<string, KnowledgeMethod>;

const scenarioDefinitions: ScenarioDefinition[] = [
  {
    id: 'independent-t',
    title: '两组降压疗效比较',
    shortLabel: '两组均值',
    methodName: '独立样本t检验',
    tone: 'coral',
    useCase: '随机对照试验 / 连续变量 / 两组独立样本',
    question: '比较干预组和对照组末次收缩压均值是否存在差异。',
    storyline: '研究者上传两组末次血压数据，希望智能体快速判断应该做哪种均值比较，并顺手推荐可视化图表。',
    walkthrough: ['导入两组独立样本', '确认连续变量近似正态', '输出 t 检验与箱线图建议'],
    chartFocus: '用箱线图先看分布和异常值，再用误差棒图强调组均值差异。',
    formPreset: {
      studyType: '随机对照试验',
      objective: '比较两组均值差异',
      outcomeType: '连续变量',
      grouping: '两组独立样本',
      repeatedMeasure: '否',
      distribution: '近似正态',
      sampleSize: '72例',
      confounding: '否'
    }
  },
  {
    id: 'paired-t',
    title: '糖化血红蛋白前后对比',
    shortLabel: '前后变化',
    methodName: '配对样本t检验',
    tone: 'teal',
    useCase: '自身前后对照 / 连续变量 / 配对样本',
    question: '比较同一批患者治疗前后 HbA1c 是否显著下降。',
    storyline: '研究者希望分析随访前后差值，智能体需要识别这是配对设计而不是两组独立比较。',
    walkthrough: ['识别前后对照结构', '检查差值分布', '输出配对 t 检验与连线图'],
    chartFocus: '配对连线图最能体现个体变化方向，辅以前后箱线图展示总体变化。',
    formPreset: {
      studyType: '自身前后对照研究',
      objective: '比较同一对象前后均值差异',
      outcomeType: '连续变量',
      grouping: '同一对象两次测量',
      repeatedMeasure: '是，2次',
      distribution: '差值近似正态',
      sampleSize: '32例',
      confounding: '否'
    }
  },
  {
    id: 'anova',
    title: '三种药物反应评分比较',
    shortLabel: '多组均值',
    methodName: '方差分析',
    tone: 'amber',
    useCase: '多组独立样本 / 连续变量 / 三组及以上',
    question: '比较三种药物方案的反应评分均值是否存在总体差异。',
    storyline: '研究者已经分成三组，希望智能体自动从 t 检验切换到 ANOVA，并提示事后比较。',
    walkthrough: ['识别三组独立样本', '判断正态和方差齐性', '输出 ANOVA 与事后比较提醒'],
    chartFocus: '多组箱线图能快速发现分布差异，误差棒图更适合会议汇报。',
    formPreset: {
      studyType: '随机对照试验',
      objective: '比较多组均值差异',
      outcomeType: '连续变量',
      grouping: '三组独立样本',
      repeatedMeasure: '否',
      distribution: '正态且方差齐',
      sampleSize: '90例',
      confounding: '否'
    }
  },
  {
    id: 'repeated-anova',
    title: '12周血压纵向随访',
    shortLabel: '时间趋势',
    methodName: '重复测量方差分析',
    tone: 'ink',
    useCase: '纵向随访 / 连续变量 / 多时间点',
    question: '分析不同治疗组在 12 周内血压下降趋势是否不同。',
    storyline: '研究者关心时间效应和组别交互，智能体需要把多时点数据识别为重复测量设计。',
    walkthrough: ['识别同一对象多时点数据', '提示时间效应和交互作用', '输出折线图与交互作用图建议'],
    chartFocus: '折线图展示趋势，交互作用图直接服务于“组别×时间”解释。',
    formPreset: {
      studyType: '纵向随访研究',
      objective: '分析时间效应和组间交互作用',
      outcomeType: '连续变量',
      grouping: '两组，多时间点重复测量',
      repeatedMeasure: '是，4次',
      distribution: '近似正态',
      sampleSize: '48名受试者 / 192条记录',
      confounding: '可选'
    }
  },
  {
    id: 'nonparametric',
    title: '疼痛评分偏态分布比较',
    shortLabel: '偏态评分',
    methodName: '非参数检验',
    tone: 'coral',
    useCase: '小样本 / 偏态分布 / 有序评分',
    question: '比较三组疼痛评分的分布差异，数据明显偏态。',
    storyline: '研究者本来想做方差分析，但智能体需要识别评分型数据和偏态分布，切换到非参数方法。',
    walkthrough: ['识别偏态和等级评分', '提示参数检验条件不满足', '输出非参数检验和小提琴图建议'],
    chartFocus: '小提琴图适合展示偏态和密度，箱线图适合医疗团队快速阅读。',
    formPreset: {
      studyType: '干预效果研究',
      objective: '比较中位数或总体分布差异',
      outcomeType: '有序分类 / 评分变量',
      grouping: '三组独立样本',
      repeatedMeasure: '否',
      distribution: '非正态，偏态明显',
      sampleSize: '78例',
      confounding: '否'
    }
  },
  {
    id: 'chi-square',
    title: '不同剂量治疗有效率比较',
    shortLabel: '率的比较',
    methodName: '卡方检验',
    tone: 'teal',
    useCase: '分类结局 / 多组频数资料',
    question: '比较安慰剂、低剂量和高剂量组的有效率是否存在差异。',
    storyline: '研究者只关心有效/无效构成比，智能体应从均值比较转到列联表分析。',
    walkthrough: ['识别频数型结局', '构造列联表', '输出卡方检验和堆叠柱状图'],
    chartFocus: '堆叠柱状图适合业务汇报，马赛克图更利于研究者看结构差异。',
    formPreset: {
      studyType: '随机对照试验',
      objective: '比较构成比或率的差异',
      outcomeType: '二分类变量',
      grouping: '三组独立样本',
      repeatedMeasure: '否',
      distribution: '不适用',
      sampleSize: '120例',
      confounding: '否'
    }
  },
  {
    id: 'fisher',
    title: '小样本检测试剂结果比较',
    shortLabel: '小样本列联',
    methodName: 'Fisher精确检验',
    tone: 'amber',
    useCase: '小样本 / 2x2列联表',
    question: '比较两种试剂在小样本中的阳性检出率差异。',
    storyline: '数据量很小，智能体需要主动提醒卡方检验不稳，改用 Fisher 精确检验。',
    walkthrough: ['识别 2x2 小样本表', '提示理论频数过小', '输出 Fisher 精确检验和 2x2 可视化'],
    chartFocus: '2x2 列联图配合小样本说明，能让推荐理由更可信。',
    formPreset: {
      studyType: '方法学比较研究',
      objective: '比较小样本阳性率差异',
      outcomeType: '二分类变量',
      grouping: '两组独立样本',
      repeatedMeasure: '否',
      distribution: '不适用',
      sampleSize: '22例',
      confounding: '否'
    }
  },
  {
    id: 'mcnemar',
    title: '干预前后二分类变化',
    shortLabel: '配对二分类',
    methodName: 'McNemar检验',
    tone: 'ink',
    useCase: '配对二分类 / 前后比较',
    question: '比较同一批患者干预前后阳性结果是否发生显著变化。',
    storyline: '研究者有前后配对二分类结果，智能体应把关注点放在不一致格子的变化上。',
    walkthrough: ['识别配对二分类数据', '强调前后变化而非构成比', '输出 McNemar 检验与流向图'],
    chartFocus: '前后分类流向图比普通柱状图更能讲清楚配对变化。',
    formPreset: {
      studyType: '自身前后对照研究',
      objective: '比较配对二分类变化',
      outcomeType: '二分类变量',
      grouping: '同一对象前后配对',
      repeatedMeasure: '是，2次',
      distribution: '不适用',
      sampleSize: '80例',
      confounding: '否'
    }
  },
  {
    id: 'logistic',
    title: '并发症风险因素识别',
    shortLabel: '风险建模',
    methodName: '逻辑回归',
    tone: 'coral',
    useCase: '二分类结局 / 多因素分析',
    question: '分析年龄、BMI、吸烟、糖尿病和治疗方式与并发症的关联。',
    storyline: '研究者希望控制混杂因素，智能体要从单因素比较升级到多因素逻辑回归。',
    walkthrough: ['识别二分类结局与多协变量', '提示可控制混杂', '输出逻辑回归和 OR 森林图'],
    chartFocus: 'OR 森林图是对外沟通主图，概率曲线适合解释单个关键变量。',
    formPreset: {
      studyType: '队列研究',
      objective: '多因素风险分析',
      outcomeType: '二分类结局',
      grouping: '多个自变量共同建模',
      repeatedMeasure: '否',
      distribution: '不要求正态',
      sampleSize: '240例',
      confounding: '是'
    }
  },
  {
    id: 'cox',
    title: '生存结局与删失数据分析',
    shortLabel: '生存分析',
    methodName: 'Cox回归',
    tone: 'teal',
    useCase: '时间-事件数据 / 生存分析',
    question: '分析不同分期和治疗方式对复发时间的影响。',
    storyline: '研究者既有事件也有删失，智能体需要识别这是时间到事件问题，而不是简单均值比较。',
    walkthrough: ['识别 time-to-event 数据', '提示删失与比例风险假设', '输出 Cox 回归与 KM 曲线'],
    chartFocus: 'Kaplan-Meier 曲线负责叙事，HR 森林图负责解释多因素结果。',
    formPreset: {
      studyType: '前瞻性队列研究',
      objective: '分析生存时间影响因素',
      outcomeType: '时间-事件数据',
      grouping: '分层 + 多因素建模',
      repeatedMeasure: '否',
      distribution: '含删失数据',
      sampleSize: '180例',
      confounding: '是'
    }
  },
  {
    id: 'linear',
    title: '连续结局的多因素回归',
    shortLabel: '连续回归',
    methodName: '线性回归',
    tone: 'amber',
    useCase: '连续结局 / 多因素线性模型',
    question: '评估基线血压、剂量、BMI 和年龄对随访血压的影响。',
    storyline: '研究者不只要相关性，还想量化每个因素对连续结局的影响幅度。',
    walkthrough: ['识别连续结局', '检查线性假设与残差诊断', '输出线性回归和散点回归图'],
    chartFocus: '散点图+回归线便于解释主效应，残差图用于诊断模型是否靠谱。',
    formPreset: {
      studyType: '队列研究',
      objective: '量化连续结局影响因素',
      outcomeType: '连续变量',
      grouping: '多个自变量共同建模',
      repeatedMeasure: '否',
      distribution: '残差近似正态',
      sampleSize: '180例',
      confounding: '是'
    }
  },
  {
    id: 'pearson',
    title: '运动时长与胆固醇相关性',
    shortLabel: '线性相关',
    methodName: 'Pearson相关',
    tone: 'ink',
    useCase: '两个连续变量 / 线性相关',
    question: '评估每周运动时长与胆固醇水平的线性相关强度。',
    storyline: '研究者想先看两个连续指标是否线性相关，智能体要控制推荐边界，避免误导成因果分析。',
    walkthrough: ['识别两个连续变量', '确认近线性关系', '输出 Pearson 相关与散点图'],
    chartFocus: '散点图是 Pearson 相关最关键的配套图，先看图再看 r 值。',
    formPreset: {
      studyType: '横断面研究',
      objective: '评估线性相关强度',
      outcomeType: '两个连续变量',
      grouping: '无分组',
      repeatedMeasure: '否',
      distribution: '近似正态且线性',
      sampleSize: '150例',
      confounding: '否'
    }
  },
  {
    id: 'spearman',
    title: '睡眠时长与疲劳评分秩相关',
    shortLabel: '秩相关',
    methodName: 'Spearman相关',
    tone: 'coral',
    useCase: '有序变量 / 非正态 / 单调相关',
    question: '评估睡眠时长与疲劳评分之间是否存在单调相关关系。',
    storyline: '一个变量带评分属性，关系不一定线性，智能体需要从 Pearson 切换到 Spearman。',
    walkthrough: ['识别评分型变量', '判断不要求正态', '输出 Spearman 相关与热图建议'],
    chartFocus: '秩相关热图适合一屏看多个变量关系，散点图适合看单对关系走势。',
    formPreset: {
      studyType: '横断面研究',
      objective: '评估单调相关强度',
      outcomeType: '连续 + 有序评分变量',
      grouping: '无分组',
      repeatedMeasure: '否',
      distribution: '非正态或非线性',
      sampleSize: '150例',
      confounding: '否'
    }
  },
  {
    id: 'kappa',
    title: '多名评价者一致性评估',
    shortLabel: '一致性',
    methodName: 'Kappa一致性检验',
    tone: 'teal',
    useCase: '分类一致性 / 评价者间一致性',
    question: '评估 3 名评价者对病理分级判断的一致性。',
    storyline: '研究者更关心评价一致性而不是差异显著性，智能体需要推荐 Kappa 而不是卡方检验。',
    walkthrough: ['识别同一对象多评价者分类', '强调一致性而非组间差异', '输出 Kappa 与热图'],
    chartFocus: '一致性热图能把“经常分歧在哪一类”直接可视化出来。',
    formPreset: {
      studyType: '信度研究',
      objective: '评估评价者一致性',
      outcomeType: '分类标签',
      grouping: '同一对象多评价者',
      repeatedMeasure: '否',
      distribution: '不适用',
      sampleSize: '120例',
      confounding: '否'
    }
  },
  {
    id: 'roc',
    title: '诊断指标效能评估',
    shortLabel: '诊断效能',
    methodName: 'ROC分析',
    tone: 'amber',
    useCase: '诊断研究 / 连续指标 / 二分类金标准',
    question: '评估生物标志物对患病状态的判别能力，并确定合理阈值。',
    storyline: '研究者关心诊断准确性而不是组均值差，智能体应主动推荐 ROC 分析和 AUC。',
    walkthrough: ['识别连续诊断指标和金标准', '提示阈值选择', '输出 ROC 曲线和 AUC'],
    chartFocus: 'ROC 曲线是诊断效能的主视图，阈值卡片适合作为报告摘要。',
    formPreset: {
      studyType: '诊断准确性研究',
      objective: '评估诊断效能并寻找截断值',
      outcomeType: '连续指标 + 二分类金标准',
      grouping: '患病 / 未患病',
      repeatedMeasure: '否',
      distribution: '不适用',
      sampleSize: '180例',
      confounding: '否'
    }
  },
  {
    id: 'bowker',
    title: '严重程度多分类前后迁移',
    shortLabel: '多分类迁移',
    methodName: 'McNemar-Bowker检验',
    tone: 'ink',
    useCase: '配对多分类 / 前后变化',
    question: '比较干预前后轻度、中度、重度分类结果是否整体发生改变。',
    storyline: '研究者的结局不是二分类而是多分类，智能体需要从 McNemar 扩展到 Bowker 检验。',
    walkthrough: ['识别配对多分类结果', '提示整体迁移显著性', '输出 Bowker 检验和 Sankey 图'],
    chartFocus: 'Sankey 图特别适合展示患者从重到轻或从轻到重的迁移路径。',
    formPreset: {
      studyType: '自身前后对照研究',
      objective: '比较配对多分类变化',
      outcomeType: '多分类变量',
      grouping: '同一对象前后配对',
      repeatedMeasure: '是，2次',
      distribution: '不适用',
      sampleSize: '110例',
      confounding: '否'
    }
  }
];

export const workflowSteps = [
  { id: 1, label: '载入场景', helper: '选择一个模拟研究案例' },
  { id: 2, label: '澄清条件', helper: '确认设计、结局与数据结构' },
  { id: 3, label: '生成推荐', helper: '输出统计方法与解释' },
  { id: 4, label: '查看样例', helper: '展示图表建议和 CSV 片段' }
];

export const studyTypeOptions = [
  '随机对照试验',
  '自身前后对照研究',
  '队列研究',
  '横断面研究',
  '诊断准确性研究',
  '纵向随访研究',
  '信度研究',
  '方法学比较研究'
];

export const objectiveOptions = [
  '比较两组均值差异',
  '比较多组均值差异',
  '分析时间效应和组间交互作用',
  '比较构成比或率的差异',
  '比较配对二分类变化',
  '比较配对多分类变化',
  '多因素风险分析',
  '分析生存时间影响因素',
  '量化连续结局影响因素',
  '评估线性相关强度',
  '评估单调相关强度',
  '评估评价者一致性',
  '评估诊断效能并寻找截断值',
  '比较中位数或总体分布差异'
];

export const outcomeOptions = [
  '连续变量',
  '两个连续变量',
  '连续 + 有序评分变量',
  '二分类变量',
  '二分类结局',
  '多分类变量',
  '有序分类 / 评分变量',
  '时间-事件数据',
  '连续指标 + 二分类金标准',
  '分类标签'
];

export const groupingOptions = [
  '无分组',
  '两组独立样本',
  '三组独立样本',
  '同一对象前后配对',
  '同一对象两次测量',
  '两组，多时间点重复测量',
  '多个自变量共同建模',
  '分层 + 多因素建模',
  '同一对象多评价者',
  '患病 / 未患病'
];

export const repeatedMeasureOptions = ['否', '是，2次', '是，4次'];
export const confoundingOptions = ['否', '可选', '是'];

export const statisticsPrototypeScenarios: StatisticsScenario[] = scenarioDefinitions.map((scenario) => {
  const method = methodMap[scenario.methodName];
  const dataset = datasetMap[method.dataset_file];
  const charts = chartCatalog.filter((entry) => entry.method_name === scenario.methodName);

  return {
    ...scenario,
    method,
    dataset,
    charts
  };
});

export const statisticsKnowledgeBase = knowledgeBase;
