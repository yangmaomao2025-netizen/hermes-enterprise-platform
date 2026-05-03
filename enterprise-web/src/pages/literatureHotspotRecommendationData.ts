export interface LiteratureSearchForm {
  researchDisease: string;
  therapyType: string;
  syndromePattern: string;
  tcmDisease: string;
  westernDisease: string;
  population: string;
  coreElements: string;
  literatureTypes: string;
  timeRange: string;
  studyDesignTypes: string;
  analysisMode: 'real_model' | 'reference_aligned';
}

export interface RecommendedPaper {
  id: string;
  title: string;
  citation: string;
  articleType: string;
  studyDesign: string;
  population: string;
  takeaway: string;
  matchReason: string;
  topicReason: string;
  outcomeReason: string;
  evidenceReason: string;
  recencyReason: string;
  source?: string;
  sourceUrl?: string;
}

export interface LiteratureHotspot {
  id: string;
  order: number;
  title: string;
  summary: string;
  focus: string;
  searchKeywords: string[];
  hotspotReasons: string[];
  papers: RecommendedPaper[];
}

export interface WordPreviewSection {
  title: string;
  paragraphs: string[];
}

export const literatureSearchFormDefaults: LiteratureSearchForm = {
  researchDisease: '特异性皮炎',
  therapyType: '中医',
  syndromePattern: '脾虚湿蕴型',
  tcmDisease: '湿疹',
  westernDisease: '特异性皮炎',
  population: '成年人',
  coreElements: '参蝉方：',
  literatureTypes: '指南、共识、核心期刊、SCI、系统评价、Meta分析、RCT、队列研究等',
  timeRange: '近5年',
  studyDesignTypes: '横断面研究、病例对照研究、队列研究、前瞻性干预研究、随机对照试验、真实世界研究',
  analysisMode: 'real_model'
};

export const literaturePriorityFramework = [
  '与研究目标匹配度：优先看疾病、人群与辨证分型是否高度一致。',
  '与指定研究方向匹配度：优先看是否真正落在当前热点与前沿机制上。',
  '与结局指标匹配度：优先看是否覆盖 EASI、IGA、瘙痒、睡眠、DLQI 等常用终点。',
  '文献类型与证据等级：指南、共识、系统评价、Meta 分析、RCT 和高质量真实世界研究优先。',
  '发表时间新近性：优先推荐近 3 年代表性成果，同时保留近 5 年关键证据。'
];

export const literatureSearchNormalizationNote =
  '当前页面保留用户表单原词“特异性皮炎”，但检索与文献归纳已按规范学术术语“特应性皮炎（Atopic Dermatitis, AD）”执行。';

