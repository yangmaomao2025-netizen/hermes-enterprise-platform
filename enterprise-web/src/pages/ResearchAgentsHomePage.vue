<template>
  <div class="research-agents-page">
    <div class="research-agents-shell">
      <header class="research-agents-hero">
        <div class="research-agents-hero-copy">
          <div class="research-agents-eyebrow">科研智能体 / 导航首页</div>
          <h1>科研智能体导航首页</h1>
        </div>

      </header>

      <section class="research-agents-grid">
        <article v-for="agent in researchAgents" :key="agent.id" class="research-agents-card" :class="{ placeholder: agent.placeholder }">
          <div class="research-agents-card-top">
            <span class="research-agents-card-tag">{{ agent.tag }}</span>
          </div>

          <h2>{{ agent.title }}</h2>
          <p class="research-agents-card-desc">{{ agent.description }}</p>

          <div class="research-agents-card-actions">
            <el-button v-if="agent.path" type="primary" @click="router.push(agent.path)">进入智能体</el-button>
            <el-button v-else disabled>待接入</el-button>
          </div>
        </article>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const researchAgents = computed(() => {
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  const hotUrl = `${origin}${router.resolve('/webchat/literature-hotspot-recommendation').href}`;
  const analysisUrl = `${origin}${router.resolve('/webchat/literature-analysis-summary').href}`;
  const effectivenessUrl = `${origin}${router.resolve('/webchat/clinical-effectiveness-analysis').href}`;
  const innovationUrl = `${origin}${router.resolve('/webchat/research-innovation-analysis').href}`;
  const clinicalValueUrl = `${origin}${router.resolve('/webchat/clinical-value-analysis').href}`;
  const topicSelectionUrl = `${origin}${router.resolve('/webchat/topic-selection-assistant').href}`;
  const prospectivePlanUrl = `${origin}${router.resolve('/webchat/prospective-research-plan').href}`;
  const paperGenerationUrl = `${origin}${router.resolve('/webchat/paper-generation-assistant').href}`;
  return [
    {
      id: 'hotspot',
      placeholder: false,
      title: '研究热点并推荐文献智能体',
      tag: '已上线',
      status: '真实检索流',
      path: '/webchat/literature-hotspot-recommendation',
      href: hotUrl,
      description:
        '围绕研究疾病、人群、证型和研究设计口径，生成研究热点，推荐代表性文献，并整理可放入开题报告的文献述评。',
      points: ['热点推荐', '文献排序', '分析报告', '真实 PubMed/Hermes']
    },
    {
      id: 'analysis',
      placeholder: false,
      title: '文献分析总结提炼智能体',
      tag: '已上线',
      status: '异步逐篇分析',
      path: '/webchat/literature-analysis-summary',
      href: analysisUrl,
      description:
        '支持上传一篇或多篇文献，逐篇抽取标题、摘要、设计与结局，并生成核心结论、临床可用性、科研价值与分析报告。',
      points: ['上传多篇', '逐篇出结果', '任务状态', '分析总结']
    },
    {
      id: 'effectiveness',
      placeholder: false,
      title: '临床有效性分析智能体',
      tag: '已上线',
      status: '多阶段任务流',
      path: '/webchat/clinical-effectiveness-analysis',
      href: effectivenessUrl,
      description: '围绕数据清洗、疗效终点、安全性指标、亚组分析和图表推荐，输出临床有效性分析报告。',
      points: ['数据清洗', '疗效终点', '图表推荐', '分析报告']
    },
    {
      id: 'innovation',
      placeholder: false,
      title: '科研创新性分析智能体',
      tag: '已上线',
      status: '文献+数据整合',
      path: '/webchat/research-innovation-analysis',
      href: innovationUrl,
      description: '支持上传文献并输出研究拆解、现状总结、创新判断、可研究点及分析报告。',
      points: ['多文件上传', '创新判断', '可研究点', '分析报告']
    },
    {
      id: 'clinical-value',
      placeholder: false,
      title: '临床价值发现智能体',
      tag: '已上线',
      status: '文献+数据整合',
      path: '/webchat/clinical-value-analysis',
      href: clinicalValueUrl,
      description: '用于从研究结果中发现临床转化价值、应用场景与实际诊疗收益，支持立项论证。',
      points: ['临床价值', '转化线索', '应用场景', '分析报告']
    },
    {
      id: 'topic-selection',
      placeholder: false,
      title: '辅助科研选题智能体',
      tag: '已上线',
      status: '结构化报告',
      path: '/webchat/topic-selection-assistant',
      href: topicSelectionUrl,
      description: '根据专业方向、研究目标、数据样本与时间限制，输出研究场景、五个候选选题、优先级排序、近期成果判断与局限性提示。',
      points: ['研究场景', '选题优先级', '近期成果', '局限性']
    },
    {
      id: 'prospective-plan',
      placeholder: false,
      title: '前瞻性研究方案智能体',
      tag: '已上线',
      status: '入口占位页',
      path: '/webchat/prospective-research-plan',
      href: prospectivePlanUrl,
      description: '面向前瞻性研究方案设计，预留研究目标、纳排标准、观察指标、时间轴与执行计划等方案生成入口。',
      points: ['研究设计', '指标规划', '随访时间轴', '执行方案']
    },
    {
      id: 'paper-generation',
      placeholder: false,
      title: '智能论文生成智能体',
      tag: '已上线',
      status: '三步写稿流',
      path: '/webchat/paper-generation-assistant',
      href: paperGenerationUrl,
      description: '围绕课题、数据文件、统计规划与图表选择，联动生成统计分析方案、中文期刊论文初稿和 SCI 论文初稿。',
      points: ['多文件上传', '统计规划', '中文稿', 'SCI稿']
    }
  ];
});

