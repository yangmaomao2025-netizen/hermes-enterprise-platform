import type { MessageChannel, ModelService, UserItem } from '../mock/data';
import type { AgentItem } from '../mock/data';

type RuntimeState = 'healthy' | 'warning' | 'offline';

export interface OpenClawRuntimeResponse {
  ok: boolean;
  service: {
    name: string;
    version: string;
    port: string;
    access: string;
    openUrl: string;
    statusCommand: string;
    configPath: string;
    bind: string;
    probeTarget: string;
    configUpdatedAt?: string;
  };
  runtime: {
    status: RuntimeState;
    statusLabel: string;
    runtimeRunning: boolean;
    rpcHealthy: boolean;
    probeSummary: string;
    issues: string[];
    healthOutput: string;
    statusOutput: string;
    combinedOutput: string;
  };
}

export interface OpenClawConfigResponse {
  ok: boolean;
  path: string;
  updatedAt: string;
  raw: string;
  config: Record<string, any> | null;
  error?: string;
  summary: {
    providers: Array<{
      key: string;
      baseUrl: string;
      api: string;
      models: string[];
    }>;
    channels: Array<{
      type: string;
      accountKey: string;
      enabled: boolean;
      name: string;
      botId: string;
    }>;
    agentDefaults: Record<string, any> | null;
    gateway: Record<string, any> | null;
  };
}

export interface OpenClawAgentRecord {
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
  sessionCount: number;
  latestUpdatedAt: string;
  authProfiles: Array<{
    id: string;
    provider: string;
    type: string;
  }>;
  configFiles: {
    models: string;
    authProfiles: string;
    sessions: string;
  };
  modelProviders: string[];
}

export interface OpenClawAgentsResponse {
  ok: boolean;
  updatedAt: string;
  items: OpenClawAgentRecord[];
  error?: string;
}

export interface OpenClawSessionMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface OpenClawSessionRecord {
  id: string;
  sessionKey: string;
  agentId: string;
  userId: string;
  userLabel: string;
  channel: string;
  title: string;
  preview: string;
  updatedAt: string;
  model: string;
  messages: OpenClawSessionMessage[];
}

export interface OpenClawSessionsResponse {
  ok: boolean;
  updatedAt: string;
  items: OpenClawSessionRecord[];
  error?: string;
}

export interface OpenClawUserAccessItem {
  userId: string;
  agentIds: string[];
  updatedAt: string;
}

export interface OpenClawUserAccessResponse {
  ok: boolean;
  path: string;
  updatedAt: string;
  raw: string;
  config: Record<string, any> | null;
  items: OpenClawUserAccessItem[];
  error?: string;
}

export interface PlatformUsersResponse {
  ok: boolean;
  path: string;
  updatedAt: string;
  raw: string;
  config: Record<string, any> | null;
  items: UserItem[];
  error?: string;
}

export interface PlatformUsersMutationResponse {
  ok: boolean;
  message: string;
  updatedAt: string;
  backupPath: string;
  readbackMatched: boolean;
  item: UserItem | null;
  items: UserItem[];
  error?: string;
}

export interface PlatformModelsResponse {
  ok: boolean;
  path: string;
  updatedAt: string;
  raw: string;
  config: Record<string, any> | null;
  items: ModelService[];
  error?: string;
}

export interface PlatformModelsMutationResponse {
  ok: boolean;
  message: string;
  updatedAt: string;
  backupPath: string;
  readbackMatched: boolean;
  item: ModelService | null;
  items: ModelService[];
  error?: string;
}

export interface PlatformChannelPluginRecord {
  key: string;
  installed: boolean;
  version: string;
}

export interface PlatformChannelsResponse {
  ok: boolean;
  path: string;
  updatedAt: string;
  raw: string;
  config: Record<string, any> | null;
  items: MessageChannel[];
  plugins: PlatformChannelPluginRecord[];
  error?: string;
}

export interface PlatformChannelsMutationResponse {
  ok: boolean;
  message: string;
  updatedAt: string;
  backupPath: string;
  readbackMatched: boolean;
  item: MessageChannel | null;
  items: MessageChannel[];
  plugins: PlatformChannelPluginRecord[];
  error?: string;
}

export interface PlatformChannelTargetOption {
  value: string;
  label: string;
  kind: 'user' | 'group' | 'channel';
  source: 'history' | 'config' | 'platform' | 'mirror';
}

export interface PlatformChannelTargetsResponse {
  ok: boolean;
  updatedAt: string;
  channelType: string;
  accountId: string;
  items: PlatformChannelTargetOption[];
  error?: string;
}

export interface PlatformAgentsResponse {
  ok: boolean;
  path: string;
  updatedAt: string;
  raw: string;
  config: Record<string, any> | null;
  items: AgentItem[];
  error?: string;
}

export interface PlatformAgentsMutationResponse {
  ok: boolean;
  message: string;
  updatedAt: string;
  backupPath: string;
  readbackMatched: boolean;
  item: AgentItem | null;
  items: AgentItem[];
  error?: string;
}

export type PlatformSchedulerActionId =
  | 'heartbeat'
  | 'runtime_check'
  | 'memory_check'
  | 'agent_prompt';
export type PlatformSchedulerRunStatus = 'success' | 'failed';
export type PlatformHeartbeatStatus = 'unknown' | 'healthy' | 'warning' | 'offline' | 'paused';
export type PlatformSchedulerScheduleType = 'interval' | 'daily';
export type PlatformSchedulerDeliveryMode = 'none' | 'announce';

