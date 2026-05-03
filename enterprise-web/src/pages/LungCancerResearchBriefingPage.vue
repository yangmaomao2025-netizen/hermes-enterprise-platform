<template>
  <div class="briefing-page" :class="{ 'is-presenter-mode': presenterMode }">
    <div class="briefing-shell">
      <aside class="briefing-sidebar">
        <div class="briefing-sidebar-card">
          <div class="briefing-sidebar-eyebrow">Research Briefing</div>
          <h1>肺癌真实数据科研汇报页</h1>
          <p>
            把真实样本分析结果整理成可直接答辩、周会或课题汇报的一页式 PPT 连续稿。
          </p>
          <div class="briefing-sidebar-actions">
            <router-link class="briefing-primary-button" to="/webchat/lung-cancer-real-analysis">
              返回真实分析页
            </router-link>
            <router-link class="briefing-secondary-button" to="/webchat/statistics-export-workbench">
              去导出中心
            </router-link>
          </div>
        </div>

        <nav class="briefing-agenda">
          <a
            v-for="slide in agenda"
            :key="slide.id"
            class="briefing-agenda-item"
            :class="{ active: slide.id === activeSlideId }"
            :href="`#${slide.id}`"
            @click.prevent="scrollToSlide(slide.id)"
          >
            <span>{{ slide.index }}</span>
            <div>
              <strong>{{ slide.title }}</strong>
              <small>{{ slide.summary }}</small>
            </div>
          </a>
        </nav>
      </aside>

      <main class="briefing-main">
        <section class="briefing-control-bar">
          <div class="briefing-control-top">
            <div class="briefing-control-status">
              <span>当前页</span>
              <strong>{{ currentSlide?.index }} / {{ currentSlide?.title }}</strong>
              <small>{{ activeSlideIndex + 1 }} / {{ agenda.length }}</small>
            </div>
            <div class="briefing-control-actions">
              <button type="button" class="briefing-control-button" @click="goToPreviousSlide" :disabled="activeSlideIndex === 0">
                上一页
              </button>
              <button
                type="button"
                class="briefing-control-button is-primary"
                @click="goToNextSlide"
                :disabled="activeSlideIndex === agenda.length - 1"
              >
                下一页
              </button>
              <button type="button" class="briefing-control-button" @click="showNotes = !showNotes">
                {{ showNotes ? '隐藏备注' : '显示备注' }}
              </button>
              <button type="button" class="briefing-control-button" @click="presenterMode = !presenterMode">
                {{ presenterMode ? '退出演示模式' : '进入演示模式' }}
              </button>
            </div>
          </div>

          <div v-if="showNotes && currentSlide" class="briefing-notes-card">
            <div class="briefing-notes-grid">
              <article>
                <span>本页目标</span>
                <strong>{{ currentSlide.summary }}</strong>
              </article>
              <article>
                <span>建议时长</span>
                <strong>{{ currentSlide.duration }}</strong>
              </article>
              <article class="briefing-notes-wide">
                <span>讲稿备注</span>
                <p>{{ currentSlide.presenterNote }}</p>
              </article>
              <article>
                <span>导出备注</span>
                <strong>{{ currentSlide.exportHint }}</strong>
              </article>
            </div>
          </div>
        </section>

        <section id="cover" :class="['briefing-slide', 'cover-slide', { 'is-active': activeSlideId === 'cover' }]">
          <div class="briefing-slide-inner">
            <div class="briefing-slide-kicker">Slide 01 / 封面</div>
            <h2>肺癌全样本真实世界数据的结构化统计分析汇报</h2>
            <p class="briefing-lead">
              基于 {{ analysisData.sourceFile }}，从 {{ formatNumber(overview.totalRows) }} 行原始记录中识别肺癌相关病例
              {{ formatNumber(overview.lungRows) }} 例，生成适用于课题汇报、论文准备和后续导出的科研图表。
            </p>

            <div class="briefing-cover-grid">
              <article class="briefing-highlight-card tone-coral">
                <span>病例规模</span>
                <strong>{{ formatNumber(overview.lungRows) }}</strong>
                <p>肺癌相关病例</p>
              </article>
              <article class="briefing-highlight-card tone-ink">
                <span>年龄结构</span>
                <strong>{{ overview.meanAge }} 岁</strong>
                <p>中位年龄 {{ overview.medianAge }} 岁</p>
              </article>
              <article class="briefing-highlight-card tone-amber">
                <span>性别特征</span>
                <strong>{{ overview.femaleShare }}%</strong>
                <p>女性占比略高于男性</p>
              </article>
              <article class="briefing-highlight-card tone-teal">
                <span>研究状态</span>
                <strong>已成稿</strong>
                <p>图、文、Word 均已生成</p>
              </article>
            </div>

            <div class="briefing-note-strip">
              <div>
                <span>数据源</span>
                <strong>{{ analysisData.sourceFile }}</strong>
              </div>
              <div>
                <span>生成日期</span>
                <strong>{{ analysisData.generatedAt }}</strong>
              </div>
              <div>
                <span>队列定义</span>
                <strong>{{ analysisData.cohortDefinition }}</strong>
              </div>
            </div>
          </div>
        </section>

        <section id="design" :class="['briefing-slide', { 'is-active': activeSlideId === 'design' }]">
          <div class="briefing-slide-inner">
            <div class="briefing-slide-kicker">Slide 02 / 研究设计</div>
            <div class="briefing-section-head">
              <div>
                <h3>研究对象、变量范围与分析主线</h3>
                <p>这一页回答“数据从哪里来、做了什么处理、当前能支持到什么程度”。</p>
              </div>
              <div class="briefing-tag-row">
                <span>真实世界数据</span>
                <span>宽表结构化</span>
                <span>描述性统计</span>
                <span>图形化汇报</span>
              </div>
            </div>

            <div class="briefing-two-column">
              <article class="briefing-block">
                <strong>研究设计概况</strong>
                <ul>
                  <li>原始记录 {{ formatNumber(overview.totalRows) }} 行，按“肺恶性肿瘤 / 肺癌 / ICD C34”识别肺癌相关病例。</li>
                  <li>最终纳入 {{ formatNumber(overview.lungRows) }} 例肺癌相关样本，覆盖人口学、诊断、检查、检验和药品字段。</li>
                  <li>当前以队列画像、频数分析、异常谱分析和用药结构总结为主。</li>
                </ul>
              </article>

              <article class="briefing-block">
                <strong>本轮输出内容</strong>
                <ul>
                  <li>4 张组合图：人群画像、共病与检查、化验异常、用药与流程。</li>
                  <li>1 份科研汇报 Word、1 份中文论文稿、1 套图表资产与结构化 JSON/CSV。</li>
                  <li>1 个前端汇报原型页，用于演示和后续 PPT 导出设计。</li>
                </ul>
              </article>
            </div>

            <div class="briefing-method-grid">
              <article class="briefing-method-card">
                <span>队列识别</span>
                <strong>诊断规则匹配</strong>
                <p>用肺癌相关病名和 ICD C34 规则筛出目标病例。</p>
              </article>
              <article class="briefing-method-card">
                <span>变量抽取</span>
                <strong>字段规则化</strong>
                <p>对诊断、检查、检验异常方向和药品进行结构化拆解。</p>
              </article>
              <article class="briefing-method-card">
                <span>统计策略</span>
                <strong>描述性统计 + Top-N</strong>
                <p>适合现阶段宽表数据，也为后续推断性分析做基础。</p>
              </article>
              <article class="briefing-method-card">
                <span>交付形态</span>
                <strong>图文成稿</strong>
                <p>直接服务课题汇报、论文写作和原型演示。</p>
              </article>
            </div>
          </div>
        </section>

        <section id="figure-1" :class="['briefing-slide', { 'is-active': activeSlideId === 'figure-1' }]">
          <div class="briefing-slide-inner">
            <div class="briefing-slide-kicker">Slide 03 / Figure 1</div>
            <div class="briefing-figure-head">
              <div>
                <h3>人群画像：队列以老年患者为主，女性略高于男性</h3>
                <p>用于快速交代样本构成，是整份汇报的起始图。</p>
              </div>
              <div class="briefing-mini-stat">
                <span>60 岁及以上</span>
                <strong>{{ seniorShare }}%</strong>
              </div>
            </div>

            <div class="briefing-figure-layout">
              <div class="briefing-figure-frame">
                <img :src="figure1" alt="Figure 1 clinicodemographic profile" />
              </div>
              <div class="briefing-figure-side">
                <article class="briefing-takeaway-card">
                  <span>核心结论</span>
                  <ul>
                    <li>纳入肺癌相关病例 {{ formatNumber(overview.lungRows) }} 例。</li>
                    <li>女性 {{ formatNumber(overview.femaleRows) }} 例，占 {{ overview.femaleShare }}%。</li>
                    <li>年龄高峰位于 {{ overview.topAgeBand }} 岁组，60 岁及以上占 {{ seniorShare }}%。</li>
                  </ul>
                </article>
                <article class="briefing-speaker-card">
                  <span>建议汇报话术</span>
                  <p>
                    “首先看队列基本构成，这批肺癌相关样本以老年患者为主，女性略多于男性，因此后续共病、检验和用药结构的解读都应放在老年真实世界管理场景中理解。”
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section id="figure-2" :class="['briefing-slide', { 'is-active': activeSlideId === 'figure-2' }]">
          <div class="briefing-slide-inner">
            <div class="briefing-slide-kicker">Slide 04 / Figure 2</div>
            <div class="briefing-figure-head">
              <div>
                <h3>临床模式：共病/证候与检查资源集中度明显</h3>
                <p>这一页回答“患者伴随什么问题，以及临床上最常做哪些检查”。</p>
              </div>
              <div class="briefing-mini-stat">
                <span>核心检查</span>
                <strong>{{ topExam.label }}</strong>
              </div>
            </div>

            <div class="briefing-figure-layout">
              <div class="briefing-figure-frame">
                <img :src="figure2" alt="Figure 2 comorbidity and examination patterns" />
              </div>
              <div class="briefing-figure-side">
                <article class="briefing-takeaway-card">
                  <span>核心结论</span>
                  <ul>
                    <li>{{ topCo.label }} 为最高频共病/证候，出现 {{ formatNumber(topCo.value) }} 次。</li>
                    <li>随后常见的还有 {{ secondCo.label }}、{{ thirdCo.label }}，提示伴随症状与体质标签较丰富。</li>
                    <li>{{ topExam.label }} 出现 {{ formatNumber(topExam.value) }} 次，是最核心的检查入口。</li>
                  </ul>
                </article>
                <article class="briefing-speaker-card">
                  <span>建议汇报话术</span>
                  <p>
                    “第二张图主要体现临床管理模式。共病/证候侧说明患者常伴有虚证和症状负担，检查侧则显示胸部影像是最稳定、最核心的资源使用节点。”
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section id="figure-3" :class="['briefing-slide', { 'is-active': activeSlideId === 'figure-3' }]">
          <div class="briefing-slide-inner">
            <div class="briefing-slide-kicker">Slide 05 / Figure 3</div>
            <div class="briefing-figure-head">
              <div>
                <h3>化验异常谱：脂代谢、营养状态与肾功能值得优先关注</h3>
                <p>这一页适合承接“患者负担”和“后续指标筛选”两个讨论方向。</p>
              </div>
              <div class="briefing-mini-stat">
                <span>最高异常率</span>
                <strong>{{ topLab.abnormal_rate }}%</strong>
              </div>
            </div>

            <div class="briefing-figure-layout">
              <div class="briefing-figure-frame">
                <img :src="figure3" alt="Figure 3 laboratory abnormality landscape" />
              </div>
              <div class="briefing-figure-side">
                <article class="briefing-takeaway-card">
                  <span>核心结论</span>
                  <ul>
                    <li>{{ topLab.label }} 异常率 {{ topLab.abnormal_rate }}%，{{ secondLab.label }} 为 {{ secondLab.abnormal_rate }}%。</li>
                    <li>{{ thirdLab.label }} 与 {{ fourthLab.label }} 同样位于异常谱前列，提示脂代谢及肾功能相关问题较突出。</li>
                    <li>堆叠条形图和热力图组合，适合同时展示异常规模、方向和比较关系。</li>
                  </ul>
                </article>
                <article class="briefing-speaker-card">
                  <span>建议汇报话术</span>
                  <p>
                    “第三张图不只是在列异常率，更是在告诉我们哪些指标值得进入重点监测池。现有结果提示脂类指标、白蛋白和 eGFR 可以作为后续研究的优先候选变量。”
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section id="figure-4" :class="['briefing-slide', { 'is-active': activeSlideId === 'figure-4' }]">
          <div class="briefing-slide-inner">
            <div class="briefing-slide-kicker">Slide 06 / Figure 4</div>
            <div class="briefing-figure-head">
              <div>
                <h3>用药结构与分析框架：当前数据已经具备形成完整汇报链路的能力</h3>
                <p>这张图适合做“从发现问题到形成方案”的过渡页。</p>
              </div>
              <div class="briefing-mini-stat">
                <span>高频药物</span>
                <strong>{{ topDrug.label }}</strong>
              </div>
            </div>

            <div class="briefing-figure-layout">
              <div class="briefing-figure-frame">
                <img :src="figure4" alt="Figure 4 medication profile and analysis framework" />
              </div>
              <div class="briefing-figure-side">
                <article class="briefing-takeaway-card">
                  <span>核心结论</span>
                  <ul>
                    <li>{{ topDrug.label }}、{{ secondDrug.label }}、{{ thirdDrug.label }} 位于高频药物前列，呈现较强的中药复方特征。</li>
                    <li>桑基式流程图说明当前数据已能串起队列识别、画像、共病、检查、检验和用药分析。</li>
                    <li>这意味着系统已具备“自动生成科研汇报稿”的完整前端链路基础。</li>
                  </ul>
                </article>
                <article class="briefing-speaker-card">
                  <span>建议汇报话术</span>
                  <p>
                    “最后一张图强调的是交付价值。我们不只是做出了若干张图，而是已经把真实数据分析、图表生成和汇报组织流程串成了一条可复用链路。”
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section id="summary" :class="['briefing-slide', 'summary-slide', { 'is-active': activeSlideId === 'summary' }]">
          <div class="briefing-slide-inner">
            <div class="briefing-slide-kicker">Slide 07 / 总结与下一步</div>
            <h3>本轮汇报可直接形成的结论与建议</h3>

            <div class="briefing-summary-grid">
              <article class="briefing-summary-card">
                <span>当前已能回答</span>
                <ul>
                  <li>队列基本构成和年龄性别分布。</li>
                  <li>共病/证候、检查资源和实验室异常的高频模式。</li>
                  <li>高频药物结构及分析交付链路的可行性。</li>
                </ul>
              </article>

              <article class="briefing-summary-card">
                <span>适合继续升级</span>
                <ul>
                  <li>补充 TNM 分期、治疗方案、疗效评价和随访时间。</li>
                  <li>推进药物名称标准化，支持组合用药与路径分析。</li>
                  <li>在现有基础上扩展卡方检验、Logistic 回归和生存分析。</li>
                </ul>
              </article>

              <article class="briefing-summary-card">
                <span>汇报建议</span>
                <ul>
                  <li>答辩时优先讲 4 张组合图，不必先展示附录单图。</li>
                  <li>封面页后立刻讲研究设计，能让后面 4 张图更易理解。</li>
                  <li>若要交领导或课题组，可同时附上中文论文稿和 Word 汇报稿。</li>
                </ul>
              </article>
            </div>

            <div class="briefing-closing-band">
              <div>
                <span>建议导出物</span>
                <strong>PPT 汇报稿 + 中文论文稿 + 图表素材包</strong>
              </div>
              <div>
                <span>下一步动作</span>
                <strong>继续生成 `.pptx` 模板页或导出方案</strong>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import analysisData from '../mock/lungCancerRealAnalysis.json';
