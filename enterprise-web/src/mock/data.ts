export type ServiceState = 'healthy' | 'warning' | 'offline';
export type ChannelState = 'enabled' | 'disabled';
export type UserState = 'active' | 'inactive';
export type AuditState = 'success' | 'warning';
export type ModelAuthState = 'ready' | 'pending' | 'error';
export type ChannelAccountState = 'ready' | 'pending' | 'expired';
export type ChannelBindingMatchType = 'default' | 'peer' | 'group';

export interface ChannelBindingRule {
  id: string;
  agentId: string;
  matchType: ChannelBindingMatchType;
  matchValue: string;
  enabled: boolean;
}

export interface OverviewMetric {
  key: string;
  label: string;
  value: string;
  trend: string;
  tone: 'blue' | 'green' | 'orange' | 'violet';
}

export interface ServiceStatus {
  id: string;
  name: string;
  status: ServiceState;
  detail: string;
}

export interface ModelService {
  id: string;
  provider: string;
  name: string;
  pid: string;
  apiType?: 'openai' | 'dashscope' | 'anthropic';
  endpoint: string;
  models: string[];
  availableModels: string[];
  enabled: boolean;
  hasKey: boolean;
  authStatus: ModelAuthState;
  updatedAt: string;
}

export interface MessageChannel {
  id: string;
  type: string;
  accountKey?: string;
  typeKey?: string;
  name: string;
  botId: string;
  secret: string;
  corpId?: string;
  channelAgentId?: string;
  status: ChannelState;
  isDefault: boolean;
  bindings: ChannelBindingRule[];
  accountState: ChannelAccountState;
  updatedAt: string;
}

export interface AgentItem {
  id: string;
  name: string;
  isDefault: boolean;
  workspace: string;
  agentDir: string;
  modelPrimary: string;
  modelFallbacks: string[];
  skills: string[];
  identityName: string;
  identityTheme: string;
  identityEmoji: string;
  identityAvatar: string;
  groupMentionPatterns: string[];
  runtimeType: 'embedded' | 'acp';
  runtimeAcpAgent: string;
  runtimeAcpBackend: string;
  runtimeAcpMode: 'persistent' | 'oneshot';
  runtimeAcpCwd: string;
  subagentAllowAgents: string[];
  subagentModel: string;
  sandboxMode: 'off' | 'non-main' | 'all';
  sandboxScope: 'session' | 'agent' | 'shared';
  sandboxWorkspaceAccess: 'none' | 'ro' | 'rw';
  toolProfile: 'minimal' | 'coding' | 'messaging' | 'full';
  toolAllow: string[];
  toolDeny: string[];
  toolsElevatedEnabled: boolean;
  memorySearchEnabled: boolean;
  memorySearchSources: Array<'memory' | 'sessions'>;
  params: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  model: string;
  messages: ChatMessage[];
}

export interface RuntimeLog {
  id: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  module: string;
  time: string;
  summary: string;
  content: string;
}

export interface DashboardMetric {
  label: string;
  value: string;
  subtext: string;
  tone: 'blue' | 'green' | 'orange' | 'violet';
}

export interface UserItem {
  id: string;
  email: string;
  name: string;
  role: string;
  status: UserState;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  operator: string;
  action: string;
  resource: string;
  status: AuditState;
  createdAt: string;
}

export interface OrgSettings {
  orgName: string;
  systemName: string;
  description: string;
  notice: string;
}

export const overviewMetrics: OverviewMetric[] = [
  { key: 'gateway', label: 'Gateway 状态', value: '正常', trend: 'hermes status', tone: 'blue' },
  { key: 'agents', label: '已配置 Agent', value: '3', trend: 'routing.agents', tone: 'green' },
  { key: 'channels', label: '已接入渠道', value: '3', trend: 'channels list', tone: 'violet' },
  { key: 'sessions', label: '活跃会话', value: '3', trend: 'sessions --active', tone: 'orange' }
];

export const serviceStatuses: ServiceStatus[] = [
  { id: 'svc-1', name: 'Gateway 健康检查', status: 'healthy', detail: '可通过 hermes status / gateway status 获取' },
  { id: 'svc-2', name: '模型认证状态', status: 'healthy', detail: '可通过 hermes models status 获取' },
  { id: 'svc-3', name: '渠道接入状态', status: 'healthy', detail: '可通过 hermes status 获取' },
  { id: 'svc-4', name: '会话存储状态', status: 'healthy', detail: '可通过 sessions.list / sessions --json 获取' }
];