export interface PlatformSchedulerJob {
  id: string;
  name: string;
  agentId: string;
  actionId: PlatformSchedulerActionId;
  scheduleType: PlatformSchedulerScheduleType;
  dailyTime: string;
  scheduleTimezone: string;
  mirrorToOpenClaw: boolean;
  openClawCronId: string;
  enabled: boolean;
  intervalMinutes: number;
  graceMinutes: number;
  failureThreshold: number;
  prompt: string;
  deliveryMode: PlatformSchedulerDeliveryMode;
  deliveryChannel: string;
  deliveryAccountId: string;
  deliveryTo: string;
  note: string;
  updatedAt: string;
  lastRunAt: string;
  nextRunAt: string;
  lastStatus: 'idle' | 'running' | PlatformSchedulerRunStatus;
}

export interface PlatformSchedulerRun {
  id: string;
  jobId: string;
  jobName: string;
  agentId: string;
  actionId: PlatformSchedulerActionId;
  trigger: 'scheduled' | 'manual';
  status: PlatformSchedulerRunStatus;
  startedAt: string;
  endedAt: string;
  summary: string;
  output: string;
  heartbeatRecorded: boolean;
}

export interface PlatformHeartbeatState {
  id: string;
  agentId: string;
  sourceJobId: string;
  sourceJobName: string;
  status: PlatformHeartbeatStatus;
  lastBeatAt: string;
  lastSuccessAt: string;
  lastFailureAt: string;
  expectedNextBeatAt: string;
  consecutiveFailures: number;
  message: string;
  updatedAt: string;
}

export interface PlatformSchedulerSummary {
  totalJobs: number;
  enabledJobs: number;
  mirroredJobs: number;
  heartbeatHealthy: number;
  heartbeatWarning: number;
  heartbeatOffline: number;
  recentRuns: number;
}

export interface OpenClawCronMirrorJob {
  id: string;
  name: string;
  agentId: string;
  enabled: boolean;
  scheduleLabel: string;
  nextRunAt: string;
  lastRunAt: string;
  lastStatus: 'idle' | 'running' | 'success' | 'failed' | 'skipped';
  message: string;
  deliveryMode: PlatformSchedulerDeliveryMode;
  deliveryChannel: string;
  deliveryAccountId: string;
  deliveryTo: string;
  platformJobId: string;
  platformManaged: boolean;
  description: string;
}

export interface OpenClawCronMirrorResponse {
  ok: boolean;
  updatedAt: string;
  items: OpenClawCronMirrorJob[];
  statusLabel: string;
  enabled: boolean;
  issues: string[];
  error?: string;
}

export interface PlatformSchedulerResponse {
  ok: boolean;
  path: string;
  updatedAt: string;
  config: Record<string, any> | null;
  jobs: PlatformSchedulerJob[];
  runs: PlatformSchedulerRun[];
  heartbeats: PlatformHeartbeatState[];
  openClawMirror: OpenClawCronMirrorJob[];
  openClawStatusLabel: string;
  summary: PlatformSchedulerSummary;
  error?: string;
}

export interface PlatformSchedulerMutationResponse {
  ok: boolean;
  message: string;
  updatedAt: string;
  backupPath: string;
  readbackMatched: boolean;
  jobs: PlatformSchedulerJob[];
  runs: PlatformSchedulerRun[];
  heartbeats: PlatformHeartbeatState[];
  openClawMirror: OpenClawCronMirrorJob[];
  openClawStatusLabel: string;
  summary: PlatformSchedulerSummary;
  validation?: OpenClawSyncValidation;
  error?: string;
}

export interface PlatformSchedulerDiagnosticsResponse {
  ok: boolean;
  updatedAt: string;
  gatewayStatus: {
    ok: boolean;
    command: string;
    output: string;
  };
  gatewayHealth: {
    ok: boolean;
    command: string;
    output: string;
  };
  cronStatus: {
    ok: boolean;
    command: string;
    output: string;
  };
  summary: {
    gatewayRunning: boolean;
    cronReachable: boolean;
    recommendation: string;
  };
  error?: string;
}

export interface PlatformSecurityRecord {
  port: number;
  accessStrategy: string;
  toolProfile: string;
  sandboxMode: string;
  authMode: string;
  corsAllowedOrigins: string[];
}

export interface PlatformSecurityResponse {
  ok: boolean;
  path: string;
  updatedAt: string;
  raw: string;
  config: Record<string, any> | null;
  security: PlatformSecurityRecord;
  error?: string;
}

export interface PlatformSecurityMutationResponse {
  ok: boolean;
  message: string;
  updatedAt: string;
  backupPath: string;
  readbackMatched: boolean;
  security: PlatformSecurityRecord;
  error?: string;
}

export interface OpenClawSyncValidation {
  valid: boolean;
  path: string;
  error?: string;
}

export interface OpenClawSyncResponse {
  ok: boolean;
  message: string;
  updatedAt: string;
  backupPath: string;
  readbackMatched: boolean;
  mismatchFields: string[];
  validation: OpenClawSyncValidation;
  error?: string;
}

export interface OpenClawDiagnosticsResponse {
  ok: boolean;
  updatedAt: string;
  validation: {
    valid: boolean;
    path: string;
    error?: string;
  };
  recentLogs: {
    command: string;
    available: boolean;
    lineCount: number;
    warnCount: number;
    errorCount: number;
    lines: string[];
    output: string;
    error?: string;
  };
}

export interface OpenClawStorageWorkspaceRow {
  agentId: string;
  name: string;
  workspace: string;
  workspaceState: string;
  workspaceStateClass: string;
  memorySearch: string;
  bootstrapFiles: Array<{
    name: string;
    status: 'present' | 'missing';
  }>;
  sessionPath: string;
  sessionFiles: number;
  sessionSize: string;
  sessionBytes: number;
  indexPath: string;
  indexState: string;
  indexCommand: string;
  memorySources: string[];
}