import figure1 from '../../docs/lung-cancer-analysis/charts/Figure1_clinicodemographic_profile.png';
import figure2 from '../../docs/lung-cancer-analysis/charts/Figure2_comorbidity_exam_patterns.png';
import figure3 from '../../docs/lung-cancer-analysis/charts/Figure3_lab_abnormality_landscape.png';
import figure4 from '../../docs/lung-cancer-analysis/charts/Figure4_medication_framework.png';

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

interface AgendaItem {
  id: string;
  index: string;
  title: string;
  summary: string;
  duration: string;
  presenterNote: string;
  exportHint: string;
}

const overview = analysisData.overview;
const ageBands = analysisData.charts.ageBands as ChartRow[];
const topCoDiseases = analysisData.charts.topCoDiseases as ChartRow[];
const topExamParts = analysisData.charts.topExamParts as ChartRow[];
const topAbnormalLabs = analysisData.charts.topAbnormalLabs as LabRow[];
const topDrugs = analysisData.charts.topDrugs as ChartRow[];

const seniorCount =
  (ageBands.find((item) => item.label === '60-69')?.value ?? 0) +
  (ageBands.find((item) => item.label === '70-79')?.value ?? 0) +
  (ageBands.find((item) => item.label === '80+')?.value ?? 0);