export const literatureHotspots: LiteratureHotspot[] = [
  {
    id: 'guideline-endpoint',
    order: 1,
    title: '指南、共识与患者中心结局更新',
    summary:
      '近 5 年特应性皮炎研究已从“经验性控制症状”转向“证据分层、全程管理与患者中心终点”，适合作为课题背景、纳排标准和结局设置的总框架。',
    focus: '诊疗规范、药物管理、flare 定义、核心终点',
    searchKeywords: ['adult atopic dermatitis guideline', 'flare definition', 'EASI IGA itch NRS', '中国专家共识'],
    hotspotReasons: [
      '指南与共识能直接界定成人 AD 的标准治疗路径，便于后续设计中医联合干预方案。',
      '患者中心 flare 定义与瘙痒、睡眠、生活质量终点更新明显，适合开题报告构建评价体系。',
      '中外指南并读，有利于形成更贴近国内临床环境的研究方案。'
    ],
    papers: [
      {
        id: 'guideline-topical-2023',
        title: 'Guidelines of care for the management of atopic dermatitis in adults with topical therapies',
        citation: 'Sidbury R, et al. J Am Acad Dermatol. 2023;89(1):e1-e20.',
        articleType: '指南',
        studyDesign: '系统评价 + GRADE 推荐',
        population: '成人特应性皮炎',
        takeaway: '系统更新外用药、基础护理、JAK/PDE-4 外用制剂及止痒支持治疗的证据分层。',
        matchReason: '研究疾病与成人人群完全一致，可直接作为本课题的标准基础治疗背景依据。',
        topicReason: '聚焦当前临床最常用的外用治疗策略，适合界定中医内外治联合方案的对照框架。',
        outcomeReason: '覆盖 EASI、IGA、瘙痒控制和皮损改善等核心结局，便于方案评价指标对齐。',
        evidenceReason: 'AAD 指南属于高等级规范性证据，适合写入立题依据与方法学部分。',
        recencyReason: '2023 年发布，仍代表当前成人 AD 外用治疗主流实践。'
      },
      {
        id: 'guideline-systemic-2024',
        title: 'Guidelines of care for the management of atopic dermatitis in adults with phototherapy and systemic therapies',
        citation: 'Davis DMR, et al. J Am Acad Dermatol. 2024;90(2):e43-e56.',
        articleType: '指南',
        studyDesign: '系统评价 + GRADE 推荐',
        population: '成人中重度特应性皮炎',
        takeaway: '更新光疗、系统免疫调节剂、生物制剂与口服 JAK 抑制剂的推荐序列。',
        matchReason: '与成人特应性皮炎课题高度一致，尤其适合定位中重度或复发性人群的研究背景。',
        topicReason: '覆盖当前最热的系统治疗和靶向治疗路径，是比较中医联合标准系统治疗的重要参照。',
        outcomeReason: '强调疾病严重度、瘙痒、生活质量和安全性监测，结局维度较完整。',
        evidenceReason: '属于国际核心指南，可为用药路径、不良反应监测和随访节点提供依据。',
        recencyReason: '2024 年更新，能反映近年靶向药快速进入临床后的最新证据格局。'
      },
      {
        id: 'consensus-flare-2024',
        title: 'Consensus on a Patient-Centered Definition of Atopic Dermatitis Flare',
        citation: 'Drucker AM, et al. JAMA Dermatol. 2024;160(10):1099-1106.',
        articleType: '共识 / 患者报告研究',
        studyDesign: '改良 Delphi + 成人调查',
        population: '18 岁及以上 AD 成人',
        takeaway: '从患者视角明确 flare 的构成，强调瘙痒、失控感、生活受损与心理社会影响。',
        matchReason: '聚焦成人 AD 患者，与本课题目标人群一致，且可强化临床问题导向。',
        topicReason: '患者中心终点是近年热点，适合中医课题强化主观症状与复发管理价值。',
        outcomeReason: '直接支持 flare、瘙痒、睡眠与生活质量等结局的定义与量化。',
        evidenceReason: '发表于 JAMA Dermatology，方法学清晰，适合作为患者报告结局设计依据。',
        recencyReason: '2024 年文献，代表 AD 评价体系从“皮损”向“患者体验”扩展的趋势。'
      },
      {
        id: 'china-consensus-2024',
        title: '特应性皮炎治疗药物应用管理专家共识（2024版）',
        citation: '晋红中，高兴华，吴超等. 中华皮肤科杂志. 2024;57(2).',
        articleType: '专家共识',
        studyDesign: '国内专家共识',
        population: '中国特应性皮炎患者',
        takeaway: '聚焦药物应用策略、不良反应监测、特殊人群管理及国内临床落地路径。',
        matchReason: '与中国临床环境高度贴合，适合本课题落地到国内成人患者的研究设计。',
        topicReason: '涵盖生物制剂、小分子药和特殊人群管理，能与中医联合方案形成现实对照。',
        outcomeReason: '除疗效终点外，强调安全管理和长期随访，有助于完善课题观察维度。',
        evidenceReason: '国内权威学会共识，适合在开题报告中作为国内诊疗规范引用。',
        recencyReason: '2024 年版本，能够体现我国 AD 临床管理的最新共识。'
      },
      {
        id: 'review-diagnosis-treatment-2024',
        title: 'Atopic Dermatitis: A Review of Diagnosis and Treatment',
        citation: 'Jeskey J, et al. J Pediatr Pharmacol Ther. 2024;29(6):587-603.',
        articleType: '综述',
        studyDesign: '叙述性综述',
        population: 'AD 患者，含成人诊疗场景',
        takeaway: '从诊断、疾病机制、治疗和药物监测角度提供较完整的临床综述框架。',
        matchReason: '虽非仅限成人，但对 AD 诊疗全貌梳理完整，适合立项初期快速建立知识框架。',
        topicReason: '系统覆盖诊断与治疗更新，便于把握本课题与国际研究热点的接口。',
        outcomeReason: '可补充标准终点、临床分层和药物选择逻辑，利于梳理开题逻辑链。',
        evidenceReason: '适合作为综述型背景文献，与指南和共识互补。',
        recencyReason: '2024 年发表，可补充指南之外的整合性阅读入口。'
      }
    ]
  },
  {
    id: 'targeted-therapy',
    order: 2,
    title: 'IL-13 / JAK 靶向治疗与真实世界疗效比较',
    summary:
      '成人 AD 的系统治疗热点集中在 IL-4/IL-13 通路与 JAK 通路，研究正从注册试验延伸到真实世界比较、转换治疗和长期安全性。',
    focus: '生物制剂、小分子靶向药、真实世界比较、治疗切换',
    searchKeywords: ['lebrikizumab phase 3', 'upadacitinib real world', 'dupilumab tralokinumab upadacitinib cohort', 'oral JAK inhibitor AD'],
    hotspotReasons: [
      '靶向药疗效强、终点明确，是当前成人 AD 最核心的国际热点之一。',
      '真实世界队列可帮助设计中西医结合研究中的伴随治疗和亚组分析策略。',
      '对中医课题而言，靶向药时代更强调如何寻找复发控制、睡眠改善和长期管理增益。'
    ],
    papers: [
      {
        id: 'lebrikizumab-phase3-2023',
        title: 'Two Phase 3 Trials of Lebrikizumab for Moderate-to-Severe Atopic Dermatitis',
        citation: 'Silverberg JI, et al. N Engl J Med. 2023;388(12):1080-1091.',
        articleType: 'RCT',
        studyDesign: '双盲、安慰剂对照、III 期临床试验',
        population: '中重度 AD 成人及青少年',
        takeaway: '16 周时在 IGA、EASI-75、瘙痒和睡眠干扰等指标上均显示明显获益。',
        matchReason: '与中重度 AD 研究目标高度一致，且成人样本充分，可为本课题治疗效果设定提供参考。',
        topicReason: 'IL-13 靶向是当前极热方向，适合用于把握国际系统治疗趋势。',
        outcomeReason: '使用 IGA、EASI-75、瘙痒和睡眠干扰等结局，和本课题常用指标高度兼容。',
        evidenceReason: 'NEJM 发表的 III 期试验，证据等级高，适合作为国际高质量证据代表。',
        recencyReason: '2023 年发表，仍是 lebrikizumab 方向的重要基准研究。'
      },
      {
        id: 'upadacitinib-switch-2023',
        title: 'Real-world effectiveness and safety of upadacitinib for the treatment of atopic dermatitis in adult patients switched from dupilumab: A multicenter retrospective study',
        citation: 'Georgakopoulos JR, et al. J Am Acad Dermatol. 2023;89(6):1308-1311.',
        articleType: '真实世界研究',
        studyDesign: '多中心回顾性队列',
        population: '由 dupilumab 转换至 upadacitinib 的成人 AD',
        takeaway: '展示了治疗切换场景下 upadacitinib 的短期有效性与安全性，为难治或响应不足人群提供证据。',
        matchReason: '聚焦成人 AD，且更贴近临床复杂病例管理，适合为研究对象分层提供依据。',
        topicReason: '治疗切换和难治人群管理是近年热点，能够增强课题的现实临床价值。',
        outcomeReason: '可参考疾病活动度与安全性共同评估的随访方式。',
        evidenceReason: '虽为回顾性研究，但是真实世界数据对补充 RCT 外部效度非常重要。',
        recencyReason: '2023 年发表，能反映靶向药进入临床后的早期实践经验。'
      },
      {
        id: 'international-rwd-2025',
        title: 'Real-World Effectiveness and Safety of Dupilumab, Tralokinumab, and Upadacitinib in Patients with Atopic Dermatitis: A 52-Week International, Multicenter Retrospective Cohort Study',
        citation: 'Torres T, et al. Dermatol Ther (Heidelb). 2025;15(8):2295-2305.',
        articleType: '真实世界研究',
        studyDesign: '国际多中心回顾性比较队列',
        population: '接受 dupilumab、tralokinumab 或 upadacitinib 的 AD 患者',
        takeaway: '比较不同靶向药 52 周内的有效性、安全性与耐受性，强化长期管理视角。',
        matchReason: '与成人中重度 AD 长期管理高度相关，适合研究转归和维持治疗设计。',
        topicReason: '多药比较是当前临床决策热点，有助于中医联合方案确定伴随治疗路径。',
        outcomeReason: '同时评估 EASI、itch NRS 与安全性，利于构建综合评价体系。',
        evidenceReason: '大样本国际多中心真实世界研究，临床外推性强。',
        recencyReason: '2025 年发表，能反映最新一轮靶向药使用格局。'
      },
      {
        id: 'oral-jak-review-2023',
        title: 'Oral Janus kinase inhibitors for atopic dermatitis',
        citation: 'Mikhaylov D, et al. Ann Allergy Asthma Immunol. 2023;130(5):577-592.',
        articleType: '综述',
        studyDesign: '机制与临床证据综述',
        population: 'AD 系统治疗人群',
        takeaway: '系统总结口服 JAK 抑制剂的作用机制、疗效、安全性和临床使用要点。',
        matchReason: '适合为成人 AD 课题快速建立 JAK 方向的研究背景和药物学基础。',
        topicReason: 'JAK 抑制剂是国际高热方向，对比传统治疗有明显前沿性。',
        outcomeReason: '文中整合了瘙痒、皮损、反应速度和安全监测等多个结局维度。',
        evidenceReason: '适合作为靶向药综述型支撑文献，与 RCT 和真实世界研究形成互证。',
        recencyReason: '2023 年发表，能较完整呈现 JAK 方向的阶段性证据版图。'
      },
      {
        id: 'optimal-use-jak-bio-2023',
        title: 'Optimal Use of Jak Inhibitors and Biologics for Atopic Dermatitis on the Basis of the Current Evidence',
        citation: 'Kamata M, Tada Y. JID Innov. 2023;3(3):100195.',
        articleType: '综述',
        studyDesign: '临床应用策略综述',
        population: '需要系统治疗的 AD 人群',
        takeaway: '总结生物制剂和 JAK 抑制剂的优势人群、切换策略与实际使用顺序。',
        matchReason: '对成人 AD 系统治疗决策非常直接，可帮助本课题明确伴随药物管理方案。',
        topicReason: '聚焦“如何用好靶向药”这一临床热点，实用性强。',
        outcomeReason: '有助于研究中设置短期反应与长期维持的分层终点。',
        evidenceReason: '整合当前证据并强调实践路径，适合作为方法学补充文献。',
        recencyReason: '2023 年文献，紧贴靶向药临床应用扩张期。'
      }
    ]
  },
  {
    id: 'barrier-microbiome',
    order: 3,
    title: '皮肤屏障、微生态与代谢组学',
    summary:
      'AD 机制研究正在从单纯的免疫炎症向“皮肤屏障-菌群-代谢节律”一体化转变，这一方向非常适合中医辨证与现代生物标志物结合。',
    focus: '皮肤屏障、皮肤菌群、肠皮轴、代谢节律、生物标志物',
    searchKeywords: ['skin barrier atopic dermatitis', 'microbiome adult AD', 'gut dysbiosis adult AD', 'circadian metabolome AD'],
    hotspotReasons: [
      '“肠皮轴”“皮肤屏障”“微生态失衡”是当前 AD 机制研究的高频热点。',
      '该方向天然适合和中医脾虚湿蕴、湿邪内蕴、复发迁延等病机讨论进行对接。',
      '若课题后续考虑加入实验室指标或样本采集，该方向最具转化潜力。'
    ],
    papers: [
      {
        id: 'skin-barrier-2024',
        title: 'Skin Barrier in Atopic Dermatitis',
        citation: 'Schmuth M, et al. J Invest Dermatol. 2024;144(5):989-1000.e1.',
        articleType: '综述',
        studyDesign: '机制综述',
        population: 'AD 机制研究总体人群',
        takeaway: '强调角质层、脂质层、屏障破坏与 2 型炎症相互放大的恶性循环。',
        matchReason: '与特应性皮炎疾病本体高度匹配，可作为课题机制讨论的核心背景。',
        topicReason: '屏障功能障碍是当前最稳定的前沿方向之一，易与中医“脾失健运、肌肤失养”衔接。',
        outcomeReason: '可拓展经皮水分丢失、皮肤干燥、鳞屑等观察指标。',
        evidenceReason: 'JID 综述，学术认可度高，适合作为机制章节代表性文献。',
        recencyReason: '2024 年发表，能够反映屏障研究的最新整合认识。'
      },
      {
        id: 'microbiota-metabolome-review-2024',
        title: 'Atopic dermatitis: Pathophysiology, microbiota, and metabolome - A comprehensive review',
        citation: 'Mohammad S, et al. Microbiol Res. 2024;281:127595.',
        articleType: '综述',
        studyDesign: '综合机制综述',
        population: 'AD 基础与转化研究总体人群',
        takeaway: '系统整理皮肤菌群、肠道菌群与代谢组在 AD 发生发展中的作用。',
        matchReason: '与 AD 研究目标高度相关，适合为课题构建“脾虚湿蕴-微生态失衡”理论桥梁。',
        topicReason: '直接落在肠皮轴与代谢组热点上，是当前热点方向的总览性文献。',
        outcomeReason: '为后续引入炎症因子、菌群或代谢指标提供参考。',
        evidenceReason: '综合性强，适合作为热点综述阅读入口。',
        recencyReason: '2024 年发表，主题前沿度高。'
      },
      {
        id: 'multi-site-microbiome-2024',
        title: 'Multi-Site Microbiome Composition in Atopic Dermatitis: A Case-Control Study',
        citation: 'Pitlick MM, et al. Ann Dermatol. 2024;36(1):53-55.',
        articleType: '观察性研究',
        studyDesign: '病例对照研究',
        population: 'AD 患者与对照人群',
        takeaway: '从多部位采样观察 AD 皮肤微生态差异，为菌群分层研究提供思路。',
        matchReason: '直接聚焦 AD 患者，适合机制型课题或亚组分析设计参考。',
        topicReason: '皮肤微生态分层是近年热点，可与中医证候分层结合形成创新点。',
        outcomeReason: '可支持将病损部位差异、菌群组成与临床严重度联动分析。',
        evidenceReason: '虽样本不大，但为真实病例对照研究，适合作为探索性研究模板。',
        recencyReason: '2024 年文献，能体现微生态研究的当前方法路径。'
      },
      {
        id: 'gut-dysbiosis-adult-2024',
        title: 'Gut Dysbiosis and Adult Atopic Dermatitis: A Systematic Review',
        citation: 'Diez-Madueno K, et al. J Clin Med. 2024;14(1):19.',
        articleType: '系统评价',
        studyDesign: 'PRISMA 系统评价',
        population: '成人特应性皮炎',
        takeaway: '明确聚焦成人 AD 与肠道菌群失衡关系，为成人人群研究提供直接证据。',
        matchReason: '目标人群与本课题的成年人设定完全一致，参考价值很高。',
        topicReason: '肠皮轴与成人 AD 是近年热点交叉方向，适合与脾虚湿蕴病机对话。',
        outcomeReason: '可支持后续加入胃肠相关症状、饮食因素或粪菌指标观察。',
        evidenceReason: '系统评价证据层级较高，适合用于开题论证与热点概述。',
        recencyReason: '2024 年末发表，新近性强。'
      },
      {
        id: 'circadian-metabolome-2024',
        title: 'The circadian metabolome of atopic dermatitis',
        citation: 'Ratley G, et al. J Allergy Clin Immunol. 2024;153(4):1148-1154.',
        articleType: '观察性研究',
        studyDesign: '代谢组学 + 节律观察研究',
        population: '中重度 AD 与健康对照',
        takeaway: '揭示 AD 皮肤与血清代谢节律变化，提示采样时间可能影响生物标志物识别。',
        matchReason: '虽然非中医研究，但与瘙痒夜间加重、睡眠受损等临床特征紧密相关。',
        topicReason: '代谢组与昼夜节律结合是近年明显升温的新兴热点，前沿性很强。',
        outcomeReason: '有助于解释夜间瘙痒、睡眠障碍和样本采集时间对研究结果的影响。',
        evidenceReason: 'JACI 原始研究，适合作为机制型创新文献引用。',
        recencyReason: '2024 年发表，属于近年代表性新兴方向。'
      }
    ]
  },
  {
    id: 'patient-burden',
    order: 4,
    title: '成人患者负担、睡眠与患者报告结局',
    summary:
      '成人 AD 的研究热点不再局限于皮损评分，而是更重视瘙痒、睡眠、生活质量、复发体验和患者主观控制感，这一方向与中医临床优势高度契合。',
    focus: '瘙痒、睡眠、DLQI、flare、患者主观体验',
    searchKeywords: ['adult AD sleep quality', 'patient-reported burden atopic dermatitis', 'patient-centered flare', 'DLQI itch NRS'],
    hotspotReasons: [
      '中医临床在瘙痒、睡眠和复发管理方面通常更容易体现差异化价值。',
      '患者报告结局能够提升课题临床意义，也更适合开题评审对“真实获益”的关注。',
      '近年高质量文献明确提示：仅看皮损不足以完整评价成人 AD 治疗效果。'
    ],
    papers: [
      {
        id: 'patient-burden-2024',
        title: 'Patient-reported burden in adults with atopic dermatitis: an international qualitative study',
        citation: 'Wollenberg A, et al. Arch Dermatol Res. 2024;316(7):380.',
        articleType: '观察性研究',
        studyDesign: '国际定性研究',
        population: '成人 AD 患者',
        takeaway: '从成人患者视角呈现疾病对工作、情绪、社交和睡眠的多维负担。',
        matchReason: '与成人特应性皮炎人群高度一致，且能强化课题临床意义论证。',
        topicReason: '患者负担是当前 AD 研究的重要热点，能凸显中医改善整体症状的潜力。',
        outcomeReason: '直接支持纳入 DLQI、睡眠和心理社会维度等患者报告结局。',
        evidenceReason: '国际定性研究补足了传统量表难以覆盖的真实体验维度。',
        recencyReason: '2024 年发表，代表当前患者中心研究趋势。'
      },
      {
        id: 'patient-flare-qualitative-2024',
        title: 'Towards a patient-centred definition for atopic dermatitis flare: a qualitative study of adults with atopic dermatitis',
        citation: 'Dainty KN, et al. Br J Dermatol. 2024;191(1):82-91.',
        articleType: '观察性研究',
        studyDesign: '成人焦点小组 + 质性分析',
        population: '有 flare 经历的成年 AD 患者',
        takeaway: '说明 flare 不仅是皮损波动，更涉及失控感、瘙痒-搔抓恶性循环与社会心理后果。',
        matchReason: '研究对象为成人 AD，与课题目标人群直接匹配。',
        topicReason: 'flare 管理是成人 AD 研究热点，适合中医“缓解复发、长期调治”的课题切入。',
        outcomeReason: '可指导复发定义、患者日记和主观症状量表设计。',
        evidenceReason: '发表于 BJD，方法学规范，适合补充患者报告终点设计。',
        recencyReason: '2024 年文献，紧贴患者中心评价体系更新。'
      },
      {
        id: 'sleep-qol-cross-section-2024',
        title: 'Sleep and quality of life in adults with atopic dermatitis: cross sectional study',
        citation: 'Hurel Barroso M, et al. Eur Ann Allergy Clin Immunol. 2024.',
        articleType: '观察性研究',
        studyDesign: '横断面研究',
        population: '成人 AD 患者',
        takeaway: '直接展示睡眠受损与生活质量下降之间的关联，为终点设置提供现实依据。',
        matchReason: '成人患者设定与本课题一致，尤其适合突出成年患者工作生活受损问题。',
        topicReason: '睡眠障碍是当前临床和机制研究都高度关注的热点表型。',
        outcomeReason: '可为纳入睡眠评分、瘙痒评分和生活质量量表提供直接支持。',
        evidenceReason: '横断面研究适合用于前期量表筛选与样本量估算思路参考。',
        recencyReason: '2024 年发表，能体现近期患者负担研究的走向。'
      },
      {
        id: 'dupistad-sleep-2024',
        title: 'Improved sleep parallels improvements in atopic dermatitis signs, symptoms, and quality of life in adult patients treated with dupilumab: 24-week results from the DUPISTAD study',
        citation: 'Merola JF, et al. J Am Acad Dermatol. 2024;91(6):1199-1201.',
        articleType: '队列研究',
        studyDesign: '治疗随访分析',
        population: '接受 dupilumab 的成人 AD 患者',
        takeaway: '提示睡眠改善与皮损、瘙痒和生活质量改善同步，是极具转化价值的结局指标。',
        matchReason: '聚焦成人 AD 且与系统治疗场景相符，可作为结局选择的重要依据。',
        topicReason: '把睡眠作为核心观察终点正是近年热点，尤其适合中医课题发挥优势。',
        outcomeReason: '直接支持将睡眠与瘙痒、DLQI 联合作为复合终点。',
        evidenceReason: '来源于前瞻性治疗队列结果，具有较强临床实用性。',
        recencyReason: '2024 年文献，具备较强的新近性和可借鉴性。'
      },
      {
        id: 'lebrikizumab-hrqol-2025',
        title: 'Effectiveness, Safety, and Health-Related Quality of Life in Moderate-to-Severe Atopic Dermatitis Treated with Lebrikizumab: A 16-Week Nationwide Retrospective Cohort Study',
        citation: 'PubMed PMID: 41071522. 2025.',
        articleType: '真实世界研究',
        studyDesign: '全国多中心回顾性队列',
        population: '接受 lebrikizumab 的成人中重度 AD',
        takeaway: '同时观察 EASI、DLQI、itch NRS、sleep NRS 与焦虑抑郁相关量表，评价维度完整。',
        matchReason: '与成人中重度 AD 人群匹配度高，可为综合评价模型提供真实世界样板。',
        topicReason: '将疗效与生活质量、心理状态联动分析，是当前研究热点的典型表现。',
        outcomeReason: '终点体系全面，尤其适合借鉴到中医综合获益评价中。',
        evidenceReason: '真实世界多维结局研究，外部效度强。',
        recencyReason: '2025 年文献，新近性很强，适合体现最新趋势。'
      }
    ]
  },
  {
    id: 'tcm-syndrome',
    order: 5,
    title: '中医辨证分型、脾虚湿蕴证与中西医结合干预',
    summary:
      '对于“成人特应性皮炎-脾虚湿蕴型”这一课题方向，最需要兼顾中医证候特异性与现代证据等级，因此推荐同时阅读中医综述、Meta 分析和证型临床研究。',
    focus: '脾虚湿蕴型、辨证分层、内外合治、中西医结合、证候客观化',
    searchKeywords: ['特应性皮炎 脾虚湿蕴', 'Chinese herbal medicine AD meta-analysis', '中医药治疗 特应性皮炎 现状与展望'],
    hotspotReasons: [
      '该方向与用户设定的中医、脾虚湿蕴型、湿疹/特应性皮炎完全贴合，是最具课题直接价值的热点。',
      '中医证候客观化、辨证分层和中西医结合疗效评价，正是开题答辩最容易被追问的环节。',
      '同时纳入综述、Meta 分析与证型临床研究，能兼顾证据层级与辨证特色。'
    ],
    papers: [
      {
        id: 'tcm-review-2025',
        title: '中医药治疗特应性皮炎的现状与展望',
        citation: '徐佳，石英初. 北京中医药. 2025;44(11):1370-1377.',
        articleType: '综述',
        studyDesign: '国内综述',
        population: '特应性皮炎中医药治疗总体人群',
        takeaway: '系统总结中医辨证体系、内外治法、共病管理优势及当前研究短板。',
        matchReason: '与本课题的中医研究方向高度一致，是建立课题中医理论基础的直接文献。',
        topicReason: '紧扣中医药治疗 AD 的现状与趋势，适合作为研究意义与创新点铺垫。',
        outcomeReason: '提出当前疗效评价标准化不足，为本课题规范结局设计提供问题意识。',
        evidenceReason: '虽为综述，但发表于国内专业期刊，且内容紧贴临床研究需求。',
        recencyReason: '2025 年发表，能够反映最新国内研究格局。'
      },
      {
        id: 'chm-rct-meta-2022',
        title: 'Efficacy and safety of Chinese herbal medicine for atopic dermatitis: Evidence from eight high-quality randomized placebo-controlled trials',
        citation: 'Cai X, et al. Front Pharmacol. 2022;13:927304.',
        articleType: '系统评价 / Meta 分析',
        studyDesign: '高质量 RCT Meta 分析',
        population: '接受中药干预的 AD 患者',
        takeaway: '显示中药对 EASI-90、SCORAD、瘙痒和睡眠等终点具有改善作用。',
        matchReason: '直接聚焦中药治疗 AD，与本课题治疗方式高度一致。',
        topicReason: '为中医药方向提供高等级证据，能增强开题中的证据说服力。',
        outcomeReason: '涉及 EASI、SCORAD、睡眠、VAS 等常用终点，可直接借鉴评价体系。',
        evidenceReason: 'Meta 分析整合高质量随机对照试验，是中医方向非常关键的证据支撑。',
        recencyReason: '2022 年发表，位于近 5 年窗口内，仍具代表性。'
      },
      {
        id: 'spleen-pattern-lesion-2024',
        title: '特应性皮炎脾虚湿蕴证患者的皮损表现特征分析',
        citation: '2024 年发表，横断面研究 + 文献挖掘研究。',
        articleType: '观察性研究',
        studyDesign: '文献挖掘 + 临床横断面研究',
        population: '脾虚湿蕴证与非脾虚湿蕴证 AD 患者',
        takeaway: '围绕脾虚湿蕴证皮损特征进行证候客观化探索，是课题证型标准化的重要参考。',
        matchReason: '与“脾虚湿蕴型”证型完全一致，是本课题最直接的辨证分型参考文献。',
        topicReason: '证候客观化和病证结合标准建立，本身就是中医 AD 的热点方向。',
        outcomeReason: '可支持把皮损特征、干燥/鳞屑/潮红等体征纳入证候评价表。',
        evidenceReason: '虽非高等级干预研究，但对证型定义具有不可替代的方法学价值。',
        recencyReason: '2024 年发表，能反映近期证型研究的新动向。'
      },
      {
        id: 'peitu-qingxin-2024',
        title: '培土清心方联合耳穴压豆治疗脾虚湿蕴型特应性皮炎疗效观察',
        citation: '肖杰. 山西中医. 2024;39(12).',
        articleType: '临床研究',
        studyDesign: '前瞻性对照研究',
        population: '脾虚湿蕴型特应性皮炎患者',
        takeaway: '4 周后在瘙痒、睡眠、DLQI、EASI、IGA 等多维指标上显示联合治疗优势。',
        matchReason: '疾病、人群和辨证分型三者与本课题高度一致，直接参考价值最高。',
        topicReason: '内治方药联合耳穴等综合疗法，符合当前中医多手段协同干预趋势。',
        outcomeReason: '同时报告瘙痒、睡眠、DLQI、EASI、IGA，结局设置与课题需求非常契合。',
        evidenceReason: '虽然样本量有限，但属于证型明确的临床干预研究，实操参考价值强。',
        recencyReason: '2024 年文献，新近性好，适合用于说明当前临床实践趋势。'
      },
      {
        id: 'shenling-baizhu-2024',
        title: '参苓白术散联合复方毛麝香外洗颗粒治疗脾虚湿蕴型特应性皮炎临床疗效观察',
        citation: '罗文峰，张芸，蓝尉等. 辽宁中医药大学学报. 2024;25(12).',
        articleType: '临床研究',
        studyDesign: '前瞻性随访研究',
        population: '脾虚湿蕴型 AD 患者',
        takeaway: '围绕脾虚湿蕴型开展内服联合外洗干预，为“内外同治”方案提供证据模板。',
        matchReason: '与脾虚湿蕴型课题高度一致，且直接体现中医内外合治思路。',
        topicReason: '辨证分型下的方案组合优化，是中医 AD 研究中的实用热点。',
        outcomeReason: '适合作为多维疗效和随访观察的设计参考，尤其适合复发与维持治疗讨论。',
        evidenceReason: '前瞻性随访设计优于单纯经验总结，对方案搭建更有借鉴意义。',
        recencyReason: '2024 年发表，能够体现当前中医证型研究的实际推进方向。'
      }
    ]
  }
];