</script>

<style scoped>
.research-agents-page {
  min-height: 100vh;
  padding: 18px;
  background:
    linear-gradient(180deg, #f5f6f8 0%, #eef2f6 100%);
}

.research-agents-shell {
  width: min(1500px, 100%);
  margin: 0 auto;
}

.research-agents-hero {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(28, 53, 82, 0.1);
  box-shadow: 0 10px 24px rgba(32, 45, 64, 0.06);
}

.research-agents-hero-copy {
  max-width: 780px;
}

.research-agents-eyebrow {
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #5e7389;
  font-weight: 700;
}

.research-agents-hero h1 {
  margin: 4px 0 6px;
  font-size: 30px;
  line-height: 1.12;
  color: #1d2f43;
}

.research-agents-hero p {
  margin: 0;
  font-size: 15px;
  line-height: 1.6;
  color: #667788;
}

.research-agents-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 8px;
}

.research-agents-card {
  padding: 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(28, 53, 82, 0.1);
  box-shadow: 0 8px 20px rgba(32, 45, 64, 0.05);
}

.research-agents-card-top,
.research-agents-card-actions {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
}

.research-agents-card-tag,
.research-agents-card-status {
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
}

.research-agents-card-tag {
  background: rgba(47, 95, 143, 0.1);
  color: #315674;
}

.research-agents-card-status {
  background: rgba(145, 157, 171, 0.14);
  color: #68798a;
}

.research-agents-card h2 {
  margin: 8px 0 4px;
  font-size: 18px;
  color: #1d2f43;
}

.research-agents-card-desc {
  margin: 0;
  min-height: 56px;
  font-size: 13px;
  line-height: 1.55;
  color: #67798b;
}

.research-agents-card-points {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.research-agents-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(76, 104, 134, 0.08);
  color: #45637f;
  font-size: 12px;
}

.research-agents-card-link {
  margin-top: 8px;
  padding: 9px 10px;
  border-radius: 10px;
  background: rgba(244, 247, 250, 0.96);
}

.research-agents-link-label {
  font-size: 12px;
  font-weight: 700;
  color: #506276;
}

.research-agents-link {
  display: block;
  margin-top: 6px;
  word-break: break-all;
  color: #406a91;
  text-decoration: none;
  font-size: 12px;
  line-height: 1.5;
}

.research-agents-link.muted {
  color: #98a39f;
}

.research-agents-card-actions {
  margin-top: 8px;
  justify-content: flex-start;
}

@media (max-width: 980px) {
  .research-agents-page {
    padding: 12px;
  }

  .research-agents-hero {
    flex-direction: column;
    padding: 14px;
  }

  .research-agents-hero-actions {
    align-items: stretch;
    min-width: 0;
  }

  .research-agents-grid {
    grid-template-columns: 1fr;
  }

  .research-agents-card-desc {
    min-height: 0;
  }
}

@media (min-width: 981px) and (max-width: 1280px) {
  .research-agents-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.research-agents-card.placeholder {
  border-style: dashed;
  opacity: 0.96;
}
</style>