const seniorShare = ((seniorCount / overview.lungRows) * 100).toFixed(1);

const topCo = topCoDiseases[0];
const secondCo = topCoDiseases[1];
const thirdCo = topCoDiseases[2];
const topExam = topExamParts[0];
const topLab = topAbnormalLabs[0];
const secondLab = topAbnormalLabs[1];
const thirdLab = topAbnormalLabs[2];
const fourthLab = topAbnormalLabs[3];
const topDrug = topDrugs[0];
const secondDrug = topDrugs[1];
const thirdDrug = topDrugs[2];

const agenda: AgendaItem[] = [
  {
    id: 'cover',
    index: '01',
    title: '封面',
    summary: '交代数据来源、规模与交付状态',
    duration: '约 30 秒',
    presenterNote: '开场先说明这是基于真实肺癌宽表形成的自动化科研汇报页，强调病例规模、真实数据来源和当前已成稿状态。',
    exportHint: '适合作为 PPT 封面页，保留题名、单位、日期和数据源。'
  },
  {
    id: 'design',
    index: '02',
    title: '研究设计',
    summary: '说明纳入规则、变量和分析主线',
    duration: '约 45 秒',
    presenterNote: '这一页主要建立方法学边界，让听众知道当前是描述性分析与结构化汇报，不直接做疗效和生存推断。',
    exportHint: '适合作为“资料与方法”页，后续可补纳入排除标准流程图。'
  },
  {
    id: 'figure-1',
    index: '03',
    title: '人群画像',
    summary: '年龄与性别结构',
    duration: '约 40 秒',
    presenterNote: '讲样本构成时尽量收敛，只突出高龄聚集和性别分布两个最关键结论，为后续解释共病和检验异常打底。',
    exportHint: '适合作为结果部分第一页，也可拆成“基本特征 + Figure 1”双页。'
  },
  {
    id: 'figure-2',
    index: '04',
    title: '临床模式',
    summary: '共病/证候与检查资源',
    duration: '约 50 秒',
    presenterNote: '先讲共病/证候，再讲检查部位，可以自然过渡到真实临床管理与资源使用模式。',
    exportHint: '适合作为“临床特征与检查路径”页。'
  },
  {
    id: 'figure-3',
    index: '05',
    title: '异常谱',
    summary: '实验室异常重点',
    duration: '约 50 秒',
    presenterNote: '这里重点不是背数字，而是讲哪些实验室指标值得进入后续监测和建模候选池。',
    exportHint: '适合作为“关键指标筛选”页，也适合附带图注说明。'
  },
  {
    id: 'figure-4',
    index: '06',
    title: '用药与流程',
    summary: '高频药物与分析链路',
    duration: '约 45 秒',
    presenterNote: '最后一张结果图要把“图表价值”上升到“系统交付价值”，说明已经具备自动汇报链路。',
    exportHint: '适合作为“交付能力与系统价值”页。'
  },
  {
    id: 'summary',
    index: '07',
    title: '总结',
    summary: '结论、建议与下一步',
    duration: '约 40 秒',
    presenterNote: '收尾页建议分三句讲：现在能回答什么、下一步要补什么、最终准备怎么交付。',
    exportHint: '适合作为结束页，也可再拆出“局限性与展望”单页。'
  }
];