export const literatureWordPreviewSections: WordPreviewSection[] = [
  {
    title: '研究热点与文献述评',
    paragraphs: [
      '本课题拟围绕“成人特应性皮炎中医脾虚湿蕴型”开展研究。根据既定表单，检索时保留“特异性皮炎/湿疹”的课题表达，同时统一采用规范术语“特应性皮炎（Atopic Dermatitis, AD）”进行近 5 年文献检索，重点纳入指南、专家共识、系统评价、Meta 分析、随机对照试验、前瞻性研究、真实世界研究及与证候分型相关的核心期刊文献。',
      '综合检索结果可见，当前成人特应性皮炎研究热点主要集中在五个方面：一是指南、共识与患者中心结局的更新；二是 IL-13 / JAK 靶向治疗与真实世界疗效比较；三是皮肤屏障、微生态与代谢组学机制；四是患者负担、睡眠与患者报告结局；五是中医辨证分型、脾虚湿蕴证及中西医结合干预。上述热点与本课题的疾病类型、研究人群及中医研究方向具有较高吻合度。'
    ]
  },
  {
    title: '一、指南与共识：为课题搭建标准诊疗与评价框架',
    paragraphs: [
      '近 5 年指南和共识文献提示，成人特应性皮炎的研究与治疗策略已明显从“经验性用药”转向“证据分层、长期管理与患者中心终点”的综合框架。2023 年与 2024 年连续发布的 AAD 成人 AD 指南分别从外用治疗以及光疗/系统治疗两个层面更新推荐意见，明确了基础护理、外用抗炎治疗、生物制剂、口服 JAK 抑制剂及长期安全管理的证据等级，为课题中对照治疗、伴随治疗和纳排标准界定提供了直接依据。',
      '与此同时，2024 年关于 AD flare 患者中心定义的共识研究显示，成人患者对 flare 的感知不仅体现在皮损波动，更强调瘙痒、失控感、睡眠受损、情绪与社会功能影响。这提示课题不宜仅采用 EASI 或 IGA 等单一皮损终点，而应同时纳入瘙痒评分、睡眠评分和 DLQI 等患者报告结局。国内《特应性皮炎治疗药物应用管理专家共识（2024 版）》则进一步补充了我国临床环境下药物管理与安全监测路径，使本课题在设计时能够兼顾国际证据与本土实践。'
    ]
  },
  {
    title: '二、靶向治疗：当前国际研究最活跃的临床热点',
    paragraphs: [
      '靶向治疗仍是成人中重度特应性皮炎最核心的热点。以 lebrikizumab 为代表的 IL-13 靶向治疗 III 期临床试验显示，在 IGA、EASI-75、瘙痒与睡眠干扰等结局上均具有明确优势，说明当前高水平研究已普遍采用“皮损 + 瘙痒 + 睡眠 + 生活质量”的复合终点评价模式。与此同时，口服 JAK 抑制剂相关综述与临床研究强调其快速止痒和皮损控制优势，也提示安全监测与长期维持策略的重要性。',
      '真实世界研究进一步把靶向药研究从注册试验推进到临床决策层面。2023 至 2025 年的多中心回顾性研究显示，不同靶向药在治疗切换、长期维持和多维结局改善方面存在差异。对于中医课题而言，这意味着未来研究可以不把中医方案简单理解为“替代西药”，而是更聚焦其在联合治疗、维持期管理、复发控制、瘙痒睡眠改善和生活质量提升方面的增益价值。'
    ]
  },
  {
    title: '三、屏障、菌群与代谢：中医病机现代化表达的重要接口',
    paragraphs: [
      '机制研究方面，皮肤屏障破坏、皮肤及肠道菌群失衡、代谢节律紊乱已成为特应性皮炎研究的前沿方向。JID 综述明确指出，角质层和脂质层受损与 2 型炎症之间存在互相放大的恶性循环；成人 AD 肠道菌群失衡系统评价则提示，成人患者存在具有一定规律性的肠道微生态差异，为“肠皮轴”研究提供了更直接的人群基础。',
      '此外，多部位皮肤微生态病例对照研究和昼夜节律代谢组研究提示，AD 的机制差异可能不仅体现于“是否异常”，更体现于“何时异常”和“何处异常”。这一趋势为中医课题提供了重要启示：若围绕脾虚湿蕴型展开研究，可进一步考虑将干燥、鳞屑、瘙痒夜间加重等临床表型与屏障指标、微生态或代谢时间窗相结合，从而提高课题的现代转化潜力。'
    ]
  },
  {
    title: '四、患者负担与睡眠：中医课题最容易体现临床价值的维度',
    paragraphs: [
      '成人 AD 患者负担研究显示，疾病对睡眠、工作、社交、情绪和生活质量的影响十分显著。2024 年多篇质性和横断面研究均提示，患者对 flare 的感知与其说是皮损加重，不如说是“瘙痒-搔抓-失眠-失控”这一综合体验的升级。DUPISTAD 研究则表明，睡眠改善与瘙痒、皮损和生活质量改善往往同步出现，提示睡眠可成为极具临床意义的核心结局指标。',
      '从开题设计角度看，中医药在改善瘙痒、睡眠、复发体验和整体状态方面往往更容易形成可感知获益。因此，本课题若将 EASI、IGA 与 itch NRS、sleep NRS、DLQI 组合使用，并进一步加入 flare 次数或控制感评价，将更能体现“病证结合、以患者获益为中心”的研究特点。'
    ]
  },
  {
    title: '五、中医辨证分型与脾虚湿蕴证：最契合课题主题的直接证据',
    paragraphs: [
      '在中医方向文献中，近年研究一方面通过综述和 Meta 分析提升中医药治疗 AD 的证据等级，另一方面通过证型研究推进辨证客观化。2022 年纳入高质量 RCT 的 Meta 分析显示，中药干预在 EASI、SCORAD、瘙痒和睡眠等方面具有一定优势；2025 年国内综述则指出，中医药在改善共病、延长复发间隔、减少不良反应方面具有潜力，但仍存在样本量小、评价标准不统一等问题。',
      '更值得关注的是，已有文献开始直接围绕脾虚湿蕴证展开研究。证候客观化研究提示，脾虚湿蕴证患者更常见干燥、粗糙、鳞屑、肥厚等亚急性或慢性皮损表现，而并非传统印象中的单纯渗出糜烂。临床研究中，培土清心方联合耳穴压豆、参苓白术散联合外洗颗粒等方案不仅证型与本课题完全一致，而且同步报告了瘙痒、睡眠、DLQI、EASI 和 IGA 等结局，说明“辨证明确 + 多维结局 + 综合干预”已逐渐成为中医 AD 研究的可行路径。'
    ]
  },
  {
    title: '六、综述与启示',
    paragraphs: [
      '综合以上文献，成人特应性皮炎的研究趋势已经形成较清晰路径：以指南和共识确定标准诊疗框架，以靶向治疗和真实世界研究体现当代治疗前沿，以屏障/微生态/代谢研究推动机制创新，以患者报告结局强化临床价值表达，以中医辨证分型研究支撑病证结合特色。就本课题而言，建议将“脾虚湿蕴型成人特应性皮炎”界定为具有明确证候特征和复发管理需求的目标人群，优先采用中西医结合视角设计研究。',
      '在具体方案上，建议至少设置 EASI、IGA、瘙痒评分、睡眠评分和 DLQI 作为核心结局；如条件允许，可加入复发次数、维持期控制情况以及屏障或微生态相关探索性指标。研究设计可优先考虑前瞻性干预研究或真实世界研究，兼顾中医辨证特色与现代证据规范，从而使课题既具临床落地性，又具一定创新深度。'
    ]
  }
];