export interface OpenClawStorageResponse {
  ok: boolean;
  updatedAt: string;
  workspaces: OpenClawStorageWorkspaceRow[];
  backupRuntime: {
    path: string;
    updatedAt: string;
    nativeBackupRoot: string;
    memorySnapshotRoot: string;
    syncArchiveRoot: string;
    historyLimit: number;
    defaultNativeBackupRoot: string;
    defaultMemorySnapshotRoot: string;
    defaultSyncArchiveRoot: string;
    defaultHistoryLimit: number;
  };
  backupHistory: Array<{
    id: string;
    kind: string;
    title: string;
    sourceType: string;
    sourceName: string;
    ok: boolean;
    command: string;
    summary: string;
    output: string;
    stderr: string;
    exitCode: number;
    updatedAt: string;
  }>;
  uploadStorage: {
    path: string;
    rootPath: string;
    rootPathRaw: string;
    partitionStrategy: string;
    renameStrategy: string;
    enabled: boolean;
    retentionDays: number;
    maxFileSizeMb: number;
    fileIndexCount: number;
    validationItems: Array<{
      key: string;
      label: string;
      status: 'success' | 'warning' | 'danger';
      detail: string;
    }>;
    recentFiles: Array<{
      fileId: string;
      originalName: string;
      storedName: string;
      storedPath: string;
      agentId: string;
      userId: string;
      sessionId: string;
      size: number;
      sizeLabel: string;
      mimeType: string;
      uploadedAt: string;
      status: string;
    }>;
  };
  memory: {
    enabledAgents: number;
    sourceTypes: string[];
    indexStores: Array<{
      name: string;
      path: string;
    }>;
  };
  backups: {
    configSnapshots: string[];
    archiveFiles: string[];
    nativeBackups: string[];
    memorySnapshots: string[];
  };
}

export interface OpenClawStorageActionResponse {
  ok: boolean;
  title: string;
  command: string;
  stdout: string;
  stderr: string;
  output: string;
  exitCode: number;
  updatedAt: string;
}

export interface OpenClawUploadStorageSaveResponse {
  ok: boolean;
  path: string;
  updatedAt: string;
  config: {
    enabled: boolean;
    storageRoot: string;
    partitionStrategy: string;
    renameStrategy: string;
    retentionDays: number;
    maxFileSizeMb: number;
    allowedExtensions: string[];
  };
  uploadStorage: OpenClawStorageResponse['uploadStorage'];
}

export interface OpenClawBackupRuntimeSaveResponse {
  ok: boolean;
  path: string;
  updatedAt: string;
  config: OpenClawStorageResponse['backupRuntime'];
  backupRuntime: OpenClawStorageResponse['backupRuntime'];
  backupHistory: OpenClawStorageResponse['backupHistory'];
}

export interface ModelCatalogResponse {
  ok: boolean;
  models: string[];
  provider: string;
  endpoint: string;
  error?: string;
}

export interface ModelTestResponse {
  ok: boolean;
  message: string;
  testedModels: string[];
  provider: string;
  endpoint: string;
  error?: string;
}

export interface RemoteChatResponse {
  ok: boolean;
  content: string;
  provider: string;
  endpoint: string;
  model: string;
  finishReason?: string;
  error?: string;
}

export interface AssistantUploadItem {
  ok: boolean;
  items: Array<{
    uploadId: string;
    kind: 'image' | 'file';
    name: string;
    size: number;
    sizeLabel: string;
    contentType: string;
    storedName: string;
    storedPath: string;
    status: 'stored';
    extractedTextAvailable: boolean;
  }>;
  error?: string;
}

export interface LocalConfiguredActionResponse {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
}

export interface OpenClawPluginInventoryResponse {
  ok: boolean;
  items: Array<{
    id: string;
    name: string;
    enabled: boolean;
    status: string;
    version: string;
    channelIds: string[];
  }>;
  command: string;
  error?: string;
}

export interface OpenClawChannelLoginResponse {
  ok: boolean;
  command: string;
  stdout: string;
  stderr: string;
  output: string;
  exitCode: number;
  error?: string;
}

const channelLabelMap: Record<string, string> = {
  feishu: '飞书',
  wechat_work: '企业微信',
  dingtalk: '钉钉',
  wechat: '微信',
  qq_bot: 'QQ Bot'
};

function formatUpdatedAt(source: string, fallback = '') {
  if (!source) {
    return fallback;
  }
  const date = new Date(source);
  if (Number.isNaN(date.getTime())) {
    return fallback || source;
  }
  return date.toLocaleString('zh-CN', { hour12: false });
}

function normalizeProviderLabel(key: string) {
  if (key === 'zai') {
    return '智谱';
  }
  if (key === 'minimax') {
    return 'MiniMax';
  }
  if (key === 'openai') {
    return 'OpenAI';
  }
  return key;
}

function normalizeModelApiType(api: string, providerKey = '', baseUrl = '') {
  if (
    providerKey === 'bailian-coding' ||
    /dashscope\.aliyuncs\.com/i.test(baseUrl)
  ) {
    return 'dashscope';
  }
  if (api === 'anthropic-messages') {
    return 'anthropic';
  }
  if (api === 'openai-completions' || api === 'openai-responses') {
    return 'openai';
  }
  return 'openai';
}

function normalizeChannelTypeKey(value: string) {
  if (value in channelLabelMap) {
    return value;
  }
  const matched = Object.entries(channelLabelMap).find(([, label]) => label === value);
  return matched?.[0] ?? value;
}