export const modelServices: ModelService[] = [
  {
    id: 'model-1',
    provider: '百炼',
    name: 'Bailian Coding',
    pid: 'bailian-coding',
    endpoint: 'https://coding.dashscope.aliyuncs.com/v1',
    models: ['qwen-max', 'qwen-plus', 'qwen-coder-plus'],
    availableModels: ['qwen-max', 'qwen-plus', 'qwen-coder-plus', 'qwen-long'],
    enabled: true,
    hasKey: true,
    authStatus: 'ready',
    updatedAt: '2026-03-28 09:15'
  },
  {
    id: 'model-2',
    provider: 'MiniMax',
    name: 'MiniMax CN',
    pid: 'minimax-cn',
    endpoint: 'https://api.minimaxi.com/anthropic',
    models: ['MiniMax-M2.5', 'MiniMax-Text-01'],
    availableModels: ['MiniMax-M2.5', 'MiniMax-Text-01', 'MiniMax-VL-01'],
    enabled: true,
    hasKey: true,
    authStatus: 'ready',
    updatedAt: '2026-03-27 18:40'
  },
  {
    id: 'model-3',
    provider: '宁唐健康',
    name: '宁唐健康问答',
    pid: 'ningtang-health',
    endpoint: 'https://health-ai.ningtang.com/v1',
    models: ['nt-health-v1', 'nt-consult-v2'],
    availableModels: ['nt-health-v1', 'nt-consult-v2', 'nt-care-v1'],
    enabled: false,
    hasKey: false,
    authStatus: 'pending',
    updatedAt: '2026-03-26 14:10'
  }
];

export const messageChannels: MessageChannel[] = [
  {
    id: 'channel-1',
    type: '飞书',
    name: '宁唐研发飞书应用',
    botId: 'cli_a91824',
    secret: 'feishu-secret-001',
    status: 'enabled',
    isDefault: true,
    bindings: [
      {
        id: 'binding-feishu-1',
        agentId: 'main',
        matchType: 'default',
        matchValue: '',
        enabled: true
      },
      {
        id: 'binding-feishu-2',
        agentId: 'support-bot',
        matchType: 'peer',
        matchValue: 'ou_2a1c8f_support',
        enabled: true
      }
    ],
    accountState: 'ready',
    updatedAt: '2026-03-29 09:20'
  },
  {
    id: 'channel-2',
    type: '飞书',
    name: '宁唐运营飞书应用',
    botId: 'cli_b20416',
    secret: 'feishu-secret-002',
    status: 'enabled',
    isDefault: false,
    bindings: [
      {
        id: 'binding-feishu-3',
        agentId: 'reporting',
        matchType: 'default',
        matchValue: '',
        enabled: true
      }
    ],
    accountState: 'ready',
    updatedAt: '2026-03-29 11:05'
  },
  {
    id: 'channel-3',
    type: '钉钉',
    name: '宁唐服务钉钉机器人',
    botId: 'ding_f43108',
    secret: 'dingtalk-secret-001',
    status: 'enabled',
    isDefault: false,
    bindings: [
      {
        id: 'binding-dingtalk-1',
        agentId: 'support-bot',
        matchType: 'default',
        matchValue: '',
        enabled: true
      }
    ],
    accountState: 'pending',
    updatedAt: '2026-03-28 17:40'
  },
  {
    id: 'channel-4',
    type: '微信',
    name: '微信扫码账号',
    botId: 'wechat-login-582014',
    secret: 'wechat-session-token',
    status: 'disabled',
    isDefault: false,
    bindings: [
      {
        id: 'binding-wechat-1',
        agentId: 'main',
        matchType: 'default',
        matchValue: '',
        enabled: true
      }
    ],
    accountState: 'pending',
    updatedAt: '2026-03-28 19:10'
  }
];