const activeSlideId = ref(agenda[0].id);
const showNotes = ref(true);
const presenterMode = ref(false);
let observer: IntersectionObserver | null = null;

const activeSlideIndex = computed(() => agenda.findIndex((slide) => slide.id === activeSlideId.value));
const currentSlide = computed(() => agenda[activeSlideIndex.value] ?? agenda[0]);

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(value);
}

async function scrollToSlide(id: string) {
  activeSlideId.value = id;
  await nextTick();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function goToSlide(index: number) {
  if (index < 0 || index >= agenda.length) return;
  void scrollToSlide(agenda[index].id);
}

function goToPreviousSlide() {
  goToSlide(activeSlideIndex.value - 1);
}

function goToNextSlide() {
  goToSlide(activeSlideIndex.value + 1);
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === 'ArrowRight') {
    event.preventDefault();
    goToNextSlide();
  }
  if (event.key === 'ArrowUp' || event.key === 'PageUp' || event.key === 'ArrowLeft') {
    event.preventDefault();
    goToPreviousSlide();
  }
  if (event.key.toLowerCase() === 'n') {
    showNotes.value = !showNotes.value;
  }
  if (event.key.toLowerCase() === 'p') {
    presenterMode.value = !presenterMode.value;
  }
}

onMounted(() => {
  const sections = document.querySelectorAll<HTMLElement>('.briefing-slide[id]');
  observer = new IntersectionObserver(
    (entries) => {
      const visibleEntry = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visibleEntry?.target?.id) {
        activeSlideId.value = visibleEntry.target.id;
      }
    },
    { threshold: [0.35, 0.6, 0.85], rootMargin: '-8% 0px -20% 0px' }
  );
  sections.forEach((section) => observer?.observe(section));
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style scoped>
.briefing-page {
  min-height: 100vh;
  color: #1c2730;
  background:
    radial-gradient(circle at top left, rgba(210, 140, 78, 0.18), transparent 22%),
    radial-gradient(circle at top right, rgba(83, 124, 119, 0.14), transparent 24%),
    linear-gradient(180deg, #f5efe5 0%, #ece8df 48%, #f8f7f3 100%);
  font-family: 'Avenir Next', 'PingFang SC', 'Segoe UI', sans-serif;
}

.briefing-shell {
  width: min(1560px, calc(100vw - 32px));
  margin: 0 auto;
  padding: 22px 0 40px;
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: 22px;
}

.briefing-sidebar {
  position: sticky;
  top: 18px;
  align-self: start;
  display: grid;
  gap: 16px;
}

.briefing-sidebar-card,
.briefing-agenda,
.briefing-slide {
  border: 1px solid rgba(33, 43, 52, 0.08);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 18px 46px rgba(61, 56, 46, 0.08);
}

.briefing-sidebar-card {
  padding: 22px 20px;
}

.briefing-sidebar-eyebrow,
.briefing-slide-kicker {
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  font-weight: 800;
  color: #9b5b36;
}

.briefing-sidebar-card h1 {
  margin: 10px 0 10px;
  font-size: 28px;
  line-height: 1.1;
  font-family: 'Iowan Old Style', 'Songti SC', serif;
}

.briefing-sidebar-card p,
.briefing-lead,
.briefing-section-head p,
.briefing-figure-head p,
.briefing-method-card p,
.briefing-block li,
.briefing-takeaway-card li,
.briefing-summary-card li,
.briefing-speaker-card p {
  color: #5f6b72;
  line-height: 1.75;
}

.briefing-sidebar-actions {
  display: grid;
  gap: 10px;
  margin-top: 18px;
}

.briefing-primary-button,
.briefing-secondary-button {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  min-height: 46px;
  border-radius: 14px;
  text-decoration: none;
  font-weight: 700;
  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.briefing-primary-button {
  color: #fff;
  background: linear-gradient(135deg, #aa5e37 0%, #d8864b 100%);
  box-shadow: 0 12px 28px rgba(170, 94, 55, 0.24);
}

.briefing-secondary-button {
  color: #27424a;
  background: rgba(238, 244, 243, 0.92);
  border: 1px solid rgba(39, 66, 74, 0.12);
}

.briefing-primary-button:hover,
.briefing-secondary-button:hover,
.briefing-agenda-item:hover {
  transform: translateY(-1px);
}

.briefing-agenda {
  padding: 14px;
  display: grid;
  gap: 8px;
}

.briefing-agenda-item {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
  padding: 12px;
  border-radius: 16px;
  text-decoration: none;
  color: inherit;
  background: rgba(247, 244, 238, 0.72);
  border: 1px solid rgba(73, 63, 52, 0.06);
}

.briefing-agenda-item span {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  height: 36px;
  border-radius: 12px;
  background: #1f2a33;
  color: #fff;
  font-size: 12px;
  font-weight: 800;
}

.briefing-agenda-item.active {
  background: linear-gradient(180deg, rgba(41, 59, 70, 0.94), rgba(28, 41, 49, 0.94));
  border-color: rgba(41, 59, 70, 0.3);
}

.briefing-agenda-item.active span {
  background: rgba(255, 255, 255, 0.14);
}

.briefing-agenda-item.active strong,
.briefing-agenda-item.active small {
  color: #f7f3ee;
}

.briefing-agenda-item strong,
.briefing-slide h2,
.briefing-slide h3 {
  font-family: 'Iowan Old Style', 'Songti SC', serif;
}

.briefing-agenda-item strong {
  display: block;
  font-size: 15px;
}

.briefing-agenda-item small {
  display: block;
  margin-top: 4px;
  color: #6d777d;
  line-height: 1.45;
}

.briefing-main {
  display: grid;
  gap: 18px;
}

.briefing-control-bar {
  position: sticky;
  top: 18px;
  z-index: 12;
  border: 1px solid rgba(33, 43, 52, 0.08);
  border-radius: 24px;
  background: rgba(252, 250, 246, 0.92);
  box-shadow: 0 16px 34px rgba(61, 56, 46, 0.08);
  backdrop-filter: blur(12px);
  padding: 16px 18px;
}

.briefing-control-top {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  align-items: center;
}

.briefing-control-status span,
.briefing-notes-card span {
  display: block;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-weight: 800;
  color: #8b654f;
}

.briefing-control-status strong {
  display: block;
  margin-top: 6px;
  font-size: 20px;
  font-family: 'Iowan Old Style', 'Songti SC', serif;
}

.briefing-control-status small {
  display: block;
  margin-top: 4px;
  color: #687780;
}

.briefing-control-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.briefing-control-button {
  min-height: 42px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1px solid rgba(32, 43, 53, 0.12);
  background: rgba(255, 255, 255, 0.88);
  color: #20303a;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}

.briefing-control-button.is-primary {
  color: #fff;
  background: linear-gradient(135deg, #24333d 0%, #405867 100%);
  box-shadow: 0 10px 20px rgba(36, 51, 61, 0.18);
}

.briefing-control-button:hover:not(:disabled) {
  transform: translateY(-1px);
}

.briefing-control-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.briefing-notes-card {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid rgba(43, 52, 61, 0.08);
}

.briefing-notes-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.briefing-notes-grid article {
  padding: 14px 16px;
  border-radius: 16px;
  background: rgba(245, 240, 231, 0.9);
}

.briefing-notes-grid strong {
  display: block;
  margin-top: 7px;
  line-height: 1.55;
}

.briefing-notes-grid p {
  margin: 7px 0 0;
  color: #5c6870;
  line-height: 1.7;
}

.briefing-notes-wide {
  grid-column: span 2;
}

.briefing-slide {
  overflow: hidden;
  transition: box-shadow 0.2s ease, transform 0.2s ease, opacity 0.2s ease;
}

.briefing-slide.is-active {
  box-shadow: 0 22px 48px rgba(61, 56, 46, 0.12);
}

.briefing-slide-inner {
  padding: 28px 30px 32px;
}

.briefing-slide h2 {
  margin: 10px 0 14px;
  font-size: clamp(34px, 5vw, 52px);
  line-height: 1.02;
}

.briefing-slide h3 {
  margin: 10px 0 10px;
  font-size: clamp(26px, 4vw, 36px);
  line-height: 1.08;
}

.briefing-lead {
  max-width: 920px;
  margin: 0;
  font-size: 17px;
}

.briefing-cover-grid,
.briefing-method-grid,
.briefing-summary-grid {
  display: grid;
  gap: 14px;
}

.briefing-cover-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-top: 24px;
}

.briefing-highlight-card,
.briefing-method-card,
.briefing-summary-card,
.briefing-block,
.briefing-takeaway-card,
.briefing-speaker-card {
  border-radius: 22px;
  border: 1px solid rgba(29, 39, 48, 0.08);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 246, 241, 0.96));
  padding: 18px;
}

.briefing-highlight-card span,
.briefing-method-card span,
.briefing-summary-card span,
.briefing-takeaway-card span,
.briefing-speaker-card span,
.briefing-mini-stat span,
.briefing-note-strip span {
  display: block;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-weight: 800;
  color: #896451;
}

.briefing-highlight-card strong,
.briefing-mini-stat strong {
  display: block;
  margin-top: 10px;
  font-size: 32px;
  font-family: 'Avenir Next', 'Segoe UI', sans-serif;
}

.briefing-highlight-card p {
  margin: 8px 0 0;
  color: #61717a;
}

.tone-coral {
  background: linear-gradient(180deg, rgba(255, 245, 239, 0.98), rgba(255, 236, 223, 0.98));
}

.tone-ink {
  background: linear-gradient(180deg, rgba(242, 245, 248, 0.98), rgba(232, 238, 243, 0.98));
}

.tone-amber {
  background: linear-gradient(180deg, rgba(252, 246, 230, 0.98), rgba(248, 236, 205, 0.98));
}

.tone-teal {
  background: linear-gradient(180deg, rgba(237, 247, 245, 0.98), rgba(223, 241, 236, 0.98));
}

.briefing-note-strip {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.briefing-note-strip > div {
  padding: 14px 16px;
  border-radius: 18px;
  background: rgba(243, 239, 233, 0.9);
}

.briefing-note-strip strong {
  display: block;
  margin-top: 7px;
  line-height: 1.55;
}

.briefing-section-head,
.briefing-figure-head {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  align-items: end;
}

.briefing-tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.briefing-tag-row span {
  padding: 9px 12px;
  border-radius: 999px;
  background: rgba(29, 39, 48, 0.08);
  font-size: 13px;
  font-weight: 700;
}

.briefing-two-column {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 18px;
}

.briefing-block strong {
  display: block;
  margin-bottom: 10px;
  font-size: 18px;
}

.briefing-block ul,
.briefing-takeaway-card ul,
.briefing-summary-card ul {
  margin: 0;
  padding-left: 18px;
}

.briefing-method-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-top: 14px;
}

.briefing-method-card strong {
  display: block;
  margin-top: 8px;
  font-size: 18px;
}

.briefing-method-card p {
  margin: 8px 0 0;
}

.briefing-mini-stat {
  min-width: 140px;
  padding: 16px 18px;
  border-radius: 20px;
  background: rgba(245, 240, 232, 0.95);
  text-align: right;
}

.briefing-figure-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(320px, 0.7fr);
  gap: 16px;
  margin-top: 18px;
}

.briefing-figure-frame {
  padding: 16px;
  border-radius: 26px;
  background: linear-gradient(180deg, #f4efe7 0%, #efe8dc 100%);
  border: 1px solid rgba(36, 45, 52, 0.08);
}

.briefing-figure-frame img {
  display: block;
  width: 100%;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 14px 28px rgba(41, 39, 34, 0.08);
}

.briefing-figure-side {
  display: grid;
  gap: 14px;
}

.briefing-takeaway-card ul li,
.briefing-summary-card ul li {
  margin-bottom: 8px;
}

.briefing-speaker-card {
  background: linear-gradient(180deg, rgba(243, 247, 246, 0.98), rgba(233, 240, 239, 0.98));
}

.summary-slide {
  background:
    radial-gradient(circle at top left, rgba(212, 144, 82, 0.14), transparent 28%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(248, 245, 239, 0.98));
}

.briefing-summary-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 20px;
}

.briefing-closing-band {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.briefing-closing-band > div {
  padding: 18px 20px;
  border-radius: 20px;
  background: #1f2a33;
  color: #fff;
}

.briefing-closing-band strong {
  display: block;
  margin-top: 8px;
  font-size: 20px;
  line-height: 1.4;
}

.briefing-page.is-presenter-mode .briefing-shell {
  grid-template-columns: 1fr;
}

.briefing-page.is-presenter-mode .briefing-sidebar {
  display: none;
}

.briefing-page.is-presenter-mode .briefing-main {
  max-width: 1320px;
  margin: 0 auto;
}

.briefing-page.is-presenter-mode .briefing-slide {
  display: none;
}

.briefing-page.is-presenter-mode .briefing-slide.is-active {
  display: block;
}

@media (max-width: 1180px) {
  .briefing-shell {
    grid-template-columns: 1fr;
  }

  .briefing-sidebar {
    position: static;
  }

  .briefing-cover-grid,
  .briefing-method-grid,
  .briefing-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .briefing-notes-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .briefing-notes-wide {
    grid-column: span 2;
  }

  .briefing-figure-layout,
  .briefing-two-column,
  .briefing-closing-band,
  .briefing-note-strip {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .briefing-shell {
    width: min(100vw - 18px, 100%);
    padding: 10px 0 24px;
    gap: 12px;
  }

  .briefing-slide-inner,
  .briefing-sidebar-card {
    padding: 20px 18px 22px;
  }

  .briefing-cover-grid,
  .briefing-method-grid,
  .briefing-summary-grid,
  .briefing-notes-grid {
    grid-template-columns: 1fr;
  }

  .briefing-notes-wide {
    grid-column: span 1;
  }

  .briefing-slide h2 {
    font-size: 30px;
  }

  .briefing-slide h3 {
    font-size: 24px;
  }

  .briefing-section-head,
  .briefing-figure-head {
    flex-direction: column;
    align-items: start;
  }

  .briefing-control-top {
    flex-direction: column;
    align-items: start;
  }

  .briefing-control-actions {
    justify-content: flex-start;
  }

  .briefing-mini-stat {
    width: 100%;
    text-align: left;
  }
}
</style>