function extractChannelBotId(type: string, account: Record<string, any>, accountKey: string) {
  if (type === 'feishu') {
    return String(account.appId ?? account.botId ?? accountKey);
  }
  if (type === 'wechat_work') {
    return String(account.corpId ?? account.botId ?? accountKey);
  }
  if (type === 'dingtalk') {
    return String(account.clientId ?? account.appKey ?? account.agentId ?? account.botId ?? accountKey);
  }
  if (type === 'qq_bot') {
    return String(account.appId ?? account.botId ?? accountKey);
  }
  return String(account.botId ?? account.id ?? accountKey);
}

function buildChannelBindings(
  configPayload: OpenClawConfigResponse,
  channelType: string,
  accountKey: string,
  defaultAccountKey: string
) {
  const bindings = Array.isArray(configPayload.config?.bindings) ? configPayload.config.bindings : [];
  return bindings
    .filter((item: any) => {
      if (item?.type === 'acp') {
        return false;
      }
      if (String(item?.match?.channel ?? '') !== channelType) {
        return false;
      }
      const bindingAccountId = item?.match?.accountId;
      if (!bindingAccountId) {
        return accountKey === defaultAccountKey;
      }
      if (bindingAccountId === '*') {
        return accountKey === defaultAccountKey;
      }
      return String(bindingAccountId) === accountKey;
    })
    .map((item: any, index: number) => {
      const peer = item?.match?.peer;
      const matchType =
        peer?.kind === 'group' || peer?.kind === 'channel'
          ? 'group'
          : peer?.id
            ? 'peer'
            : 'default';
      return {
        id: `openclaw-binding-${channelType}-${accountKey}-${index + 1}`,
        agentId: String(item?.agentId ?? 'main'),
        matchType,
        matchValue: String(peer?.id ?? ''),
        enabled: item?.enabled !== false
      } as MessageChannel['bindings'][number];
    });
}

export async function fetchOpenClawRuntime() {
  const response = await fetch('/__local/openclaw/runtime');
  const data = (await response.json()) as OpenClawRuntimeResponse & { error?: string };
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_RUNTIME_LOAD_FAILED');
  }
  return data;
}

export async function fetchOpenClawConfig() {
  const response = await fetch('/__local/openclaw/config');
  const data = (await response.json()) as OpenClawConfigResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_CONFIG_LOAD_FAILED');
  }
  return data;
}

export async function fetchOpenClawAgents() {
  const response = await fetch('/__local/openclaw/agents');
  const data = (await response.json()) as OpenClawAgentsResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_AGENTS_LOAD_FAILED');
  }
  return data;
}

export async function fetchOpenClawSessions() {
  const response = await fetch('/__local/openclaw/sessions');
  const data = (await response.json()) as OpenClawSessionsResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_SESSIONS_LOAD_FAILED');
  }
  return data;
}

export async function fetchOpenClawUserAccess() {
  const response = await fetch('/__local/openclaw/user-access');
  const data = (await response.json()) as OpenClawUserAccessResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_USER_ACCESS_LOAD_FAILED');
  }
  return data;
}

export async function fetchPlatformUserAccess() {
  const response = await fetch('/__local/openclaw/platform-user-access');
  const data = (await response.json()) as OpenClawUserAccessResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'PLATFORM_USER_ACCESS_LOAD_FAILED');
  }
  return data;
}

export async function fetchPlatformUsers() {
  const response = await fetch('/__local/openclaw/platform-users');
  const data = (await response.json()) as PlatformUsersResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_PLATFORM_USERS_LOAD_FAILED');
  }
  return data;
}

export async function fetchPlatformModels() {
  const response = await fetch('/__local/openclaw/platform-models');
  const data = (await response.json()) as PlatformModelsResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_PLATFORM_MODELS_LOAD_FAILED');
  }
  return data;
}

export async function fetchPlatformChannels() {
  const response = await fetch('/__local/openclaw/platform-channels');
  const data = (await response.json()) as PlatformChannelsResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_PLATFORM_CHANNELS_LOAD_FAILED');
  }
  return data;
}

export async function fetchPlatformAgents() {
  const response = await fetch('/__local/openclaw/platform-agents');
  const data = (await response.json()) as PlatformAgentsResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_PLATFORM_AGENTS_LOAD_FAILED');
  }
  return data;
}

export async function fetchPlatformScheduler() {
  const response = await fetch('/__local/openclaw/platform-scheduler');
  const data = (await response.json()) as PlatformSchedulerResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_PLATFORM_SCHEDULER_LOAD_FAILED');
  }
  return data;
}

export async function fetchPlatformChannelTargets(params: {
  channelType: string;
  accountId?: string;
  query?: string;
}) {
  const search = new URLSearchParams({
    channelType: params.channelType
  });
  if (params.accountId) {
    search.set('accountId', params.accountId);
  }
  if (params.query) {
    search.set('query', params.query);
  }
  const response = await fetch(`/__local/openclaw/platform-channels/targets?${search.toString()}`);
  const data = (await response.json()) as PlatformChannelTargetsResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_PLATFORM_CHANNEL_TARGETS_LOAD_FAILED');
  }
  return data;
}

export async function fetchPlatformSchedulerDiagnostics() {
  const response = await fetch('/__local/openclaw/platform-scheduler/diagnostics');
  const data = (await response.json()) as PlatformSchedulerDiagnosticsResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_PLATFORM_SCHEDULER_DIAGNOSTICS_FAILED');
  }
  return data;
}