export const agents: AgentItem[] = [
  {
    id: 'main',
    name: '主控 Agent',
    isDefault: true,
    workspace: '~/.hermes/workspace',
    agentDir: '~/.hermes/agents/main/agent',
    modelPrimary: 'bailian/qwen-max',
    modelFallbacks: ['openai/gpt-5.2'],
    skills: ['all'],
    identityName: '宁唐主助手',
    identityTheme: '企业平台值守',
    identityEmoji: '🧭',
    identityAvatar: 'avatars/main.png',
    groupMentionPatterns: ['@hermes', '@宁唐助手'],
    runtimeType: 'embedded',
    runtimeAcpAgent: '',
    runtimeAcpBackend: '',
    runtimeAcpMode: 'persistent',
    runtimeAcpCwd: '',
    subagentAllowAgents: ['support-bot', 'reporting'],
    subagentModel: 'bailian/qwen-max',
    sandboxMode: 'off',
    sandboxScope: 'agent',
    sandboxWorkspaceAccess: 'rw',
    toolProfile: 'coding',
    toolAllow: ['browser', 'gateway'],
    toolDeny: ['canvas'],
    toolsElevatedEnabled: true,
    memorySearchEnabled: true,
    memorySearchSources: ['memory', 'sessions'],
    params: '{"cacheRetention":"none"}'
  },
  {
    id: 'support-bot',
    name: 'support-bot',
    isDefault: false,
    workspace: '~/.hermes/workspace-support',
    agentDir: '~/.hermes/agents/support-bot/agent',
    modelPrimary: 'ningtang-health/nt-consult-v2',
    modelFallbacks: ['bailian/qwen-plus'],
    skills: ['support', 'faq'],
    identityName: '客服助手',
    identityTheme: '医疗服务接待',
    identityEmoji: '💬',
    identityAvatar: 'avatars/support.png',
    groupMentionPatterns: ['@客服助手', '@support-bot'],
    runtimeType: 'embedded',
    runtimeAcpAgent: '',
    runtimeAcpBackend: '',
    runtimeAcpMode: 'persistent',
    runtimeAcpCwd: '',
    subagentAllowAgents: ['support-bot'],
    subagentModel: '',
    sandboxMode: 'non-main',
    sandboxScope: 'agent',
    sandboxWorkspaceAccess: 'ro',
    toolProfile: 'messaging',
    toolAllow: ['message'],
    toolDeny: ['exec', 'browser'],
    toolsElevatedEnabled: false,
    memorySearchEnabled: true,
    memorySearchSources: ['memory'],
    params: '{"temperature":0.4}'
  },
  {
    id: 'reporting',
    name: 'reporting',
    isDefault: false,
    workspace: '~/.hermes/workspace-reporting',
    agentDir: '~/.hermes/agents/reporting/agent',
    modelPrimary: 'minimax/MiniMax-M2.5',
    modelFallbacks: [],
    skills: ['reports'],
    identityName: '经营分析助手',
    identityTheme: '运营复盘分析',
    identityEmoji: '📊',
    identityAvatar: 'avatars/reporting.png',
    groupMentionPatterns: ['@经营分析', '@reporting'],
    runtimeType: 'acp',
    runtimeAcpAgent: 'codex',
    runtimeAcpBackend: 'acpx',
    runtimeAcpMode: 'persistent',
    runtimeAcpCwd: '/workspace/reporting',
    subagentAllowAgents: ['reporting'],
    subagentModel: 'minimax/MiniMax-M2.5',
    sandboxMode: 'all',
    sandboxScope: 'agent',
    sandboxWorkspaceAccess: 'rw',
    toolProfile: 'coding',
    toolAllow: ['gateway', 'sessions_spawn'],
    toolDeny: ['message'],
    toolsElevatedEnabled: true,
    memorySearchEnabled: false,
    memorySearchSources: ['memory'],
    params: '{"maxTokens":8192}'
  }
];

export const chatSessions: ChatSession[] = [
  {
    id: 'chat-1',
    title: '消息功能测试',
    updatedAt: '2026/3/28',
    model: 'Bailian Coding',
    messages: [
      {
        id: 'msg-1',
        role: 'assistant',
        content: '你好，我是宁唐健康 Hermes 企业助手，可以协助你处理配置、知识问答和工作流问题。',
        createdAt: '09:20'
      },
      {
        id: 'msg-2',
        role: 'user',
        content: '帮我总结今天系统运行情况。',
        createdAt: '09:21'
      },
      {
        id: 'msg-3',
        role: 'assistant',
        content: '截至目前系统总体稳定，3 个待处理告警中有 1 个为企业微信消息桥接异常，建议先检查回调配置与签名密钥。',
        createdAt: '09:21'
      }
    ]
  },
  {
    id: 'chat-2',
    title: 'minimax 服务安装检查',
    updatedAt: '2026/3/27',
    model: 'MiniMax CN',
    messages: [
      {
        id: 'msg-4',
        role: 'user',
        content: 'MiniMax 通道接入失败排查步骤有哪些？',
        createdAt: '18:05'
      },
      {
        id: 'msg-5',
        role: 'assistant',
        content: '建议先检查 API Key、基础 URL、模型名和外网连通性，再查看运行日志中的请求返回码。',
        createdAt: '18:05'
      }
    ]
  },
  {
    id: 'chat-3',
    title: '天气查询',
    updatedAt: '2026/3/26',
    model: 'Bailian Coding',
    messages: [
      {
        id: 'msg-6',
        role: 'user',
        content: '帮我生成一个面向管理层的日报框架。',
        createdAt: '16:11'
      },
      {
        id: 'msg-7',
        role: 'assistant',
        content: '可以按经营指标、系统稳定性、重点项目推进、风险与明日计划四部分组织。',
        createdAt: '16:11'
      }
    ]
  }
];

