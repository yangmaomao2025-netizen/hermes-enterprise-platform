import { createRouter, createWebHistory } from 'vue-router';
import { usePrototypeStore } from '../mock/store';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/console/overview' },
    {
      path: '/login',
      name: 'login',
      component: () => import('../pages/LoginPage.vue'),
      meta: { title: '登录', public: true }
    },
    {
      path: '/webchat/research-agents',
      name: 'webchat-research-agents',
      component: () => import('../pages/ResearchAgentsHomePage.vue'),
      meta: { title: '科研智能体导航首页', public: true }
    },
    {
      path: '/webchat/widget',
      name: 'webchat-widget',
      component: () => import('../pages/WebWidgetPage.vue'),
      meta: { title: 'Web消息窗', public: true }
    },
    {
      path: '/webchat/agent-workspace',
      name: 'webchat-agent-workspace',
      component: () => import('../pages/AgentWorkspaceStandalonePage.vue'),
      meta: { title: '智能体工作台', public: true }
    },
    {
      path: '/webchat/agent-workspace/hot-tracking',
      name: 'webchat-agent-workspace-hot-tracking',
      component: () => import('../pages/TcmHotTrackingPrototypePage.vue'),
      meta: { title: '中医科研热点追踪', public: true }
    },
    {
      path: '/webchat/literature-hotspot-recommendation',
      name: 'webchat-literature-hotspot-recommendation',
      component: () => import('../pages/LiteratureHotspotRecommendationPage.vue'),
      meta: { title: '研究热点推荐相关文献智能体', public: true }
    },
    {
      path: '/webchat/literature-analysis-summary',
      name: 'webchat-literature-analysis-summary',
      component: () => import('../pages/LiteratureAnalysisSummaryPage.vue'),
      meta: { title: '文献分析总结智能体', public: true }
    },
    {
      path: '/webchat/clinical-effectiveness-analysis',
      name: 'webchat-clinical-effectiveness-analysis',
      component: () => import('../pages/ClinicalEffectivenessAnalysisPage.vue'),
      meta: { title: '临床有效性分析智能体', public: true }
    },
    {
      path: '/webchat/clinical-value-analysis',
      name: 'webchat-clinical-value-analysis',
      component: () => import('../pages/ClinicalValueAnalysisPage.vue'),
      meta: { title: '临床价值发现智能体', public: true }
    },
    {
      path: '/webchat/research-innovation-analysis',
      name: 'webchat-research-innovation-analysis',
      component: () => import('../pages/ResearchInnovationAnalysisPage.vue'),
      meta: { title: '科研创新性分析智能体', public: true }
    },
    {
      path: '/webchat/topic-selection-assistant',
      name: 'webchat-topic-selection-assistant',
      component: () => import('../pages/TopicSelectionAssistantPage.vue'),
      meta: { title: '辅助科研选题智能体', public: true }
    },
    {
      path: '/webchat/prospective-research-plan',
      name: 'webchat-prospective-research-plan',
      component: () => import('../pages/ProspectiveResearchPlanPage.vue'),
      meta: { title: '前瞻性研究方案智能体', public: true }
    },
    {
      path: '/webchat/paper-generation-assistant',
      name: 'webchat-paper-generation-assistant',
      component: () => import('../pages/PaperGenerationAgentPage.vue'),
      meta: { title: '智能论文生成智能体', public: true }
    },
    {
      path: '/webchat/tcm-research-workspace',
      name: 'webchat-tcm-research-workspace',
      component: () => import('../pages/TcmResearchDataWorkspacePrototypePage.vue'),
      meta: { title: '中医科研数据分析工作台', public: true }
    },
    {
      path: '/webchat/statistics-methods-prototype',
      name: 'webchat-statistics-methods-prototype',
      component: () => import('../pages/StatisticsMethodsPrototypePage.vue'),
      meta: { title: '统计方法智能体原型', public: true }
    },
    {
      path: '/webchat/statistics-chat-prototype',
      name: 'webchat-statistics-chat-prototype',
      component: () => import('../pages/StatisticsChatPrototypePage.vue'),
      meta: { title: '统计方法智能体聊天原型', public: true }
    },
    {
      path: '/webchat/lung-cancer-real-analysis',
      name: 'webchat-lung-cancer-real-analysis',
      component: () => import('../pages/LungCancerRealAnalysisPage.vue'),
      meta: { title: '肺癌真实分析页', public: true }
    },
    {
      path: '/webchat/lung-cancer-research-briefing',
      name: 'webchat-lung-cancer-research-briefing',
      component: () => import('../pages/LungCancerResearchBriefingPage.vue'),
      meta: { title: '肺癌科研汇报页', public: true }
    },
    {
      path: '/webchat/statistics-delivery-center',
      name: 'webchat-statistics-delivery-center',
      component: () => import('../pages/StatisticsDeliveryCenterPage.vue'),
      meta: { title: '统计交付中心页', public: true }
    },
    {
      path: '/webchat/statistics-chart-studio',
      name: 'webchat-statistics-chart-studio',
      component: () => import('../pages/StatisticsChartStudioPage.vue'),
      meta: { title: '统计图表产出页', public: true }
    },
    {
      path: '/webchat/statistics-analysis-workspace',
      name: 'webchat-statistics-analysis-workspace',
      component: () => import('../pages/StatisticsAnalysisWorkspacePrototypePage.vue'),
      meta: { title: '科研统计分析智能体工作台', public: true }
    },
    {
      path: '/webchat/statistics-report-showcase',
      name: 'webchat-statistics-report-showcase',
      component: () => import('../pages/StatisticsReportShowcasePage.vue'),
      meta: { title: '统计报告预览页', public: true }
    },
    {
      path: '/webchat/statistics-export-workbench',
      name: 'webchat-statistics-export-workbench',
      component: () => import('../pages/StatisticsExportWorkbenchPage.vue'),
      meta: { title: '统计导出中心页', public: true }
    },
    {
      path: '/console/overview',
      name: 'overview',
      component: () => import('../pages/OverviewPage.vue'),
      meta: { title: '概览指标', section: 'console' }
    },
    {
      path: '/console/assistant',
      name: 'assistant',
      component: () => import('../pages/ningtangAssistantPage.vue'),
      meta: { title: '宁唐助手', section: 'console' }
    },
    {
      path: '/console/scheduler',
      name: 'scheduler',
      component: () => import('../pages/SchedulerPage.vue'),
      meta: { title: '定时任务', section: 'console' }
    },
    {
      path: '/console/shortcuts',
      name: 'shortcuts',
      redirect: '/console/services',
      meta: { title: '服务运维', section: 'console' }
    },
    {
      path: '/console/services',
      name: 'services',
      component: () => import('../pages/ServicesPage.vue'),
      meta: { title: '服务运维', section: 'console' }
    },
    {
      path: '/console/models',
      name: 'models',
      component: () => import('../pages/ModelsPage.vue'),
      meta: { title: '模型配置', section: 'console' }
    },
    {
      path: '/console/channels',
      name: 'channels',
      component: () => import('../pages/ChannelsPage.vue'),
      meta: { title: '消息渠道', section: 'console' }
    },
    {
      path: '/console/agents',
      name: 'agents',
      component: () => import('../pages/AgentsPage.vue'),
      meta: { title: 'Agent管理', section: 'console' }
    },
    {
      path: '/console/user-agents',
      name: 'user-agents',
      component: () => import('../pages/UserAgentsPage.vue'),
      meta: { title: 'Agent权限', section: 'console' }
    },
    {
      path: '/console/web-channel',
      name: 'web-channel',
      component: () => import('../pages/ChatPage.vue'),
      meta: { title: '会话查看', section: 'console' }
    },
    {
      path: '/console/workspace-memory',
      name: 'workspace-memory',
      redirect: '/console/workspaces',
      meta: { title: '工作区管理', section: 'console' }
    },
    {
      path: '/console/workspaces',
      name: 'workspaces',
      component: () => import('../pages/WorkspaceManagementPage.vue'),
      meta: { title: '工作区管理', section: 'console' }
    },
    {
      path: '/console/memory-index',
      name: 'memory-index',
      component: () => import('../pages/MemoryIndexPage.vue'),
      meta: { title: '记忆与索引', section: 'console' }
    },
    {
      path: '/console/backups',
      name: 'backups',
      component: () => import('../pages/BackupRecoveryPage.vue'),
      meta: { title: '备份与恢复', section: 'console' }
    },
    {
      path: '/console/diagnostics',
      name: 'diagnostics',
      redirect: '/console/services',
      meta: { title: '服务运维', section: 'console' }
    },
    {
      path: '/admin/gateway-security',
      name: 'gateway-security',
      component: () => import('../pages/GatewaySecurityPage.vue'),
      meta: { title: '安全配置', section: 'admin' }
    },
    {
      path: '/console/logs',
      name: 'logs',
      component: () => import('../pages/LogsPage.vue'),
      meta: { title: '运行日志', section: 'console' }
    },
    {
      path: '/admin/dashboard',
      name: 'admin-dashboard',
      redirect: '/console/overview',
      meta: { title: '概览', section: 'console' }
    },
    {
      path: '/admin/users',
      name: 'admin-users',
      component: () => import('../pages/UsersPage.vue'),
      meta: { title: '用户管理', section: 'admin' }
    },
    {
      path: '/admin/audit',
      name: 'admin-audit',
      component: () => import('../pages/AuditPage.vue'),
      meta: { title: '审计日志', section: 'admin' }
    },
    {
      path: '/admin/settings',
      name: 'admin-settings',
      component: () => import('../pages/SettingsPage.vue'),
      meta: { title: '外观配置', section: 'admin' }
    }
  ]
});

router.beforeEach((to) => {
  const { state } = usePrototypeStore();
  if (to.meta.public) {
    return true;
  }
  if (!state.isAuthenticated) {
    return '/login';
  }
  return true;
});

export default router;