export async function fetchOpenClawCronMirror() {
  const response = await fetch('/__local/openclaw/platform-scheduler/openclaw');
  const data = (await response.json()) as OpenClawCronMirrorResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_CRON_MIRROR_LOAD_FAILED');
  }
  return data;
}

export async function fetchPlatformSecurity() {
  const response = await fetch('/__local/openclaw/platform-security');
  const data = (await response.json()) as PlatformSecurityResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_PLATFORM_SECURITY_LOAD_FAILED');
  }
  return data;
}

export async function fetchPlatformSecurityRuntime() {
  const response = await fetch('/__local/openclaw/platform-security/runtime');
  const data = (await response.json()) as PlatformSecurityResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_PLATFORM_SECURITY_RUNTIME_LOAD_FAILED');
  }
  return data;
}

export async function fetchOpenClawDiagnostics() {
  const response = await fetch('/__local/openclaw/diagnostics');
  const data = (await response.json()) as OpenClawDiagnosticsResponse & { error?: string };
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_DIAGNOSTICS_LOAD_FAILED');
  }
  return data;
}

export async function fetchOpenClawStorage() {
  const response = await fetch('/__local/openclaw/storage');
  const data = (await response.json()) as OpenClawStorageResponse & { error?: string };
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'OPENCLAW_STORAGE_LOAD_FAILED');
  }
  return data;
}

export async function fetchOpenClawPlugins() {
  const response = await fetch('/__local/openclaw/plugins');
  const data = (await response.json()) as OpenClawPluginInventoryResponse & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'OPENCLAW_PLUGINS_LOAD_FAILED');
  }
  return data;
}

export async function runOpenClawStorageAction(body: {
  action: string;
  agentId?: string;
  query?: string;
  sourceType?: string;
  sourceName?: string;
}) {
  const response = await fetch('/__local/openclaw/storage/action', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const data = (await response.json()) as OpenClawStorageActionResponse & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'OPENCLAW_STORAGE_ACTION_FAILED');
  }
  return data;
}

export async function saveOpenClawUploadStorage(body: {
  enabled: boolean;
  storageRoot: string;
  partitionStrategy: string;
  renameStrategy: string;
  retentionDays: number;
  maxFileSizeMb: number;
  allowedExtensions?: string[];
}) {
  return postLocalJson<OpenClawUploadStorageSaveResponse, typeof body>(
    '/__local/openclaw/storage/upload-config',
    body
  );
}

export async function saveOpenClawBackupRuntime(body: {
  nativeBackupRoot: string;
  memorySnapshotRoot: string;
  syncArchiveRoot: string;
  historyLimit: number;
}) {
  return postLocalJson<OpenClawBackupRuntimeSaveResponse, typeof body>(
    '/__local/openclaw/storage/backup-config',
    body
  );
}

export function buildLocalUploadFileUrl(storedPath: string) {
  return `/__local/openclaw/upload-file?path=${encodeURIComponent(storedPath)}`;
}

async function postOpenClawSync<T>(path: string, body: T) {
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const data = (await response.json()) as OpenClawSyncResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.error || data.message || 'OPENCLAW_SYNC_FAILED');
  }
  return data;
}

async function postLocalJson<TResponse, TBody>(path: string, body: TBody) {
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const data = (await response.json()) as TResponse & { ok?: boolean; error?: string; message?: string };
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || data.message || 'LOCAL_REQUEST_FAILED');
  }
  return data as TResponse;
}

export async function syncOpenClawModels(body: {
  services: Array<{
    id: string;
    pid: string;
    endpoint: string;
    apiType?: string;
    models: string[];
    apiKey?: string;
  }>;
}) {
  return postOpenClawSync('/__local/openclaw/models/sync', body);
}

export async function syncOpenClawChannels(body: {
  channels: Array<{
    id: string;
    type: string;
    accountKey?: string;
    name: string;
    botId: string;
    secret?: string;
    corpId?: string;
    channelAgentId?: string;
    status: string;
    isDefault: boolean;
    bindings: MessageChannel['bindings'];
  }>;
  plugins: Array<{ key: string; installed: boolean }>;
}) {
  return postOpenClawSync('/__local/openclaw/channels/sync', body);
}

export async function syncOpenClawAgents(body: {
  agents: Array<{
    id: string;
    name: string;
    isDefault: boolean;
    workspace: string;
    agentDir: string;
    modelPrimary: string;
    modelFallbacks: string[];
    identityName: string;
    identityTheme: string;
    identityEmoji: string;
    identityAvatar: string;
    groupMentionPatterns: string[];
    runtimeType: string;
    runtimeAcpAgent: string;
    runtimeAcpBackend: string;
    runtimeAcpMode: string;
    runtimeAcpCwd: string;
    subagentAllowAgents: string[];
    subagentModel: string;
    sandboxMode: string;
    sandboxScope: string;
    sandboxWorkspaceAccess: string;
    toolProfile: string;
    toolAllow: string[];
    toolDeny: string[];
    toolsElevatedEnabled: boolean;
    params: string;
  }>;
}) {
  return postOpenClawSync('/__local/openclaw/agents/sync', body);
}

export async function syncOpenClawSecurity(body: {
  security: {
    port: number;
    accessStrategy: string;
    toolProfile: string;
    sandboxMode: string;
  };
}) {
  return postOpenClawSync('/__local/openclaw/security/sync', body);
}

export async function syncOpenClawUserAccess(body: {
  records: Array<{
    userId: string;
    agentIds: string[];
  }>;
}) {
  return postOpenClawSync('/__local/openclaw/user-access/sync', body);
}

