import type { AgentItem } from '../mock/data';

export type FileStatus = 'present' | 'missing';

export interface WorkspaceFileItem {
  name: string;
  status: FileStatus;
}

export interface WorkspaceRow {
  agentId: string;
  name: string;
  workspace: string;
  workspaceState: string;
  workspaceStateClass: string;
  memorySearch: string;
  bootstrapFiles: WorkspaceFileItem[];
  sessionPath: string;
  sessionFiles: number;
  sessionSize: string;
  indexPath: string;
  indexState: string;
  indexCommand: string;
  memorySources: string[];
}

const workspaceMetaByAgent: Record<string, Omit<WorkspaceRow, 'agentId' | 'name' | 'workspace' | 'memorySearch'>> = {
  main: {
    workspaceState: '已发现',
    workspaceStateClass: 'success',
    bootstrapFiles: [
      { name: 'AGENTS.md', status: 'present' },
      { name: 'SOUL.md', status: 'present' },
      { name: 'TOOLS.md', status: 'present' },
      { name: 'MEMORY.md', status: 'missing' }
    ],
    sessionPath: '~/.hermes/agents/main/sessions',
    sessionFiles: 45,
    sessionSize: '2.6 MB',
    indexPath: '~/.hermes/memory/main.sqlite',
    indexState: '已存在',
    indexCommand: 'hermes memory status --agent main',
    memorySources: ['MEMORY.md / memory/*.md', 'sessions/*.jsonl']
  },
  'support-bot': {
    workspaceState: '待建立',
    workspaceStateClass: 'muted',
    bootstrapFiles: [
      { name: 'AGENTS.md', status: 'missing' },
      { name: 'SOUL.md', status: 'missing' },
      { name: 'TOOLS.md', status: 'missing' },
      { name: 'MEMORY.md', status: 'missing' }
    ],
    sessionPath: '~/.hermes/agents/support-bot/sessions',
    sessionFiles: 0,
    sessionSize: '0 MB',
    indexPath: '~/.hermes/memory/support-bot.sqlite',
    indexState: '待首次构建',
    indexCommand: 'hermes memory status support-bot',
    memorySources: ['MEMORY.md / memory/*.md']
  },
  reporting: {
    workspaceState: '待建立',
    workspaceStateClass: 'muted',
    bootstrapFiles: [
      { name: 'AGENTS.md', status: 'missing' },
      { name: 'SOUL.md', status: 'missing' },
      { name: 'TOOLS.md', status: 'missing' },
      { name: 'MEMORY.md', status: 'missing' }
    ],
    sessionPath: '~/.hermes/agents/reporting/sessions',
    sessionFiles: 0,
    sessionSize: '0 MB',
    indexPath: '~/.hermes/memory/reporting.sqlite',
    indexState: '未启用',
    indexCommand: 'hermes memory status --agent reporting',
    memorySources: ['MEMORY.md / memory/*.md']
  }
};

export function buildWorkspaceRows(agents: AgentItem[]): WorkspaceRow[] {
  return agents.map((item) => {
    const fallbackMeta = workspaceMetaByAgent.main;
    const meta = workspaceMetaByAgent[item.id] ?? fallbackMeta;
    return {
      agentId: item.id,
      name: item.name,
      workspace: item.workspace,
      workspaceState: meta.workspaceState,
      workspaceStateClass: meta.workspaceStateClass,
      memorySearch: item.memorySearchEnabled ? item.memorySearchSources.join(' + ') : '未启用',
      bootstrapFiles: meta.bootstrapFiles,
      sessionPath: meta.sessionPath,
      sessionFiles: meta.sessionFiles,
      sessionSize: meta.sessionSize,
      indexPath: meta.indexPath,
      indexState: meta.indexState,
      indexCommand: meta.indexCommand,
      memorySources: meta.memorySources
    };
  });
}

export const memoryOps = [
  { label: '状态检查', command: 'hermes memory status' },
  { label: '重建索引', command: 'hermes memory status' },
  { label: '内容搜索', command: 'hermes memory status' }
];

export const memoryConfigFields = [
  'memorySearch.enabled',
  'memorySearch.sources',
  'memorySearch.extraPaths',
  'memorySearch.store.path',
  'memorySearch.sync.onSearch',
  'memorySearch.sync.watch',
  'memorySearch.sync.sessions.deltaBytes',
  'memorySearch.sync.sessions.deltaMessages'
];

export const reliableIndicators = [
  '工作区路径',
  '核心引导文件存在状态',
  '会话目录文件数 / 大小',
  '索引库文件路径',
  'memorySearch.sources',
  'memorySearch.extraPaths',
  'hermes memory status'
];

export const removableIndicators = ['标准文件 8', 'Memory 文件 14', '已启用索引 2'];

export const backupPlans = [
  {
    title: '配置备份',
    type: '原生',
    typeClass: 'accent',
    command: 'hermes backup -q',
    scope: '仅备份 config.yaml，适合导入配置、同步配置前自动执行。',
    schedule: '建议：每次平台写入配置前自动执行'
  },
  {
    title: '记忆备份',
    type: '平台',
    typeClass: 'violet',
    command: '打包 workspace 引导文件 + ~/.hermes/memory/*.sqlite',
    scope: '保护 AGENTS.md、SOUL.md、TOOLS.md、MEMORY.md 与索引库。',
    schedule: '建议：每日定时 + 手工触发'
  },
  {
    title: '完整备份',
    type: '原生',
    typeClass: 'success',
    command: 'hermes backup',
    scope: '覆盖 state / config / credentials / workspace，适合升级前、迁移前。',
    schedule: '建议：每周一次，或重大变更前执行'
  }
];

export const restoreSteps = [
  '先校验备份包完整性，再生成恢复前快照',
  '停止 Gateway，锁定平台写操作',
  '选择恢复范围：配置 / 工作区记忆 / 索引库 / 完整恢复',
  '覆盖恢复目标文件，保留恢复日志',
  '执行 hermes memory status 重建索引',
  '启动 Gateway，做一次恢复后状态校验'
];

export const autoPolicies = [
  { label: '配置备份保留', value: '最近 10 份' },
  { label: '记忆备份保留', value: '最近 7 天' },
  { label: '完整备份保留', value: '最近 4 份' },
  { label: '完整备份频率', value: '每周 / 升级前 / 迁移前' }
];

export const configSnapshots = [
  'config.yaml.bak',
  'config.yaml.bak.1',
  'config.yaml.bak.2',
  'config.yaml.bak.3',
  'config.yaml.bak.4'
];