export const runtimeLogs: RuntimeLog[] = [
  {
    id: 'log-1',
    level: 'ERROR',
    module: 'message-bridge',
    time: '2026-03-28 09:57:13',
    summary: '企业微信回调签名校验失败',
    content:
      '2026-03-28 09:57:13 ERROR [message-bridge] Signature verification failed for callback /wxwork/hook. requestId=req-99121'
  },
  {
    id: 'log-2',
    level: 'WARN',
    module: 'agent-monitor',
    time: '2026-03-28 09:46:52',
    summary: 'support-bot 响应时间升高',
    content:
      '2026-03-28 09:46:52 WARN [agent-monitor] Agent support-bot latency increased to 810ms. gateway=gateway-01'
  },
  {
    id: 'log-3',
    level: 'INFO',
    module: 'model-service',
    time: '2026-03-28 09:15:07',
    summary: 'Bailian Coding 配置刷新完成',
    content:
      '2026-03-28 09:15:07 INFO [model-service] Refresh completed for model service Bailian Coding. models=qwen-max,qwen-plus,qwen-coder-plus'
  },
  {
    id: 'log-4',
    level: 'INFO',
    module: 'auth',
    time: '2026-03-28 08:41:39',
    summary: '管理员登录成功',
    content: '2026-03-28 08:41:39 INFO [auth] login success. user=admin@ningtang.health ip=10.12.4.20'
  }
];

export const dashboardMetrics: DashboardMetric[] = [
  { label: '总用户数', value: '134', subtext: '本周新增 12', tone: 'blue' },
  { label: '活跃用户', value: '88', subtext: '活跃率 65.7%', tone: 'green' },
  { label: '消息调用', value: '18,420', subtext: '近 7 日累计', tone: 'violet' },
  { label: '异常事件', value: '9', subtext: '较昨日下降 3', tone: 'orange' }
];

export const users: UserItem[] = [
  {
    id: 'user-1',
    email: 'admin@ningtang.health',
    name: '系统管理员',
    role: '管理员',
    status: 'active',
    createdAt: '2026/03/07'
  },
  {
    id: 'user-2',
    email: 'demo@ningtang.health',
    name: '产品演示账号',
    role: '演示用户',
    status: 'active',
    createdAt: '2026/03/07'
  },
  {
    id: 'user-3',
    email: 'yangzhengtao@testmail.com',
    name: '杨政涛',
    role: '普通用户',
    status: 'inactive',
    createdAt: '2026/03/25'
  }
];

export const auditLogs: AuditLog[] = [
  {
    id: 'audit-1',
    operator: 'admin@ningtang.health',
    action: '新增模型服务',
    resource: 'Bailian Coding',
    status: 'success',
    createdAt: '09:15:21'
  },
  {
    id: 'audit-2',
    operator: 'admin@ningtang.health',
    action: '修改消息渠道',
    resource: '企业微信智能助手',
    status: 'success',
    createdAt: '09:03:17'
  },
  {
    id: 'audit-3',
    operator: 'ops@ningtang.health',
    action: '重启 Agent',
    resource: 'support-bot',
    status: 'warning',
    createdAt: '08:54:20'
  }
];

export const orgSettings: OrgSettings = {
  orgName: '宁唐健康',
  systemName: 'Hermes 企业版',
  description:
    '面向宁唐健康内部 AI 助手、知识问答与运营管理的一体化工作台，支持模型配置、消息接入、运行监控与企业管理。',
  notice: '所有对话与日志仅供内部业务使用，请勿上传涉及患者隐私和未脱敏数据。'
};