export async function syncPlatformUserAccess(body: {
  records: Array<{
    userId: string;
    agentIds: string[];
  }>;
}) {
  return postOpenClawSync('/__local/openclaw/platform-user-access/sync', body);
}

export async function savePlatformUser(body: { user: UserItem }) {
  return postLocalJson<PlatformUsersMutationResponse, typeof body>(
    '/__local/openclaw/platform-users/save',
    body
  );
}

export async function savePlatformModel(body: {
  service: ModelService & { apiKey?: string };
  keepStoredKey?: boolean;
}) {
  return postLocalJson<PlatformModelsMutationResponse, typeof body>(
    '/__local/openclaw/platform-models/save',
    body
  );
}

export async function savePlatformChannel(body: {
  channel: MessageChannel;
  plugins?: PlatformChannelPluginRecord[];
}) {
  return postLocalJson<PlatformChannelsMutationResponse, typeof body>(
    '/__local/openclaw/platform-channels/save',
    body
  );
}

export async function deletePlatformModel(body: { id: string }) {
  return postLocalJson<PlatformModelsMutationResponse, typeof body>(
    '/__local/openclaw/platform-models/delete',
    body
  );
}

export async function deletePlatformChannel(body: {
  id: string;
  plugins?: PlatformChannelPluginRecord[];
}) {
  return postLocalJson<PlatformChannelsMutationResponse, typeof body>(
    '/__local/openclaw/platform-channels/delete',
    body
  );
}

export async function savePlatformAgent(body: { agent: AgentItem }) {
  return postLocalJson<PlatformAgentsMutationResponse, typeof body>(
    '/__local/openclaw/platform-agents/save',
    body
  );
}

export async function savePlatformSchedulerJob(body: {
  job: Partial<PlatformSchedulerJob> & { id?: string; name: string; agentId: string };
}) {
  return postLocalJson<PlatformSchedulerMutationResponse, typeof body>(
    '/__local/openclaw/platform-scheduler/save',
    body
  );
}

export async function deletePlatformAgent(body: { id: string }) {
  return postLocalJson<PlatformAgentsMutationResponse, typeof body>(
    '/__local/openclaw/platform-agents/delete',
    body
  );
}

export async function deletePlatformSchedulerJob(body: { id: string }) {
  return postLocalJson<PlatformSchedulerMutationResponse, typeof body>(
    '/__local/openclaw/platform-scheduler/delete',
    body
  );
}

export async function togglePlatformSchedulerJob(body: { id: string }) {
  return postLocalJson<PlatformSchedulerMutationResponse, typeof body>(
    '/__local/openclaw/platform-scheduler/toggle',
    body
  );
}

export async function runPlatformSchedulerJobNow(body: { id: string }) {
  return postLocalJson<PlatformSchedulerMutationResponse, typeof body>(
    '/__local/openclaw/platform-scheduler/run-now',
    body
  );
}

export async function syncPlatformSchedulerFromOpenClaw() {
  return postLocalJson<PlatformSchedulerMutationResponse, Record<string, never>>(
    '/__local/openclaw/platform-scheduler/sync-from-openclaw',
    {}
  );
}

export async function importPlatformSchedulerToOpenClaw() {
  return postLocalJson<PlatformSchedulerMutationResponse, Record<string, never>>(
    '/__local/openclaw/platform-scheduler/import',
    {}
  );
}

export async function validatePlatformSchedulerMirror() {
  return postLocalJson<PlatformSchedulerMutationResponse, Record<string, never>>(
    '/__local/openclaw/platform-scheduler/validate',
    {}
  );
}

export async function restartPlatformSchedulerGateway() {
  return postLocalJson<PlatformSchedulerDiagnosticsResponse, Record<string, never>>(
    '/__local/openclaw/platform-scheduler/restart-gateway',
    {}
  );
}

export async function syncPlatformModelsFromOpenClaw() {
  return postLocalJson<PlatformModelsMutationResponse, Record<string, never>>(
    '/__local/openclaw/platform-models/sync-from-openclaw',
    {}
  );
}

export async function syncPlatformChannelsFromOpenClaw() {
  return postLocalJson<PlatformChannelsMutationResponse, Record<string, never>>(
    '/__local/openclaw/platform-channels/sync-from-openclaw',
    {}
  );
}

export async function syncPlatformAgentsFromOpenClaw() {
  return postLocalJson<PlatformAgentsMutationResponse, Record<string, never>>(
    '/__local/openclaw/platform-agents/sync-from-openclaw',
    {}
  );
}

export async function importPlatformModelsToOpenClaw() {
  return postLocalJson<OpenClawSyncResponse, Record<string, never>>(
    '/__local/openclaw/platform-models/import',
    {}
  );
}

export async function importPlatformChannelsToOpenClaw() {
  return postLocalJson<OpenClawSyncResponse, Record<string, never>>(
    '/__local/openclaw/platform-channels/import',
    {}
  );
}

export async function importPlatformAgentsToOpenClaw() {
  return postLocalJson<OpenClawSyncResponse, Record<string, never>>(
    '/__local/openclaw/platform-agents/import',
    {}
  );
}

export async function restorePlatformModelsOpenClawBackup(body: { backupPath: string }) {
  return postLocalJson<OpenClawSyncResponse, typeof body>(
    '/__local/openclaw/platform-models/restore',
    body
  );
}

export async function restorePlatformChannelsOpenClawBackup(body: { backupPath: string }) {
  return postLocalJson<OpenClawSyncResponse, typeof body>(
    '/__local/openclaw/platform-channels/restore',
    body
  );
}

export async function restorePlatformAgentsOpenClawBackup(body: { backupPath: string }) {
  return postLocalJson<OpenClawSyncResponse, typeof body>(
    '/__local/openclaw/platform-agents/restore',
    body
  );
}

export async function savePlatformSecurity(body: { security: PlatformSecurityRecord }) {
  return postLocalJson<PlatformSecurityMutationResponse, typeof body>(
    '/__local/openclaw/platform-security/save',
    body
  );
}

export async function syncPlatformSecurityFromRuntime() {
  return postLocalJson<PlatformSecurityMutationResponse, Record<string, never>>(
    '/__local/openclaw/platform-security/sync-from-runtime',
    {}
  );
}

export async function importPlatformSecurityToRuntime() {
  return postLocalJson<OpenClawSyncResponse, Record<string, never>>(
    '/__local/openclaw/platform-security/import',
    {}
  );
}

export async function restorePlatformSecurityRuntimeBackup(body: { backupPath: string }) {
  return postLocalJson<OpenClawSyncResponse, typeof body>(
    '/__local/openclaw/platform-security/restore',
    body
  );
}

export async function togglePlatformUserStatus(body: { id: string }) {
  return postLocalJson<PlatformUsersMutationResponse, typeof body>(
    '/__local/openclaw/platform-users/toggle',
    body
  );
}

export async function fetchRemoteModelCatalog(body: {
  endpoint: string;
  apiType: string;
  apiKey: string;
}) {
  return postLocalJson<ModelCatalogResponse, typeof body>('/__local/models/list', body);
}

export async function testRemoteModelService(body: {
  endpoint: string;
  apiType: string;
  apiKey: string;
  models: string[];
}) {
  return postLocalJson<ModelTestResponse, typeof body>('/__local/models/test', body);
}

export async function sendRemoteModelMessage(body: {
  endpoint: string;
  apiType: string;
  apiKey: string;
  model: string;
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  attachments?: Array<{
    name: string;
    kind: 'image' | 'file';
    contentType?: string;
    storedPath: string;
  }>;
  temperature?: number;
}) {
  return postLocalJson<RemoteChatResponse, typeof body>('/__local/models/chat', body);
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('FILE_READ_FAILED'));
    reader.readAsDataURL(file);
  });
}

export async function uploadAssistantFiles(body: {
  sessionId: string;
  kind: 'image' | 'file';
  files: File[];
}) {
  const files = await Promise.all(
    body.files.map(async (file) => {
      const dataUrl = await readFileAsDataUrl(file);
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      return {
        name: file.name,
        size: file.size,
        contentType: file.type || '',
        base64
      };
    })
  );

  return postLocalJson<AssistantUploadItem, {
    sessionId: string;
    kind: 'image' | 'file';
    files: Array<{
      name: string;
      size: number;
      contentType: string;
      base64: string;
    }>;
  }>('/__local/models/assistant-uploads', {
    sessionId: body.sessionId,
    kind: body.kind,
    files
  });
}

export async function runConfiguredLocalAction(body: { id: string }) {
  const response = await fetch('/__local/actions/run', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const data = (await response.json()) as LocalConfiguredActionResponse & { error?: string };
  return {
    ok: response.ok && data.ok !== false,
    stdout: data.stdout || '',
    stderr: data.stderr || data.error || '',
    error: data.error
  };
}

export async function runOpenClawChannelLogin(body: { channel: string; account?: string }) {
  return postLocalJson<OpenClawChannelLoginResponse, typeof body>('/__local/openclaw/channels/login', body);
}

export function mapOpenClawModelsToPlatform(configPayload: OpenClawConfigResponse): ModelService[] {
  const profiles = Object.values(configPayload.config?.auth?.profiles ?? {}) as Array<Record<string, any>>;

  return configPayload.summary.providers.map((provider, index) => {
    const hasProfile = profiles.some((item) => item.provider === provider.key);
    return {
      id: `openclaw-model-${provider.key}`,
      provider: normalizeProviderLabel(provider.key),
      name: normalizeProviderLabel(provider.key),
      pid: provider.key,
      apiType: normalizeModelApiType(provider.api, provider.key, provider.baseUrl),
      endpoint: provider.baseUrl,
      models: [...provider.models],
      availableModels: [...provider.models],
      enabled: true,
      hasKey: hasProfile,
      authStatus: hasProfile ? 'ready' : 'pending',
      updatedAt: configPayload.updatedAt || formatUpdatedAt(configPayload.config?.meta?.lastTouchedAt, `导入序号 ${index + 1}`)
    };
  });
}

export function mapOpenClawChannelsToPlatform(configPayload: OpenClawConfigResponse): MessageChannel[] {
  const updatedAt =
    configPayload.updatedAt || formatUpdatedAt(configPayload.config?.meta?.lastTouchedAt, '未知');
  const channelsConfig = configPayload.config?.channels ?? {};

  return Object.entries(channelsConfig).flatMap(([type, value]) => {
    const channelType = normalizeChannelTypeKey(type);
    const channelValue = value as Record<string, any>;
    const accounts =
      channelValue.accounts && typeof channelValue.accounts === 'object'
        ? Object.entries(channelValue.accounts)
        : [];

    if (!accounts.length) {
      return [];
    }

    const defaultAccountKey = String(channelValue.defaultAccount ?? accounts[0]?.[0] ?? 'default');

    return accounts.map(([accountKey, accountValue], index) => {
      const account = (accountValue ?? {}) as Record<string, any>;
      const botId = extractChannelBotId(channelType, account, accountKey);
      const hasSecret = Boolean(
        account.appSecret ??
          account.secret ??
          account.clientSecret ??
          account.token ??
          account.accessToken
      );
      return {
        id: `openclaw-channel-${channelType}-${accountKey}`,
        accountKey,
        typeKey: channelType,
        type: channelLabelMap[channelType] ?? channelType,
        name: String(account.name ?? account.botName ?? botId ?? accountKey),
        botId,
        secret: '',
        corpId: String(account.corpId ?? ''),
        channelAgentId: String(account.agentId ?? ''),
        status: channelValue.enabled !== false ? 'enabled' : 'disabled',
        isDefault: accountKey === defaultAccountKey || (!index && !channelValue.defaultAccount),
        bindings: buildChannelBindings(configPayload, channelType, accountKey, defaultAccountKey),
        accountState: channelValue.enabled !== false && (botId || hasSecret) ? 'ready' : 'pending',
        updatedAt
      } satisfies MessageChannel;
    });
  });
}

export function mapOpenClawAgentsToPlatform(payload: OpenClawAgentsResponse): AgentItem[] {
  return payload.items.map((item) => ({
    id: item.id,
    name: item.name || item.id,
    isDefault: item.isDefault,
    workspace: item.workspace || '',
    agentDir: item.agentDir || '',
    modelPrimary: item.modelPrimary || '',
    modelFallbacks: [...item.modelFallbacks],
    skills: [...item.skills],
    identityName: item.identityName || item.name || item.id,
    identityTheme: item.identityTheme || '',
    identityEmoji: item.identityEmoji || '',
    identityAvatar: item.identityAvatar || '',
    groupMentionPatterns: [...item.groupMentionPatterns],
    runtimeType: item.runtimeType,
    runtimeAcpAgent: item.runtimeAcpAgent || '',
    runtimeAcpBackend: item.runtimeAcpBackend || '',
    runtimeAcpMode: item.runtimeAcpMode,
    runtimeAcpCwd: item.runtimeAcpCwd || '',
    subagentAllowAgents: [...item.subagentAllowAgents],
    subagentModel: item.subagentModel || '',
    sandboxMode: item.sandboxMode,
    sandboxScope: item.sandboxScope,
    sandboxWorkspaceAccess: item.sandboxWorkspaceAccess,
    toolProfile: item.toolProfile,
    toolAllow: [...item.toolAllow],
    toolDeny: [...item.toolDeny],
    toolsElevatedEnabled: item.toolsElevatedEnabled,
    memorySearchEnabled: item.memorySearchEnabled,
    memorySearchSources: [...item.memorySearchSources],
    params: item.params || ''
  }));
}

export function mapOpenClawPlugins(configPayload: OpenClawConfigResponse) {
  const enabledEntries = configPayload.config?.plugins?.entries ?? {};
  return Object.entries(channelLabelMap).map(([key, label]) => ({
    key,
    label,
    installed: Boolean(enabledEntries[key]?.enabled || configPayload.summary.channels.some((item) => item.type === key)),
    version: Boolean(enabledEntries[key]?.enabled || configPayload.summary.channels.some((item) => item.type === key))
      ? 'OpenClaw 当前配置'
      : '未安装'
  }));
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildConfigPreviewHtml(
  title: string,
  payload: Pick<OpenClawConfigResponse, 'path' | 'updatedAt' | 'raw'>
) {
  const header = `${title}\n路径：${payload.path}\n更新时间：${payload.updatedAt || '未知'}\n`;
  return `<pre style="margin:0;max-height:60vh;overflow:auto;white-space:pre-wrap;word-break:break-word;">${escapeHtml(
    `${header}\n${payload.raw}`
  )}</pre>`;
}

export function buildAgentsPreviewHtml(payload: OpenClawAgentsResponse) {
  const summary = {
    updatedAt: payload.updatedAt || '未知',
    count: payload.items.length,
    items: payload.items.map((item) => ({
      id: item.id,
      name: item.name,
      isDefault: item.isDefault,
      workspace: item.workspace,
      agentDir: item.agentDir,
      modelPrimary: item.modelPrimary,
      modelFallbacks: item.modelFallbacks,
      skills: item.skills,
      identity: {
        name: item.identityName,
        theme: item.identityTheme,
        emoji: item.identityEmoji,
        avatar: item.identityAvatar
      },
      sandbox: {
        mode: item.sandboxMode,
        scope: item.sandboxScope,
        workspaceAccess: item.sandboxWorkspaceAccess
      },
      toolProfile: item.toolProfile,
      sessionCount: item.sessionCount,
      latestUpdatedAt: item.latestUpdatedAt,
      authProfiles: item.authProfiles,
      modelProviders: item.modelProviders,
      configFiles: item.configFiles
    }))
  };

  return `<pre style="margin:0;max-height:60vh;overflow:auto;white-space:pre-wrap;word-break:break-word;">${escapeHtml(
    JSON.stringify(summary, null, 2)
  )}</pre>`;
}

export function buildUserAccessPreviewHtml(payload: OpenClawUserAccessResponse) {
  const header = `Agent权限扩展配置\n路径：${payload.path}\n更新时间：${payload.updatedAt || '未知'}\n`;
  return `<pre style="margin:0;max-height:60vh;overflow:auto;white-space:pre-wrap;word-break:break-word;">${escapeHtml(
    `${header}\n${payload.raw}`
  )}</pre>`;
}

export function buildPlatformUsersPreviewHtml(payload: PlatformUsersResponse) {
  const header = `平台用户配置\n路径：${payload.path}\n更新时间：${payload.updatedAt || '未知'}\n`;
  return `<pre style="margin:0;max-height:60vh;overflow:auto;white-space:pre-wrap;word-break:break-word;">${escapeHtml(
    `${header}\n${payload.raw}`
  )}</pre>`;
}
