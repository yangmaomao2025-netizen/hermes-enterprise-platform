import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import http from 'node:http';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const execAsync = promisify(exec);
const widgetProxyTarget =
  process.env.VITE_PROXY_TARGET ||
  process.env.VITE_WORKSPACE_API_BASE_URL ||
  process.env.VITE_WIDGET_API_BASE_URL ||
  'http://127.0.0.1:18794';
const actionsConfigPath = path.resolve(process.cwd(), 'config/quick-actions.json');
const openClawConfigPath = path.join(os.homedir(), '.hermes', 'config.yaml');
const openClawAgentsPath = path.join(os.homedir(), '.hermes', 'agents');
const openClawCronPath = path.join(os.homedir(), '.hermes', 'cron');
const openClawCronStorePath = path.join(openClawCronPath, 'jobs.json');
const openClawEnterprisePath = path.join(os.homedir(), '.hermes', 'enterprise');
const openClawPlatformAgentsPath = path.join(openClawEnterprisePath, 'platform-agents.json');
const openClawPlatformChannelsPath = path.join(openClawEnterprisePath, 'platform-channels.json');
const openClawPlatformModelsPath = path.join(openClawEnterprisePath, 'platform-models.json');
const openClawPlatformSecurityPath = path.join(openClawEnterprisePath, 'platform-security.json');
const openClawPlatformUsersPath = path.join(openClawEnterprisePath, 'platform-users.json');
const openClawPlatformUserAccessPath = path.join(openClawEnterprisePath, 'platform-user-access.json');
const openClawPlatformSchedulerJobsPath = path.join(
  openClawEnterprisePath,
  'platform-scheduler-jobs.json'
);
const openClawPlatformSchedulerRunsPath = path.join(
  openClawEnterprisePath,
  'platform-scheduler-runs.json'
);
const openClawPlatformHeartbeatsPath = path.join(openClawEnterprisePath, 'platform-heartbeats.json');
const openClawUserAccessPath = path.join(openClawEnterprisePath, 'user-access.json');
const openClawUploadStoragePath = path.join(openClawEnterprisePath, 'upload-storage.json');
const openClawUploadIndexPath = path.join(openClawEnterprisePath, 'upload-index.json');
const openClawBackupRuntimePath = path.join(openClawEnterprisePath, 'backup-runtime.json');
const openClawBackupHistoryPath = path.join(openClawEnterprisePath, 'backup-history.json');
const backendApplicationConfigPath = path.resolve(process.cwd(), 'backend', 'src', 'main', 'resources', 'application.yml');
const syncArchivePath = path.resolve(process.cwd(), 'archives', 'openclaw-sync');
const openClawBackupOutputPath = path.resolve(process.cwd(), 'archives', 'openclaw-backups');
const openClawMemorySnapshotPath = path.resolve(process.cwd(), 'archives', 'openclaw-memory');
const openClawMemoryDirPath = path.join(os.homedir(), '.openclaw', 'memory');
const platformSchedulerMirrorMarker = '[NINGTANG_PLATFORM_SCHEDULER]';
const platformHeartbeatAckToken = 'HEARTBEAT_OK';
const defaultPlatformHeartbeatPrompt =
  '这是一次心跳检查。如果你工作正常，仅回复 HEARTBEAT_OK；如果发现异常，请用简体中文简要说明问题。';
const platformHeartbeatTimeoutSeconds = 60;

interface LocalExecResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  output: string;
  exitCode: number;
}

type SchedulerActionId = 'heartbeat' | 'runtime_check' | 'memory_check' | 'agent_prompt';
type SchedulerRunStatus = 'success' | 'failed';
type HeartbeatStatus = 'unknown' | 'healthy' | 'warning' | 'offline' | 'paused';
type SchedulerScheduleType = 'interval' | 'daily';
type SchedulerDeliveryMode = 'none' | 'announce';
type ChannelTargetKind = 'user' | 'group' | 'channel';
type PlatformChannelTargetSource = 'history' | 'config' | 'platform' | 'mirror';

interface PlatformSchedulerJobRecord {
  id: string;
  name: string;
  agentId: string;
  actionId: SchedulerActionId;
  scheduleType: SchedulerScheduleType;
  dailyTime: string;
  scheduleTimezone: string;
  mirrorToOpenClaw: boolean;
  openClawCronId: string;
  enabled: boolean;
  intervalMinutes: number;
  graceMinutes: number;
  failureThreshold: number;
  prompt: string;
  deliveryMode: SchedulerDeliveryMode;
  deliveryChannel: string;
  deliveryAccountId: string;
  deliveryTo: string;
  note: string;
  updatedAt: string;
  lastRunAt: string;
  nextRunAt: string;
  lastStatus: 'idle' | 'running' | SchedulerRunStatus;
}

interface PlatformSchedulerRunRecord {
  id: string;
  jobId: string;
  jobName: string;
  agentId: string;
  actionId: SchedulerActionId;
  trigger: 'scheduled' | 'manual';
  status: SchedulerRunStatus;
  startedAt: string;
  endedAt: string;
  summary: string;
  output: string;
  heartbeatRecorded: boolean;
}

interface PlatformHeartbeatRecord {
  id: string;
  agentId: string;
  sourceJobId: string;
  sourceJobName: string;
  status: HeartbeatStatus;
  lastBeatAt: string;
  lastSuccessAt: string;
  lastFailureAt: string;
  expectedNextBeatAt: string;
  consecutiveFailures: number;
  message: string;
  updatedAt: string;
}

interface OpenClawCronMirrorRecord {
  id: string;
  name: string;
  agentId: string;
  enabled: boolean;
  scheduleLabel: string;
  nextRunAt: string;
  lastRunAt: string;
  lastStatus: 'idle' | 'running' | 'success' | 'failed' | 'skipped';
  message: string;
  deliveryMode: SchedulerDeliveryMode;
  deliveryChannel: string;
  deliveryAccountId: string;
  deliveryTo: string;
  platformJobId: string;
  platformManaged: boolean;
  description: string;
}

interface PlatformChannelTargetOptionRecord {
  value: string;
  label: string;
  kind: ChannelTargetKind;
  source: PlatformChannelTargetSource;
}

type OpenClawCronMirrorSource = 'gateway' | 'store-fallback' | 'unavailable';

interface OpenClawSyncValidation {
  valid: boolean;
  path: string;
  error?: string;
}

interface OpenClawSyncResult {
  ok: boolean;
  message: string;
  updatedAt: string;
  backupPath: string;
  readbackMatched: boolean;
  mismatchFields: string[];
  validation: OpenClawSyncValidation;
}

interface LocalWorkspaceStorageRow {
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

interface LocalWorkspaceStorageInspectRow extends LocalWorkspaceStorageRow {
  workspacePathRaw: string;
  sessionPathRaw: string;
  indexPathRaw: string;
  memorySearchEnabled: boolean;
  bootstrapInspectFiles: Array<{
    name: string;
    status: 'present' | 'missing';
    path: string;
  }>;
}

interface LocalStorageArtifactEntry {
  name: string;
  path: string;
  updatedAt: string;
}

interface LocalStorageInspectionResult {
  updatedAt: string;
  workspaces: LocalWorkspaceStorageInspectRow[];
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
    nativeBackupRootResolved: string;
    memorySnapshotRootResolved: string;
    syncArchiveRootResolved: string;
  };
  backupHistory: LocalBackupHistoryRecord[];
  uploadStorage: {
    path: string;
    rootPath: string;
    rootPathRaw: string;
    partitionStrategy: string;
    renameStrategy: string;
    enabled: boolean;
    retentionDays: number;
    maxFileSizeMb: number;
    validationItems: Array<{
      key: string;
      label: string;
      status: 'success' | 'warning' | 'danger';
      detail: string;
    }>;
    fileIndexCount: number;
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
    nativeBackups: LocalStorageArtifactEntry[];
    memorySnapshots: LocalStorageArtifactEntry[];
  };
}

interface LocalStorageActionResponse extends LocalExecResult {
  title: string;
  command: string;
  updatedAt: string;
}

interface LocalUploadStorageConfigRecord {
  meta: {
    version: number;
    source: string;
    updatedAt: string;
  };
  enabled: boolean;
  storageRoot: string;
  partitionStrategy: string;
  renameStrategy: string;
  retentionDays: number;
  maxFileSizeMb: number;
  allowedExtensions: string[];
}

interface LocalBackupRuntimeConfigRecord {
  meta: {
    version: number;
    source: string;
    updatedAt: string;
  };
  nativeBackupRoot: string;
  memorySnapshotRoot: string;
  syncArchiveRoot: string;
  historyLimit: number;
}

interface LocalBackupHistoryRecord {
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
}

interface LocalUploadIndexItem {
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
  uploadedBy: string;
  status: string;
}

interface AssistantLocalUploadBody {
  name: string;
  size: number;
  contentType: string;
  base64: string;
}

function contentTypeFromFilePath(filePath: string) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.pdf') return 'application/pdf';
  if (ext === '.txt' || ext === '.md') return 'text/plain; charset=utf-8';
  if (ext === '.json') return 'application/json; charset=utf-8';
  if (ext === '.csv') return 'text/csv; charset=utf-8';
  return 'application/octet-stream';
}

async function resolveSafeUploadPath(rawPath: string) {
  const normalized = normalizeString(rawPath);
  if (!normalized) {
    throw new Error('缺少文件路径');
  }
  const realPath = await fs.realpath(normalized);
  const homeRoot = await fs.realpath(os.homedir());
  if (!realPath.startsWith(homeRoot)) {
    throw new Error('不允许访问该路径');
  }
  return realPath;
}

function normalizeUploadKind(value: string) {
  return value === 'image' ? 'image' : 'file';
}

function sanitizeUploadPathSegment(value: string) {
  const normalized = normalizeString(value).replace(/[\\/:*?"<>|\s]+/g, '_');
  return normalized || 'unknown';
}

function resolveUploadRootPath(config: LocalUploadStorageConfigRecord) {
  return path.resolve(expandHomePath(config.storageRoot));
}

function resolveLocalUploadStorageDirectory(
  config: LocalUploadStorageConfigRecord,
  userId: string,
  agentId: string,
  sessionId: string
) {
  const base = resolveUploadRootPath(config);
  if (config.partitionStrategy === 'flat') {
    return base;
  }
  if (config.partitionStrategy === 'agent-user') {
    return path.join(base, sanitizeUploadPathSegment(agentId), sanitizeUploadPathSegment(userId));
  }

  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return path.join(
    base,
    sanitizeUploadPathSegment(agentId),
    sanitizeUploadPathSegment(userId),
    year,
    month,
    sanitizeUploadPathSegment(sessionId || 'unsorted')
  );
}

function resolveLocalStoredUploadName(
  config: LocalUploadStorageConfigRecord,
  uploadId: string,
  originalName: string
) {
  const safeName = sanitizeUploadPathSegment(originalName);
  if (config.renameStrategy === 'keep-original') {
    return safeName;
  }
  const now = new Date();
  const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(
    2,
    '0'
  )}${String(now.getSeconds()).padStart(2, '0')}`;
  const shortId = uploadId.slice(-6);
  return `${timestamp}-${shortId}-${safeName}`;
}

async function appendUploadIndexEntry(item: {
  fileId: string;
  originalName: string;
  storedName: string;
  storedPath: string;
  agentId: string;
  userId: string;
  sessionId: string;
  size: number;
  mimeType: string;
}) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const current = await readUploadIndexItems();
  const rest = current.filter((entry) => entry.fileId !== item.fileId);
  const next = [
    {
      ...item,
      uploadedAt: new Date().toISOString(),
      uploadedBy: item.userId,
      status: 'active'
    },
    ...rest
  ];
  const raw = `${JSON.stringify(
    {
      meta: {
        version: 1,
        source: 'ningtang-openclaw-enterprise',
        updatedAt: new Date().toISOString()
      },
      items: next
    },
    null,
    2
  )}\n`;
  await fs.writeFile(openClawUploadIndexPath, raw, 'utf8');
}

function isImageUpload(contentType: string, fileName = '') {
  const normalizedType = normalizeString(contentType).toLowerCase();
  const ext = path.extname(fileName).toLowerCase();
  return (
    normalizedType.startsWith('image/') ||
    ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.heic', '.heif'].includes(ext)
  );
}

function isTextExtractableUpload(contentType: string, fileName = '') {
  const normalizedType = normalizeString(contentType).toLowerCase();
  const ext = path.extname(fileName).toLowerCase();
  if (
    normalizedType.startsWith('text/') ||
    normalizedType.includes('json') ||
    normalizedType.includes('xml') ||
    normalizedType.includes('javascript')
  ) {
    return true;
  }
  return ['.txt', '.md', '.markdown', '.json', '.csv', '.html', '.htm', '.xml', '.yml', '.yaml', '.log'].includes(ext);
}

async function readUploadTextExcerpt(storedPath: string, contentType: string, fileName: string) {
  if (!isTextExtractableUpload(contentType, fileName)) {
    return '';
  }
  try {
    const raw = await fs.readFile(storedPath, 'utf8');
    const normalized = raw.trim();
    if (!normalized) {
      return '';
    }
    const limit = 12000;
    return normalized.length > limit ? `${normalized.slice(0, limit)}\n...[已截断]` : normalized;
  } catch {
    return '';
  }
}

async function encodeUploadImageDataUrl(storedPath: string, contentType: string) {
  try {
    const realPath = await resolveSafeUploadPath(storedPath);
    const buffer = await fs.readFile(realPath);
    const mimeType = normalizeString(contentType) || contentTypeFromFilePath(realPath);
    return `data:${mimeType};base64,${buffer.toString('base64')}`;
  } catch {
    return '';
  }
}

async function buildAttachmentAugmentedText(
  baseText: string,
  attachments: Array<{ name: string; kind: string; contentType?: string; storedPath: string }>
) {
  if (!attachments.length) {
    return baseText;
  }

  const sections: string[] = [baseText, '', '## 本轮附件摘要'];
  for (const [index, attachment] of attachments.entries()) {
    const contentType = normalizeString(attachment.contentType);
    const excerpt = await readUploadTextExcerpt(attachment.storedPath, contentType, attachment.name);
    sections.push(`${index + 1}. 文件名：${attachment.name}`);
    sections.push(`   类型：${contentType || contentTypeFromFilePath(attachment.name)}`);
    sections.push(`   本地路径：${attachment.storedPath}`);
    if (excerpt) {
      sections.push('   可解析内容：');
      sections.push(excerpt.split('\n').map((line) => `   ${line}`).join('\n'));
    } else if (isImageUpload(contentType, attachment.name)) {
      sections.push('   说明：该附件将作为图片内容一并发送给模型。');
    } else {
      sections.push('   说明：当前版本已完成真实落盘，但暂未提取该文件的结构化文本内容。');
    }
  }
  return sections.join('\n');
}

async function readActionsConfig() {
  const raw = await fs.readFile(actionsConfigPath, 'utf8');
  return JSON.parse(raw) as {
    service: {
      name: string;
      version: string;
      port: string;
      access: string;
      openUrl: string;
      statusCommand: string;
    };
    actions: Array<{
      id: string;
      title: string;
      type: string;
      description: string;
      command: string;
      path: string;
    }>;
  };
}

async function writeActionsConfig(data: unknown) {
  await fs.writeFile(actionsConfigPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

async function execCommand(command: string) {
  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd: process.cwd(),
      maxBuffer: 1024 * 1024 * 4
    });
    return {
      ok: true,
      stdout,
      stderr,
      output: [stdout, stderr].filter(Boolean).join('\n').trim(),
      exitCode: 0
    } satisfies LocalExecResult;
  } catch (error) {
    const stdout =
      typeof error === 'object' && error && 'stdout' in error ? String(error.stdout ?? '') : '';
    const stderr =
      typeof error === 'object' && error && 'stderr' in error
        ? String(error.stderr ?? '')
        : error instanceof Error
          ? error.message
          : 'Unknown error';
    const exitCode =
      typeof error === 'object' && error && 'code' in error ? Number(error.code ?? 1) : 1;
    return {
      ok: false,
      stdout,
      stderr,
      output: [stdout, stderr].filter(Boolean).join('\n').trim(),
      exitCode
    } satisfies LocalExecResult;
  }
}

function normalizeApiBaseUrl(value: string) {
  return value.trim().replace(/\/+$/, '');
}

function withTilde(filePath: string) {
  if (!filePath) {
    return '';
  }
  return filePath.startsWith(os.homedir()) ? filePath.replace(os.homedir(), '~') : filePath;
}

async function pathExists(filePath: string) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readDirSafe(dirPath: string) {
  try {
    return await fs.readdir(dirPath, { withFileTypes: true });
  } catch {
    return [];
  }
}

async function getDirectoryStats(dirPath: string): Promise<{ fileCount: number; totalBytes: number }> {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    let fileCount = 0;
    let totalBytes = 0;

    for (const entry of entries) {
      const nextPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        const nested = await getDirectoryStats(nextPath);
        fileCount += nested.fileCount;
        totalBytes += nested.totalBytes;
      } else if (entry.isFile()) {
        const stats = await fs.stat(nextPath);
        fileCount += 1;
        totalBytes += stats.size;
      }
    }

    return { fileCount, totalBytes };
  } catch {
    return { fileCount: 0, totalBytes: 0 };
  }
}

async function listTopLevelFiles(
  dirPath: string,
  limit = 20
): Promise<Array<{ name: string; path: string; size: string; updatedAt: string }>> {
  const entries = await readDirSafe(dirPath);
  const files = await Promise.all(
    entries
      .filter((entry) => entry.isFile())
      .map(async (entry) => {
        const filePath = path.join(dirPath, entry.name);
        const stats = await fs.stat(filePath);
        return {
          name: entry.name,
          path: filePath,
          size: formatBytes(stats.size),
          updatedAt: normalizeTimestamp(stats.mtime),
          sortValue: stats.mtimeMs
        };
      })
  );

  return files
    .sort((left, right) => right.sortValue - left.sortValue)
    .slice(0, limit)
    .map(({ sortValue: _sortValue, ...item }) => item);
}

function shellEscapeArg(value: string) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

async function copyFileIfExists(sourcePath: string, targetPath: string) {
  try {
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.copyFile(sourcePath, targetPath);
    return true;
  } catch {
    return false;
  }
}

async function copyFileEnsured(sourcePath: string, targetPath: string) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.copyFile(sourcePath, targetPath);
}

async function resolveSafePathWithinRoot(rootPath: string, rawPath: string, emptyMessage: string) {
  const normalized = normalizeString(rawPath);
  if (!normalized) {
    throw new Error(emptyMessage);
  }
  const resolved = path.resolve(rootPath, normalized);
  const rootResolved = path.resolve(rootPath);
  if (resolved !== rootResolved && !resolved.startsWith(`${rootResolved}${path.sep}`)) {
    throw new Error('备份路径超出允许范围');
  }
  await fs.access(resolved);
  return resolved;
}

type MemorySnapshotManifest = {
  type: string;
  createdAt: string;
  bootstrapFiles: string[];
  indexStores: string[];
};

async function readMemorySnapshotManifest(snapshotDir: string): Promise<MemorySnapshotManifest> {
  const manifestPath = path.join(snapshotDir, 'manifest.json');
  const manifestRaw = await fs.readFile(manifestPath, 'utf8');
  const parsed = JSON.parse(manifestRaw) as Record<string, any>;
  return {
    type: normalizeString(parsed.type) || 'memory-snapshot',
    createdAt: normalizeString(parsed.createdAt) || '',
    bootstrapFiles: normalizeStringArray(parsed.bootstrapFiles),
    indexStores: normalizeStringArray(parsed.indexStores)
  };
}

async function createMemorySnapshotFromInspection(inspection: LocalStorageInspectionResult, prefix = 'memory') {
  const runtime = await readBackupRuntimeConfig();
  const paths = resolveBackupRuntimePaths(runtime.config);
  await fs.mkdir(paths.memorySnapshotRootResolved, { recursive: true });
  const safePrefix = prefix.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'memory';
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const snapshotDir = path.join(paths.memorySnapshotRootResolved, `${safePrefix}-${timestamp}`);
  const copiedBootstrapFiles: string[] = [];
  const copiedIndexFiles: string[] = [];

  for (const item of inspection.workspaces) {
    for (const file of item.bootstrapInspectFiles.filter((entry) => entry.status === 'present')) {
      const copied = await copyFileIfExists(file.path, path.join(snapshotDir, 'workspaces', item.agentId, file.name));
      if (copied) {
        copiedBootstrapFiles.push(`${item.agentId}/${file.name}`);
      }
    }
  }

  for (const store of inspection.memory.indexStores) {
    const copied = await copyFileIfExists(
      store.path.replace(/^~/, os.homedir()),
      path.join(snapshotDir, 'memory', store.name)
    );
    if (copied) {
      copiedIndexFiles.push(store.name);
    }
  }

  const manifest: MemorySnapshotManifest = {
    type: 'memory-snapshot',
    createdAt: normalizeTimestamp(new Date()),
    bootstrapFiles: copiedBootstrapFiles,
    indexStores: copiedIndexFiles
  };
  await fs.mkdir(snapshotDir, { recursive: true });
  await fs.writeFile(path.join(snapshotDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  return {
    snapshotDir,
    manifest
  };
}

function normalizeSafeRelativeSnapshotEntry(value: string, label: string) {
  const normalized = path.posix.normalize(normalizeString(value).replace(/\\/g, '/'));
  if (!normalized || normalized === '.' || normalized === '..' || normalized.startsWith('../') || path.isAbsolute(normalized)) {
    throw new Error(`${label} 包含非法路径`);
  }
  return normalized;
}

async function restoreMemorySnapshotFromManifest(
  snapshotDir: string,
  manifest: MemorySnapshotManifest,
  inspection: LocalStorageInspectionResult
) {
  const restoredBootstrapFiles: string[] = [];
  const restoredIndexFiles: string[] = [];

  for (const entry of manifest.bootstrapFiles) {
    const relativePath = normalizeSafeRelativeSnapshotEntry(entry, '记忆快照引导文件');
    const slashIndex = relativePath.indexOf('/');
    if (slashIndex <= 0) {
      throw new Error(`记忆快照引导文件格式无效：${entry}`);
    }
    const agentId = relativePath.slice(0, slashIndex);
    const fileName = relativePath.slice(slashIndex + 1);
    const workspace = inspection.workspaces.find((item) => item.agentId === agentId);
    if (!workspace || !workspace.workspacePathRaw) {
      throw new Error(`未找到 Agent ${agentId} 的工作区，无法恢复 ${entry}`);
    }
    await copyFileEnsured(
      path.join(snapshotDir, 'workspaces', agentId, fileName),
      path.join(workspace.workspacePathRaw, fileName)
    );
    restoredBootstrapFiles.push(relativePath);
  }

  for (const entry of manifest.indexStores) {
    const storeName = normalizeSafeRelativeSnapshotEntry(entry, '记忆快照索引库');
    await copyFileEnsured(path.join(snapshotDir, 'memory', storeName), path.join(openClawMemoryDirPath, storeName));
    restoredIndexFiles.push(storeName);
  }

  return {
    restoredBootstrapFiles,
    restoredIndexFiles
  };
}

async function listArtifactEntries(dirPath: string) {
  const entries = await readDirSafe(dirPath);
  const artifacts = await Promise.all(
    entries.map(async (entry) => {
      const nextPath = path.join(dirPath, entry.name);
      const stats = await fs.stat(nextPath);
      return {
        name: entry.name,
        path: nextPath,
        updatedAt: normalizeTimestamp(stats.mtime),
        sortValue: stats.mtimeMs
      };
    })
  );

  return artifacts
    .sort((left, right) => right.sortValue - left.sortValue)
    .map(({ sortValue: _sortValue, ...item }) => item);
}

async function inspectJsonFile(filePath: string) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const stats = await fs.stat(filePath);
    let valid = true;
    let parseError = '';
    try {
      JSON.parse(raw);
    } catch (error) {
      valid = false;
      parseError = error instanceof Error ? error.message : 'JSON 解析失败';
    }
    return {
      exists: true,
      valid,
      parseError,
      size: formatBytes(stats.size),
      updatedAt: normalizeTimestamp(stats.mtime),
      lineCount: raw.split('\n').length
    };
  } catch (error) {
    return {
      exists: false,
      valid: false,
      parseError: error instanceof Error ? error.message : '文件读取失败',
      size: '0 B',
      updatedAt: '',
      lineCount: 0
    };
  }
}

async function listRecursiveRelativeEntries(dirPath: string, limit = 80, rootPath = dirPath) {
  const result: string[] = [];

  async function walk(currentPath: string) {
    if (result.length >= limit) {
      return;
    }
    const entries = await readDirSafe(currentPath);
    for (const entry of entries) {
      if (result.length >= limit) {
        break;
      }
      const nextPath = path.join(currentPath, entry.name);
      const relativePath = path.relative(rootPath, nextPath) || entry.name;
      if (entry.isDirectory()) {
        result.push(`${relativePath}/`);
        await walk(nextPath);
      } else if (entry.isFile()) {
        result.push(relativePath);
      }
    }
  }

  await walk(dirPath);
  return result;
}

async function listArchiveEntries(filePath: string, limit = 80) {
  const gzipCommand = `tar -tzf ${shellEscapeArg(filePath)}`;
  const gzipResult = await execCommand(gzipCommand);
  const fallbackCommand = `tar -tf ${shellEscapeArg(filePath)}`;
  const result = gzipResult.ok ? gzipResult : await execCommand(fallbackCommand);
  return {
    command: gzipResult.ok ? gzipCommand : fallbackCommand,
    result,
    entries: (result.output || '')
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, limit)
  };
}

function formatBytes(bytes: number) {
  if (!bytes) {
    return '0 B';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function buildApiUrl(baseUrl: string, route: string) {
  return `${normalizeApiBaseUrl(baseUrl)}${route.startsWith('/') ? route : `/${route}`}`;
}

async function readJsonResponse(response: Response) {
  const text = await response.text();
  if (!text.trim()) {
    return null;
  }
  try {
    return JSON.parse(text) as Record<string, any>;
  } catch {
    return { raw: text } as Record<string, any>;
  }
}

function extractRemoteError(payload: Record<string, any> | null, fallback: string) {
  if (!payload) {
    return fallback;
  }
  return String(
    payload.error?.message ??
      payload.error ??
      payload.message ??
      payload.detail ??
      payload.raw ??
      fallback
  );
}

async function fetchRemoteJson(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {}
) {
  const controller = new AbortController();
  const timeoutMs = init.timeoutMs ?? 20000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal
    });
    const payload = await readJsonResponse(response);
    if (!response.ok) {
      throw new Error(
        extractRemoteError(payload, `远端接口请求失败：${response.status} ${response.statusText}`)
      );
    }
    return payload;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('远端接口请求超时，请检查网络连通性或服务响应速度');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function parseCommandJsonOutput<T>(raw: string): T | null {
  const start = raw.indexOf('{');
  if (start >= 0) {
    try {
      return JSON.parse(raw.slice(start)) as T;
    } catch {
      // continue trying array form below
    }
  }
  const arrayStart = raw.indexOf('[');
  if (arrayStart >= 0) {
    try {
      return JSON.parse(raw.slice(arrayStart)) as T;
    } catch {
      return null;
    }
  }
  return null;
}

function buildModelApiHeaders(apiType: string, apiKey: string) {
  if (apiType === 'anthropic') {
    return {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    };
  }
  return {
    'content-type': 'application/json',
    authorization: `Bearer ${apiKey}`
  };
}

function extractModelIds(payload: Record<string, any> | null) {
  if (!payload) {
    return [];
  }
  if (Array.isArray(payload.data)) {
    return payload.data
      .map((item) => String(item?.id ?? item?.name ?? '').trim())
      .filter(Boolean);
  }
  if (Array.isArray(payload.models)) {
    return payload.models
      .map((item) =>
        typeof item === 'string'
          ? item.trim()
          : String(item?.id ?? item?.name ?? item?.model ?? '').trim()
      )
      .filter(Boolean);
  }
  if (Array.isArray(payload.output?.models)) {
    return payload.output.models
      .map((item: any) => String(item?.id ?? item?.name ?? '').trim())
      .filter(Boolean);
  }
  return [];
}

function extractRemoteTextContent(content: unknown): string {
  if (typeof content === 'string') {
    return content.trim();
  }
  if (!Array.isArray(content)) {
    return '';
  }

  return content
    .map((item) => {
      if (typeof item === 'string') {
        return item;
      }
      if (!item || typeof item !== 'object') {
        return '';
      }
      const record = item as Record<string, unknown>;
      if (typeof record.text === 'string') {
        return record.text;
      }
      if (record.type === 'text' && typeof record.content === 'string') {
        return record.content;
      }
      return '';
    })
    .filter(Boolean)
    .join('\n')
    .trim();
}

function extractRemoteAssistantText(apiType: string, payload: Record<string, any> | null) {
  if (!payload) {
    return {
      content: '',
      finishReason: ''
    };
  }

  if (apiType === 'anthropic') {
    return {
      content: extractRemoteTextContent(payload.content),
      finishReason: String(payload.stop_reason ?? '')
    };
  }

  const choice = Array.isArray(payload.choices) ? payload.choices[0] : null;
  if (choice && typeof choice === 'object') {
    const message = (choice as Record<string, any>).message;
    return {
      content: extractRemoteTextContent(message?.content),
      finishReason: String((choice as Record<string, any>).finish_reason ?? '')
    };
  }

  return {
    content:
      extractRemoteTextContent(payload.output_text) ||
      extractRemoteTextContent(payload.content) ||
      extractRemoteTextContent(payload.message?.content),
    finishReason: String(payload.finish_reason ?? '')
  };
}

function extractMatch(source: string, pattern: RegExp) {
  const match = source.match(pattern);
  return match?.[1]?.trim() ?? '';
}

function normalizeTimestamp(value: string | number | Date | undefined) {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString('zh-CN', { hour12: false });
}

function parseTimeMs(value: string | number | Date | undefined) {
  if (!value) {
    return 0;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function createLocalId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function safePositiveInteger(value: unknown, fallback: number, min = 1, max = 1440) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(numeric)));
}

function schedulerActionLabel(actionId: SchedulerActionId) {
  if (actionId === 'runtime_check') {
    return '服务巡检';
  }
  if (actionId === 'memory_check') {
    return '记忆巡检';
  }
  if (actionId === 'agent_prompt') {
    return 'Agent 消息';
  }
  return '心跳';
}

function schedulerManagedDescription(job: PlatformSchedulerJobRecord) {
  const metadata = JSON.stringify({
    platformJobId: job.id,
    actionId: job.actionId
  });
  return [platformSchedulerMirrorMarker, metadata, job.note].filter(Boolean).join('\n');
}

function parsePlatformSchedulerMetadata(description: string) {
  const lines = description.split('\n').map((item) => item.trim()).filter(Boolean);
  const markerIndex = lines.findIndex((line) => line === platformSchedulerMirrorMarker);
  if (markerIndex < 0 || !lines[markerIndex + 1]) {
    return null;
  }
  try {
    const parsed = JSON.parse(lines[markerIndex + 1]) as Record<string, unknown>;
    return {
      platformJobId: normalizeString(parsed.platformJobId),
      actionId: normalizeSchedulerActionId(parsed.actionId)
    };
  } catch {
    return null;
  }
}

function parseJsonFromOutput(output: string) {
  const trimmed = output.trim();
  if (!trimmed) {
    return null;
  }
  const arrayStart = trimmed.indexOf('[');
  const objectStart = trimmed.indexOf('{');
  const start =
    arrayStart < 0
      ? objectStart
      : objectStart < 0
        ? arrayStart
        : Math.min(arrayStart, objectStart);
  if (start < 0) {
    return null;
  }
  const candidate = trimmed.slice(start);
  try {
    return JSON.parse(candidate) as unknown;
  } catch {
    return null;
  }
}

function heartbeatStatusLabel(status: HeartbeatStatus) {
  if (status === 'healthy') return '正常';
  if (status === 'warning') return '告警';
  if (status === 'offline') return '离线';
  if (status === 'paused') return '已暂停';
  return '未建立';
}

function firstNonEmptyLine(value: string, fallback = '') {
  return value
    .split('\n')
    .map((line) => line.trim())
    .find(Boolean) || fallback;
}

function resolvePlatformHeartbeatPrompt(job: Pick<PlatformSchedulerJobRecord, 'prompt'>) {
  return normalizeString(job.prompt) || defaultPlatformHeartbeatPrompt;
}

function buildPlatformHeartbeatSessionId(job: Pick<PlatformSchedulerJobRecord, 'id' | 'agentId'>) {
  return `platform-heartbeat-${job.agentId}-${job.id}`
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

function extractPlatformHeartbeatPayloadText(output: string) {
  const parsed = parseJsonFromOutput(output);
  const result = ensureObject(parsed);
  const payloads = Array.isArray(result.result?.payloads) ? result.result.payloads : [];
  const payloadText = payloads
    .map((item: any) => normalizeString(ensureObject(item).text))
    .filter(Boolean)
    .join('\n')
    .trim();
  if (payloadText) {
    return payloadText;
  }
  return normalizeString(result.summary);
}

function isPlatformHeartbeatAck(text: string) {
  const normalized = text.trim();
  if (!normalized) {
    return false;
  }
  return (
    normalized === platformHeartbeatAckToken ||
    normalized.startsWith(`${platformHeartbeatAckToken}\n`) ||
    normalized.endsWith(`\n${platformHeartbeatAckToken}`) ||
    normalized.startsWith(`${platformHeartbeatAckToken} `) ||
    normalized.endsWith(` ${platformHeartbeatAckToken}`)
  );
}

function normalizeDailyTime(value: unknown) {
  const normalized = normalizeString(value);
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(normalized) ? normalized : '09:00';
}

function computeNextIntervalSchedulerRunAt(
  baseValue: string | number | Date | undefined,
  intervalMinutes: number
) {
  const baseMs = parseTimeMs(baseValue) || Date.now();
  return new Date(baseMs + safePositiveInteger(intervalMinutes, 5) * 60 * 1000).toISOString();
}

function computeNextDailySchedulerRunAt(baseValue: string | number | Date | undefined, dailyTime: string) {
  const [hours, minutes] = normalizeDailyTime(dailyTime).split(':').map((item) => Number(item));
  const base = baseValue ? new Date(baseValue) : new Date();
  const candidate = new Date(base);
  candidate.setSeconds(0, 0);
  candidate.setHours(hours, minutes, 0, 0);
  if (candidate.getTime() <= base.getTime()) {
    candidate.setDate(candidate.getDate() + 1);
  }
  return candidate.toISOString();
}

function computeNextSchedulerRunAt(
  scheduleType: SchedulerScheduleType,
  baseValue: string | number | Date | undefined,
  intervalMinutes: number,
  dailyTime: string
) {
  if (scheduleType === 'daily') {
    return computeNextDailySchedulerRunAt(baseValue, dailyTime);
  }
  return computeNextIntervalSchedulerRunAt(baseValue, intervalMinutes);
}

function buildSchedulerScheduleLabel(job: Pick<PlatformSchedulerJobRecord, 'scheduleType' | 'intervalMinutes' | 'dailyTime'>) {
  if (job.scheduleType === 'daily') {
    return `每天 ${normalizeDailyTime(job.dailyTime)}`;
  }
  return `每 ${job.intervalMinutes} 分钟`;
}

function buildOpenClawCronExpression(dailyTime: string) {
  const [hours, minutes] = normalizeDailyTime(dailyTime).split(':').map((item) => Number(item));
  return `${minutes} ${hours} * * *`;
}

function buildCronDeliveryArgs(job: Pick<
  PlatformSchedulerJobRecord,
  'actionId' | 'deliveryMode' | 'deliveryChannel' | 'deliveryAccountId' | 'deliveryTo'
>) {
  if (job.actionId !== 'agent_prompt') {
    return [];
  }
  if (job.deliveryMode !== 'announce') {
    return ['--no-deliver'];
  }
  return [
    '--announce',
    job.deliveryChannel ? `--channel ${shellEscapeArg(job.deliveryChannel)}` : '',
    job.deliveryAccountId ? `--account ${shellEscapeArg(job.deliveryAccountId)}` : '',
    job.deliveryTo ? `--to ${shellEscapeArg(job.deliveryTo)}` : ''
  ].filter(Boolean);
}

function buildAgentDeliveryArgs(job: Pick<
  PlatformSchedulerJobRecord,
  'actionId' | 'deliveryMode' | 'deliveryChannel' | 'deliveryAccountId' | 'deliveryTo'
>) {
  if (job.actionId !== 'agent_prompt' || job.deliveryMode !== 'announce') {
    return [];
  }
  return [
    '--deliver',
    job.deliveryChannel ? `--reply-channel ${shellEscapeArg(job.deliveryChannel)}` : '',
    job.deliveryAccountId ? `--reply-account ${shellEscapeArg(job.deliveryAccountId)}` : '',
    job.deliveryTo ? `--reply-to ${shellEscapeArg(job.deliveryTo)}` : ''
  ].filter(Boolean);
}

function buildChannelTargetLabel(baseLabel: string, value: string) {
  const trimmed = normalizeString(baseLabel);
  return trimmed && trimmed !== value ? `${trimmed} (${value})` : value;
}

function normalizeFeishuTargetValue(raw: unknown) {
  const trimmed = normalizeString(raw);
  if (!trimmed || trimmed === '*') {
    return '';
  }
  if (trimmed.startsWith('chat:') || trimmed.startsWith('user:')) {
    return trimmed;
  }
  if (trimmed.startsWith('open_id:')) {
    return `user:${trimmed.slice('open_id:'.length)}`;
  }
  if (trimmed.startsWith('feishu:')) {
    return normalizeFeishuTargetValue(trimmed.slice('feishu:'.length));
  }
  if (trimmed.startsWith('oc_')) {
    return `chat:${trimmed}`;
  }
  if (trimmed.startsWith('ou_')) {
    return `user:${trimmed}`;
  }
  if (/^[a-zA-Z0-9]+$/.test(trimmed)) {
    return `user:${trimmed}`;
  }
  return trimmed;
}

function normalizeDeliveryTargetValue(channelType: string, raw: unknown) {
  const normalizedChannel = sanitizeChannelTypeKey(channelType);
  if (normalizedChannel === 'feishu') {
    return normalizeFeishuTargetValue(raw);
  }
  return normalizeString(raw);
}

function inferChannelTargetKind(channelType: string, target: string): ChannelTargetKind {
  const normalizedChannel = sanitizeChannelTypeKey(channelType);
  if (normalizedChannel === 'feishu') {
    return target.startsWith('chat:') ? 'group' : 'user';
  }
  if (target.includes(':group:') || target.startsWith('chat:')) {
    return 'group';
  }
  if (target.includes(':channel:')) {
    return 'channel';
  }
  return 'user';
}

function buildPlatformChannelTargetOption(
  channelType: string,
  value: string,
  label: string,
  source: PlatformChannelTargetSource,
  kind?: ChannelTargetKind
): PlatformChannelTargetOptionRecord {
  return {
    value,
    label: buildChannelTargetLabel(label, value),
    kind: kind ?? inferChannelTargetKind(channelType, value),
    source
  };
}

function matchesPlatformChannelTargetQuery(option: PlatformChannelTargetOptionRecord, query?: string) {
  const normalizedQuery = normalizeString(query).toLowerCase();
  if (!normalizedQuery) {
    return true;
  }
  return (
    option.value.toLowerCase().includes(normalizedQuery) ||
    option.label.toLowerCase().includes(normalizedQuery)
  );
}

function mergePlatformChannelTargetOptions(...groups: PlatformChannelTargetOptionRecord[][]) {
  const seen = new Set<string>();
  const results: PlatformChannelTargetOptionRecord[] = [];
  for (const group of groups) {
    for (const option of group) {
      if (!option.value || seen.has(option.value)) {
        continue;
      }
      seen.add(option.value);
      results.push(option);
    }
  }
  return results;
}

function mergeOpenClawChannelAccountConfig(
  config: Record<string, any> | null,
  channelType: string,
  accountId?: string
) {
  const channels = ensureObject(config?.channels);
  const channelSection = ensureObject(channels[channelType]);
  const resolvedAccountId =
    normalizeString(accountId) || normalizeString(channelSection.defaultAccount) || 'default';
  const accounts = ensureObject(channelSection.accounts);
  const accountOverride =
    resolvedAccountId !== 'default' ? ensureObject(accounts[resolvedAccountId]) : {};
  const { accounts: _ignoredAccounts, ...baseConfig } = channelSection;
  return {
    ...baseConfig,
    ...accountOverride
  };
}

function extractSessionIndexRecords(store: Record<string, any>) {
  const directEntries = Object.entries(store)
    .filter(([key, value]) => key !== 'sessions' && value && typeof value === 'object')
    .map(([, value]) => ensureObject(value));
  const arrayEntries = Array.isArray(store.sessions)
    ? store.sessions.map((item) => ensureObject(item))
    : [];
  return [...directEntries, ...arrayEntries];
}

function parseDailyCronExpression(expr: string) {
  const trimmed = normalizeString(expr);
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 5 && parts[2] === '*' && parts[3] === '*' && parts[4] === '*') {
    const [minute, hour] = parts;
    if (/^\d+$/.test(hour) && /^\d+$/.test(minute)) {
      const normalizedHour = Number(hour);
      const normalizedMinute = Number(minute);
      if (normalizedHour >= 0 && normalizedHour <= 23 && normalizedMinute >= 0 && normalizedMinute <= 59) {
        return `${String(normalizedHour).padStart(2, '0')}:${String(normalizedMinute).padStart(2, '0')}`;
      }
    }
  }
  if (parts.length === 6 && parts[0] === '0' && parts[3] === '*' && parts[4] === '*' && parts[5] === '*') {
    const hour = Number(parts[2]);
    const minute = Number(parts[1]);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    }
  }
  return '';
}

function redactSensitiveValue(value: string) {
  if (value.length <= 8) {
    return '[REDACTED]';
  }
  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

function redactSensitiveObject(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveObject(item));
  }
  if (!value || typeof value !== 'object') {
    return value;
  }

  const source = value as Record<string, unknown>;
  const result: Record<string, unknown> = {};

  for (const [key, item] of Object.entries(source)) {
    if (
      /(^token$|secret|apiKey|access$|refresh$|authorization|password|^key$)/i.test(key) &&
      typeof item === 'string'
    ) {
      result[key] = redactSensitiveValue(item);
      continue;
    }
    result[key] = redactSensitiveObject(item);
  }

  return result;
}

async function resolveOpenClawVersion(
  fallback: string,
  configPayload?: Awaited<ReturnType<typeof readOpenClawConfig>>
) {
  const versionResult = await execCommand('openclaw --version');
  if (versionResult.ok && versionResult.stdout.trim()) {
    return versionResult.stdout.trim();
  }
  const configVersion = String(configPayload?.config?.meta?.lastTouchedVersion ?? '').trim();
  if (configVersion) {
    return `OpenClaw ${configVersion}`;
  }
  return fallback;
}

function safeToolProfile(value: unknown) {
  if (value === 'minimal' || value === 'coding' || value === 'messaging' || value === 'full') {
    return value;
  }
  return 'full';
}

function safeSandboxMode(value: unknown) {
  if (value === 'off' || value === 'non-main' || value === 'all') {
    return value;
  }
  return 'off';
}

function parseIdentityMarkdown(raw: string) {
  return {
    name: extractMatch(raw, /-\s+\*\*Name:\*\*\s+([^\n]+)/i),
    emoji: extractMatch(raw, /-\s+\*\*Emoji:\*\*\s+([^\n]+)/i),
    avatar: extractMatch(raw, /-\s+\*\*Avatar:\*\*\s+([^\n]+)/i),
    theme: extractMatch(raw, /-\s+\*\*Vibe:\*\*\s+([^\n]+)/i)
  };
}

function stripSessionSenderMetadata(text: string) {
  return text
    .replace(/^Sender \(untrusted metadata\):\s*```json[\s\S]*?```\s*/i, '')
    .replace(/^\[[^\]]+\]\s*/i, '')
    .trim();
}

function extractMessageText(content: unknown) {
  if (typeof content === 'string') {
    return stripSessionSenderMetadata(content);
  }
  if (!Array.isArray(content)) {
    return '';
  }

  const parts = content.flatMap((item) => {
    if (!item || typeof item !== 'object') {
      return [];
    }
    const record = item as Record<string, unknown>;
    if (record.type === 'text') {
      return [String(record.text ?? '')];
    }
    return [];
  });

  return stripSessionSenderMetadata(parts.join('\n\n'));
}

async function readOpenClawConfig() {
  try {
    const raw = await fs.readFile(openClawConfigPath, 'utf8');
    const stats = await fs.stat(openClawConfigPath);
    const parsed = JSON.parse(raw) as Record<string, any>;
    const redacted = redactSensitiveObject(parsed) as Record<string, any>;
    return {
      ok: true,
      path: openClawConfigPath,
      raw: `${JSON.stringify(redacted, null, 2)}\n`,
      updatedAt: normalizeTimestamp(stats.mtime),
      config: redacted
    };
  } catch (error) {
    return {
      ok: false,
      path: openClawConfigPath,
      raw: '',
      updatedAt: '',
      config: null,
      error: error instanceof Error ? error.message : 'Unable to read OpenClaw config'
    };
  }
}

async function readOpenClawConfigUnsafe() {
  const raw = await fs.readFile(openClawConfigPath, 'utf8');
  const stats = await fs.stat(openClawConfigPath);
  return {
    path: openClawConfigPath,
    raw,
    updatedAt: normalizeTimestamp(stats.mtime),
    config: JSON.parse(raw) as Record<string, any>
  };
}

function parseBackendCorsAllowedOrigins(raw: string) {
  const matched = raw.match(/^\s*allowed-origins:\s*(.+)\s*$/m);
  return normalizeCorsAllowedOrigins(matched?.[1] ?? '');
}

function applyBackendCorsAllowedOrigins(raw: string, allowedOrigins: string[]) {
  const nextLine = `    allowed-origins: ${allowedOrigins.join(',')}`;
  if (/^\s*allowed-origins:\s*.+$/m.test(raw)) {
    return raw.replace(/^\s*allowed-origins:\s*.+$/m, nextLine);
  }

  if (/^app:\s*$/m.test(raw) && /^  cors:\s*$/m.test(raw)) {
    return `${raw.replace(/\s*$/, '\n')}${nextLine}\n`;
  }

  return `${raw.replace(/\s*$/, '\n')}\napp:\n  cors:\n${nextLine}\n`;
}

async function readBackendApplicationConfigUnsafe() {
  const raw = await fs.readFile(backendApplicationConfigPath, 'utf8');
  const stats = await fs.stat(backendApplicationConfigPath);
  return {
    path: backendApplicationConfigPath,
    raw,
    updatedAt: normalizeTimestamp(stats.mtime),
    corsAllowedOrigins: parseBackendCorsAllowedOrigins(raw)
  };
}

async function writeBackendApplicationConfigUnsafe(raw: string) {
  await fs.writeFile(backendApplicationConfigPath, raw, 'utf8');
  return raw;
}

async function writeOpenClawConfigUnsafe(config: Record<string, any>) {
  const raw = `${JSON.stringify(config, null, 2)}\n`;
  await fs.writeFile(openClawConfigPath, raw, 'utf8');
  return raw;
}

async function backupOpenClawConfig(raw: string, reason: string) {
  const runtime = await readBackupRuntimeConfig();
  const paths = resolveBackupRuntimePaths(runtime.config);
  await fs.mkdir(paths.syncArchiveRootResolved, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safeReason = reason.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'sync';
  const backupPath = path.join(paths.syncArchiveRootResolved, `${stamp}-${safeReason}.openclaw.json`);
  await fs.writeFile(backupPath, raw, 'utf8');
  return backupPath;
}

async function backupLocalJsonSnapshot(raw: string, reason: string, suffix: string) {
  const runtime = await readBackupRuntimeConfig();
  const paths = resolveBackupRuntimePaths(runtime.config);
  await fs.mkdir(paths.syncArchiveRootResolved, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safeReason = reason.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'sync';
  const backupPath = path.join(paths.syncArchiveRootResolved, `${stamp}-${safeReason}.${suffix}.json`);
  await fs.writeFile(backupPath, raw, 'utf8');
  return backupPath;
}

async function restoreOpenClawConfigFromBackup(backupPath: string) {
  const raw = await fs.readFile(backupPath, 'utf8');
  await fs.writeFile(openClawConfigPath, raw, 'utf8');
}

async function executeOpenClawConfigRestore(options: {
  restorePath: string;
  title: string;
  command: string;
  reason: string;
  sourceLabel: string;
}) {
  const current = await readOpenClawConfigUnsafe();
  const currentBackupPath = await backupOpenClawConfig(current.raw, options.reason);

  try {
    await restoreOpenClawConfigFromBackup(options.restorePath);
    const validation = await validateOpenClawConfig();
    if (!validation.valid) {
      throw new Error(validation.error || '恢复后的 OpenClaw 配置校验失败');
    }

    return {
      ok: true,
      title: options.title,
      command: options.command,
      stdout: '',
      stderr: '',
      output: [
        `恢复源：${options.sourceLabel}`,
        `恢复文件：${withTilde(options.restorePath)}`,
        `目标文件：${withTilde(openClawConfigPath)}`,
        `当前配置快照：${withTilde(currentBackupPath)}`,
        '执行结果：已完成',
        '配置校验：通过'
      ].join('\n'),
      exitCode: 0,
      updatedAt: normalizeTimestamp(new Date())
    } satisfies LocalStorageActionResponse;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'OpenClaw 配置恢复失败';
    let rollbackMessage = '未执行';

    try {
      await restoreOpenClawConfigFromBackup(currentBackupPath);
      const rollbackValidation = await validateOpenClawConfig();
      rollbackMessage = rollbackValidation.valid
        ? `已回滚到恢复前配置：${withTilde(currentBackupPath)}`
        : `已回滚到恢复前配置，但校验失败：${rollbackValidation.error || '未知错误'}`;
    } catch (rollbackError) {
      rollbackMessage = `回滚失败：${rollbackError instanceof Error ? rollbackError.message : '未知错误'}`;
    }

    return {
      ok: false,
      title: options.title,
      command: options.command,
      stdout: '',
      stderr: errorMessage,
      output: [
        `恢复源：${options.sourceLabel}`,
        `恢复文件：${withTilde(options.restorePath)}`,
        `目标文件：${withTilde(openClawConfigPath)}`,
        `当前配置快照：${withTilde(currentBackupPath)}`,
        '执行结果：失败',
        `错误信息：${errorMessage}`,
        `自动回滚：${rollbackMessage}`
      ].join('\n'),
      exitCode: 1,
      updatedAt: normalizeTimestamp(new Date())
    } satisfies LocalStorageActionResponse;
  }
}

async function backupPlatformSecurityRuntime(openClawRaw: string, backendRaw: string, reason: string) {
  const runtime = await readBackupRuntimeConfig();
  const paths = resolveBackupRuntimePaths(runtime.config);
  await fs.mkdir(paths.syncArchiveRootResolved, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safeReason = reason.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'sync';
  const backupPath = path.join(paths.syncArchiveRootResolved, `${stamp}-${safeReason}.platform-security-runtime.json`);
  await fs.writeFile(
    backupPath,
    `${JSON.stringify(
      {
        openClawConfigPath,
        backendApplicationConfigPath,
        openClawRaw,
        backendRaw
      },
      null,
      2
    )}\n`,
    'utf8'
  );
  return backupPath;
}

async function restorePlatformSecurityRuntimeFromBackup(backupPath: string) {
  const raw = await fs.readFile(backupPath, 'utf8');
  const parsed = JSON.parse(raw) as Record<string, any>;
  await fs.writeFile(openClawConfigPath, String(parsed.openClawRaw ?? ''), 'utf8');
  await writeBackendApplicationConfigUnsafe(String(parsed.backendRaw ?? ''));
}

async function resolveSafeSyncArchivePath(rawPath: string) {
  const normalized = normalizeString(rawPath);
  if (!normalized) {
    throw new Error('备份路径不能为空');
  }
  const runtime = await readBackupRuntimeConfig();
  const paths = resolveBackupRuntimePaths(runtime.config);
  const candidate = path.isAbsolute(normalized) ? normalized : path.join(paths.syncArchiveRootResolved, normalized);
  const resolved = path.resolve(candidate);
  const archiveRoot = path.resolve(paths.syncArchiveRootResolved);
  if (resolved !== archiveRoot && !resolved.startsWith(`${archiveRoot}${path.sep}`)) {
    throw new Error('备份路径超出允许范围');
  }
  await fs.access(resolved);
  return resolved;
}

async function validateOpenClawConfig() {
  const result = await execCommand('openclaw config validate --json');
  if (!result.ok) {
    return {
      valid: false,
      path: openClawConfigPath,
      error: result.output || result.stderr || 'OpenClaw config validate failed'
    } satisfies OpenClawSyncValidation;
  }

  try {
    const parsed = JSON.parse(result.stdout.trim() || result.output.trim());
    return {
      valid: Boolean(parsed.valid),
      path: String(parsed.path ?? openClawConfigPath),
      error: parsed.valid ? '' : String(parsed.error ?? '')
    } satisfies OpenClawSyncValidation;
  } catch {
    return {
      valid: false,
      path: openClawConfigPath,
      error: 'OpenClaw config validate 返回内容无法解析'
    } satisfies OpenClawSyncValidation;
  }
}

async function buildOpenClawDiagnosticsSummary() {
  const actionsConfig = await readActionsConfig();
  const logsCommand =
    actionsConfig.actions.find((item) => item.id === 'logs_recent')?.command ||
    'openclaw logs --limit 80 --plain';

  const [validation, logsResult] = await Promise.all([
    validateOpenClawConfig(),
    execCommand(logsCommand)
  ]);

  const logLines = (logsResult.output || logsResult.stdout || logsResult.stderr || '')
    .split('\n')
    .map((line) => line.trimEnd())
    .filter(Boolean);
  const warnCount = logLines.filter((line) => /\bwarn(ing)?\b/i.test(line)).length;
  const errorCount = logLines.filter((line) => /\berror\b|\bfailed\b|\bexception\b/i.test(line)).length;

  return {
    ok: true,
    updatedAt: normalizeTimestamp(new Date()),
    validation,
    recentLogs: {
      command: logsCommand,
      available: logsResult.ok && logLines.length > 0,
      lineCount: logLines.length,
      warnCount,
      errorCount,
      lines: logLines.slice(-20),
      output: logsResult.output || '',
      error: logsResult.ok ? '' : logsResult.output || logsResult.stderr || 'OpenClaw 日志读取失败'
    }
  };
}

async function inspectOpenClawStorage() {
  const backupRuntime = await readBackupRuntimeConfig();
  const backupDefaults = defaultBackupRuntimeConfig();
  const backupPaths = resolveBackupRuntimePaths(backupRuntime.config);
  const backupHistory = await readBackupHistory(backupRuntime.config.historyLimit);
  const configPayload = await readOpenClawConfig();
  const agentsPayload = await buildOpenClawAgentsSummary(configPayload);
  const memoryEntries = await readDirSafe(openClawMemoryDirPath);
  const sqliteStores = memoryEntries.filter((entry) => entry.isFile() && /\.sqlite$/i.test(entry.name));
  const sourceTypes = new Set<string>();
  const workspaceRows: LocalWorkspaceStorageInspectRow[] = await Promise.all(
    agentsPayload.items.map(async (item) => {
      const workspacePath = normalizeString(item.workspace);
      const workspaceExists = workspacePath ? await pathExists(workspacePath) : false;
      const bootstrapNames = ['AGENTS.md', 'SOUL.md', 'TOOLS.md', 'MEMORY.md'];
      const bootstrapInspectFiles = await Promise.all(
        bootstrapNames.map(async (name) => {
          const filePath = path.join(workspacePath || '.', name);
          return {
            name,
            status:
              workspacePath && (await pathExists(filePath)) ? ('present' as const) : ('missing' as const),
            path: filePath
          };
        })
      );
      const sessionPath = path.dirname(item.configFiles.sessions || path.join(openClawAgentsPath, item.id, 'sessions', 'sessions.json'));
      const sessionStats = await getDirectoryStats(sessionPath);
      const matchedStore =
        sqliteStores.find((entry) => entry.name === `${item.id}.sqlite`) ||
        sqliteStores.find((entry) => entry.name.toLowerCase().includes(item.id.toLowerCase()));
      const indexPath = matchedStore
        ? path.join(openClawMemoryDirPath, matchedStore.name)
        : path.join(openClawMemoryDirPath, `${item.id}.sqlite`);
      const indexExists = matchedStore ? true : await pathExists(indexPath);
      const memorySources = item.memorySearchSources.length ? item.memorySearchSources : [];
      memorySources.forEach((source) => sourceTypes.add(source));

      return {
        agentId: item.id,
        name: item.name || item.id,
        workspacePathRaw: workspacePath,
        workspace: withTilde(workspacePath || '-'),
        workspaceState: workspaceExists ? '已发现' : '待建立',
        workspaceStateClass: workspaceExists ? 'success' : 'muted',
        memorySearch: item.memorySearchEnabled
          ? (memorySources.length ? memorySources.join(' + ') : '已启用')
          : '未启用',
        memorySearchEnabled: item.memorySearchEnabled,
        bootstrapInspectFiles,
        bootstrapFiles: bootstrapInspectFiles.map(({ name, status }) => ({ name, status })),
        sessionPathRaw: sessionPath,
        sessionPath: withTilde(sessionPath),
        sessionFiles: sessionStats.fileCount,
        sessionSize: formatBytes(sessionStats.totalBytes),
        sessionBytes: sessionStats.totalBytes,
        indexPathRaw: indexPath,
        indexPath: withTilde(indexPath),
        indexState: !item.memorySearchEnabled ? '未启用' : indexExists ? '已存在' : '待首次构建',
        indexCommand: `openclaw memory status --agent ${item.id}`,
        memorySources: memorySources.length ? memorySources : ['memory']
      };
    })
  );

  const configDirEntries = await readDirSafe(path.dirname(openClawConfigPath));
  const configSnapshots = configDirEntries
    .filter((entry) => entry.isFile() && /^openclaw\.json\.bak/i.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
  const archiveEntries = (await readDirSafe(backupPaths.syncArchiveRootResolved))
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort((a, b) => b.localeCompare(a));

  const [nativeBackups, memorySnapshots] = await Promise.all([
    listArtifactEntries(backupPaths.nativeBackupRootResolved),
    listArtifactEntries(backupPaths.memorySnapshotRootResolved)
  ]);

  return {
    updatedAt: normalizeTimestamp(new Date()),
    workspaces: workspaceRows,
    backupRuntime: {
      path: backupRuntime.path,
      updatedAt: backupRuntime.updatedAt,
      nativeBackupRoot: backupRuntime.config.nativeBackupRoot,
      memorySnapshotRoot: backupRuntime.config.memorySnapshotRoot,
      syncArchiveRoot: backupRuntime.config.syncArchiveRoot,
      historyLimit: backupRuntime.config.historyLimit,
      defaultNativeBackupRoot: backupDefaults.nativeBackupRoot,
      defaultMemorySnapshotRoot: backupDefaults.memorySnapshotRoot,
      defaultSyncArchiveRoot: backupDefaults.syncArchiveRoot,
      defaultHistoryLimit: backupDefaults.historyLimit,
      nativeBackupRootResolved: backupPaths.nativeBackupRootResolved,
      memorySnapshotRootResolved: backupPaths.memorySnapshotRootResolved,
      syncArchiveRootResolved: backupPaths.syncArchiveRootResolved
    },
    backupHistory,
    memory: {
      enabledAgents: workspaceRows.filter((item) => item.memorySearch !== '未启用').length,
      sourceTypes: Array.from(sourceTypes),
      indexStores: sqliteStores.map((entry) => ({
        name: entry.name,
        path: withTilde(path.join(openClawMemoryDirPath, entry.name))
      }))
    },
    backups: {
      configSnapshots,
      archiveFiles: archiveEntries,
      nativeBackups,
      memorySnapshots
    }
  } satisfies LocalStorageInspectionResult;
}

async function buildOpenClawStorageSummary() {
  const inspection = await inspectOpenClawStorage();
  const uploadStorage = await inspectUploadStorage();
  return {
    ok: true,
    updatedAt: inspection.updatedAt,
    workspaces: inspection.workspaces.map(({ bootstrapInspectFiles: _bootstrapInspectFiles, ...item }) => item),
    backupRuntime: {
      path: inspection.backupRuntime.path,
      updatedAt: inspection.backupRuntime.updatedAt,
      nativeBackupRoot: inspection.backupRuntime.nativeBackupRoot,
      memorySnapshotRoot: inspection.backupRuntime.memorySnapshotRoot,
      syncArchiveRoot: inspection.backupRuntime.syncArchiveRoot,
      historyLimit: inspection.backupRuntime.historyLimit,
      defaultNativeBackupRoot: inspection.backupRuntime.defaultNativeBackupRoot,
      defaultMemorySnapshotRoot: inspection.backupRuntime.defaultMemorySnapshotRoot,
      defaultSyncArchiveRoot: inspection.backupRuntime.defaultSyncArchiveRoot,
      defaultHistoryLimit: inspection.backupRuntime.defaultHistoryLimit
    },
    backupHistory: inspection.backupHistory,
    uploadStorage,
    memory: inspection.memory,
    backups: {
      configSnapshots: inspection.backups.configSnapshots,
      archiveFiles: inspection.backups.archiveFiles,
      nativeBackups: inspection.backups.nativeBackups.map((item) => item.name),
      memorySnapshots: inspection.backups.memorySnapshots.map((item) => item.name)
    }
  };
}

async function runOpenClawStorageAction(
  action: string,
  body: Record<string, any>
): Promise<LocalStorageActionResponse> {
  const inspection = await inspectOpenClawStorage();
  const targetAgentId = normalizeString(body.agentId) || 'main';
  const targetWorkspace =
    inspection.workspaces.find((item) => item.agentId === targetAgentId) || inspection.workspaces[0];

  if (!targetWorkspace && action.startsWith('workspace.')) {
    throw new Error('当前未发现可用工作区');
  }

  if (action === 'workspace.open') {
    return {
      ok: true,
      title: `工作区信息 · ${targetWorkspace.name}`,
      command: 'filesystem.inspect',
      stdout: '',
      stderr: '',
      output: [
        `Agent：${targetWorkspace.agentId}`,
        `Workspace：${targetWorkspace.workspace || '-'}`,
        `会话目录：${targetWorkspace.sessionPath || '-'}`,
        `索引路径：${targetWorkspace.indexPath || '-'}`
      ].join('\n'),
      exitCode: 0,
      updatedAt: inspection.updatedAt
    };
  }

  if (action === 'workspace.bootstrap') {
    return {
      ok: true,
      title: `引导文件 · ${targetWorkspace.name}`,
      command: 'workspace.bootstrap.inspect',
      stdout: '',
      stderr: '',
      output: targetWorkspace.bootstrapInspectFiles
        .map(
          (item) =>
            `${item.name}：${item.status === 'present' ? '已存在' : '缺失'}${item.path ? `\n  ${withTilde(item.path)}` : ''}`
        )
        .join('\n'),
      exitCode: 0,
      updatedAt: inspection.updatedAt
    };
  }

  if (action === 'workspace.sessions') {
    const files = await listTopLevelFiles(targetWorkspace.sessionPathRaw, 20);
    return {
      ok: true,
      title: `会话目录 · ${targetWorkspace.name}`,
      command: 'workspace.sessions.inspect',
      stdout: '',
      stderr: '',
      output: [
        `目录：${targetWorkspace.sessionPath}`,
        `文件数：${targetWorkspace.sessionFiles}`,
        `目录大小：${targetWorkspace.sessionSize}`,
        files.length ? '' : '当前未发现可展示的会话文件',
        ...files.map((item) => `${item.name} · ${item.size} · ${item.updatedAt}`)
      ]
        .filter(Boolean)
        .join('\n'),
      exitCode: 0,
      updatedAt: inspection.updatedAt
    };
  }

  if (action === 'workspace.validate') {
    const validation = await validateOpenClawConfig();
    const missingFiles = inspection.workspaces.flatMap((item) =>
      item.bootstrapInspectFiles
        .filter((file) => file.status === 'missing')
        .map((file) => `${item.agentId}/${file.name}`)
    );
    return {
      ok: validation.valid,
      title: '工作区校验',
      command: 'openclaw config validate --json',
      stdout: '',
      stderr: validation.valid ? '' : validation.error || '',
      output: [
        `配置校验：${validation.valid ? '通过' : '失败'}`,
        `配置路径：${withTilde(validation.path)}`,
        missingFiles.length ? `缺失引导文件：${missingFiles.join('，')}` : '引导文件检查：通过',
        validation.error ? `错误信息：${validation.error}` : ''
      ]
        .filter(Boolean)
        .join('\n'),
      exitCode: validation.valid ? 0 : 1,
      updatedAt: inspection.updatedAt
    };
  }

  if (action === 'upload-storage.validate') {
    const uploadStorage = await inspectUploadStorage();
    const hasDanger = uploadStorage.validationItems.some((item) => item.status === 'danger');
    return {
      ok: !hasDanger,
      title: '上传存储校验',
      command: 'upload-storage.validate',
      stdout: '',
      stderr: hasDanger ? '上传存储配置存在高风险项' : '',
      output: [
        `配置文件：${withTilde(uploadStorage.path)}`,
        `上传根目录：${uploadStorage.rootPath}`,
        `目录分层：${uploadStorage.partitionStrategy}`,
        `命名规则：${uploadStorage.renameStrategy}`,
        '',
        ...uploadStorage.validationItems.map(
          (item) => `${item.label}：${item.detail} (${item.status})`
        )
      ].join('\n'),
      exitCode: hasDanger ? 1 : 0,
      updatedAt: inspection.updatedAt
    };
  }

  if (action === 'upload-storage.index') {
    const uploadStorage = await inspectUploadStorage();
    return {
      ok: true,
      title: '上传索引',
      command: 'upload-storage.index',
      stdout: '',
      stderr: '',
      output: [
        `配置文件：${withTilde(uploadStorage.path)}`,
        `上传根目录：${uploadStorage.rootPath}`,
        `索引条数：${uploadStorage.fileIndexCount}`,
        '',
        ...(uploadStorage.recentFiles.length
          ? uploadStorage.recentFiles.map(
              (item) =>
                `${item.originalName} · ${item.sizeLabel} · ${item.uploadedAt || '-'}\n  ${item.storedPath}`
            )
          : ['当前暂无上传索引记录'])
      ].join('\n'),
      exitCode: 0,
      updatedAt: inspection.updatedAt
    };
  }

  if (action === 'memory.status') {
    const command = 'openclaw memory status --deep --json';
    const result = await execCommand(command);
    return {
      ...result,
      title: '记忆索引状态',
      command,
      updatedAt: normalizeTimestamp(new Date())
    };
  }

  if (action === 'memory.rebuild') {
    const command = 'openclaw memory index --force';
    const result = await execCommand(command);
    return {
      ...result,
      title: '记忆索引重建',
      command,
      updatedAt: normalizeTimestamp(new Date())
    };
  }

  if (action === 'memory.search') {
    const query = normalizeString(body.query);
    if (!query) {
      throw new Error('请输入搜索关键词');
    }
    const command = `openclaw memory search --query ${shellEscapeArg(query)} --max-results 10`;
    const result = await execCommand(command);
    return {
      ...result,
      title: `记忆搜索 · ${query}`,
      command,
      updatedAt: normalizeTimestamp(new Date())
    };
  }

  if (action === 'memory.validate') {
    const command = 'openclaw memory status --deep --json';
    const result = await execCommand(command);
    const pendingAgents = inspection.workspaces
      .filter((item) => item.memorySearchEnabled && item.indexState !== '已存在')
      .map((item) => item.agentId);
    return {
      ok: result.ok && pendingAgents.length === 0,
      title: '记忆索引校验',
      command,
      stdout: result.stdout,
      stderr: result.stderr,
      output: [
        pendingAgents.length
          ? `待构建索引 Agent：${pendingAgents.join('，')}`
          : '本地索引文件检查：通过',
        result.output || '命令执行完成，无输出'
      ]
        .filter(Boolean)
        .join('\n\n'),
      exitCode: result.ok && pendingAgents.length === 0 ? 0 : result.exitCode || 1,
      updatedAt: normalizeTimestamp(new Date())
    };
  }

  if (action === 'memory.files') {
    return {
      ok: true,
      title: '索引库文件',
      command: 'filesystem.inspect',
      stdout: '',
      stderr: '',
      output: inspection.memory.indexStores.length
        ? inspection.memory.indexStores.map((item) => `${item.name}\n  ${item.path}`).join('\n')
        : '当前未发现索引库文件',
      exitCode: 0,
      updatedAt: inspection.updatedAt
    };
  }

  if (action === 'backup.config') {
    await fs.mkdir(inspection.backupRuntime.nativeBackupRootResolved, { recursive: true });
    const command = `openclaw backup create --only-config --verify --output ${shellEscapeArg(inspection.backupRuntime.nativeBackupRootResolved)} --json`;
    const result = await execCommand(command);
    return withBackupHistory(
      {
      ...result,
      title: '配置备份',
      command,
      updatedAt: normalizeTimestamp(new Date())
      },
      { kind: 'backup-config' }
    );
  }

  if (action === 'backup.full') {
    await fs.mkdir(inspection.backupRuntime.nativeBackupRootResolved, { recursive: true });
    const command = `openclaw backup create --verify --output ${shellEscapeArg(inspection.backupRuntime.nativeBackupRootResolved)} --json`;
    const result = await execCommand(command);
    return withBackupHistory(
      {
      ...result,
      title: '完整备份',
      command,
      updatedAt: normalizeTimestamp(new Date())
      },
      { kind: 'backup-full' }
    );
  }

  if (action === 'backup.memory') {
    const snapshot = await createMemorySnapshotFromInspection(inspection, 'memory');

    return withBackupHistory(
      {
        ok: true,
        title: '记忆快照',
        command: 'platform.memory.snapshot',
        stdout: '',
        stderr: '',
        output: [
          `快照目录：${withTilde(snapshot.snapshotDir)}`,
          `引导文件：${snapshot.manifest.bootstrapFiles.length} 个`,
          snapshot.manifest.bootstrapFiles.length ? snapshot.manifest.bootstrapFiles.join('，') : '',
          `索引库：${snapshot.manifest.indexStores.length} 个`,
          snapshot.manifest.indexStores.length ? snapshot.manifest.indexStores.join('，') : '',
          '已写入 manifest.json'
        ]
          .filter(Boolean)
          .join('\n'),
        exitCode: 0,
        updatedAt: normalizeTimestamp(new Date())
      },
      { kind: 'backup-memory' }
    );
  }

  if (action === 'backup.verify') {
    const sourceType = normalizeString(body.sourceType);
    const sourceName = normalizeString(body.sourceName);
    const selectedNativeBackup =
      inspection.backups.nativeBackups.find((item) => item.name === sourceName) || inspection.backups.nativeBackups[0];
    const selectedMemorySnapshot =
      inspection.backups.memorySnapshots.find((item) => item.name === sourceName) || inspection.backups.memorySnapshots[0];
    const configSnapshotPath = sourceName
      ? path.join(path.dirname(openClawConfigPath), sourceName)
      : '';
    const syncArchiveFilePath = sourceName ? path.join(inspection.backupRuntime.syncArchiveRootResolved, sourceName) : '';

    if ((!sourceType || sourceType === 'native-backup') && selectedNativeBackup) {
      const command = `openclaw backup verify ${shellEscapeArg(selectedNativeBackup.path)} --json`;
      const result = await execCommand(command);
      return withBackupHistory(
        {
        ...result,
        title: `备份校验 · ${selectedNativeBackup.name}`,
        command,
        updatedAt: normalizeTimestamp(new Date())
        },
        { kind: 'backup-verify', sourceType: 'native-backup', sourceName: selectedNativeBackup.name }
      );
    }

    if (sourceType === 'memory-snapshot' && selectedMemorySnapshot) {
      const manifestPath = path.join(selectedMemorySnapshot.path, 'manifest.json');
      const manifestExists = await pathExists(manifestPath);
      let manifestSummary = '';
      if (manifestExists) {
        try {
          const manifestRaw = await fs.readFile(manifestPath, 'utf8');
          const manifest = JSON.parse(manifestRaw) as Record<string, any>;
          const bootstrapFiles = Array.isArray(manifest.bootstrapFiles) ? manifest.bootstrapFiles.length : 0;
          const indexStores = Array.isArray(manifest.indexStores) ? manifest.indexStores.length : 0;
          manifestSummary = `引导文件：${bootstrapFiles} 个\n索引库：${indexStores} 个`;
        } catch (error) {
          manifestSummary = `manifest 解析失败：${error instanceof Error ? error.message : '未知错误'}`;
        }
      }
      return withBackupHistory(
        {
        ok: manifestExists,
        title: `记忆快照校验 · ${selectedMemorySnapshot.name}`,
        command: 'platform.memory.snapshot.verify',
        stdout: '',
        stderr: manifestExists ? '' : 'manifest.json 缺失',
        output: [
          `快照目录：${withTilde(selectedMemorySnapshot.path)}`,
          `manifest：${manifestExists ? '已存在' : '缺失'}`,
          manifestSummary,
          `更新时间：${selectedMemorySnapshot.updatedAt}`
        ]
          .filter(Boolean)
          .join('\n'),
        exitCode: manifestExists ? 0 : 1,
        updatedAt: normalizeTimestamp(new Date())
        },
        { kind: 'backup-verify', sourceType: 'memory-snapshot', sourceName: selectedMemorySnapshot.name }
      );
    }

    if (sourceType === 'config-snapshot' && sourceName) {
      const inspected = await inspectJsonFile(configSnapshotPath);
      return withBackupHistory(
        {
        ok: inspected.exists && inspected.valid,
        title: `配置快照校验 · ${sourceName}`,
        command: 'filesystem.json.validate',
        stdout: '',
        stderr: inspected.exists ? inspected.parseError : '配置快照不存在',
        output: [
          `文件：${withTilde(configSnapshotPath)}`,
          `存在状态：${inspected.exists ? '已发现' : '缺失'}`,
          `JSON 校验：${inspected.valid ? '通过' : '失败'}`,
          `文件大小：${inspected.size}`,
          `更新时间：${inspected.updatedAt || '未知'}`,
          inspected.parseError ? `错误信息：${inspected.parseError}` : ''
        ]
          .filter(Boolean)
          .join('\n'),
        exitCode: inspected.exists && inspected.valid ? 0 : 1,
        updatedAt: normalizeTimestamp(new Date())
        },
        { kind: 'backup-verify', sourceType: 'config-snapshot', sourceName }
      );
    }

    if (sourceType === 'sync-archive' && sourceName) {
      const exists = await pathExists(syncArchiveFilePath);
      let size = '0 B';
      let updatedAt = '';
      if (exists) {
        const stats = await fs.stat(syncArchiveFilePath);
        size = formatBytes(stats.size);
        updatedAt = normalizeTimestamp(stats.mtime);
      }
      return withBackupHistory(
        {
        ok: exists,
        title: `同步归档校验 · ${sourceName}`,
        command: 'filesystem.inspect',
        stdout: '',
        stderr: exists ? '' : '同步归档不存在',
        output: [
          `文件：${withTilde(syncArchiveFilePath)}`,
          `存在状态：${exists ? '已发现' : '缺失'}`,
          `文件大小：${size}`,
          `更新时间：${updatedAt || '未知'}`,
          exists ? '用于平台回写 OpenClaw 配置前的回滚归档。' : ''
        ]
          .filter(Boolean)
          .join('\n'),
        exitCode: exists ? 0 : 1,
        updatedAt: normalizeTimestamp(new Date())
        },
        { kind: 'backup-verify', sourceType: 'sync-archive', sourceName }
      );
    }

    throw new Error('当前没有可校验的恢复源');
  }

  if (action === 'backup.source-details') {
    const sourceType = normalizeString(body.sourceType);
    const sourceName = normalizeString(body.sourceName);

    if (!sourceType || !sourceName) {
      throw new Error('请选择恢复源');
    }

    if (sourceType === 'native-backup') {
      const selectedNativeBackup = inspection.backups.nativeBackups.find((item) => item.name === sourceName);
      if (!selectedNativeBackup) {
        throw new Error('未找到选中的原生备份');
      }
      const archiveListing = await listArchiveEntries(selectedNativeBackup.path, 60);
      return {
        ok: archiveListing.result.ok,
        title: `恢复源明细 · ${selectedNativeBackup.name}`,
        command: archiveListing.command,
        stdout: archiveListing.result.stdout,
        stderr: archiveListing.result.stderr,
        output: [
          `类型：原生备份`,
          `归档路径：${withTilde(selectedNativeBackup.path)}`,
          `更新时间：${selectedNativeBackup.updatedAt}`,
          archiveListing.entries.length ? `归档内容（前 ${archiveListing.entries.length} 项）` : '未读取到归档条目',
          ...archiveListing.entries
        ].join('\n'),
        exitCode: archiveListing.result.exitCode,
        updatedAt: normalizeTimestamp(new Date())
      };
    }

    if (sourceType === 'memory-snapshot') {
      const selectedMemorySnapshot = inspection.backups.memorySnapshots.find((item) => item.name === sourceName);
      if (!selectedMemorySnapshot) {
        throw new Error('未找到选中的记忆快照');
      }
      const entries = await listRecursiveRelativeEntries(selectedMemorySnapshot.path, 80);
      return {
        ok: true,
        title: `恢复源明细 · ${selectedMemorySnapshot.name}`,
        command: 'filesystem.tree',
        stdout: '',
        stderr: '',
        output: [
          `类型：记忆快照`,
          `快照目录：${withTilde(selectedMemorySnapshot.path)}`,
          `更新时间：${selectedMemorySnapshot.updatedAt}`,
          entries.length ? `快照内容（前 ${entries.length} 项）` : '当前快照目录为空',
          ...entries
        ].join('\n'),
        exitCode: 0,
        updatedAt: normalizeTimestamp(new Date())
      };
    }

    if (sourceType === 'config-snapshot') {
      const configSnapshotPath = path.join(path.dirname(openClawConfigPath), sourceName);
      const inspected = await inspectJsonFile(configSnapshotPath);
      let topLevelKeys = '';
      if (inspected.exists && inspected.valid) {
        try {
          const raw = await fs.readFile(configSnapshotPath, 'utf8');
          topLevelKeys = Object.keys(JSON.parse(raw) as Record<string, any>).join('，');
        } catch {
          topLevelKeys = '';
        }
      }
      return {
        ok: inspected.exists,
        title: `恢复源明细 · ${sourceName}`,
        command: 'filesystem.json.inspect',
        stdout: '',
        stderr: inspected.parseError,
        output: [
          `类型：配置快照`,
          `文件路径：${withTilde(configSnapshotPath)}`,
          `存在状态：${inspected.exists ? '已发现' : '缺失'}`,
          `JSON 校验：${inspected.valid ? '通过' : '失败'}`,
          `文件大小：${inspected.size}`,
          `行数：${inspected.lineCount}`,
          topLevelKeys ? `顶层键：${topLevelKeys}` : '',
          inspected.parseError ? `错误信息：${inspected.parseError}` : ''
        ]
          .filter(Boolean)
          .join('\n'),
        exitCode: inspected.exists ? 0 : 1,
        updatedAt: normalizeTimestamp(new Date())
      };
    }

    if (sourceType === 'sync-archive') {
      const syncArchiveFilePath = path.join(inspection.backupRuntime.syncArchiveRootResolved, sourceName);
      const inspected = await inspectJsonFile(syncArchiveFilePath);
      let topLevelKeys = '';
      if (inspected.exists && inspected.valid) {
        try {
          const raw = await fs.readFile(syncArchiveFilePath, 'utf8');
          topLevelKeys = Object.keys(JSON.parse(raw) as Record<string, any>).join('，');
        } catch {
          topLevelKeys = '';
        }
      }
      return {
        ok: inspected.exists,
        title: `恢复源明细 · ${sourceName}`,
        command: 'filesystem.json.inspect',
        stdout: '',
        stderr: inspected.parseError,
        output: [
          `类型：同步归档`,
          `文件路径：${withTilde(syncArchiveFilePath)}`,
          `存在状态：${inspected.exists ? '已发现' : '缺失'}`,
          `JSON 校验：${inspected.valid ? '通过' : '失败'}`,
          `文件大小：${inspected.size}`,
          `行数：${inspected.lineCount}`,
          topLevelKeys ? `顶层键：${topLevelKeys}` : '',
          inspected.parseError ? `错误信息：${inspected.parseError}` : ''
        ]
          .filter(Boolean)
          .join('\n'),
        exitCode: inspected.exists ? 0 : 1,
        updatedAt: normalizeTimestamp(new Date())
      };
    }

    throw new Error('当前恢复源暂不支持明细查看');
  }

  if (action === 'backup.restore-preview') {
    const sourceType = normalizeString(body.sourceType);
    const sourceName = normalizeString(body.sourceName);

    if (!sourceType || !sourceName) {
      throw new Error('请选择恢复源');
    }

    if (sourceType === 'native-backup') {
      const selectedNativeBackup = inspection.backups.nativeBackups.find((item) => item.name === sourceName);
      if (!selectedNativeBackup) {
        throw new Error('未找到选中的原生备份');
      }
      const verifyCommand = `openclaw backup verify ${shellEscapeArg(selectedNativeBackup.path)} --json`;
      const verifyResult = await execCommand(verifyCommand);
      const archiveListing = await listArchiveEntries(selectedNativeBackup.path, 40);
      return withBackupHistory(
        {
        ok: verifyResult.ok,
        title: `恢复预检 · ${selectedNativeBackup.name}`,
        command: 'restore.preview.native-backup',
        stdout: verifyResult.stdout,
        stderr: verifyResult.stderr,
        output: [
          `恢复源：原生备份`,
          `归档路径：${withTilde(selectedNativeBackup.path)}`,
          `预检校验：${verifyResult.ok ? '通过' : '失败'}`,
          '预计影响：openclaw.json、credentials、sessions、workspace',
          '执行要求：停止 Gateway，锁定平台写入，恢复后重新做 Gateway 状态校验',
          archiveListing.entries.length ? `将恢复的归档条目（前 ${archiveListing.entries.length} 项）` : '',
          ...archiveListing.entries,
          verifyResult.output ? '' : '校验命令无输出',
          verifyResult.output || ''
        ]
          .filter(Boolean)
          .join('\n'),
        exitCode: verifyResult.exitCode,
        updatedAt: normalizeTimestamp(new Date())
        },
        { kind: 'restore-preview', sourceType: 'native-backup', sourceName: selectedNativeBackup.name }
      );
    }

    if (sourceType === 'memory-snapshot') {
      const selectedMemorySnapshot = inspection.backups.memorySnapshots.find((item) => item.name === sourceName);
      if (!selectedMemorySnapshot) {
        throw new Error('未找到选中的记忆快照');
      }
      const manifestPath = path.join(selectedMemorySnapshot.path, 'manifest.json');
      const manifestExists = await pathExists(manifestPath);
      let bootstrapCount = 0;
      let indexCount = 0;
      const entries = await listRecursiveRelativeEntries(selectedMemorySnapshot.path, 50);
      if (manifestExists) {
        try {
          const manifestRaw = await fs.readFile(manifestPath, 'utf8');
          const manifest = JSON.parse(manifestRaw) as Record<string, any>;
          bootstrapCount = Array.isArray(manifest.bootstrapFiles) ? manifest.bootstrapFiles.length : 0;
          indexCount = Array.isArray(manifest.indexStores) ? manifest.indexStores.length : 0;
        } catch {
          // no-op: summary will remain zero and manifest existence is still surfaced
        }
      }
      return withBackupHistory(
        {
        ok: manifestExists,
        title: `恢复预检 · ${selectedMemorySnapshot.name}`,
        command: 'restore.preview.memory-snapshot',
        stdout: '',
        stderr: manifestExists ? '' : 'manifest.json 缺失',
        output: [
          `恢复源：记忆快照`,
          `快照目录：${withTilde(selectedMemorySnapshot.path)}`,
          `manifest：${manifestExists ? '已存在' : '缺失'}`,
          `预计恢复：引导文件 ${bootstrapCount} 个，索引库 ${indexCount} 个`,
          '执行要求：暂停相关 Agent 写入，恢复后建议执行 openclaw memory index --force',
          '影响范围：workspace 引导文件、~/.openclaw/memory/*.sqlite',
          entries.length ? `将恢复的文件/目录（前 ${entries.length} 项）` : '',
          ...entries
        ].join('\n'),
        exitCode: manifestExists ? 0 : 1,
        updatedAt: normalizeTimestamp(new Date())
        },
        { kind: 'restore-preview', sourceType: 'memory-snapshot', sourceName: selectedMemorySnapshot.name }
      );
    }

    if (sourceType === 'config-snapshot') {
      const configSnapshotPath = path.join(path.dirname(openClawConfigPath), sourceName);
      const inspected = await inspectJsonFile(configSnapshotPath);
      return withBackupHistory(
        {
        ok: inspected.exists && inspected.valid,
        title: `恢复预检 · ${sourceName}`,
        command: 'restore.preview.config-snapshot',
        stdout: '',
        stderr: inspected.exists ? inspected.parseError : '配置快照不存在',
        output: [
          `恢复源：配置快照`,
          `文件路径：${withTilde(configSnapshotPath)}`,
          `JSON 校验：${inspected.valid ? '通过' : '失败'}`,
          '预计影响：仅替换当前 openclaw.json',
          '执行要求：恢复前备份当前配置，恢复后执行 openclaw config validate --json 与插件状态校验',
          `目标文件：${withTilde(openClawConfigPath)}`
        ].join('\n'),
        exitCode: inspected.exists && inspected.valid ? 0 : 1,
        updatedAt: normalizeTimestamp(new Date())
        },
        { kind: 'restore-preview', sourceType: 'config-snapshot', sourceName }
      );
    }

    if (sourceType === 'sync-archive') {
      const syncArchiveFilePath = path.join(inspection.backupRuntime.syncArchiveRootResolved, sourceName);
      const exists = await pathExists(syncArchiveFilePath);
      return withBackupHistory(
        {
        ok: exists,
        title: `恢复预检 · ${sourceName}`,
        command: 'restore.preview.sync-archive',
        stdout: '',
        stderr: exists ? '' : '同步归档不存在',
        output: [
          `恢复源：平台同步归档`,
          `文件路径：${withTilde(syncArchiveFilePath)}`,
          `存在状态：${exists ? '已发现' : '缺失'}`,
          '预计影响：回滚平台最近一次对 OpenClaw 镜像写入的配置变更',
          '执行要求：先比对平台配置与 OpenClaw 当前配置，再决定是否回滚',
          `目标文件：${withTilde(openClawConfigPath)}`
        ].join('\n'),
        exitCode: exists ? 0 : 1,
        updatedAt: normalizeTimestamp(new Date())
        },
        { kind: 'restore-preview', sourceType: 'sync-archive', sourceName }
      );
    }

    throw new Error('当前恢复源暂不支持预检');
  }

  if (action === 'backup.restore-execute') {
    const sourceType = normalizeString(body.sourceType);
    const sourceName = normalizeString(body.sourceName);

    if (!sourceType || !sourceName) {
      throw new Error('请选择恢复源');
    }

    if (sourceType === 'native-backup') {
      throw new Error('原生备份当前仅支持恢复预检，不支持直接执行恢复');
    }

    if (sourceType === 'config-snapshot') {
      const configSnapshotPath = await resolveSafePathWithinRoot(
        path.dirname(openClawConfigPath),
        sourceName,
        '配置快照不能为空'
      );
      const inspected = await inspectJsonFile(configSnapshotPath);
      if (!inspected.exists || !inspected.valid) {
        throw new Error('配置快照不存在或 JSON 校验失败');
      }
      return withBackupHistory(
        await executeOpenClawConfigRestore({
        restorePath: configSnapshotPath,
        title: `执行恢复 · ${sourceName}`,
        command: 'restore.execute.config-snapshot',
        reason: 'storage-restore-config-snapshot',
        sourceLabel: `配置快照 ${sourceName}`
        }),
        { kind: 'restore-execute', sourceType: 'config-snapshot', sourceName }
      );
    }

    if (sourceType === 'sync-archive') {
      const syncArchiveFilePath = await resolveSafeSyncArchivePath(sourceName);
      if (!/\.openclaw\.json$/i.test(path.basename(syncArchiveFilePath))) {
        throw new Error('当前同步归档不是 OpenClaw 配置回滚文件，暂不支持直接执行恢复');
      }
      const inspected = await inspectJsonFile(syncArchiveFilePath);
      if (!inspected.exists || !inspected.valid) {
        throw new Error('同步归档不存在或 JSON 校验失败');
      }
      return withBackupHistory(
        await executeOpenClawConfigRestore({
        restorePath: syncArchiveFilePath,
        title: `执行恢复 · ${sourceName}`,
        command: 'restore.execute.sync-archive',
        reason: 'storage-restore-sync-archive',
        sourceLabel: `同步归档 ${sourceName}`
        }),
        { kind: 'restore-execute', sourceType: 'sync-archive', sourceName }
      );
    }

    if (sourceType === 'memory-snapshot') {
      const snapshotDir = await resolveSafePathWithinRoot(
        inspection.backupRuntime.memorySnapshotRootResolved,
        sourceName,
        '记忆快照不能为空'
      );
      const manifest = await readMemorySnapshotManifest(snapshotDir);
      const currentSnapshot = await createMemorySnapshotFromInspection(inspection, 'memory-rollback');

      try {
        const restored = await restoreMemorySnapshotFromManifest(snapshotDir, manifest, inspection);
        return withBackupHistory(
          {
          ok: true,
          title: `执行恢复 · ${sourceName}`,
          command: 'restore.execute.memory-snapshot',
          stdout: '',
          stderr: '',
          output: [
            `恢复源：记忆快照 ${sourceName}`,
            `快照目录：${withTilde(snapshotDir)}`,
            `当前状态快照：${withTilde(currentSnapshot.snapshotDir)}`,
            `已恢复引导文件：${restored.restoredBootstrapFiles.length} 个`,
            restored.restoredBootstrapFiles.length ? restored.restoredBootstrapFiles.join('，') : '',
            `已恢复索引库：${restored.restoredIndexFiles.length} 个`,
            restored.restoredIndexFiles.length ? restored.restoredIndexFiles.join('，') : '',
            '执行结果：已完成',
            '说明：仅覆盖快照中已有文件，不会删除当前额外文件'
          ]
            .filter(Boolean)
            .join('\n'),
          exitCode: 0,
          updatedAt: normalizeTimestamp(new Date())
          },
          { kind: 'restore-execute', sourceType: 'memory-snapshot', sourceName }
        );
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '记忆快照恢复失败';
        let rollbackMessage = '未执行';

        try {
          await restoreMemorySnapshotFromManifest(currentSnapshot.snapshotDir, currentSnapshot.manifest, inspection);
          rollbackMessage = `已回滚到恢复前快照：${withTilde(currentSnapshot.snapshotDir)}`;
        } catch (rollbackError) {
          rollbackMessage = `回滚失败：${rollbackError instanceof Error ? rollbackError.message : '未知错误'}`;
        }

        return withBackupHistory(
          {
          ok: false,
          title: `执行恢复 · ${sourceName}`,
          command: 'restore.execute.memory-snapshot',
          stdout: '',
          stderr: errorMessage,
          output: [
            `恢复源：记忆快照 ${sourceName}`,
            `快照目录：${withTilde(snapshotDir)}`,
            `当前状态快照：${withTilde(currentSnapshot.snapshotDir)}`,
            '执行结果：失败',
            `错误信息：${errorMessage}`,
            `自动回滚：${rollbackMessage}`
          ].join('\n'),
          exitCode: 1,
          updatedAt: normalizeTimestamp(new Date())
          },
          { kind: 'restore-execute', sourceType: 'memory-snapshot', sourceName }
        );
      }
    }

    throw new Error('当前恢复源暂不支持直接执行恢复');
  }

  throw new Error(`未知存储动作：${action}`);
}

function normalizeString(value: unknown) {
  return String(value ?? '').trim();
}

function normalizeStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function normalizeJsonObjectText(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return '';
  }
  return JSON.stringify(value);
}

function providerApiFromApiType(value: unknown) {
  if (value === 'anthropic') {
    return 'anthropic-messages';
  }
  return 'openai-completions';
}

function modelApiTypeFromProviderApi(value: unknown) {
  return value === 'anthropic-messages' ? 'anthropic' : 'openai';
}

function sanitizeChannelTypeKey(value: unknown) {
  const key = normalizeString(value);
  if (key === 'wecom') {
    return 'wechat_work';
  }
  return key;
}

function channelLabelToKey(value: unknown) {
  const normalized = normalizeString(value);
  const mapping: Record<string, string> = {
    飞书: 'feishu',
    企业微信: 'wechat_work',
    钉钉: 'dingtalk',
    微信: 'wechat',
    'QQ Bot': 'qq_bot'
  };
  return sanitizeChannelTypeKey(mapping[normalized] ?? normalized);
}

function channelKeyToLabel(value: string) {
  const mapping: Record<string, string> = {
    feishu: '飞书',
    wechat_work: '企业微信',
    dingtalk: '钉钉',
    wechat: '微信',
    qq_bot: 'QQ Bot'
  };
  return mapping[value] ?? value;
}

function ensureObject<T extends Record<string, any>>(value: unknown, fallback: T = {} as T) {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as T) : fallback;
}

function defaultUserAccessConfig() {
  return {
    meta: {
      version: 1,
      source: 'ningtang-openclaw-enterprise',
      updatedAt: ''
    },
    records: [] as Array<{
      userId: string;
      agentIds: string[];
      updatedAt: string;
    }>
  };
}

function defaultUploadStorageConfig(): LocalUploadStorageConfigRecord {
  return {
    meta: {
      version: 1,
      source: 'ningtang-openclaw-enterprise',
      updatedAt: ''
    },
    enabled: true,
    storageRoot: '~/.openclaw/enterprise/uploads',
    partitionStrategy: 'agent-user-session',
    renameStrategy: 'timestamp-shortid-safe-name',
    retentionDays: 30,
    maxFileSizeMb: 20,
    allowedExtensions: []
  };
}

function defaultBackupRuntimeConfig(): LocalBackupRuntimeConfigRecord {
  return {
    meta: {
      version: 1,
      source: 'ningtang-openclaw-enterprise',
      updatedAt: ''
    },
    nativeBackupRoot: openClawBackupOutputPath,
    memorySnapshotRoot: openClawMemorySnapshotPath,
    syncArchiveRoot: syncArchivePath,
    historyLimit: 20
  };
}

function expandHomePath(value: string) {
  const normalized = normalizeString(value);
  if (normalized === '~') {
    return os.homedir();
  }
  if (normalized.startsWith('~/')) {
    return path.join(os.homedir(), normalized.slice(2));
  }
  return normalized;
}

function normalizeUploadStorageConfig(value: Record<string, any>): LocalUploadStorageConfigRecord {
  const fallback = defaultUploadStorageConfig();
  const meta = ensureObject(value.meta);
  const retentionDays = Number.parseInt(normalizeString(value.retentionDays), 10);
  const maxFileSizeMb = Number.parseInt(normalizeString(value.maxFileSizeMb), 10);
  return {
    meta: {
      version: 1,
      source: normalizeString(meta.source) || fallback.meta.source,
      updatedAt: normalizeString(meta.updatedAt)
    },
    enabled: value.enabled !== false,
    storageRoot: normalizeString(value.storageRoot) || fallback.storageRoot,
    partitionStrategy:
      normalizeString(value.partitionStrategy) || fallback.partitionStrategy,
    renameStrategy:
      normalizeString(value.renameStrategy) || fallback.renameStrategy,
    retentionDays: Number.isFinite(retentionDays) && retentionDays > 0 ? retentionDays : fallback.retentionDays,
    maxFileSizeMb: Number.isFinite(maxFileSizeMb) && maxFileSizeMb > 0 ? maxFileSizeMb : fallback.maxFileSizeMb,
    allowedExtensions: normalizeStringArray(value.allowedExtensions)
  };
}

function normalizeBackupRuntimeConfig(value: Record<string, any>): LocalBackupRuntimeConfigRecord {
  const fallback = defaultBackupRuntimeConfig();
  const meta = ensureObject(value.meta);
  const historyLimit = Number.parseInt(normalizeString(value.historyLimit), 10);
  return {
    meta: {
      version: 1,
      source: normalizeString(meta.source) || fallback.meta.source,
      updatedAt: normalizeString(meta.updatedAt)
    },
    nativeBackupRoot: normalizeString(value.nativeBackupRoot) || fallback.nativeBackupRoot,
    memorySnapshotRoot: normalizeString(value.memorySnapshotRoot) || fallback.memorySnapshotRoot,
    syncArchiveRoot: normalizeString(value.syncArchiveRoot) || fallback.syncArchiveRoot,
    historyLimit: Number.isFinite(historyLimit) && historyLimit > 0 ? Math.min(historyLimit, 100) : fallback.historyLimit
  };
}

function resolveBackupRuntimePaths(config: LocalBackupRuntimeConfigRecord) {
  return {
    nativeBackupRootResolved: path.resolve(expandHomePath(config.nativeBackupRoot)),
    memorySnapshotRootResolved: path.resolve(expandHomePath(config.memorySnapshotRoot)),
    syncArchiveRootResolved: path.resolve(expandHomePath(config.syncArchiveRoot))
  };
}

async function readBackupRuntimeConfig() {
  const fallback = defaultBackupRuntimeConfig();
  try {
    const raw = await fs.readFile(openClawBackupRuntimePath, 'utf8');
    const stats = await fs.stat(openClawBackupRuntimePath);
    const parsed = normalizeBackupRuntimeConfig(JSON.parse(raw) as Record<string, any>);
    return {
      ok: true,
      path: openClawBackupRuntimePath,
      updatedAt: normalizeTimestamp(stats.mtime),
      raw: `${JSON.stringify(parsed, null, 2)}\n`,
      config: parsed
    };
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      return {
        ok: true,
        path: openClawBackupRuntimePath,
        updatedAt: '',
        raw: `${JSON.stringify(fallback, null, 2)}\n`,
        config: fallback
      };
    }
    return {
      ok: false,
      path: openClawBackupRuntimePath,
      updatedAt: '',
      raw: '',
      config: fallback,
      error: error instanceof Error ? error.message : 'Unable to read backup runtime config'
    };
  }
}

async function writeBackupRuntimeConfigUnsafe(config: LocalBackupRuntimeConfigRecord) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const nextConfig = {
    ...config,
    meta: {
      ...config.meta,
      updatedAt: new Date().toISOString()
    }
  };
  const raw = `${JSON.stringify(nextConfig, null, 2)}\n`;
  await fs.writeFile(openClawBackupRuntimePath, raw, 'utf8');
  return { raw, config: nextConfig };
}

async function readBackupHistory(limit?: number) {
  try {
    const raw = await fs.readFile(openClawBackupHistoryPath, 'utf8');
    const parsed = JSON.parse(raw) as { items?: Array<Record<string, any>> };
    const items = Array.isArray(parsed.items)
      ? parsed.items.map((item) => ({
          id: normalizeString(item.id) || `${Date.now()}`,
          kind: normalizeString(item.kind),
          title: normalizeString(item.title),
          sourceType: normalizeString(item.sourceType),
          sourceName: normalizeString(item.sourceName),
          ok: item.ok !== false,
          command: normalizeString(item.command),
          summary: normalizeString(item.summary),
          output: normalizeString(item.output),
          stderr: normalizeString(item.stderr),
          exitCode: Number(item.exitCode ?? 0) || 0,
          updatedAt: normalizeString(item.updatedAt)
        }))
      : [];
    return typeof limit === 'number' && limit > 0 ? items.slice(0, limit) : items;
  } catch {
    return [];
  }
}

function buildBackupHistorySummary(output: string, stderr = '') {
  const lines = (output || stderr || '')
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);
  return lines.join(' / ').slice(0, 240);
}

async function appendBackupHistoryRecord(
  entry: Omit<LocalBackupHistoryRecord, 'id'>
) {
  const runtime = await readBackupRuntimeConfig();
  const limit = runtime.config.historyLimit;
  const current = await readBackupHistory();
  const nextItems: LocalBackupHistoryRecord[] = [
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...entry
    },
    ...current
  ].slice(0, Math.max(limit, 10));
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  await fs.writeFile(openClawBackupHistoryPath, `${JSON.stringify({ items: nextItems }, null, 2)}\n`, 'utf8');
}

async function withBackupHistory(
  response: LocalStorageActionResponse,
  meta: { kind: string; sourceType?: string; sourceName?: string }
) {
  await appendBackupHistoryRecord({
    kind: meta.kind,
    title: response.title,
    sourceType: normalizeString(meta.sourceType),
    sourceName: normalizeString(meta.sourceName),
    ok: response.ok,
    command: response.command,
    summary: buildBackupHistorySummary(response.output, response.stderr),
    output: response.output,
    stderr: response.stderr,
    exitCode: response.exitCode,
    updatedAt: response.updatedAt
  });
  return response;
}

async function readUploadStorageConfig() {
  const fallback = defaultUploadStorageConfig();
  try {
    const raw = await fs.readFile(openClawUploadStoragePath, 'utf8');
    const stats = await fs.stat(openClawUploadStoragePath);
    const parsed = normalizeUploadStorageConfig(JSON.parse(raw) as Record<string, any>);
    return {
      ok: true,
      path: openClawUploadStoragePath,
      updatedAt: normalizeTimestamp(stats.mtime),
      raw: `${JSON.stringify(parsed, null, 2)}\n`,
      config: parsed
    };
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      return {
        ok: true,
        path: openClawUploadStoragePath,
        updatedAt: '',
        raw: `${JSON.stringify(fallback, null, 2)}\n`,
        config: fallback
      };
    }
    return {
      ok: false,
      path: openClawUploadStoragePath,
      updatedAt: '',
      raw: '',
      config: fallback,
      error: error instanceof Error ? error.message : 'Unable to read upload storage config'
    };
  }
}

async function writeUploadStorageConfigUnsafe(config: LocalUploadStorageConfigRecord) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const nextConfig = {
    ...config,
    meta: {
      ...config.meta,
      updatedAt: new Date().toISOString()
    }
  };
  const raw = `${JSON.stringify(nextConfig, null, 2)}\n`;
  await fs.writeFile(openClawUploadStoragePath, raw, 'utf8');
  return { raw, config: nextConfig };
}

async function readUploadIndexItems() {
  try {
    const raw = await fs.readFile(openClawUploadIndexPath, 'utf8');
    const parsed = JSON.parse(raw) as { items?: Array<Record<string, any>> };
    return Array.isArray(parsed.items)
      ? parsed.items.map((item) => ({
          fileId: normalizeString(item.fileId || item.uploadId),
          originalName: normalizeString(item.originalName || item.name),
          storedName: normalizeString(item.storedName),
          storedPath: normalizeString(item.storedPath || item.storagePath),
          agentId: normalizeString(item.agentId),
          userId: normalizeString(item.userId),
          sessionId: normalizeString(item.sessionId),
          size: Number(item.size ?? item.sizeBytes ?? 0) || 0,
          mimeType: normalizeString(item.mimeType || item.contentType),
          uploadedAt: normalizeString(item.uploadedAt),
          uploadedBy: normalizeString(item.uploadedBy || item.userId),
          status: normalizeString(item.status) || 'active'
        }))
      : [];
  } catch {
    return [] as LocalUploadIndexItem[];
  }
}

async function inspectUploadStorage() {
  const payload = await readUploadStorageConfig();
  const config = payload.config;
  const rootPathRaw = expandHomePath(config.storageRoot);
  let exists = await pathExists(rootPathRaw);
  if (!exists) {
    try {
      await fs.mkdir(rootPathRaw, { recursive: true });
      exists = true;
    } catch {
      exists = false;
    }
  }

  let writable = false;
  try {
    if (exists) {
      const probePath = path.join(rootPathRaw, `.nt-upload-check-${Date.now()}.tmp`);
      await fs.writeFile(probePath, 'ok', 'utf8');
      await fs.unlink(probePath);
      writable = true;
    }
  } catch {
    writable = false;
  }

  let readable = false;
  try {
    if (exists) {
      await fs.readdir(rootPathRaw);
      readable = true;
    }
  } catch {
    readable = false;
  }

  const withinHome = rootPathRaw.startsWith(os.homedir());
  const indexItems = (await readUploadIndexItems())
    .sort((left, right) => `${right.uploadedAt}`.localeCompare(`${left.uploadedAt}`));

  return {
    path: payload.path,
    rootPathRaw,
    rootPath: withTilde(rootPathRaw),
    partitionStrategy: config.partitionStrategy,
    renameStrategy: config.renameStrategy,
    enabled: config.enabled,
    retentionDays: config.retentionDays,
    maxFileSizeMb: config.maxFileSizeMb,
    fileIndexCount: indexItems.length,
    validationItems: [
      {
        key: 'exists',
        label: '目录状态',
        status: exists ? 'success' : 'danger',
        detail: exists ? '目录存在或已自动创建' : '目录不存在且无法创建'
      },
      {
        key: 'writable',
        label: '平台写入',
        status: writable ? 'success' : 'danger',
        detail: writable ? '当前平台进程可写入' : '当前平台进程不可写入'
      },
      {
        key: 'readable',
        label: '智能体读取',
        status: readable ? 'success' : 'warning',
        detail: readable ? '目录可读取' : '目录当前不可读取'
      },
      {
        key: 'safe-root',
        label: '路径边界',
        status: withinHome ? 'success' : 'warning',
        detail: withinHome ? '路径位于当前用户目录内' : '建议把上传目录放在当前用户目录内'
      }
    ],
    recentFiles: indexItems.slice(0, 12).map((item) => ({
      ...item,
      storedPath: withTilde(item.storedPath),
      sizeLabel: formatBytes(item.size)
    }))
  };
}

function normalizeModelPayloadForCompare(items: Array<Record<string, any>>) {
  return JSON.stringify(
    items
      .map((item) => ({
        pid: normalizeString(item.pid || item.id),
        endpoint: normalizeString(item.endpoint),
        apiType: normalizeString(item.apiType || modelApiTypeFromProviderApi(item.api)),
        models: normalizeStringArray(item.models).sort()
      }))
      .sort((left, right) => left.pid.localeCompare(right.pid))
  );
}

function normalizePlatformModelRecord(value: Record<string, any>, index = 0) {
  const pid = normalizeString(value.pid || value.id) || `model-${index + 1}`;
  const apiKey = normalizeString(value.apiKey);
  const enabled = value.enabled !== false;
  const hasKey = apiKey ? true : Boolean(value.hasKey);
  const authStatus = !enabled
    ? 'pending'
    : normalizeString(value.authStatus) === 'error'
      ? 'error'
      : hasKey
        ? 'ready'
        : 'pending';
  const models = normalizeStringArray(value.models);
  const availableModels = normalizeStringArray(value.availableModels);

  return {
    id: normalizeString(value.id) || `platform-model-${pid}`,
    provider: normalizeString(value.provider) || pid,
    name: normalizeString(value.name) || normalizeString(value.label) || pid,
    pid,
    apiType: normalizeString(value.apiType || modelApiTypeFromProviderApi(value.api)) || 'openai',
    endpoint: normalizeString(value.endpoint || value.baseUrl),
    models,
    availableModels: availableModels.length ? availableModels : models,
    enabled,
    hasKey,
    authStatus,
    updatedAt: normalizeString(value.updatedAt) || normalizeTimestamp(new Date()),
    apiKey
  };
}

function normalizePlatformModelsForCompare(items: Array<Record<string, any>>) {
  return JSON.stringify(
    items
      .map((item, index) => {
        const normalized = normalizePlatformModelRecord(item, index);
        return {
          id: normalized.id,
          provider: normalized.provider,
          name: normalized.name,
          pid: normalized.pid,
          apiType: normalized.apiType,
          endpoint: normalized.endpoint,
          models: [...normalized.models].sort(),
          availableModels: [...normalized.availableModels].sort(),
          enabled: normalized.enabled,
          hasKey: normalized.hasKey,
          authStatus: normalized.authStatus
        };
      })
      .sort((left, right) => left.id.localeCompare(right.id))
  );
}

function normalizeChannelBindingsForCompare(bindings: Array<Record<string, any>>) {
  return bindings
    .map((binding) => ({
      agentId: normalizeString(binding.agentId),
      matchType: normalizeString(binding.matchType || 'default'),
      matchValue: normalizeString(binding.matchValue),
      enabled: binding.enabled !== false
    }))
    .sort((left, right) =>
      JSON.stringify(left).localeCompare(JSON.stringify(right))
    );
}

function normalizeChannelPayloadForCompare(
  channels: Array<Record<string, any>>,
  plugins: Array<Record<string, any>>
) {
  return JSON.stringify({
    channels: channels
      .map((item) => ({
        type: channelLabelToKey(item.type || item.typeKey),
        accountKey: normalizeString(item.accountKey || item.id),
        botId: normalizeString(item.botId),
        corpId: normalizeString(item.corpId),
        channelAgentId: normalizeString(item.channelAgentId),
        status: normalizeString(item.status || 'enabled'),
        isDefault: Boolean(item.isDefault),
        bindings: normalizeChannelBindingsForCompare(
          Array.isArray(item.bindings) ? (item.bindings as Array<Record<string, any>>) : []
        )
      }))
      .sort((left, right) =>
        `${left.type}:${left.accountKey}`.localeCompare(`${right.type}:${right.accountKey}`)
      ),
    plugins: plugins
      .map((item) => ({
        key: sanitizeChannelTypeKey(item.key),
        installed: Boolean(item.installed)
      }))
      .sort((left, right) => left.key.localeCompare(right.key))
  });
}

function normalizePlatformChannelBindings(
  bindings: Array<Record<string, any>>,
  seed = 'binding'
) {
  return bindings.map((binding, index) => ({
    id: normalizeString(binding.id) || `${seed}-${index + 1}`,
    agentId: normalizeString(binding.agentId),
    matchType: normalizeString(binding.matchType || 'default'),
    matchValue: normalizeString(binding.matchValue),
    enabled: binding.enabled !== false
  }));
}

function normalizePlatformChannelRecord(value: Record<string, any>, index = 0) {
  const typeKey = channelLabelToKey(value.typeKey || value.type) || 'feishu';
  const type = channelKeyToLabel(typeKey);
  const botId = normalizeString(value.botId);
  const secret = normalizeString(value.secret);
  const status = normalizeString(value.status) === 'disabled' ? 'disabled' : 'enabled';
  const isDefault = Boolean(value.isDefault);
  const accountKey =
    normalizeString(value.accountKey) ||
    (isDefault ? 'main' : normalizeString(value.botId).replace(/[^a-z0-9_-]+/gi, '-')) ||
    `account-${index + 1}`;
  const bindings = normalizePlatformChannelBindings(
    Array.isArray(value.bindings) ? (value.bindings as Array<Record<string, any>>) : [],
    `platform-channel-${typeKey}-${accountKey}`
  );
  const accountStateRaw = normalizeString(value.accountState);
  const accountState =
    accountStateRaw === 'ready' || accountStateRaw === 'expired' || accountStateRaw === 'pending'
      ? accountStateRaw
      : status === 'enabled' && (botId || secret)
        ? 'ready'
        : 'pending';

  return {
    id: normalizeString(value.id) || `platform-channel-${typeKey}-${accountKey}`,
    accountKey,
    typeKey,
    type,
    name: normalizeString(value.name) || botId || type,
    botId,
    secret,
    corpId: normalizeString(value.corpId),
    channelAgentId: normalizeString(value.channelAgentId || value.agentId),
    status,
    isDefault,
    bindings,
    accountState,
    updatedAt: normalizeString(value.updatedAt) || normalizeTimestamp(new Date())
  };
}

function normalizePlatformChannelPlugins(items: Array<Record<string, any>>) {
  return items
    .map((item) => ({
      key: sanitizeChannelTypeKey(item.key),
      installed: Boolean(item.installed),
      version: normalizeString(item.version) || (item.installed ? '平台配置' : '未安装')
    }))
    .filter((item) => Boolean(item.key))
    .sort((left, right) => left.key.localeCompare(right.key));
}

function ensurePlatformChannelDefaults(items: Array<Record<string, any>>) {
  const channels = items.map((item, index) =>
    normalizePlatformChannelRecord(ensureObject(item), index)
  );
  const grouped = new Map<string, Array<typeof channels[number]>>();
  for (const channel of channels) {
    if (!grouped.has(channel.typeKey)) {
      grouped.set(channel.typeKey, []);
    }
    grouped.get(channel.typeKey)?.push(channel);
  }
  return channels.map((channel) => {
    const group = grouped.get(channel.typeKey) ?? [];
    const defaultChannel = group.find((item) => item.isDefault) ?? group[0];
    return {
      ...channel,
      isDefault: defaultChannel ? defaultChannel.id === channel.id : channel.isDefault
    };
  });
}

function normalizeAgentPayloadForCompare(items: Array<Record<string, any>>) {
  return JSON.stringify(
    items
      .map((item) => ({
        id: normalizeString(item.id),
        name: normalizeString(item.name),
        isDefault: Boolean(item.isDefault),
        workspace: normalizeString(item.workspace),
        agentDir: normalizeString(item.agentDir),
        modelPrimary: normalizeString(item.modelPrimary),
        modelFallbacks: normalizeStringArray(item.modelFallbacks).sort(),
        identityName: normalizeString(item.identityName),
        identityTheme: normalizeString(item.identityTheme),
        identityEmoji: normalizeString(item.identityEmoji),
        identityAvatar: normalizeString(item.identityAvatar),
        groupMentionPatterns: normalizeStringArray(item.groupMentionPatterns).sort(),
        runtimeType: normalizeString(item.runtimeType || 'embedded'),
        runtimeAcpAgent: normalizeString(item.runtimeAcpAgent),
        runtimeAcpBackend: normalizeString(item.runtimeAcpBackend),
        runtimeAcpMode: normalizeString(item.runtimeAcpMode || 'persistent'),
        runtimeAcpCwd: normalizeString(item.runtimeAcpCwd),
        subagentAllowAgents: normalizeStringArray(item.subagentAllowAgents).sort(),
        subagentModel: normalizeString(item.subagentModel),
        sandboxMode: normalizeString(item.sandboxMode || 'off'),
        sandboxScope: normalizeString(item.sandboxScope || 'agent'),
        sandboxWorkspaceAccess: normalizeString(item.sandboxWorkspaceAccess || 'rw'),
        toolProfile: safeToolProfile(item.toolProfile),
        toolAllow: normalizeStringArray(item.toolAllow).sort(),
        toolDeny: normalizeStringArray(item.toolDeny).sort(),
        toolsElevatedEnabled: Boolean(item.toolsElevatedEnabled),
        params: normalizeString(item.params)
      }))
      .sort((left, right) => left.id.localeCompare(right.id))
  );
}

function normalizePlatformAgentRecord(value: Record<string, any>, index = 0) {
  const agentId = normalizeString(value.id) || `agent-${index + 1}`;
  const runtimeType = normalizeString(value.runtimeType) === 'acp' ? 'acp' : 'embedded';
  const runtimeAcpMode = normalizeString(value.runtimeAcpMode) === 'oneshot' ? 'oneshot' : 'persistent';
  const sandboxScope =
    normalizeString(value.sandboxScope) === 'session' ||
    normalizeString(value.sandboxScope) === 'shared'
      ? normalizeString(value.sandboxScope)
      : 'agent';
  const sandboxWorkspaceAccess =
    normalizeString(value.sandboxWorkspaceAccess) === 'none' ||
    normalizeString(value.sandboxWorkspaceAccess) === 'ro' ||
    normalizeString(value.sandboxWorkspaceAccess) === 'rw'
      ? normalizeString(value.sandboxWorkspaceAccess)
      : 'rw';

  return {
    id: agentId,
    name: normalizeString(value.name) || agentId,
    isDefault: Boolean(value.isDefault),
    workspace: normalizeString(value.workspace),
    agentDir:
      normalizeString(value.agentDir) || path.join(openClawAgentsPath, agentId, 'agent'),
    modelPrimary: normalizeString(value.modelPrimary),
    modelFallbacks: normalizeStringArray(value.modelFallbacks),
    skills: normalizeStringArray(value.skills),
    identityName: normalizeString(value.identityName) || normalizeString(value.name) || agentId,
    identityTheme: normalizeString(value.identityTheme),
    identityEmoji: normalizeString(value.identityEmoji),
    identityAvatar: normalizeString(value.identityAvatar),
    groupMentionPatterns: normalizeStringArray(value.groupMentionPatterns),
    runtimeType,
    runtimeAcpAgent: normalizeString(value.runtimeAcpAgent),
    runtimeAcpBackend: normalizeString(value.runtimeAcpBackend),
    runtimeAcpMode,
    runtimeAcpCwd: normalizeString(value.runtimeAcpCwd),
    subagentAllowAgents: normalizeStringArray(value.subagentAllowAgents),
    subagentModel: normalizeString(value.subagentModel),
    sandboxMode: safeSandboxMode(value.sandboxMode),
    sandboxScope,
    sandboxWorkspaceAccess,
    toolProfile: safeToolProfile(value.toolProfile),
    toolAllow: normalizeStringArray(value.toolAllow),
    toolDeny: normalizeStringArray(value.toolDeny),
    toolsElevatedEnabled: value.toolsElevatedEnabled !== false,
    memorySearchEnabled: value.memorySearchEnabled !== false,
    memorySearchSources: normalizeStringArray(value.memorySearchSources).filter(
      (item) => item === 'memory' || item === 'sessions'
    ),
    params: normalizeString(value.params),
    updatedAt: normalizeString(value.updatedAt) || normalizeTimestamp(new Date())
  };
}

async function buildOpenClawRuntimeSummary(
  serviceConfig: Awaited<ReturnType<typeof readActionsConfig>>['service'],
  configPayload: Awaited<ReturnType<typeof readOpenClawConfig>>,
  healthResult: LocalExecResult,
  gatewayResult: LocalExecResult
) {
  const statusOutput = gatewayResult.output;
  const healthOutput = healthResult.output;
  const combinedOutput = [healthOutput, statusOutput].filter(Boolean).join('\n\n').trim();
  const runtimeRunning = /Runtime:\s+running/i.test(statusOutput);
  const rpcHealthy = /RPC probe:\s+(ok|healthy|success)/i.test(statusOutput);
  const status = runtimeRunning ? (rpcHealthy ? 'healthy' : 'warning') : 'offline';
  const statusLabel =
    status === 'healthy' ? '运行中' : status === 'warning' ? '运行中 / RPC异常' : '未运行';
  const probeSummary =
    extractMatch(statusOutput, /RPC probe:\s+([^\n]+)/i) ||
    (healthResult.ok ? '健康检查完成' : '健康检查失败');

  const issues = [
    extractMatch(healthOutput, /\[openclaw\]\s+Failed to start CLI:\s+([^\n]+)/i),
    extractMatch(statusOutput, /Service config issue:\s+([^\n]+)/i),
    extractMatch(statusOutput, /Port \d+ is already in use\.\s*([^\n]*)/i),
    !rpcHealthy && runtimeRunning ? 'Gateway 进程已启动，但 RPC 探测失败' : ''
  ].filter(Boolean);

  const bind =
    extractMatch(statusOutput, /Gateway:\s+bind=([^,\s]+)/i) ||
    String(configPayload.config?.gateway?.bind ?? 'loopback');
  const port =
    extractMatch(statusOutput, /port=(\d+)/i) ||
    String(configPayload.config?.gateway?.port ?? serviceConfig.port ?? '18789');
  const openUrl =
    extractMatch(statusOutput, /Dashboard:\s+([^\n]+)/i) ||
    serviceConfig.openUrl ||
    `http://127.0.0.1:${port}/`;
  const configPath =
    extractMatch(statusOutput, /Config \(cli\):\s+([^\n]+)/i) ||
    extractMatch(healthOutput, /Config:\s+([^\n]+)/i) ||
    configPayload.path;
  const probeTarget =
    extractMatch(statusOutput, /Probe target:\s+([^\n]+)/i) ||
    `ws://127.0.0.1:${port}`;
  const version = await resolveOpenClawVersion(serviceConfig.version, configPayload);

  return {
    service: {
      ...serviceConfig,
      version,
      port,
      openUrl,
      configPath,
      bind,
      probeTarget,
      configUpdatedAt: configPayload.updatedAt || normalizeTimestamp(configPayload.config?.meta?.lastTouchedAt)
    },
    runtime: {
      status,
      statusLabel,
      runtimeRunning,
      rpcHealthy,
      probeSummary,
      issues,
      healthOutput,
      statusOutput,
      combinedOutput
    }
  };
}

function defaultPlatformUsersRecords() {
  return [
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
}

function defaultPlatformModelsConfig(records: Array<Record<string, any>> = []) {
  return {
    meta: {
      version: 1,
      source: 'ningtang-openclaw-platform',
      updatedAt: ''
    },
    records: records.map((item, index) => ({
      ...normalizePlatformModelRecord(item, index),
      updatedAt: normalizeString(item.updatedAt)
    }))
  };
}

function defaultPlatformChannelsConfig(
  channels: Array<Record<string, any>> = [],
  plugins: Array<Record<string, any>> = []
) {
  return {
    meta: {
      version: 1,
      source: 'ningtang-openclaw-platform',
      updatedAt: ''
    },
    channels: ensurePlatformChannelDefaults(channels).map((item) => ({
      ...item,
      updatedAt: normalizeString(item.updatedAt)
    })),
    plugins: normalizePlatformChannelPlugins(plugins)
  };
}

function defaultPlatformAgentsConfig(records: Array<Record<string, any>> = []) {
  return {
    meta: {
      version: 1,
      source: 'ningtang-openclaw-platform',
      updatedAt: ''
    },
    records: records.map((item, index) => ({
      ...normalizePlatformAgentRecord(item, index),
      updatedAt: normalizeString(item.updatedAt)
    }))
  };
}

function normalizeSchedulerActionId(value: unknown): SchedulerActionId {
  return value === 'runtime_check' || value === 'memory_check' || value === 'agent_prompt'
    ? value
    : 'heartbeat';
}

function normalizeSchedulerScheduleType(value: unknown): SchedulerScheduleType {
  return value === 'daily' ? 'daily' : 'interval';
}

function normalizeSchedulerDeliveryMode(value: unknown): SchedulerDeliveryMode {
  return value === 'announce' ? 'announce' : 'none';
}

function normalizePlatformSchedulerJobRecord(value: Record<string, any>, index = 0): PlatformSchedulerJobRecord {
  const id = normalizeString(value.id) || `job-${index + 1}`;
  const scheduleType = normalizeSchedulerScheduleType(value.scheduleType);
  const intervalMinutes = safePositiveInteger(value.intervalMinutes, 15);
  const dailyTime = normalizeDailyTime(value.dailyTime);
  const scheduleTimezone = normalizeString(value.scheduleTimezone) || 'Asia/Shanghai';
  const enabled = value.enabled !== false;
  const lastRunAt = normalizeString(value.lastRunAt);
  const actionId = normalizeSchedulerActionId(value.actionId);
  const deliveryMode =
    actionId === 'agent_prompt' ? normalizeSchedulerDeliveryMode(value.deliveryMode) : 'none';
  const nextRunAt =
    normalizeString(value.nextRunAt) ||
    (enabled ? computeNextSchedulerRunAt(scheduleType, new Date(), intervalMinutes, dailyTime) : '');
  const lastStatusValue = normalizeString(value.lastStatus);

  return {
    id,
    name: normalizeString(value.name) || id,
    agentId: normalizeString(value.agentId) || 'main',
    actionId,
    scheduleType,
    dailyTime,
    scheduleTimezone,
    mirrorToOpenClaw:
      actionId === 'heartbeat' || actionId === 'agent_prompt'
        ? value.mirrorToOpenClaw !== false
        : false,
    openClawCronId: normalizeString(value.openClawCronId),
    enabled,
    intervalMinutes,
    graceMinutes: safePositiveInteger(value.graceMinutes, 3, 1, 240),
    failureThreshold: safePositiveInteger(value.failureThreshold, 2, 1, 10),
    prompt: normalizeString(value.prompt),
    deliveryMode,
    deliveryChannel: deliveryMode === 'announce' ? normalizeString(value.deliveryChannel) : '',
    deliveryAccountId: deliveryMode === 'announce' ? normalizeString(value.deliveryAccountId) : '',
    deliveryTo: deliveryMode === 'announce' ? normalizeString(value.deliveryTo) : '',
    note: normalizeString(value.note),
    updatedAt: normalizeString(value.updatedAt) || new Date().toISOString(),
    lastRunAt,
    nextRunAt,
    lastStatus:
      lastStatusValue === 'running' || lastStatusValue === 'success' || lastStatusValue === 'failed'
        ? lastStatusValue
        : 'idle'
  };
}

function normalizePlatformSchedulerRunRecord(
  value: Record<string, any>,
  index = 0
): PlatformSchedulerRunRecord {
  return {
    id: normalizeString(value.id) || `run-${index + 1}`,
    jobId: normalizeString(value.jobId),
    jobName: normalizeString(value.jobName) || normalizeString(value.jobId),
    agentId: normalizeString(value.agentId) || 'main',
    actionId: normalizeSchedulerActionId(value.actionId),
    trigger: normalizeString(value.trigger) === 'manual' ? 'manual' : 'scheduled',
    status: normalizeString(value.status) === 'failed' ? 'failed' : 'success',
    startedAt: normalizeString(value.startedAt),
    endedAt: normalizeString(value.endedAt),
    summary: normalizeString(value.summary),
    output: normalizeString(value.output),
    heartbeatRecorded: value.heartbeatRecorded === true
  };
}

function normalizeHeartbeatStatus(value: unknown): HeartbeatStatus {
  if (value === 'healthy' || value === 'warning' || value === 'offline' || value === 'paused') {
    return value;
  }
  return 'unknown';
}

function normalizePlatformHeartbeatRecord(value: Record<string, any>, index = 0): PlatformHeartbeatRecord {
  return {
    id: normalizeString(value.id) || `heartbeat-${index + 1}`,
    agentId: normalizeString(value.agentId) || 'main',
    sourceJobId: normalizeString(value.sourceJobId),
    sourceJobName: normalizeString(value.sourceJobName),
    status: normalizeHeartbeatStatus(value.status),
    lastBeatAt: normalizeString(value.lastBeatAt),
    lastSuccessAt: normalizeString(value.lastSuccessAt),
    lastFailureAt: normalizeString(value.lastFailureAt),
    expectedNextBeatAt: normalizeString(value.expectedNextBeatAt),
    consecutiveFailures: safePositiveInteger(value.consecutiveFailures, 0, 0, 999),
    message: normalizeString(value.message),
    updatedAt: normalizeString(value.updatedAt)
  };
}

function normalizeSchedulerJobsForCompare(items: Array<Record<string, any>>) {
  return JSON.stringify(
    items
      .map((item, index) => {
        const normalized = normalizePlatformSchedulerJobRecord(ensureObject(item), index);
        return {
          id: normalized.id,
          name: normalized.name,
          agentId: normalized.agentId,
          actionId: normalized.actionId,
          scheduleType: normalized.scheduleType,
          dailyTime: normalized.dailyTime,
          scheduleTimezone: normalized.scheduleTimezone,
          mirrorToOpenClaw: normalized.mirrorToOpenClaw,
          enabled: normalized.enabled,
          intervalMinutes: normalized.intervalMinutes,
          graceMinutes: normalized.graceMinutes,
          failureThreshold: normalized.failureThreshold,
          prompt: normalized.prompt,
          deliveryMode: normalized.deliveryMode,
          deliveryChannel: normalized.deliveryChannel,
          deliveryAccountId: normalized.deliveryAccountId,
          deliveryTo: normalized.deliveryTo,
          note: normalized.note
        };
      })
      .sort((left, right) => left.id.localeCompare(right.id))
  );
}

function defaultPlatformSchedulerJobsConfig(records: Array<Record<string, any>> = []) {
  return {
    meta: {
      version: 1,
      source: 'ningtang-openclaw-platform',
      updatedAt: ''
    },
    records: records.map((item, index) => ({
      ...normalizePlatformSchedulerJobRecord(item, index),
      updatedAt: normalizeString(item.updatedAt)
    }))
  };
}

function defaultPlatformSchedulerRunsConfig(records: Array<Record<string, any>> = []) {
  return {
    meta: {
      version: 1,
      source: 'ningtang-openclaw-platform',
      updatedAt: ''
    },
    records: records.map((item, index) => normalizePlatformSchedulerRunRecord(item, index))
  };
}

function defaultPlatformHeartbeatsConfig(records: Array<Record<string, any>> = []) {
  return {
    meta: {
      version: 1,
      source: 'ningtang-openclaw-platform',
      updatedAt: ''
    },
    records: records.map((item, index) => normalizePlatformHeartbeatRecord(item, index))
  };
}

function normalizeCorsAllowedOrigins(value: unknown) {
  const items = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : [];
  return Array.from(
    new Set(
      items
        .map((item) => normalizeString(item))
        .filter(Boolean)
    )
  );
}

function normalizePlatformSecurityRecord(item: Record<string, any> | null = {}) {
  return {
    port: Number(item?.port || 18789),
    accessStrategy: normalizeString(item?.accessStrategy || 'local-first') === 'lan' ? 'lan' : 'local-first',
    toolProfile: safeToolProfile(item?.toolProfile),
    sandboxMode: safeSandboxMode(item?.sandboxMode),
    authMode: normalizeString(item?.authMode || 'token') === 'none' ? 'none' : 'token',
    corsAllowedOrigins: normalizeCorsAllowedOrigins(item?.corsAllowedOrigins)
  };
}

function defaultPlatformSecurityConfig(security: Record<string, any> | null = null) {
  return {
    meta: {
      version: 1,
      source: 'ningtang-openclaw-platform',
      updatedAt: ''
    },
    security: normalizePlatformSecurityRecord(security ?? {})
  };
}

function buildPlatformModelsFromOpenClawConfig(config: Record<string, any>) {
  const providers = ensureObject(config.models?.providers);
  const profiles = ensureObject(config.auth?.profiles);
  const providersWithProfiles = new Set(
    Object.values(profiles)
      .map((item) => normalizeString(ensureObject(item).provider))
      .filter(Boolean)
  );

  return Object.entries(providers).map(([providerKey, providerValue], index) => {
    const provider = ensureObject(providerValue);
    const models = Array.isArray(provider.models)
      ? provider.models.map((item: any) => String(item?.id ?? item?.name ?? '').trim()).filter(Boolean)
      : [];
    const apiKey = normalizeString(provider.apiKey);
    return normalizePlatformModelRecord(
      {
        id: `platform-model-${providerKey}`,
        provider: providerKey,
        name: providerKey,
        pid: providerKey,
        apiType: modelApiTypeFromProviderApi(provider.api),
        endpoint: normalizeString(provider.baseUrl),
        models,
        availableModels: models,
        enabled: true,
        hasKey: Boolean(apiKey) || providersWithProfiles.has(providerKey),
        authStatus: Boolean(apiKey) || providersWithProfiles.has(providerKey) ? 'ready' : 'pending',
        apiKey,
        updatedAt: normalizeTimestamp(new Date())
      },
      index
    );
  });
}

function buildPlatformChannelsFromOpenClawConfig(config: Record<string, any>) {
  const channelsConfig = ensureObject(config.channels);
  const bindings = Array.isArray(config.bindings) ? config.bindings : [];
  const channels = Object.entries(channelsConfig).flatMap(([rawTypeKey, channelValue]) => {
    const typeKey = sanitizeChannelTypeKey(rawTypeKey);
    const channel = ensureObject(channelValue);
    const accounts = ensureObject(channel.accounts);
    const accountEntries = Object.entries(accounts);
    if (!accountEntries.length) {
      return [];
    }
    const defaultAccount = String(channel.defaultAccount ?? accountEntries[0]?.[0] ?? 'default');
    return accountEntries.map(([accountKey, accountValue], index) => {
      const account = ensureObject(accountValue);
      const accountBindings = bindings
        .filter((binding: any) => {
          if (binding?.type === 'acp') {
            return false;
          }
          if (String(binding?.match?.channel ?? '') !== typeKey) {
            return false;
          }
          const bindingAccountId = binding?.match?.accountId;
          if (!bindingAccountId || bindingAccountId === '*') {
            return accountKey === defaultAccount;
          }
          return String(bindingAccountId) === accountKey;
        })
        .map((binding: any, bindingIndex: number) => ({
          id: `openclaw-binding-${typeKey}-${accountKey}-${bindingIndex + 1}`,
          agentId: String(binding?.agentId ?? ''),
          matchType:
            binding?.match?.peer?.kind === 'group' || binding?.match?.peer?.kind === 'channel'
              ? 'group'
              : binding?.match?.peer?.id
                ? 'peer'
                : 'default',
          matchValue: String(binding?.match?.peer?.id ?? ''),
          enabled: binding?.enabled !== false
        }));

      const botId =
        typeKey === 'feishu'
          ? String(account.appId ?? account.botId ?? accountKey)
          : typeKey === 'wechat_work'
            ? String(account.corpId ?? account.botId ?? accountKey)
            : typeKey === 'dingtalk'
              ? String(account.clientId ?? account.appKey ?? account.agentId ?? account.botId ?? accountKey)
              : typeKey === 'qq_bot'
                ? String(account.appId ?? account.botId ?? accountKey)
                : String(account.botId ?? account.id ?? accountKey);
      const secret =
        typeKey === 'feishu'
          ? String(account.appSecret ?? '')
          : typeKey === 'wechat_work'
            ? String(account.secret ?? '')
            : typeKey === 'dingtalk'
              ? String(account.clientSecret ?? '')
              : typeKey === 'qq_bot'
                ? String(account.appSecret ?? '')
                : String(account.token ?? account.accessToken ?? account.secret ?? '');

      return normalizePlatformChannelRecord(
        {
          id: `platform-channel-${typeKey}-${accountKey}`,
          accountKey,
          typeKey,
          type: channelKeyToLabel(typeKey),
          name: String(account.name ?? account.botName ?? botId ?? accountKey),
          botId,
          secret,
          corpId: String(account.corpId ?? ''),
          channelAgentId: String(account.agentId ?? ''),
          status: channel.enabled === false ? 'disabled' : 'enabled',
          isDefault: accountKey === defaultAccount || (!index && !channel.defaultAccount),
          bindings: accountBindings,
          accountState:
            channel.enabled !== false && (botId || secret) ? 'ready' : 'pending',
          updatedAt: normalizeTimestamp(new Date())
        },
        index
      );
    });
  });

  const plugins = Object.entries(ensureObject(config.plugins?.entries)).map(([key, entry]) => ({
    key,
    installed: ensureObject(entry).enabled === true,
    version: ensureObject(entry).enabled === true ? 'OpenClaw 当前配置' : '未安装'
  }));

  return {
    channels: ensurePlatformChannelDefaults(channels),
    plugins: normalizePlatformChannelPlugins(plugins)
  };
}

function buildPlatformAgentsFromOpenClawSummary(items: Array<Record<string, any>>) {
  return items.map((item, index) =>
    normalizePlatformAgentRecord(ensureObject(item), index)
  );
}

async function buildPlatformSecurityFromRuntime() {
  const [openClawPayload, backendPayload] = await Promise.all([
    readOpenClawConfigUnsafe(),
    readBackendApplicationConfigUnsafe()
  ]);
  const port = Number(openClawPayload.config?.gateway?.port ?? 18789);

  return {
    security: normalizePlatformSecurityRecord({
      port: Number.isFinite(port) && port > 0 ? port : 18789,
      accessStrategy:
        openClawPayload.config?.gateway?.bind === '0.0.0.0' || openClawPayload.config?.gateway?.bind === 'all'
          ? 'lan'
          : 'local-first',
      toolProfile: openClawPayload.config?.tools?.profile ?? 'full',
      sandboxMode: openClawPayload.config?.sandbox?.mode ?? 'off',
      authMode: openClawPayload.config?.gateway?.auth?.mode ?? 'token',
      corsAllowedOrigins: backendPayload.corsAllowedOrigins
    }),
    openClawPayload,
    backendPayload,
    updatedAt:
      [openClawPayload.updatedAt, backendPayload.updatedAt].filter(Boolean).sort().reverse()[0] ?? ''
  };
}

function defaultPlatformUsersConfig() {
  return {
    meta: {
      version: 1,
      source: 'ningtang-openclaw-platform',
      updatedAt: ''
    },
    records: defaultPlatformUsersRecords().map((item) => ({
      ...item,
      updatedAt: ''
    }))
  };
}

function normalizePlatformUserRecord(value: Record<string, any>, index = 0) {
  return {
    id: normalizeString(value.id) || `user-${index + 1}`,
    email: normalizeString(value.email),
    name: normalizeString(value.name),
    role: normalizeString(value.role) || '普通用户',
    status: normalizeString(value.status) === 'inactive' ? 'inactive' : 'active',
    createdAt: normalizeString(value.createdAt) || normalizeTimestamp(new Date()),
    updatedAt: normalizeString(value.updatedAt)
  };
}

function normalizePlatformUsersForCompare(items: Array<Record<string, any>>) {
  return JSON.stringify(
    items
      .map((item, index) => {
        const normalized = normalizePlatformUserRecord(item, index);
        return {
          id: normalized.id,
          email: normalized.email,
          name: normalized.name,
          role: normalized.role,
          status: normalized.status,
          createdAt: normalized.createdAt
        };
      })
      .sort((left, right) => left.id.localeCompare(right.id))
  );
}

async function readJsonFile(filePath: string) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as Record<string, any>;
  } catch {
    return null;
  }
}

async function readTextFile(filePath: string) {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch {
    return '';
  }
}

async function readJsonLines(filePath: string) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Record<string, any>);
  } catch {
    return [];
  }
}

async function readPlatformUsersConfig() {
  const fallback = defaultPlatformUsersConfig();

  try {
    const raw = await fs.readFile(openClawPlatformUsersPath, 'utf8');
    const stats = await fs.stat(openClawPlatformUsersPath);
    const parsed = JSON.parse(raw) as Record<string, any>;
    const records = Array.isArray(parsed.records)
      ? parsed.records
      : Array.isArray(parsed.users)
        ? parsed.users
        : [];
    const items = records.map((item, index) =>
      normalizePlatformUserRecord(ensureObject(item), index)
    );

    return {
      ok: true,
      path: openClawPlatformUsersPath,
      raw: `${JSON.stringify(parsed, null, 2)}\n`,
      updatedAt: normalizeTimestamp(stats.mtime),
      config: parsed,
      items
    };
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      return {
        ok: true,
        path: openClawPlatformUsersPath,
        raw: `${JSON.stringify(fallback, null, 2)}\n`,
        updatedAt: '',
        config: fallback,
        items: fallback.records.map((item, index) => normalizePlatformUserRecord(item, index))
      };
    }

    return {
      ok: false,
      path: openClawPlatformUsersPath,
      raw: '',
      updatedAt: '',
      config: fallback,
      items: fallback.records.map((item, index) => normalizePlatformUserRecord(item, index)),
      error: error instanceof Error ? error.message : 'Unable to read platform users config'
    };
  }
}

async function readPlatformSecurityConfig() {
  const fallback = defaultPlatformSecurityConfig();

  try {
    const raw = await fs.readFile(openClawPlatformSecurityPath, 'utf8');
    const stats = await fs.stat(openClawPlatformSecurityPath);
    const parsed = JSON.parse(raw) as Record<string, any>;
    const security = normalizePlatformSecurityRecord(ensureObject(parsed.security));

    return {
      ok: true,
      path: openClawPlatformSecurityPath,
      raw: `${JSON.stringify({ ...parsed, security }, null, 2)}\n`,
      updatedAt: normalizeTimestamp(stats.mtime),
      config: parsed,
      security
    };
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      try {
        const runtime = await buildPlatformSecurityFromRuntime();
        const config = defaultPlatformSecurityConfig(runtime.security);
        return {
          ok: true,
          path: openClawPlatformSecurityPath,
          raw: `${JSON.stringify(config, null, 2)}\n`,
          updatedAt: runtime.updatedAt,
          config,
          security: runtime.security
        };
      } catch {
        return {
          ok: true,
          path: openClawPlatformSecurityPath,
          raw: `${JSON.stringify(fallback, null, 2)}\n`,
          updatedAt: '',
          config: fallback,
          security: fallback.security
        };
      }
    }

    return {
      ok: false,
      path: openClawPlatformSecurityPath,
      raw: '',
      updatedAt: '',
      config: fallback,
      security: fallback.security,
      error: error instanceof Error ? error.message : 'Unable to read platform security config'
    };
  }
}

async function readPlatformModelsConfig() {
  const fallback = defaultPlatformModelsConfig();

  try {
    const raw = await fs.readFile(openClawPlatformModelsPath, 'utf8');
    const stats = await fs.stat(openClawPlatformModelsPath);
    const parsed = JSON.parse(raw) as Record<string, any>;
    const records = Array.isArray(parsed.records) ? parsed.records : [];
    const items = records.map((item, index) => normalizePlatformModelRecord(ensureObject(item), index));

    return {
      ok: true,
      path: openClawPlatformModelsPath,
      raw: `${JSON.stringify({ ...parsed, records: items.map(({ apiKey: _apiKey, ...item }) => item) }, null, 2)}\n`,
      updatedAt: normalizeTimestamp(stats.mtime),
      config: parsed,
      items: items.map(({ apiKey: _apiKey, ...item }) => item)
    };
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      try {
        const openClawPayload = await readOpenClawConfigUnsafe();
        const records = buildPlatformModelsFromOpenClawConfig(openClawPayload.config);
        const fallbackFromOpenClaw = defaultPlatformModelsConfig(records);
        return {
          ok: true,
          path: openClawPlatformModelsPath,
          raw: `${JSON.stringify(
            { ...fallbackFromOpenClaw, records: records.map(({ apiKey: _apiKey, ...item }) => item) },
            null,
            2
          )}\n`,
          updatedAt: openClawPayload.updatedAt,
          config: fallbackFromOpenClaw,
          items: records.map(({ apiKey: _apiKey, ...item }) => item)
        };
      } catch {
        return {
          ok: true,
          path: openClawPlatformModelsPath,
          raw: `${JSON.stringify(fallback, null, 2)}\n`,
          updatedAt: '',
          config: fallback,
          items: []
        };
      }
    }

    return {
      ok: false,
      path: openClawPlatformModelsPath,
      raw: '',
      updatedAt: '',
      config: fallback,
      items: [],
      error: error instanceof Error ? error.message : 'Unable to read platform models config'
    };
  }
}

async function readPlatformChannelsConfig() {
  const fallback = defaultPlatformChannelsConfig();

  try {
    const raw = await fs.readFile(openClawPlatformChannelsPath, 'utf8');
    const stats = await fs.stat(openClawPlatformChannelsPath);
    const parsed = JSON.parse(raw) as Record<string, any>;
    const channels = ensurePlatformChannelDefaults(
      Array.isArray(parsed.channels)
        ? parsed.channels
        : Array.isArray(parsed.records)
          ? parsed.records
          : []
    );
    const plugins = normalizePlatformChannelPlugins(
      Array.isArray(parsed.plugins) ? parsed.plugins : []
    );

    return {
      ok: true,
      path: openClawPlatformChannelsPath,
      raw: `${JSON.stringify({ ...parsed, channels, plugins }, null, 2)}\n`,
      updatedAt: normalizeTimestamp(stats.mtime),
      config: parsed,
      items: channels,
      plugins
    };
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      try {
        const openClawPayload = await readOpenClawConfigUnsafe();
        const fallbackFromOpenClaw = buildPlatformChannelsFromOpenClawConfig(openClawPayload.config);
        const config = defaultPlatformChannelsConfig(
          fallbackFromOpenClaw.channels,
          fallbackFromOpenClaw.plugins
        );
        return {
          ok: true,
          path: openClawPlatformChannelsPath,
          raw: `${JSON.stringify(config, null, 2)}\n`,
          updatedAt: openClawPayload.updatedAt,
          config,
          items: fallbackFromOpenClaw.channels,
          plugins: fallbackFromOpenClaw.plugins
        };
      } catch {
        return {
          ok: true,
          path: openClawPlatformChannelsPath,
          raw: `${JSON.stringify(fallback, null, 2)}\n`,
          updatedAt: '',
          config: fallback,
          items: [],
          plugins: []
        };
      }
    }

    return {
      ok: false,
      path: openClawPlatformChannelsPath,
      raw: '',
      updatedAt: '',
      config: fallback,
      items: [],
      plugins: [],
      error: error instanceof Error ? error.message : 'Unable to read platform channels config'
    };
  }
}

async function readPlatformAgentsConfig() {
  const fallback = defaultPlatformAgentsConfig();

  try {
    const raw = await fs.readFile(openClawPlatformAgentsPath, 'utf8');
    const stats = await fs.stat(openClawPlatformAgentsPath);
    const parsed = JSON.parse(raw) as Record<string, any>;
    const records = Array.isArray(parsed.records) ? parsed.records : [];
    const items = records.map((item, index) =>
      normalizePlatformAgentRecord(ensureObject(item), index)
    );

    return {
      ok: true,
      path: openClawPlatformAgentsPath,
      raw: `${JSON.stringify({ ...parsed, records: items }, null, 2)}\n`,
      updatedAt: normalizeTimestamp(stats.mtime),
      config: parsed,
      items
    };
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      try {
        const payload = await buildOpenClawAgentsSummary(await readOpenClawConfig());
        const records = buildPlatformAgentsFromOpenClawSummary(payload.items as Array<Record<string, any>>);
        const config = defaultPlatformAgentsConfig(records);
        return {
          ok: true,
          path: openClawPlatformAgentsPath,
          raw: `${JSON.stringify(config, null, 2)}\n`,
          updatedAt: payload.updatedAt,
          config,
          items: records
        };
      } catch {
        return {
          ok: true,
          path: openClawPlatformAgentsPath,
          raw: `${JSON.stringify(fallback, null, 2)}\n`,
          updatedAt: '',
          config: fallback,
          items: []
        };
      }
    }

    return {
      ok: false,
      path: openClawPlatformAgentsPath,
      raw: '',
      updatedAt: '',
      config: fallback,
      items: [],
      error: error instanceof Error ? error.message : 'Unable to read platform agents config'
    };
  }
}

async function readPlatformSchedulerJobsConfig() {
  const fallback = defaultPlatformSchedulerJobsConfig();

  try {
    const raw = await fs.readFile(openClawPlatformSchedulerJobsPath, 'utf8');
    const stats = await fs.stat(openClawPlatformSchedulerJobsPath);
    const parsed = JSON.parse(raw) as Record<string, any>;
    const records = Array.isArray(parsed.records) ? parsed.records : [];
    const items = records.map((item, index) =>
      normalizePlatformSchedulerJobRecord(ensureObject(item), index)
    );

    return {
      ok: true,
      path: openClawPlatformSchedulerJobsPath,
      raw: `${JSON.stringify({ ...parsed, records: items }, null, 2)}\n`,
      updatedAt: normalizeTimestamp(stats.mtime),
      config: parsed,
      items
    };
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      return {
        ok: true,
        path: openClawPlatformSchedulerJobsPath,
        raw: `${JSON.stringify(fallback, null, 2)}\n`,
        updatedAt: '',
        config: fallback,
        items: []
      };
    }

    return {
      ok: false,
      path: openClawPlatformSchedulerJobsPath,
      raw: '',
      updatedAt: '',
      config: fallback,
      items: [],
      error: error instanceof Error ? error.message : 'Unable to read platform scheduler jobs config'
    };
  }
}

async function readPlatformSchedulerRunsConfig() {
  const fallback = defaultPlatformSchedulerRunsConfig();

  try {
    const raw = await fs.readFile(openClawPlatformSchedulerRunsPath, 'utf8');
    const stats = await fs.stat(openClawPlatformSchedulerRunsPath);
    const parsed = JSON.parse(raw) as Record<string, any>;
    const records = Array.isArray(parsed.records) ? parsed.records : [];
    const items = records
      .map((item, index) => normalizePlatformSchedulerRunRecord(ensureObject(item), index))
      .sort((left, right) => parseTimeMs(right.startedAt) - parseTimeMs(left.startedAt));

    return {
      ok: true,
      path: openClawPlatformSchedulerRunsPath,
      raw: `${JSON.stringify({ ...parsed, records: items }, null, 2)}\n`,
      updatedAt: normalizeTimestamp(stats.mtime),
      config: parsed,
      items
    };
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      return {
        ok: true,
        path: openClawPlatformSchedulerRunsPath,
        raw: `${JSON.stringify(fallback, null, 2)}\n`,
        updatedAt: '',
        config: fallback,
        items: []
      };
    }

    return {
      ok: false,
      path: openClawPlatformSchedulerRunsPath,
      raw: '',
      updatedAt: '',
      config: fallback,
      items: [],
      error: error instanceof Error ? error.message : 'Unable to read platform scheduler runs config'
    };
  }
}

async function readPlatformHeartbeatsConfig() {
  const fallback = defaultPlatformHeartbeatsConfig();

  try {
    const raw = await fs.readFile(openClawPlatformHeartbeatsPath, 'utf8');
    const stats = await fs.stat(openClawPlatformHeartbeatsPath);
    const parsed = JSON.parse(raw) as Record<string, any>;
    const records = Array.isArray(parsed.records) ? parsed.records : [];
    const items = records.map((item, index) =>
      normalizePlatformHeartbeatRecord(ensureObject(item), index)
    );

    return {
      ok: true,
      path: openClawPlatformHeartbeatsPath,
      raw: `${JSON.stringify({ ...parsed, records: items }, null, 2)}\n`,
      updatedAt: normalizeTimestamp(stats.mtime),
      config: parsed,
      items
    };
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      return {
        ok: true,
        path: openClawPlatformHeartbeatsPath,
        raw: `${JSON.stringify(fallback, null, 2)}\n`,
        updatedAt: '',
        config: fallback,
        items: []
      };
    }

    return {
      ok: false,
      path: openClawPlatformHeartbeatsPath,
      raw: '',
      updatedAt: '',
      config: fallback,
      items: [],
      error: error instanceof Error ? error.message : 'Unable to read platform heartbeat config'
    };
  }
}

function deriveHeartbeatRecords(
  jobs: PlatformSchedulerJobRecord[],
  records: PlatformHeartbeatRecord[]
) {
  const nowMs = Date.now();
  const recordByJobId = new Map(
    records.map((item) => [item.sourceJobId, item] as const)
  );

  return jobs
    .filter((job) => job.actionId === 'heartbeat')
    .map((job) => {
      const current =
        recordByJobId.get(job.id) ??
        normalizePlatformHeartbeatRecord({
          id: `heartbeat-${job.id}`,
          agentId: job.agentId,
          sourceJobId: job.id,
          sourceJobName: job.name,
          status: 'unknown',
          message: '尚未收到心跳回报'
        });

      if (!job.enabled) {
        return {
          ...current,
          status: 'paused' as const,
          sourceJobName: job.name,
          message: '心跳任务已暂停',
          updatedAt: current.updatedAt || new Date().toISOString()
        };
      }

      const expectedMs = parseTimeMs(current.expectedNextBeatAt);
      const graceMs = job.graceMinutes * 60 * 1000;
      if (!current.lastBeatAt || !expectedMs) {
        return {
          ...current,
          sourceJobName: job.name,
          status: 'unknown' as const,
          message: '等待首次心跳',
          updatedAt: current.updatedAt || new Date().toISOString()
        };
      }

      if (nowMs <= expectedMs + graceMs) {
        return {
          ...current,
          sourceJobName: job.name,
          status: 'healthy' as const,
          message: current.message || '心跳正常',
          updatedAt: current.updatedAt || new Date().toISOString()
        };
      }

      const intervalMs = schedulerCadenceMs(job);
      const missedCount = Math.max(1, Math.floor((nowMs - expectedMs - graceMs) / intervalMs) + 1);
      const status: HeartbeatStatus =
        missedCount >= job.failureThreshold || current.consecutiveFailures >= job.failureThreshold
          ? 'offline'
          : 'warning';

      return {
        ...current,
        sourceJobName: job.name,
        status,
        message:
          status === 'offline'
            ? `已连续错过 ${missedCount} 次心跳`
            : `心跳已超时，已错过 ${missedCount} 次`,
        updatedAt: new Date().toISOString()
      };
    })
    .sort((left, right) => parseTimeMs(right.updatedAt) - parseTimeMs(left.updatedAt));
}

function buildPlatformSchedulerSummary(
  jobs: PlatformSchedulerJobRecord[],
  runs: PlatformSchedulerRunRecord[],
  heartbeats: PlatformHeartbeatRecord[]
) {
  return {
    totalJobs: jobs.length,
    enabledJobs: jobs.filter((item) => item.enabled).length,
    mirroredJobs: jobs.filter((item) => item.mirrorToOpenClaw).length,
    heartbeatHealthy: heartbeats.filter((item) => item.status === 'healthy').length,
    heartbeatWarning: heartbeats.filter((item) => item.status === 'warning').length,
    heartbeatOffline: heartbeats.filter((item) => item.status === 'offline').length,
    recentRuns: runs.length
  };
}

function formatOpenClawCronScheduleLabel(schedule: Record<string, any>) {
  const kind = normalizeString(schedule.kind);
  if (kind === 'every') {
    const everyMs = Number(schedule.everyMs ?? 0);
    return everyMs > 0 ? `每 ${Math.max(1, Math.round(everyMs / 60000))} 分钟` : '每隔执行';
  }
  if (kind === 'cron') {
    const expr = normalizeString(schedule.expr);
    const tz = normalizeString(schedule.tz);
    return tz ? `${expr} @ ${tz}` : expr || 'cron';
  }
  if (kind === 'at') {
    return `单次 ${normalizeString(schedule.at)}`;
  }
  return '未知';
}

function mapOpenClawCronJobToMirrorRecord(value: Record<string, any>): OpenClawCronMirrorRecord {
  const description = normalizeString(value.description);
  const metadata = parsePlatformSchedulerMetadata(description);
  const state = ensureObject(value.state);
  const payload = ensureObject(value.payload);
  const delivery = ensureObject(value.delivery);
  const message =
    normalizeString(payload.message) ||
    normalizeString(payload.text) ||
    normalizeString(state.lastError) ||
    '';
  const rawStatus = normalizeString(state.lastStatus || state.lastRunStatus);
  const lastStatus: OpenClawCronMirrorRecord['lastStatus'] =
    rawStatus === 'ok'
      ? 'success'
      : rawStatus === 'error'
        ? 'failed'
        : rawStatus === 'skipped'
          ? 'skipped'
          : state.runningAtMs
            ? 'running'
            : 'idle';

  return {
    id: normalizeString(value.id),
    name: normalizeString(value.name) || normalizeString(value.id),
    agentId: normalizeString(value.agentId),
    enabled: value.enabled !== false,
    scheduleLabel: formatOpenClawCronScheduleLabel(ensureObject(value.schedule)),
    nextRunAt: state.nextRunAtMs ? new Date(Number(state.nextRunAtMs)).toISOString() : '',
    lastRunAt: state.lastRunAtMs ? new Date(Number(state.lastRunAtMs)).toISOString() : '',
    lastStatus,
    message,
    deliveryMode: normalizeSchedulerDeliveryMode(delivery.mode),
    deliveryChannel: normalizeString(delivery.channel),
    deliveryAccountId: normalizeString(delivery.accountId),
    deliveryTo: normalizeString(delivery.to),
    platformJobId: metadata?.platformJobId || '',
    platformManaged: Boolean(metadata?.platformJobId),
    description
  };
}

async function readOpenClawCronMirror() {
  const listResult = await execCommand('openclaw cron list --all --json');
  if (!listResult.ok) {
    const fallbackPayload = await readOpenClawCronStoreFallback();
    if (fallbackPayload) {
      return {
        ok: false,
        source: 'store-fallback' as OpenClawCronMirrorSource,
        updatedAt: fallbackPayload.updatedAt,
        items: fallbackPayload.items,
        rawItems: fallbackPayload.rawItems,
        raw: fallbackPayload.raw,
        statusLabel: 'RPC 异常 / 文件兜底',
        enabled: false,
        issues: [
          listResult.output || '无法读取 OpenClaw cron 列表',
          `已切换为本地 cron 存储兜底：${withTilde(openClawCronStorePath)}`
        ].filter(Boolean),
        error: listResult.output || 'OPENCLAW_CRON_LIST_FAILED'
      };
    }
    return {
      ok: false,
      source: 'unavailable' as OpenClawCronMirrorSource,
      updatedAt: '',
      items: [] as OpenClawCronMirrorRecord[],
      rawItems: [] as Array<Record<string, any>>,
      raw: listResult.output,
      statusLabel: '未连接',
      enabled: false,
      issues: [listResult.output || '无法读取 OpenClaw cron 列表'],
      error: listResult.output || 'OPENCLAW_CRON_LIST_FAILED'
    };
  }

  const parsed = parseJsonFromOutput(listResult.output);
  const jobItems = Array.isArray(parsed)
    ? parsed
    : Array.isArray((parsed as Record<string, any> | null)?.items)
      ? ((parsed as Record<string, any>).items as Array<Record<string, any>>)
      : Array.isArray((parsed as Record<string, any> | null)?.jobs)
        ? ((parsed as Record<string, any>).jobs as Array<Record<string, any>>)
        : [];

  const statusResult = await execCommand('openclaw cron status --json');
  const statusParsed = statusResult.ok ? parseJsonFromOutput(statusResult.output) : null;
  const statusRecord = ensureObject(statusParsed as Record<string, any> | null);
  const enabled = statusRecord.enabled !== false;
  const issues = [
    !statusResult.ok ? statusResult.output : '',
    !enabled ? 'OpenClaw cron 调度器当前处于禁用状态' : ''
  ].filter(Boolean);

  return {
    ok: true,
    source: 'gateway' as OpenClawCronMirrorSource,
    updatedAt: normalizeTimestamp(new Date()),
    items: jobItems.map((item) => mapOpenClawCronJobToMirrorRecord(ensureObject(item))),
    rawItems: jobItems.map((item) => ensureObject(item)),
    raw: listResult.output,
    statusLabel: enabled ? '已连接' : '已禁用',
    enabled,
    issues,
    error: ''
  };
}

async function readOpenClawCronStoreFallback() {
  const [rawConfig, rawText] = await Promise.all([
    readJsonFile(openClawCronStorePath),
    readTextFile(openClawCronStorePath)
  ]);
  const items = Array.isArray(rawConfig?.jobs)
    ? rawConfig.jobs.map((item) => ensureObject(item))
    : [];
  if (!rawText.trim() && !items.length) {
    return null;
  }

  let updatedAt = normalizeTimestamp(new Date());
  try {
    const stats = await fs.stat(openClawCronStorePath);
    updatedAt = normalizeTimestamp(stats.mtime);
  } catch {
    // ignore stat failure and keep current timestamp fallback
  }

  return {
    updatedAt,
    items: items.map((item) => mapOpenClawCronJobToMirrorRecord(item)),
    rawItems: items,
    raw: rawText || `${JSON.stringify({ version: 1, jobs: items }, null, 2)}\n`
  };
}

function normalizePlatformSchedulerMirrorForCompare(items: PlatformSchedulerJobRecord[]) {
  return JSON.stringify(
    items
      .filter((item) => item.mirrorToOpenClaw && (item.actionId === 'heartbeat' || item.actionId === 'agent_prompt'))
      .map((item) => ({
        platformJobId: item.id,
        name: item.name,
        agentId: item.agentId,
        actionId: item.actionId,
        enabled: item.enabled,
        scheduleType: item.scheduleType,
        dailyTime: item.dailyTime,
        intervalMinutes: item.intervalMinutes,
        prompt: item.prompt,
        deliveryMode: item.deliveryMode,
        deliveryChannel: item.deliveryChannel,
        deliveryAccountId: item.deliveryAccountId,
        deliveryTo: item.deliveryTo,
        note: item.note
      }))
      .sort((left, right) => left.platformJobId.localeCompare(right.platformJobId))
  );
}

function normalizeOpenClawManagedCronForCompare(items: Array<Record<string, any>>) {
  return JSON.stringify(
    items
      .map((item) => {
        const metadata = parsePlatformSchedulerMetadata(normalizeString(item.description));
        const schedule = ensureObject(item.schedule);
        const delivery = ensureObject(item.delivery);
        return {
          platformJobId: metadata?.platformJobId || '',
          name: normalizeString(item.name),
          agentId: normalizeString(item.agentId),
          actionId: metadata?.actionId || 'heartbeat',
          enabled: item.enabled !== false,
          scheduleType:
            normalizeString(schedule.kind) === 'cron' && parseDailyCronExpression(normalizeString(schedule.expr))
              ? 'daily'
              : 'interval',
          dailyTime: parseDailyCronExpression(normalizeString(schedule.expr)),
          intervalMinutes:
            normalizeString(schedule.kind) === 'every'
              ? Math.max(1, Math.round(Number(schedule.everyMs ?? 0) / 60000))
              : 0,
          prompt: normalizeString(item.payload?.message),
          deliveryMode: normalizeSchedulerDeliveryMode(delivery.mode),
          deliveryChannel: normalizeString(delivery.channel),
          deliveryAccountId: normalizeString(delivery.accountId),
          deliveryTo: normalizeString(delivery.to),
          note: normalizeString(item.description)
            .split('\n')
            .slice(2)
            .join('\n')
            .trim()
        };
      })
      .filter((item) => item.platformJobId)
      .sort((left, right) => left.platformJobId.localeCompare(right.platformJobId))
  );
}

function buildManagedPlatformJobFromOpenClawCron(value: Record<string, any>) {
  const metadata = parsePlatformSchedulerMetadata(normalizeString(value.description));
  if (!metadata?.platformJobId) {
    return null;
  }
  const schedule = ensureObject(value.schedule);
  const scheduleKind = normalizeString(schedule.kind);
  const dailyTime = parseDailyCronExpression(normalizeString(schedule.expr));
  if (scheduleKind !== 'every' && !(scheduleKind === 'cron' && dailyTime)) {
    return null;
  }
  const everyMs = Number(schedule.everyMs ?? 0);
  const payload = ensureObject(value.payload);
  const delivery = ensureObject(value.delivery);
  return normalizePlatformSchedulerJobRecord({
    id: metadata.platformJobId,
    name: normalizeString(value.name),
    agentId: normalizeString(value.agentId) || 'main',
    actionId: metadata.actionId,
    scheduleType: scheduleKind === 'cron' ? 'daily' : 'interval',
    dailyTime,
    scheduleTimezone: normalizeString(schedule.tz) || 'Asia/Shanghai',
    mirrorToOpenClaw: true,
    openClawCronId: normalizeString(value.id),
    enabled: value.enabled !== false,
    intervalMinutes: Math.max(1, Math.round(everyMs / 60000)),
    prompt: normalizeString(payload.message),
    deliveryMode: metadata.actionId === 'agent_prompt' ? normalizeSchedulerDeliveryMode(delivery.mode) : 'none',
    deliveryChannel: metadata.actionId === 'agent_prompt' ? normalizeString(delivery.channel) : '',
    deliveryAccountId: metadata.actionId === 'agent_prompt' ? normalizeString(delivery.accountId) : '',
    deliveryTo: metadata.actionId === 'agent_prompt' ? normalizeString(delivery.to) : '',
    note: normalizeString(value.description).split('\n').slice(2).join('\n').trim(),
    lastRunAt: Number(value.state?.lastRunAtMs ?? 0)
      ? new Date(Number(value.state.lastRunAtMs)).toISOString()
      : '',
    nextRunAt: Number(value.state?.nextRunAtMs ?? 0)
      ? new Date(Number(value.state.nextRunAtMs)).toISOString()
      : '',
    lastStatus:
      normalizeString(value.state?.lastStatus) === 'ok'
        ? 'success'
        : normalizeString(value.state?.lastStatus) === 'error'
          ? 'failed'
          : value.state?.runningAtMs
            ? 'running'
            : 'idle'
  });
}

function buildOpenClawCronAddCommand(job: PlatformSchedulerJobRecord) {
  const scheduleParts =
    job.scheduleType === 'daily'
      ? [
          `--cron ${shellEscapeArg(buildOpenClawCronExpression(job.dailyTime))}`,
          `--tz ${shellEscapeArg(job.scheduleTimezone || 'Asia/Shanghai')}`,
          '--exact'
        ]
      : [`--every ${shellEscapeArg(`${job.intervalMinutes}m`)}`];
  const payloadParts =
    job.actionId === 'agent_prompt'
      ? [`--message ${shellEscapeArg(job.prompt || '请执行计划任务')}`]
      : [`--system-event ${shellEscapeArg(`NINGTANG_PLATFORM_HEARTBEAT:${job.id}`)}`];
  const sessionParts = job.actionId === 'agent_prompt' ? ['--session isolated'] : ['--session main'];
  const parts = [
    'openclaw cron add --json',
    `--name ${shellEscapeArg(job.name)}`,
    `--agent ${shellEscapeArg(job.agentId)}`,
    ...scheduleParts,
    ...payloadParts,
    `--description ${shellEscapeArg(schedulerManagedDescription(job))}`,
    ...sessionParts,
    ...buildCronDeliveryArgs(job),
    '--wake now',
    job.enabled ? '' : '--disabled'
  ].filter(Boolean);
  return parts.join(' ');
}

function buildOpenClawCronEditCommand(job: PlatformSchedulerJobRecord, cronId: string) {
  const scheduleParts =
    job.scheduleType === 'daily'
      ? [
          `--cron ${shellEscapeArg(buildOpenClawCronExpression(job.dailyTime))}`,
          `--tz ${shellEscapeArg(job.scheduleTimezone || 'Asia/Shanghai')}`,
          '--exact'
        ]
      : [`--every ${shellEscapeArg(`${job.intervalMinutes}m`)}`];
  const payloadParts =
    job.actionId === 'agent_prompt'
      ? [`--message ${shellEscapeArg(job.prompt || '请执行计划任务')}`]
      : [`--system-event ${shellEscapeArg(`NINGTANG_PLATFORM_HEARTBEAT:${job.id}`)}`];
  const sessionParts = job.actionId === 'agent_prompt' ? ['--session isolated'] : ['--session main'];
  const parts = [
    `openclaw cron edit ${shellEscapeArg(cronId)}`,
    `--name ${shellEscapeArg(job.name)}`,
    `--agent ${shellEscapeArg(job.agentId)}`,
    ...scheduleParts,
    ...payloadParts,
    `--description ${shellEscapeArg(schedulerManagedDescription(job))}`,
    ...sessionParts,
    ...buildCronDeliveryArgs(job),
    '--wake now',
    job.enabled ? '--enable' : '--disable'
  ].filter(Boolean);
  return parts.join(' ');
}

function buildManagedOpenClawCronStoreJob(
  job: PlatformSchedulerJobRecord,
  existing?: Record<string, any>
): Record<string, any> {
  const schedule =
    job.scheduleType === 'daily'
      ? {
          kind: 'cron',
          expr: buildOpenClawCronExpression(job.dailyTime),
          tz: job.scheduleTimezone || 'Asia/Shanghai',
          staggerMs: 0
        }
      : {
          kind: 'every',
          everyMs: Math.max(1, job.intervalMinutes) * 60 * 1000
        };
  const payload =
    job.actionId === 'agent_prompt'
      ? {
          kind: 'agentTurn',
          message: job.prompt || '请执行计划任务'
        }
      : {
          kind: 'systemEvent',
          text: `NINGTANG_PLATFORM_HEARTBEAT:${job.id}`
        };
  const nextId =
    normalizeString(existing?.id) || normalizeString(job.openClawCronId) || `ningtang-platform-${job.id}`;

  return {
    ...existing,
    id: nextId,
    name: job.name,
    description: schedulerManagedDescription(job),
    agentId: job.agentId,
    enabled: job.enabled,
    wakeMode: 'now',
    sessionTarget: job.actionId === 'agent_prompt' ? 'isolated' : 'main',
    schedule,
    payload,
    delivery:
      job.actionId === 'agent_prompt'
        ? job.deliveryMode === 'announce'
          ? {
              mode: 'announce',
              channel: job.deliveryChannel || 'last',
              ...(job.deliveryAccountId ? { accountId: job.deliveryAccountId } : {}),
              ...(job.deliveryTo ? { to: job.deliveryTo } : {})
            }
          : {
              mode: 'none'
            }
        : undefined,
    updatedAtMs: Date.now()
  };
}

async function writeOpenClawCronStoreJobs(items: Array<Record<string, any>>) {
  await fs.mkdir(openClawCronPath, { recursive: true });
  await fs.writeFile(
    openClawCronStorePath,
    `${JSON.stringify({ version: 1, jobs: items }, null, 2)}\n`,
    'utf8'
  );
}

function assertSuccessfulSchedulerMirrorCommand(result: LocalExecResult, fallbackMessage: string) {
  if (result.ok) {
    return;
  }
  throw new Error(result.output || result.stderr || fallbackMessage);
}

async function buildPlatformSchedulerSnapshot() {
  const [jobsPayload, runsPayload, heartbeatsPayload] = await Promise.all([
    readPlatformSchedulerJobsConfig(),
    readPlatformSchedulerRunsConfig(),
    readPlatformHeartbeatsConfig()
  ]);
  const heartbeats = deriveHeartbeatRecords(jobsPayload.items, heartbeatsPayload.items);
  const openClawMirror = await readOpenClawCronMirror();
  const updatedAt =
    [jobsPayload.updatedAt, runsPayload.updatedAt, heartbeatsPayload.updatedAt].filter(Boolean).sort().reverse()[0] ??
    '';

  return {
    ok: jobsPayload.ok && runsPayload.ok && heartbeatsPayload.ok,
    path: [jobsPayload.path, runsPayload.path, heartbeatsPayload.path].join(' | '),
    updatedAt,
    config: jobsPayload.config,
    jobs: jobsPayload.items,
    runs: runsPayload.items,
    heartbeats,
    openClawMirror: openClawMirror.items,
    openClawStatusLabel: openClawMirror.statusLabel,
    summary: buildPlatformSchedulerSummary(jobsPayload.items, runsPayload.items, heartbeats)
  };
}

async function buildPlatformSchedulerDiagnosticsSummary() {
  const gatewayStatus = await execCommand('openclaw gateway status');
  const gatewayHealth = await execCommand('openclaw health');
  const cronStatus = await execCommand('openclaw cron status --json');
  const gatewayRunning =
    gatewayStatus.ok &&
    /(Runtime:\s*running|state active|Listening:|running \(pid)/i.test(gatewayStatus.output);
  const cronReachable = cronStatus.ok;
  const recommendation = cronReachable
    ? 'Gateway 与 cron RPC 都已就绪，可以继续执行导入或校验。'
    : gatewayRunning
      ? 'Gateway 进程已启动，但 cron RPC 仍未连通，建议先重启 Gateway 后重新检测。'
      : 'Gateway 当前未完全就绪，建议先启动或重启 Gateway。';

  return {
    ok: true,
    updatedAt: normalizeTimestamp(new Date()),
    gatewayStatus: {
      ok: gatewayStatus.ok,
      command: 'openclaw gateway status',
      output: gatewayStatus.output || '无输出'
    },
    gatewayHealth: {
      ok: gatewayHealth.ok,
      command: 'openclaw health',
      output: gatewayHealth.output || '无输出'
    },
    cronStatus: {
      ok: cronStatus.ok,
      command: 'openclaw cron status --json',
      output: cronStatus.output || '无输出'
    },
    summary: {
      gatewayRunning,
      cronReachable,
      recommendation
    }
  };
}

async function writePlatformModelsConfigUnsafe(config: Record<string, any>) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const raw = `${JSON.stringify(config, null, 2)}\n`;
  await fs.writeFile(openClawPlatformModelsPath, raw, 'utf8');
  return raw;
}

async function writePlatformSecurityConfigUnsafe(config: Record<string, any>) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const raw = `${JSON.stringify(config, null, 2)}\n`;
  await fs.writeFile(openClawPlatformSecurityPath, raw, 'utf8');
  return raw;
}

async function writePlatformChannelsConfigUnsafe(config: Record<string, any>) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const raw = `${JSON.stringify(config, null, 2)}\n`;
  await fs.writeFile(openClawPlatformChannelsPath, raw, 'utf8');
  return raw;
}

async function writePlatformAgentsConfigUnsafe(config: Record<string, any>) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const raw = `${JSON.stringify(config, null, 2)}\n`;
  await fs.writeFile(openClawPlatformAgentsPath, raw, 'utf8');
  return raw;
}

async function writePlatformUsersConfigUnsafe(config: Record<string, any>) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const raw = `${JSON.stringify(config, null, 2)}\n`;
  await fs.writeFile(openClawPlatformUsersPath, raw, 'utf8');
  return raw;
}

async function writePlatformSchedulerJobsConfigUnsafe(config: Record<string, any>) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const raw = `${JSON.stringify(config, null, 2)}\n`;
  await fs.writeFile(openClawPlatformSchedulerJobsPath, raw, 'utf8');
  return raw;
}

async function writePlatformSchedulerRunsConfigUnsafe(config: Record<string, any>) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const raw = `${JSON.stringify(config, null, 2)}\n`;
  await fs.writeFile(openClawPlatformSchedulerRunsPath, raw, 'utf8');
  return raw;
}

async function writePlatformHeartbeatsConfigUnsafe(config: Record<string, any>) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const raw = `${JSON.stringify(config, null, 2)}\n`;
  await fs.writeFile(openClawPlatformHeartbeatsPath, raw, 'utf8');
  return raw;
}

function applyPlatformModelsConfigSave(
  config: Record<string, any> | null,
  service: Record<string, any>,
  keepStoredKey = false
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformModelsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();

  const currentRecords = Array.isArray(nextConfig.records) ? nextConfig.records : [];
  const records = currentRecords.map((item, index) => normalizePlatformModelRecord(ensureObject(item), index));
  const incoming = normalizePlatformModelRecord(ensureObject(service));
  const existingIndex = records.findIndex((item) => item.id === incoming.id);
  const existing = existingIndex >= 0 ? records[existingIndex] : null;

  const nextRecord = {
    ...incoming,
    availableModels: incoming.availableModels.length ? incoming.availableModels : incoming.models,
    apiKey: incoming.apiKey || (keepStoredKey ? existing?.apiKey || '' : ''),
    hasKey: Boolean(incoming.apiKey || (keepStoredKey ? existing?.apiKey || '' : '')),
    authStatus: incoming.enabled
      ? Boolean(incoming.apiKey || (keepStoredKey ? existing?.apiKey || '' : ''))
        ? 'ready'
        : 'pending'
      : 'pending',
    updatedAt: nextConfig.meta.updatedAt
  };

  if (existingIndex >= 0) {
    records.splice(existingIndex, 1, nextRecord);
  } else {
    records.unshift(nextRecord);
  }

  nextConfig.records = records;
  return nextConfig;
}

function applyPlatformModelsConfigDelete(config: Record<string, any> | null, id: string) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformModelsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();
  const currentRecords = Array.isArray(nextConfig.records) ? nextConfig.records : [];
  nextConfig.records = currentRecords
    .map((item, index) => normalizePlatformModelRecord(ensureObject(item), index))
    .filter((item) => item.id !== id);
  return nextConfig;
}

function applyPlatformModelsConfigSync(
  config: Record<string, any> | null,
  services: Array<Record<string, any>>
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformModelsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();
  nextConfig.records = services.map((item, index) => ({
    ...normalizePlatformModelRecord(ensureObject(item), index),
    updatedAt: nextConfig.meta.updatedAt
  }));
  return nextConfig;
}

function applyPlatformChannelsConfigSave(
  config: Record<string, any> | null,
  channel: Record<string, any>,
  plugins: Array<Record<string, any>> = []
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformChannelsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();

  const currentChannels = ensurePlatformChannelDefaults(
    Array.isArray(nextConfig.channels) ? nextConfig.channels : []
  );
  const incoming = normalizePlatformChannelRecord(ensureObject(channel));
  const existingIndex = currentChannels.findIndex((item) => item.id === incoming.id);
  if (existingIndex >= 0) {
    currentChannels.splice(existingIndex, 1, {
      ...incoming,
      updatedAt: nextConfig.meta.updatedAt
    });
  } else {
    currentChannels.unshift({
      ...incoming,
      updatedAt: nextConfig.meta.updatedAt
    });
  }

  nextConfig.channels = ensurePlatformChannelDefaults(
    currentChannels.map((item) => ({
      ...item,
      isDefault:
        item.typeKey === incoming.typeKey && incoming.isDefault
          ? item.id === incoming.id
          : item.isDefault
    }))
  );
  nextConfig.plugins = normalizePlatformChannelPlugins(
    plugins.length
      ? plugins
      : Array.isArray(nextConfig.plugins)
        ? nextConfig.plugins
        : []
  );
  return nextConfig;
}

function applyPlatformChannelsConfigDelete(
  config: Record<string, any> | null,
  id: string,
  plugins: Array<Record<string, any>> = []
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformChannelsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();
  nextConfig.channels = ensurePlatformChannelDefaults(
    (Array.isArray(nextConfig.channels) ? nextConfig.channels : [])
      .map((item, index) => normalizePlatformChannelRecord(ensureObject(item), index))
      .filter((item) => item.id !== id)
      .map((item) => ({
        ...item,
        updatedAt: nextConfig.meta.updatedAt
      }))
  );
  nextConfig.plugins = normalizePlatformChannelPlugins(
    plugins.length
      ? plugins
      : Array.isArray(nextConfig.plugins)
        ? nextConfig.plugins
        : []
  );
  return nextConfig;
}

function applyPlatformChannelsConfigSync(
  config: Record<string, any> | null,
  channels: Array<Record<string, any>>,
  plugins: Array<Record<string, any>>
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformChannelsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();
  nextConfig.channels = ensurePlatformChannelDefaults(
    channels.map((item, index) => ({
      ...normalizePlatformChannelRecord(ensureObject(item), index),
      updatedAt: nextConfig.meta.updatedAt
    }))
  );
  nextConfig.plugins = normalizePlatformChannelPlugins(plugins);
  return nextConfig;
}

function applyPlatformAgentsConfigSave(
  config: Record<string, any> | null,
  agent: Record<string, any>
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformAgentsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();

  const records = Array.isArray(nextConfig.records)
    ? nextConfig.records.map((item, index) => normalizePlatformAgentRecord(ensureObject(item), index))
    : [];
  const incoming = normalizePlatformAgentRecord(ensureObject(agent));
  const existingIndex = records.findIndex((item) => item.id === incoming.id);
  const nextRecord = {
    ...incoming,
    updatedAt: nextConfig.meta.updatedAt
  };

  if (existingIndex >= 0) {
    records.splice(existingIndex, 1, nextRecord);
  } else {
    records.unshift(nextRecord);
  }

  nextConfig.records = records.map((item, index) => ({
    ...item,
    isDefault: incoming.isDefault ? item.id === incoming.id : item.isDefault,
    updatedAt: records[index]?.updatedAt || nextConfig.meta.updatedAt
  }));
  return nextConfig;
}

function applyPlatformAgentsConfigDelete(config: Record<string, any> | null, id: string) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformAgentsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();
  nextConfig.records = (Array.isArray(nextConfig.records) ? nextConfig.records : [])
    .map((item, index) => normalizePlatformAgentRecord(ensureObject(item), index))
    .filter((item) => item.id !== id)
    .map((item) => ({
      ...item,
      updatedAt: nextConfig.meta.updatedAt
    }));
  return nextConfig;
}

function applyPlatformAgentsConfigSync(
  config: Record<string, any> | null,
  items: Array<Record<string, any>>
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformAgentsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();
  nextConfig.records = items.map((item, index) => ({
    ...normalizePlatformAgentRecord(ensureObject(item), index),
    updatedAt: nextConfig.meta.updatedAt
  }));
  return nextConfig;
}

function applyPlatformSchedulerJobsConfigSave(
  config: Record<string, any> | null,
  job: Record<string, any>
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformSchedulerJobsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();

  const currentRecords = Array.isArray(nextConfig.records)
    ? nextConfig.records.map((item, index) =>
        normalizePlatformSchedulerJobRecord(ensureObject(item), index)
      )
    : [];
  const incoming = normalizePlatformSchedulerJobRecord(ensureObject(job));
  const existingIndex = currentRecords.findIndex((item) => item.id === incoming.id);
  const existing = existingIndex >= 0 ? currentRecords[existingIndex] : null;
  const mirrorable =
    (incoming.actionId === 'heartbeat' || incoming.actionId === 'agent_prompt') &&
    incoming.mirrorToOpenClaw;
  const nextRecord: PlatformSchedulerJobRecord = {
    ...incoming,
    openClawCronId: mirrorable ? incoming.openClawCronId || existing?.openClawCronId || '' : '',
    lastRunAt: existing?.lastRunAt || incoming.lastRunAt,
    nextRunAt:
      incoming.enabled
        ? existing &&
          existing.scheduleType === incoming.scheduleType &&
          existing.intervalMinutes === incoming.intervalMinutes &&
          existing.dailyTime === incoming.dailyTime
          ? existing.nextRunAt ||
            incoming.nextRunAt ||
            computeNextSchedulerRunAt(
              incoming.scheduleType,
              new Date(),
              incoming.intervalMinutes,
              incoming.dailyTime
            )
          : computeNextSchedulerRunAt(
              incoming.scheduleType,
              new Date(),
              incoming.intervalMinutes,
              incoming.dailyTime
            )
        : '',
    lastStatus: existing?.lastStatus || 'idle',
    updatedAt: nextConfig.meta.updatedAt
  };

  if (existingIndex >= 0) {
    currentRecords.splice(existingIndex, 1, nextRecord);
  } else {
    currentRecords.unshift(nextRecord);
  }

  nextConfig.records = currentRecords;
  return nextConfig;
}

function applyPlatformSchedulerJobsConfigDelete(
  config: Record<string, any> | null,
  id: string
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformSchedulerJobsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();
  nextConfig.records = (Array.isArray(nextConfig.records) ? nextConfig.records : [])
    .map((item, index) => normalizePlatformSchedulerJobRecord(ensureObject(item), index))
    .filter((item) => item.id !== id);
  return nextConfig;
}

function applyPlatformSchedulerJobsConfigToggle(
  config: Record<string, any> | null,
  id: string
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformSchedulerJobsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();
  nextConfig.records = (Array.isArray(nextConfig.records) ? nextConfig.records : []).map(
    (item, index) => {
      const normalized = normalizePlatformSchedulerJobRecord(ensureObject(item), index);
      if (normalized.id !== id) {
        return normalized;
      }
      const enabled = !normalized.enabled;
      return {
        ...normalized,
        enabled,
        nextRunAt: enabled
          ? computeNextSchedulerRunAt(
              normalized.scheduleType,
              new Date(),
              normalized.intervalMinutes,
              normalized.dailyTime
            )
          : '',
        updatedAt: nextConfig.meta.updatedAt
      };
    }
  );
  return nextConfig;
}

function applyPlatformSchedulerJobsConfigSync(
  config: Record<string, any> | null,
  managedRecords: PlatformSchedulerJobRecord[]
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformSchedulerJobsConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();

  const currentRecords = (Array.isArray(nextConfig.records) ? nextConfig.records : []).map((item, index) =>
    normalizePlatformSchedulerJobRecord(ensureObject(item), index)
  );
  const existingById = new Map(currentRecords.map((item) => [item.id, item] as const));
  const managedIds = new Set(managedRecords.map((item) => item.id));
  const preservedRecords = currentRecords.filter(
    (item) => !((item.actionId === 'heartbeat' || item.actionId === 'agent_prompt') && item.mirrorToOpenClaw)
  );

  const syncedRecords = managedRecords.map((item, index) => {
    const normalized = normalizePlatformSchedulerJobRecord(item, index);
    const existing = existingById.get(normalized.id);
    return {
      ...normalized,
      graceMinutes: existing?.graceMinutes ?? normalized.graceMinutes,
      failureThreshold: existing?.failureThreshold ?? normalized.failureThreshold,
      updatedAt: nextConfig.meta.updatedAt
    };
  });

  nextConfig.records = [...syncedRecords, ...preservedRecords.filter((item) => !managedIds.has(item.id))];
  return nextConfig;
}

function schedulerCadenceMs(job: Pick<PlatformSchedulerJobRecord, 'scheduleType' | 'intervalMinutes'>) {
  return job.scheduleType === 'daily'
    ? 24 * 60 * 60 * 1000
    : Math.max(job.intervalMinutes, 1) * 60 * 1000;
}

async function executePlatformSchedulerJob(
  job: PlatformSchedulerJobRecord,
  trigger: 'scheduled' | 'manual'
) {
  const startedAt = new Date().toISOString();
  let ok = true;
  let output = '';
  let summary = '';
  let heartbeatRecorded = false;

  if (job.actionId === 'runtime_check') {
    const result = await execCommand('openclaw health');
    ok = result.ok;
    output = result.output;
    summary =
      result.output.split('\n').find((line) => line.trim()) ||
      (ok ? '服务巡检完成' : '服务巡检失败');
  } else if (job.actionId === 'memory_check') {
    const result = await execCommand('openclaw memory status --deep');
    ok = result.ok;
    output = result.output;
    summary =
      result.output.split('\n').find((line) => line.trim()) ||
      (ok ? '记忆索引巡检完成' : '记忆索引巡检失败');
  } else if (job.actionId === 'agent_prompt') {
    const result = await execCommand(
      [
        `openclaw agent --agent ${shellEscapeArg(job.agentId)}`,
        `--message ${shellEscapeArg(job.prompt || '请执行计划任务')}`,
        ...buildAgentDeliveryArgs(job),
        '--json'
      ].join(' ')
    );
    ok = result.ok;
    output = result.output;
    summary =
      result.output.split('\n').find((line) => line.trim()) ||
      (ok ? 'Agent 定时消息执行完成' : 'Agent 定时消息执行失败');
  } else {
    const heartbeatPrompt = resolvePlatformHeartbeatPrompt(job);
    const heartbeatSessionId = buildPlatformHeartbeatSessionId(job);
    heartbeatRecorded = true;
    const result = await execCommand(
      `openclaw agent --agent ${shellEscapeArg(job.agentId)} --session-id ${shellEscapeArg(
        heartbeatSessionId
      )} --message ${shellEscapeArg(heartbeatPrompt)} --timeout ${platformHeartbeatTimeoutSeconds} --json`
    );
    const heartbeatReply = extractPlatformHeartbeatPayloadText(result.output);
    const heartbeatAcked = result.ok && isPlatformHeartbeatAck(heartbeatReply);
    ok = result.ok && heartbeatAcked;
    output = result.output;
    if (!result.ok) {
      summary = firstNonEmptyLine(result.output || result.stderr, `${job.agentId} 心跳探活失败`);
    } else if (heartbeatAcked) {
      summary = `${job.agentId} 心跳正常（收到 HEARTBEAT_OK）`;
    } else {
      summary = heartbeatReply || `${job.agentId} 心跳返回了异常内容`;
    }
  }

  const endedAt = new Date().toISOString();
  const runRecord: PlatformSchedulerRunRecord = {
    id: createLocalId('jobrun'),
    jobId: job.id,
    jobName: job.name,
    agentId: job.agentId,
    actionId: job.actionId,
    trigger,
    status: ok ? 'success' : 'failed',
    startedAt,
    endedAt,
    summary,
    output,
    heartbeatRecorded
  };

  const [jobsPayload, runsPayload, heartbeatsPayload] = await Promise.all([
    readPlatformSchedulerJobsConfig(),
    readPlatformSchedulerRunsConfig(),
    readPlatformHeartbeatsConfig()
  ]);

  const nextJobsConfig = ensureObject(
    structuredClone(jobsPayload.config ?? defaultPlatformSchedulerJobsConfig())
  );
  nextJobsConfig.meta = ensureObject(nextJobsConfig.meta);
  nextJobsConfig.meta.version = 1;
  nextJobsConfig.meta.source = 'ningtang-openclaw-platform';
  nextJobsConfig.meta.updatedAt = endedAt;
  nextJobsConfig.records = (Array.isArray(nextJobsConfig.records) ? nextJobsConfig.records : []).map(
    (item, index) => {
      const normalized = normalizePlatformSchedulerJobRecord(ensureObject(item), index);
      if (normalized.id !== job.id) {
        return normalized;
      }
      return {
        ...normalized,
        lastRunAt: endedAt,
        nextRunAt: normalized.enabled
          ? computeNextSchedulerRunAt(
              normalized.scheduleType,
              endedAt,
              normalized.intervalMinutes,
              normalized.dailyTime
            )
          : '',
        lastStatus: ok ? 'success' : 'failed',
        updatedAt: endedAt
      };
    }
  );

  const nextRunsConfig = ensureObject(
    structuredClone(runsPayload.config ?? defaultPlatformSchedulerRunsConfig())
  );
  nextRunsConfig.meta = ensureObject(nextRunsConfig.meta);
  nextRunsConfig.meta.version = 1;
  nextRunsConfig.meta.source = 'ningtang-openclaw-platform';
  nextRunsConfig.meta.updatedAt = endedAt;
  const currentRuns = Array.isArray(nextRunsConfig.records)
    ? nextRunsConfig.records.map((item, index) =>
        normalizePlatformSchedulerRunRecord(ensureObject(item), index)
      )
    : [];
  nextRunsConfig.records = [runRecord, ...currentRuns].slice(0, 100);

  const nextHeartbeatsConfig = ensureObject(
    structuredClone(heartbeatsPayload.config ?? defaultPlatformHeartbeatsConfig())
  );
  nextHeartbeatsConfig.meta = ensureObject(nextHeartbeatsConfig.meta);
  nextHeartbeatsConfig.meta.version = 1;
  nextHeartbeatsConfig.meta.source = 'ningtang-openclaw-platform';
  nextHeartbeatsConfig.meta.updatedAt = endedAt;
  const currentHeartbeats = Array.isArray(nextHeartbeatsConfig.records)
    ? nextHeartbeatsConfig.records.map((item, index) =>
        normalizePlatformHeartbeatRecord(ensureObject(item), index)
      )
    : [];

  if (job.actionId === 'heartbeat') {
    const previous =
      currentHeartbeats.find((item) => item.sourceJobId === job.id) ??
      normalizePlatformHeartbeatRecord({
        id: `heartbeat-${job.id}`,
        agentId: job.agentId,
        sourceJobId: job.id,
        sourceJobName: job.name
      });
    const nextFailures = ok ? 0 : previous.consecutiveFailures + 1;
    const nextHeartbeat: PlatformHeartbeatRecord = {
      ...previous,
      agentId: job.agentId,
      sourceJobId: job.id,
      sourceJobName: job.name,
      status: ok
        ? 'healthy'
        : nextFailures >= job.failureThreshold
          ? 'offline'
          : 'warning',
      lastBeatAt: endedAt,
      lastSuccessAt: ok ? endedAt : previous.lastSuccessAt,
      lastFailureAt: ok ? previous.lastFailureAt : endedAt,
      expectedNextBeatAt: computeNextSchedulerRunAt(
        job.scheduleType,
        endedAt,
        job.intervalMinutes,
        job.dailyTime
      ),
      consecutiveFailures: nextFailures,
      message: ok
        ? extractPlatformHeartbeatPayloadText(output)
          ? `收到 ${extractPlatformHeartbeatPayloadText(output)}`
          : '最近一次心跳成功'
        : summary,
      updatedAt: endedAt
    };
    const heartbeatIndex = currentHeartbeats.findIndex((item) => item.sourceJobId === job.id);
    if (heartbeatIndex >= 0) {
      currentHeartbeats.splice(heartbeatIndex, 1, nextHeartbeat);
    } else {
      currentHeartbeats.unshift(nextHeartbeat);
    }
    nextHeartbeatsConfig.records = currentHeartbeats;
  } else {
    nextHeartbeatsConfig.records = currentHeartbeats;
  }

  await Promise.all([
    writePlatformSchedulerJobsConfigUnsafe(nextJobsConfig),
    writePlatformSchedulerRunsConfigUnsafe(nextRunsConfig),
    writePlatformHeartbeatsConfigUnsafe(nextHeartbeatsConfig)
  ]);

  return runRecord;
}

let platformSchedulerTimer: NodeJS.Timeout | null = null;
let platformSchedulerTickRunning = false;

async function runDuePlatformSchedulerJobs() {
  if (platformSchedulerTickRunning) {
    return;
  }
  platformSchedulerTickRunning = true;
  try {
    const jobsPayload = await readPlatformSchedulerJobsConfig();
    const dueJobs = jobsPayload.items.filter((job) => {
      if (!job.enabled) {
        return false;
      }
      const nextRunMs = parseTimeMs(job.nextRunAt);
      return nextRunMs > 0 && nextRunMs <= Date.now();
    });

    for (const job of dueJobs) {
      await executePlatformSchedulerJob(job, 'scheduled');
    }
  } finally {
    platformSchedulerTickRunning = false;
  }
}

function ensurePlatformSchedulerStarted() {
  if (platformSchedulerTimer) {
    return;
  }
  void runDuePlatformSchedulerJobs();
  platformSchedulerTimer = setInterval(() => {
    void runDuePlatformSchedulerJobs();
  }, 30_000);
}

async function readOpenClawUserAccessConfig() {
  const fallback = defaultUserAccessConfig();

  try {
    const raw = await fs.readFile(openClawUserAccessPath, 'utf8');
    const stats = await fs.stat(openClawUserAccessPath);
    const parsed = JSON.parse(raw) as Record<string, any>;
    const records = Array.isArray(parsed.records)
      ? parsed.records
      : Object.entries(ensureObject(parsed.users)).map(([userId, value]) => ({
          userId,
          agentIds: normalizeStringArray(ensureObject(value).agentIds),
          updatedAt: normalizeString(ensureObject(value).updatedAt)
        }));

    return {
      ok: true,
      path: openClawUserAccessPath,
      raw: `${JSON.stringify(parsed, null, 2)}\n`,
      updatedAt: normalizeTimestamp(stats.mtime),
      config: parsed,
      items: records
    };
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      return {
        ok: true,
        path: openClawUserAccessPath,
        raw: `${JSON.stringify(fallback, null, 2)}\n`,
        updatedAt: '',
        config: fallback,
        items: []
      };
    }

    return {
      ok: false,
      path: openClawUserAccessPath,
      raw: '',
      updatedAt: '',
      config: fallback,
      items: [],
      error: error instanceof Error ? error.message : 'Unable to read user access config'
    };
  }
}

async function readPlatformUserAccessConfig() {
  const fallback = defaultUserAccessConfig();

  try {
    const raw = await fs.readFile(openClawPlatformUserAccessPath, 'utf8');
    const stats = await fs.stat(openClawPlatformUserAccessPath);
    const parsed = JSON.parse(raw) as Record<string, any>;
    const records = Array.isArray(parsed.records)
      ? parsed.records
      : Object.entries(ensureObject(parsed.users)).map(([userId, value]) => ({
          userId,
          agentIds: normalizeStringArray(ensureObject(value).agentIds),
          updatedAt: normalizeString(ensureObject(value).updatedAt)
        }));

    return {
      ok: true,
      path: openClawPlatformUserAccessPath,
      raw: `${JSON.stringify(parsed, null, 2)}\n`,
      updatedAt: normalizeTimestamp(stats.mtime),
      config: parsed,
      items: records
    };
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error ? String(error.code ?? '') : '';
    if (code === 'ENOENT') {
      const openClawPayload = await readOpenClawUserAccessConfig();
      return {
        ok: openClawPayload.ok,
        path: openClawPlatformUserAccessPath,
        raw: openClawPayload.raw || `${JSON.stringify(fallback, null, 2)}\n`,
        updatedAt: openClawPayload.updatedAt,
        config: openClawPayload.config ?? fallback,
        items: openClawPayload.items
      };
    }

    return {
      ok: false,
      path: openClawPlatformUserAccessPath,
      raw: '',
      updatedAt: '',
      config: fallback,
      items: [],
      error: error instanceof Error ? error.message : 'Unable to read platform user access config'
    };
  }
}

function applyPlatformUsersConfigSave(
  config: Record<string, any> | null,
  user: Record<string, any>
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformUsersConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();

  const incoming = normalizePlatformUserRecord(ensureObject(user));
  const currentRecords = Array.isArray(nextConfig.records) ? nextConfig.records : [];
  const records = currentRecords.map((item, index) =>
    normalizePlatformUserRecord(ensureObject(item), index)
  );
  const existingIndex = records.findIndex((item) => item.id === incoming.id);
  const nextRecord = {
    ...incoming,
    createdAt:
      incoming.createdAt ||
      (existingIndex >= 0 ? records[existingIndex].createdAt : normalizeTimestamp(new Date())),
    updatedAt: nextConfig.meta.updatedAt
  };

  if (existingIndex >= 0) {
    records.splice(existingIndex, 1, nextRecord);
  } else {
    records.unshift(nextRecord);
  }

  nextConfig.records = records;
  return nextConfig;
}

function applyPlatformUsersConfigToggle(
  config: Record<string, any> | null,
  userId: string
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformUsersConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();

  const currentRecords = Array.isArray(nextConfig.records) ? nextConfig.records : [];
  nextConfig.records = currentRecords.map((item, index) => {
    const normalized = normalizePlatformUserRecord(ensureObject(item), index);
    if (normalized.id !== userId) {
      return normalized;
    }
    return {
      ...normalized,
      status: normalized.status === 'active' ? 'inactive' : 'active',
      updatedAt: nextConfig.meta.updatedAt
    };
  });

  return nextConfig;
}

async function writeOpenClawUserAccessConfigUnsafe(config: Record<string, any>) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const raw = `${JSON.stringify(config, null, 2)}\n`;
  await fs.writeFile(openClawUserAccessPath, raw, 'utf8');
  return raw;
}

async function writePlatformUserAccessConfigUnsafe(config: Record<string, any>) {
  await fs.mkdir(openClawEnterprisePath, { recursive: true });
  const raw = `${JSON.stringify(config, null, 2)}\n`;
  await fs.writeFile(openClawPlatformUserAccessPath, raw, 'utf8');
  return raw;
}

function applyUserAccessSyncToConfig(
  config: Record<string, any> | null,
  records: Array<Record<string, any>>,
  source = 'ningtang-openclaw-enterprise'
) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultUserAccessConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = source;
  nextConfig.meta.updatedAt = new Date().toISOString();
  nextConfig.records = buildUserAccessMirrorForCompare(records).map((record) => ({
    userId: record.userId,
    agentIds: [...new Set(record.agentIds)],
    updatedAt: nextConfig.meta.updatedAt
  }));
  return nextConfig;
}

async function buildOpenClawAgentsSummary(configPayload: Awaited<ReturnType<typeof readOpenClawConfig>>) {
  try {
    const entries = await fs.readdir(openClawAgentsPath, { withFileTypes: true });
    const config = configPayload.config ?? {};
    const defaultWorkspace = String(config.agents?.defaults?.workspace ?? '');
    const defaultPrimaryModel = String(config.agents?.defaults?.model?.primary ?? '');
    const defaultFallbacks = Array.isArray(config.agents?.defaults?.model?.fallbacks)
      ? config.agents.defaults.model.fallbacks.map((item: unknown) => String(item))
      : [];
    const defaultToolProfile = safeToolProfile(config.tools?.profile);

    const diskAgents = await Promise.all(
      entries
        .filter((entry) => entry.isDirectory())
        .map(async (entry) => {
          const agentId = entry.name;
          const baseDir = path.join(openClawAgentsPath, agentId);
          const agentDir = path.join(baseDir, 'agent');
          const sessionsPath = path.join(baseDir, 'sessions', 'sessions.json');
          const authProfilesPath = path.join(agentDir, 'auth-profiles.json');
          const modelsPath = path.join(agentDir, 'models.json');

          const [sessionsIndex, authProfiles, modelsFile] = await Promise.all([
            readJsonFile(sessionsPath),
            readJsonFile(authProfilesPath),
            readJsonFile(modelsPath)
          ]);

          const sessionEntries = Object.values(sessionsIndex ?? {}) as Array<Record<string, any>>;
          const latestSession = sessionEntries.sort(
            (left, right) => Number(right.updatedAt ?? 0) - Number(left.updatedAt ?? 0)
          )[0];
          const workspaceDir = String(
            latestSession?.systemPromptReport?.workspaceDir ?? defaultWorkspace ?? ''
          );
          const identityMarkdown = workspaceDir
            ? await readTextFile(path.join(workspaceDir, 'IDENTITY.md'))
            : '';
          const identity = parseIdentityMarkdown(identityMarkdown);
          const authProfileItems = Object.entries(authProfiles?.profiles ?? {}).map(([profileId, profileValue]) => ({
            id: profileId,
            provider: String((profileValue as Record<string, any>).provider ?? ''),
            type: String((profileValue as Record<string, any>).type ?? '')
          }));
          const sessionModel =
            latestSession?.modelProvider && latestSession?.model
              ? `${latestSession.modelProvider}/${latestSession.model}`
              : '';

          return {
            id: agentId,
            name: identity.name || (agentId === 'main' ? '主控 Agent' : agentId),
            isDefault: agentId === 'main',
            workspace: workspaceDir || defaultWorkspace,
            agentDir,
            modelPrimary: agentId === 'main' ? defaultPrimaryModel || sessionModel : sessionModel,
            modelFallbacks: agentId === 'main' ? defaultFallbacks : [],
            skills: Array.isArray(latestSession?.skillsSnapshot?.skills)
              ? latestSession.skillsSnapshot.skills
                  .map((item: Record<string, any>) => String(item.name ?? ''))
                  .filter(Boolean)
              : [],
            identityName: identity.name,
            identityTheme: identity.theme,
            identityEmoji: identity.emoji,
            identityAvatar: identity.avatar,
            groupMentionPatterns: [],
            runtimeType: 'embedded',
            runtimeAcpAgent: '',
            runtimeAcpBackend: '',
            runtimeAcpMode: 'persistent',
            runtimeAcpCwd: '',
            subagentAllowAgents: [],
            subagentModel: sessionModel,
            sandboxMode: safeSandboxMode(latestSession?.systemPromptReport?.sandbox?.mode),
            sandboxScope: 'agent',
            sandboxWorkspaceAccess: 'rw',
            toolProfile: defaultToolProfile,
            toolAllow: [],
            toolDeny: [],
            toolsElevatedEnabled: true,
            memorySearchEnabled: Boolean(sessionEntries.length),
            memorySearchSources: ['sessions'],
            params: JSON.stringify(
              {
                source: 'openclaw-agents-dir',
                sessionCount: sessionEntries.length,
                latestUpdatedAt: normalizeTimestamp(latestSession?.updatedAt),
                authProfiles: authProfileItems
              },
              null,
              2
            ),
            sessionCount: sessionEntries.length,
            latestUpdatedAt: normalizeTimestamp(latestSession?.updatedAt),
            authProfiles: authProfileItems,
            configFiles: {
              models: modelsPath,
              authProfiles: authProfilesPath,
              sessions: sessionsPath
            },
            modelProviders: Object.keys(modelsFile?.providers ?? {})
          };
        })
    );

    const diskMap = new Map(diskAgents.map((item) => [item.id, item]));
    const configuredAgents = Array.isArray(config.agents?.list)
      ? (config.agents.list as Array<Record<string, any>>)
      : [];
    const configuredDefaultIds = configuredAgents
      .filter((item) => item?.default === true)
      .map((item) => String(item.id ?? ''))
      .filter(Boolean);

    const mergedAgents = configuredAgents.map((item, index) => {
      const agentId = String(item.id ?? '').trim();
      const diskAgent = diskMap.get(agentId);
      const modelConfig = item.model;
      const primaryModel =
        typeof modelConfig === 'string'
          ? modelConfig
          : String(modelConfig?.primary ?? diskAgent?.modelPrimary ?? defaultPrimaryModel);
      const fallbackModels =
        typeof modelConfig === 'object' && modelConfig && Array.isArray(modelConfig.fallbacks)
          ? modelConfig.fallbacks.map((candidate: unknown) => String(candidate))
          : diskAgent?.modelFallbacks ?? [];
      const identity = ensureObject(item.identity);
      const runtime = ensureObject(item.runtime);
      const runtimeAcp = ensureObject(runtime.acp);
      const sandbox = ensureObject(item.sandbox);
      const subagents = ensureObject(item.subagents);
      const tools = ensureObject(item.tools);

      return {
        id: agentId,
        name: String(item.name ?? diskAgent?.name ?? agentId),
        isDefault:
          item.default === true ||
          (!configuredDefaultIds.length && index === 0) ||
          diskAgent?.isDefault === true,
        workspace: String(item.workspace ?? diskAgent?.workspace ?? defaultWorkspace),
        agentDir:
          String(item.agentDir ?? diskAgent?.agentDir ?? path.join(openClawAgentsPath, agentId, 'agent')),
        modelPrimary: primaryModel,
        modelFallbacks: fallbackModels,
        skills: diskAgent?.skills ?? [],
        identityName: String(identity.name ?? diskAgent?.identityName ?? item.name ?? agentId),
        identityTheme: String(identity.theme ?? diskAgent?.identityTheme ?? ''),
        identityEmoji: String(identity.emoji ?? diskAgent?.identityEmoji ?? ''),
        identityAvatar: String(identity.avatar ?? diskAgent?.identityAvatar ?? ''),
        groupMentionPatterns: Array.isArray(item.groupChat?.mentionPatterns)
          ? item.groupChat.mentionPatterns.map((candidate: unknown) => String(candidate))
          : diskAgent?.groupMentionPatterns ?? [],
        runtimeType: runtime.type === 'acp' ? 'acp' : 'embedded',
        runtimeAcpAgent: String(runtimeAcp.agent ?? diskAgent?.runtimeAcpAgent ?? ''),
        runtimeAcpBackend: String(runtimeAcp.backend ?? diskAgent?.runtimeAcpBackend ?? ''),
        runtimeAcpMode:
          runtime.type === 'acp'
            ? runtimeAcp.mode === 'oneshot'
              ? 'oneshot'
              : 'persistent'
            : diskAgent?.runtimeAcpMode ?? 'persistent',
        runtimeAcpCwd: String(runtimeAcp.cwd ?? diskAgent?.runtimeAcpCwd ?? ''),
        subagentAllowAgents: Array.isArray(subagents.allowAgents)
          ? subagents.allowAgents.map((candidate: unknown) => String(candidate))
          : diskAgent?.subagentAllowAgents ?? [],
        subagentModel: String(subagents.model ?? diskAgent?.subagentModel ?? ''),
        sandboxMode: safeSandboxMode(sandbox.mode ?? diskAgent?.sandboxMode),
        sandboxScope:
          sandbox.scope === 'session' || sandbox.scope === 'shared' ? sandbox.scope : diskAgent?.sandboxScope ?? 'agent',
        sandboxWorkspaceAccess:
          sandbox.workspaceAccess === 'none' ||
          sandbox.workspaceAccess === 'ro' ||
          sandbox.workspaceAccess === 'rw'
            ? sandbox.workspaceAccess
            : diskAgent?.sandboxWorkspaceAccess ?? 'rw',
        toolProfile: safeToolProfile(tools.profile ?? diskAgent?.toolProfile ?? defaultToolProfile),
        toolAllow: Array.isArray(tools.allow)
          ? tools.allow.map((candidate: unknown) => String(candidate))
          : diskAgent?.toolAllow ?? [],
        toolDeny: Array.isArray(tools.deny)
          ? tools.deny.map((candidate: unknown) => String(candidate))
          : diskAgent?.toolDeny ?? [],
        toolsElevatedEnabled: Boolean(
          tools.elevated?.enabled ?? diskAgent?.toolsElevatedEnabled ?? true
        ),
        memorySearchEnabled: diskAgent?.memorySearchEnabled ?? false,
        memorySearchSources: diskAgent?.memorySearchSources ?? ['memory'],
        params: item.params ? JSON.stringify(item.params, null, 2) : diskAgent?.params ?? '',
        sessionCount: diskAgent?.sessionCount ?? 0,
        latestUpdatedAt: diskAgent?.latestUpdatedAt ?? '',
        authProfiles: diskAgent?.authProfiles ?? [],
        configFiles: diskAgent?.configFiles ?? {
          models: path.join(openClawAgentsPath, agentId, 'agent', 'models.json'),
          authProfiles: path.join(openClawAgentsPath, agentId, 'agent', 'auth-profiles.json'),
          sessions: path.join(openClawAgentsPath, agentId, 'sessions', 'sessions.json')
        },
        modelProviders: diskAgent?.modelProviders ?? []
      };
    });

    const orphanDiskAgents = diskAgents.filter(
      (item) => !configuredAgents.some((candidate) => String(candidate?.id ?? '') === item.id)
    );

    return {
      ok: true,
      updatedAt: configPayload.updatedAt,
      items: [...mergedAgents, ...orphanDiskAgents]
    };
  } catch (error) {
    return {
      ok: false,
      updatedAt: configPayload.updatedAt,
      items: [],
      error: error instanceof Error ? error.message : 'Unable to read OpenClaw agents'
    };
  }
}

async function buildOpenClawSessionsSummary() {
  try {
    const entries = await fs.readdir(openClawAgentsPath, { withFileTypes: true });
    const items = await Promise.all(
      entries
        .filter((entry) => entry.isDirectory())
        .map(async (entry) => {
          const agentId = entry.name;
          const sessionsPath = path.join(openClawAgentsPath, agentId, 'sessions', 'sessions.json');
          const sessionsIndex = await readJsonFile(sessionsPath);
          const sessionRecords = Object.entries(sessionsIndex ?? {}) as Array<[string, Record<string, any>]>;

          const perAgentItems = await Promise.all(
            sessionRecords.map(async ([sessionKey, sessionValue]) => {
              const sessionFile = String(sessionValue.sessionFile ?? '');
              const sessionEvents = sessionFile ? await readJsonLines(sessionFile) : [];
              const messageEvents = sessionEvents.filter(
                (item) =>
                  item.type === 'message' &&
                  (item.message?.role === 'user' || item.message?.role === 'assistant')
              );
              const messages = messageEvents
                .map((item) => ({
                  id: String(item.id ?? ''),
                  role: item.message.role === 'assistant' ? 'assistant' : 'user',
                  content: extractMessageText(item.message?.content),
                  timestamp: normalizeTimestamp(item.timestamp ?? item.message?.timestamp)
                }))
                .filter((item) => item.content);
              const firstUserMessage = messages.find((item) => item.role === 'user')?.content ?? '';
              const lastUserMessage =
                [...messages].reverse().find((item) => item.role === 'user')?.content ?? '';
              const lastAssistantMessage =
                [...messages].reverse().find((item) => item.role === 'assistant')?.content ?? '';

              const channel = String(
                sessionValue.lastChannel ??
                  sessionValue.deliveryContext?.channel ??
                  sessionValue.origin?.surface ??
                  'unknown'
              );
              const rawUserId =
                String(
                  sessionValue.origin?.from ??
                    sessionValue.origin?.label ??
                    sessionValue.deliveryContext?.to ??
                    sessionValue.deliveryContext?.from ??
                    sessionValue.sessionId ??
                    sessionKey
                ) || sessionKey;
              const userLabel = String(
                sessionValue.origin?.label ??
                  sessionValue.origin?.from ??
                  sessionValue.deliveryContext?.to ??
                  rawUserId
              );
              const modelProvider = String(sessionValue.modelProvider ?? '').trim();
              const modelName = String(sessionValue.model ?? '').trim();
              const model = [modelProvider, modelName].filter(Boolean).join('/');

              return {
                id: String(sessionValue.sessionId ?? sessionKey),
                sessionKey,
                agentId,
                userId: `${channel}:${rawUserId}`,
                userLabel,
                channel,
                title: firstUserMessage.slice(0, 18) || `${userLabel} 会话`,
                preview: lastUserMessage || lastAssistantMessage || '暂无消息',
                updatedAt: normalizeTimestamp(sessionValue.updatedAt),
                model,
                messages
              };
            })
          );

          return perAgentItems;
        })
    );

    return {
      ok: true,
      updatedAt: normalizeTimestamp(new Date()),
      items: items
        .flat()
        .sort(
          (left, right) =>
            new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
        )
    };
  } catch (error) {
    return {
      ok: false,
      updatedAt: '',
      items: [],
      error: error instanceof Error ? error.message : 'Unable to read OpenClaw sessions'
    };
  }
}

async function listSessionDerivedPlatformChannelTargets(params: {
  channelType: string;
  accountId?: string;
  query?: string;
}) {
  const normalizedChannelType = sanitizeChannelTypeKey(params.channelType);
  const query = normalizeString(params.query);
  const entries = await fs.readdir(openClawAgentsPath, { withFileTypes: true }).catch(() => []);
  const candidates: Array<PlatformChannelTargetOptionRecord & { updatedAt: number }> = [];
  const seen = new Set<string>();

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }
    const sessionsPath = path.join(openClawAgentsPath, entry.name, 'sessions', 'sessions.json');
    const sessionsIndex = await readJsonFile(sessionsPath);
    if (!sessionsIndex) {
      continue;
    }

    for (const sessionValue of extractSessionIndexRecords(ensureObject(sessionsIndex))) {
      const deliveryContext = ensureObject(sessionValue.deliveryContext);
      const origin = ensureObject(sessionValue.origin);
      const sessionChannelType = sanitizeChannelTypeKey(
        normalizeString(deliveryContext.channel || sessionValue.lastChannel || sessionValue.channel || origin.surface)
      );
      if (!sessionChannelType || sessionChannelType !== normalizedChannelType) {
        continue;
      }

      const sessionAccountId = normalizeString(
        deliveryContext.accountId || sessionValue.lastAccountId || sessionValue.accountId || origin.accountId
      );
      if (params.accountId && sessionAccountId !== params.accountId) {
        continue;
      }
      if (params.accountId && !sessionAccountId) {
        continue;
      }

      const targetValue = normalizeDeliveryTargetValue(
        normalizedChannelType,
        deliveryContext.to || sessionValue.lastTo || origin.to
      );
      if (!targetValue || seen.has(targetValue)) {
        continue;
      }

      const option = buildPlatformChannelTargetOption(
        normalizedChannelType,
        targetValue,
        normalizeString(sessionValue.displayName || sessionValue.subject || origin.label || origin.from || targetValue),
        'history'
      );
      if (!matchesPlatformChannelTargetQuery(option, query)) {
        continue;
      }

      seen.add(targetValue);
      candidates.push({
        ...option,
        updatedAt: parseTimeMs(sessionValue.updatedAt) || 0
      });
    }
  }

  return candidates
    .sort((left, right) => right.updatedAt - left.updatedAt || left.label.localeCompare(right.label))
    .map(({ updatedAt: _updatedAt, ...item }) => item);
}

async function listConfiguredPlatformChannelTargets(params: {
  channelType: string;
  accountId?: string;
  query?: string;
}) {
  const normalizedChannelType = sanitizeChannelTypeKey(params.channelType);
  if (normalizedChannelType !== 'feishu') {
    return [] as PlatformChannelTargetOptionRecord[];
  }

  const configPayload = await readOpenClawConfigUnsafe().catch(() => null);
  if (!configPayload?.config) {
    return [] as PlatformChannelTargetOptionRecord[];
  }

  const accountConfig = mergeOpenClawChannelAccountConfig(
    configPayload.config,
    normalizedChannelType,
    params.accountId
  );
  const results: PlatformChannelTargetOptionRecord[] = [];
  const seen = new Set<string>();
  const pushTarget = (rawValue: unknown, label: string, kind?: ChannelTargetKind) => {
    const value = normalizeDeliveryTargetValue(normalizedChannelType, rawValue);
    if (!value || seen.has(value)) {
      return;
    }
    const option = buildPlatformChannelTargetOption(normalizedChannelType, value, label, 'config', kind);
    if (!matchesPlatformChannelTargetQuery(option, params.query)) {
      return;
    }
    seen.add(value);
    results.push(option);
  };

  const allowFrom = Array.isArray(accountConfig.allowFrom) ? accountConfig.allowFrom : [];
  for (const item of allowFrom) {
    pushTarget(item, 'OpenClaw allowFrom');
  }

  const dms = ensureObject(accountConfig.dms);
  for (const userId of Object.keys(dms)) {
    pushTarget(userId, 'OpenClaw 私聊白名单', 'user');
  }

  const groups = ensureObject(accountConfig.groups);
  for (const chatId of Object.keys(groups)) {
    pushTarget(chatId, 'OpenClaw 群聊白名单', 'group');
  }

  return results;
}

async function listPlatformSchedulerChannelTargets(params: {
  channelType: string;
  accountId?: string;
  query?: string;
}) {
  const normalizedChannelType = sanitizeChannelTypeKey(params.channelType);
  const payload = await readPlatformSchedulerJobsConfig();
  const items = payload.items
    .filter(
      (item) =>
        item.actionId === 'agent_prompt' &&
        item.deliveryMode === 'announce' &&
        sanitizeChannelTypeKey(item.deliveryChannel) === normalizedChannelType &&
        (!params.accountId || item.deliveryAccountId === params.accountId) &&
        item.deliveryTo
    )
    .sort((left, right) => parseTimeMs(right.updatedAt) - parseTimeMs(left.updatedAt));

  return items
    .map((item) =>
      buildPlatformChannelTargetOption(
        normalizedChannelType,
        normalizeDeliveryTargetValue(normalizedChannelType, item.deliveryTo),
        `${item.name} / 平台任务`,
        'platform'
      )
    )
    .filter((item) => item.value)
    .filter((item) => matchesPlatformChannelTargetQuery(item, params.query));
}

async function listOpenClawMirrorChannelTargets(params: {
  channelType: string;
  accountId?: string;
  query?: string;
}) {
  const normalizedChannelType = sanitizeChannelTypeKey(params.channelType);
  const payload = await readOpenClawCronMirror();
  return payload.items
    .filter(
      (item) =>
        item.deliveryMode === 'announce' &&
        sanitizeChannelTypeKey(item.deliveryChannel) === normalizedChannelType &&
        (!params.accountId || item.deliveryAccountId === params.accountId) &&
        item.deliveryTo
    )
    .map((item) =>
      buildPlatformChannelTargetOption(
        normalizedChannelType,
        normalizeDeliveryTargetValue(normalizedChannelType, item.deliveryTo),
        `${item.name} / OpenClaw cron`,
        'mirror'
      )
    )
    .filter((item) => item.value)
    .filter((item) => matchesPlatformChannelTargetQuery(item, params.query));
}

async function listPlatformChannelTargets(params: {
  channelType: string;
  accountId?: string;
  query?: string;
}) {
  const normalizedChannelType = sanitizeChannelTypeKey(params.channelType);
  const [platformTargets, mirrorTargets, configTargets, historyTargets] = await Promise.all([
    listPlatformSchedulerChannelTargets(params),
    listOpenClawMirrorChannelTargets(params),
    listConfiguredPlatformChannelTargets(params),
    listSessionDerivedPlatformChannelTargets(params)
  ]);

  return {
    ok: true,
    updatedAt: normalizeTimestamp(new Date()),
    channelType: normalizedChannelType,
    accountId: normalizeString(params.accountId),
    items: mergePlatformChannelTargetOptions(
      platformTargets,
      mirrorTargets,
      configTargets,
      historyTargets
    )
  };
}

function buildOpenClawConfigSummary(config: Record<string, any> | null) {
  const providers = Object.entries(config?.models?.providers ?? {}).map(([key, value]) => ({
    key,
    baseUrl: String((value as Record<string, any>).baseUrl ?? ''),
    api: String((value as Record<string, any>).api ?? ''),
    models: Array.isArray((value as Record<string, any>).models)
      ? (value as Record<string, any>).models.map((item: Record<string, any>) => String(item.id ?? item.name ?? ''))
      : []
  }));

  const channels = Object.entries(config?.channels ?? {}).flatMap(([type, value]) => {
    const channelValue = value as Record<string, any>;
    const accounts = channelValue.accounts && typeof channelValue.accounts === 'object'
      ? Object.entries(channelValue.accounts).map(([accountKey, accountValue]) => {
          const account = accountValue as Record<string, any>;
          return {
            type,
            accountKey,
            enabled: channelValue.enabled !== false,
            name:
              String(account.botName ?? account.name ?? account.appId ?? account.corpId ?? accountKey),
            botId: String(account.appId ?? account.agentId ?? account.corpId ?? accountKey)
          };
        })
      : [];
    if (accounts.length) {
      return accounts;
    }
    return [
      {
        type,
        accountKey: 'default',
        enabled: channelValue.enabled !== false,
        name: type,
        botId: type
      }
    ];
  });

  return {
    providers,
    channels,
    agentDefaults: config?.agents?.defaults ?? null,
    gateway: config?.gateway ?? null
  };
}

function buildModelsMirrorForCompare(config: Record<string, any>) {
  const providers = ensureObject(config.models?.providers);
  return Object.entries(providers).map(([providerKey, providerValue]) => {
    const provider = ensureObject(providerValue);
    return {
      pid: providerKey,
      endpoint: normalizeString(provider.baseUrl),
      apiType: modelApiTypeFromProviderApi(provider.api),
      models: Array.isArray(provider.models)
        ? provider.models.map((item: any) => String(item?.id ?? item?.name ?? '')).filter(Boolean)
        : []
    };
  });
}

function buildChannelsMirrorForCompare(config: Record<string, any>) {
  const channelsConfig = ensureObject(config.channels);
  const bindings = Array.isArray(config.bindings) ? config.bindings : [];
  const channels = Object.entries(channelsConfig).flatMap(([typeKey, channelValue]) => {
    const channel = ensureObject(channelValue);
    const accounts = ensureObject(channel.accounts);
    const accountEntries = Object.entries(accounts);
    if (!accountEntries.length) {
      return [];
    }
    const defaultAccount = String(channel.defaultAccount ?? accountEntries[0]?.[0] ?? 'default');
    return accountEntries.map(([accountKey, accountValue]) => {
      const account = ensureObject(accountValue);
      const accountBindings = bindings
        .filter((binding: any) => {
          if (binding?.type === 'acp') {
            return false;
          }
          if (String(binding?.match?.channel ?? '') !== typeKey) {
            return false;
          }
          const bindingAccountId = binding?.match?.accountId;
          if (!bindingAccountId || bindingAccountId === '*') {
            return accountKey === defaultAccount;
          }
          return String(bindingAccountId) === accountKey;
        })
        .map((binding: any) => ({
          agentId: String(binding?.agentId ?? ''),
          matchType:
            binding?.match?.peer?.kind === 'group' || binding?.match?.peer?.kind === 'channel'
              ? 'group'
              : binding?.match?.peer?.id
                ? 'peer'
                : 'default',
          matchValue: String(binding?.match?.peer?.id ?? ''),
          enabled: binding?.enabled !== false
        }));

      return {
        type: typeKey,
        accountKey,
        botId:
          typeKey === 'feishu'
            ? String(account.appId ?? account.botId ?? accountKey)
            : typeKey === 'wechat_work'
              ? String(account.corpId ?? account.botId ?? accountKey)
              : typeKey === 'dingtalk'
                ? String(account.clientId ?? account.appKey ?? account.agentId ?? account.botId ?? accountKey)
                : typeKey === 'qq_bot'
                  ? String(account.appId ?? account.botId ?? accountKey)
                  : String(account.botId ?? account.id ?? accountKey),
        corpId: String(account.corpId ?? ''),
        channelAgentId: String(account.agentId ?? ''),
        status: channel.enabled === false ? 'disabled' : 'enabled',
        isDefault: accountKey === defaultAccount,
        bindings: accountBindings
      };
    });
  });

  const plugins = Object.entries(ensureObject(config.plugins?.entries)).map(([key, entry]) => ({
    key,
    installed: ensureObject(entry).enabled === true
  }));

  return { channels, plugins };
}

function buildAgentsMirrorForCompare(items: Array<Record<string, any>>) {
  return items.map((item) => ({
    id: normalizeString(item.id),
    name: normalizeString(item.name),
    isDefault: Boolean(item.isDefault),
    workspace: normalizeString(item.workspace),
    agentDir: normalizeString(item.agentDir),
    modelPrimary: normalizeString(item.modelPrimary),
    modelFallbacks: normalizeStringArray(item.modelFallbacks),
    identityName: normalizeString(item.identityName),
    identityTheme: normalizeString(item.identityTheme),
    identityEmoji: normalizeString(item.identityEmoji),
    identityAvatar: normalizeString(item.identityAvatar),
    groupMentionPatterns: normalizeStringArray(item.groupMentionPatterns),
    runtimeType: normalizeString(item.runtimeType || 'embedded'),
    runtimeAcpAgent: normalizeString(item.runtimeAcpAgent),
    runtimeAcpBackend: normalizeString(item.runtimeAcpBackend),
    runtimeAcpMode: normalizeString(item.runtimeAcpMode || 'persistent'),
    runtimeAcpCwd: normalizeString(item.runtimeAcpCwd),
    subagentAllowAgents: normalizeStringArray(item.subagentAllowAgents),
    subagentModel: normalizeString(item.subagentModel),
    sandboxMode: normalizeString(item.sandboxMode),
    sandboxScope: normalizeString(item.sandboxScope),
    sandboxWorkspaceAccess: normalizeString(item.sandboxWorkspaceAccess),
    toolProfile: safeToolProfile(item.toolProfile),
    toolAllow: normalizeStringArray(item.toolAllow),
    toolDeny: normalizeStringArray(item.toolDeny),
    toolsElevatedEnabled: Boolean(item.toolsElevatedEnabled),
    params: normalizeString(item.params)
  }));
}

function buildUserAccessMirrorForCompare(items: Array<Record<string, any>>) {
  return items.map((item) => ({
    userId: normalizeString(item.userId),
    agentIds: normalizeStringArray(item.agentIds)
  }));
}

function normalizeUserAccessPayloadForCompare(items: Array<Record<string, any>>) {
  return JSON.stringify(
    buildUserAccessMirrorForCompare(items)
      .map((item) => ({
        userId: item.userId,
        agentIds: [...item.agentIds].sort()
      }))
      .sort((left, right) => left.userId.localeCompare(right.userId))
  );
}

function normalizeSecurityPayloadForCompare(item: Record<string, any>) {
  return JSON.stringify({
    port: Number(item.port || 18789),
    accessStrategy: normalizeString(item.accessStrategy || 'local-first'),
    toolProfile: safeToolProfile(item.toolProfile),
    sandboxMode: safeSandboxMode(item.sandboxMode),
    authMode: normalizeString(item.authMode || 'token') === 'none' ? 'none' : 'token',
    corsAllowedOrigins: normalizeCorsAllowedOrigins(item.corsAllowedOrigins).sort()
  });
}

function applyPlatformSecurityConfigSave(config: Record<string, any> | null, item: Record<string, any>) {
  const nextConfig = ensureObject(structuredClone(config ?? defaultPlatformSecurityConfig()));
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.version = 1;
  nextConfig.meta.source = 'ningtang-openclaw-platform';
  nextConfig.meta.updatedAt = new Date().toISOString();
  nextConfig.security = normalizePlatformSecurityRecord(item);
  return nextConfig;
}

function applySecuritySyncToConfig(config: Record<string, any> | null, item: Record<string, any>) {
  const nextConfig = ensureObject(structuredClone(config ?? {}));
  nextConfig.gateway = ensureObject(nextConfig.gateway);
  nextConfig.tools = ensureObject(nextConfig.tools);
  nextConfig.gateway.auth = ensureObject(nextConfig.gateway.auth);

  const parsedPort = Number(item.port || nextConfig.gateway.port || 18789);
  nextConfig.gateway.port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 18789;
  nextConfig.gateway.bind = normalizeString(item.accessStrategy) === 'lan' ? '0.0.0.0' : 'loopback';
  nextConfig.tools.profile = safeToolProfile(item.toolProfile || nextConfig.tools.profile);
  nextConfig.gateway.auth.mode = normalizeString(item.authMode || nextConfig.gateway.auth.mode || 'token') === 'none'
    ? 'none'
    : 'token';

  const sandboxMode = safeSandboxMode(item.sandboxMode);
  if (sandboxMode === 'off') {
    delete nextConfig.sandbox;
  } else {
    nextConfig.sandbox = ensureObject(nextConfig.sandbox);
    nextConfig.sandbox.mode = sandboxMode;
  }

  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.lastTouchedAt = new Date().toISOString();
  return nextConfig;
}

function applyModelsSyncToConfig(
  config: Record<string, any>,
  services: Array<Record<string, any>>
) {
  const nextConfig = structuredClone(config);
  nextConfig.models = ensureObject(nextConfig.models);
  nextConfig.models.providers = ensureObject(nextConfig.models.providers);
  nextConfig.auth = ensureObject(nextConfig.auth);
  nextConfig.auth.profiles = ensureObject(nextConfig.auth.profiles);

  const nextProviders: Record<string, any> = {};
  const nextProfiles: Record<string, any> = { ...nextConfig.auth.profiles };

  for (const service of services) {
    const providerKey = normalizeString(service.pid || service.id);
    if (!providerKey) {
      continue;
    }
    const existingProvider = ensureObject(nextConfig.models.providers[providerKey]);
    const models = normalizeStringArray(service.models).map((modelId) => {
      const existingModel = Array.isArray(existingProvider.models)
        ? existingProvider.models.find((item: any) => String(item?.id ?? '') === modelId)
        : null;
      return {
        ...(existingModel && typeof existingModel === 'object' ? existingModel : {}),
        id: modelId,
        name: String(existingModel?.name ?? modelId)
      };
    });

    const nextProvider = {
      ...existingProvider,
      baseUrl: normalizeString(service.endpoint),
      api: providerApiFromApiType(service.apiType),
      models
    };

    const apiKey = normalizeString(service.apiKey);
    if (apiKey) {
      nextProvider.apiKey = apiKey;
    } else if (typeof existingProvider.apiKey === 'string' && existingProvider.apiKey.trim()) {
      nextProvider.apiKey = existingProvider.apiKey;
    } else {
      delete nextProvider.apiKey;
    }

    nextProviders[providerKey] = nextProvider;

    const existingProfileEntry = Object.entries(nextProfiles).find(
      ([, value]) => ensureObject(value).provider === providerKey
    );
    const profileId = existingProfileEntry?.[0] ?? `${providerKey}:default`;
    nextProfiles[profileId] = {
      ...ensureObject(existingProfileEntry?.[1]),
      provider: providerKey,
      mode: 'api_key'
    };
  }

  for (const [profileId, value] of Object.entries(nextProfiles)) {
    const provider = String(ensureObject(value).provider ?? '');
    if (provider && !nextProviders[provider]) {
      delete nextProfiles[profileId];
    }
  }

  nextConfig.models.mode = nextConfig.models.mode ?? 'merge';
  nextConfig.models.providers = nextProviders;
  nextConfig.auth.profiles = nextProfiles;
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.lastTouchedAt = new Date().toISOString();
  return nextConfig;
}

function buildChannelAccountConfig(
  typeKey: string,
  existingAccount: Record<string, any>,
  channel: Record<string, any>
) {
  const secret = normalizeString(channel.secret);
  if (typeKey === 'feishu') {
    return {
      ...existingAccount,
      appId: normalizeString(channel.botId),
      appSecret: secret || String(existingAccount.appSecret ?? '')
    };
  }
  if (typeKey === 'wechat_work') {
    return {
      ...existingAccount,
      corpId: normalizeString(channel.botId),
      secret: secret || String(existingAccount.secret ?? '')
    };
  }
  if (typeKey === 'dingtalk') {
    const nextAccount = {
      ...existingAccount,
      clientId: normalizeString(channel.botId),
      clientSecret: secret || String(existingAccount.clientSecret ?? '')
    };
    if (normalizeString(channel.corpId)) {
      nextAccount.corpId = normalizeString(channel.corpId);
    }
    if (normalizeString(channel.channelAgentId)) {
      nextAccount.agentId = normalizeString(channel.channelAgentId);
    }
    return nextAccount;
  }
  if (typeKey === 'qq_bot') {
    return {
      ...existingAccount,
      appId: normalizeString(channel.botId),
      appSecret: secret || String(existingAccount.appSecret ?? '')
    };
  }
  return {
    ...existingAccount
  };
}

function applyChannelsSyncToConfig(
  config: Record<string, any>,
  payloadChannels: Array<Record<string, any>>,
  payloadPlugins: Array<Record<string, any>>
) {
  const nextConfig = structuredClone(config);
  nextConfig.channels = ensureObject(nextConfig.channels);
  nextConfig.plugins = ensureObject(nextConfig.plugins);
  nextConfig.plugins.entries = ensureObject(nextConfig.plugins.entries);

  const grouped = new Map<string, Array<Record<string, any>>>();
  for (const channel of payloadChannels) {
    const typeKey = channelLabelToKey(channel.type || channel.typeKey);
    if (!typeKey) {
      continue;
    }
    if (!grouped.has(typeKey)) {
      grouped.set(typeKey, []);
    }
    grouped.get(typeKey)?.push(channel);
  }

  const knownPluginKeys = new Set<string>([
    ...payloadPlugins.map((item) => sanitizeChannelTypeKey(item.key)),
    ...grouped.keys()
  ]);

  for (const typeKey of knownPluginKeys) {
    const existingChannelConfig = ensureObject(nextConfig.channels[typeKey]);
    const channelItems = grouped.get(typeKey) ?? [];
    const defaultChannel = channelItems.find((item) => item.isDefault) ?? channelItems[0];

    if (channelItems.length === 0) {
      const preserved = { ...existingChannelConfig, enabled: false, accounts: {} };
      if (Object.keys(preserved).length) {
        nextConfig.channels[typeKey] = preserved;
      } else {
        delete nextConfig.channels[typeKey];
      }
      nextConfig.plugins.entries[typeKey] = {
        ...ensureObject(nextConfig.plugins.entries[typeKey]),
        enabled: payloadPlugins.some(
          (item) => sanitizeChannelTypeKey(item.key) === typeKey && item.installed
        )
      };
      continue;
    }

    const nextAccounts: Record<string, any> = {};
    const existingAccounts = ensureObject(existingChannelConfig.accounts);
    for (const channel of channelItems) {
      const accountKey =
        normalizeString(channel.accountKey) ||
        (channel.isDefault ? 'main' : normalizeString(channel.botId).replace(/[^a-z0-9_-]+/gi, '-')) ||
        normalizeString(channel.id);
      nextAccounts[accountKey] = buildChannelAccountConfig(
        typeKey,
        ensureObject(existingAccounts[accountKey]),
        channel
      );
    }

    nextConfig.channels[typeKey] = {
      ...existingChannelConfig,
      enabled: channelItems.some((item) => String(item.status ?? 'enabled') === 'enabled'),
      defaultAccount:
        normalizeString(defaultChannel?.accountKey) ||
        (defaultChannel?.isDefault ? 'main' : Object.keys(nextAccounts)[0]),
      accounts: nextAccounts
    };

    nextConfig.plugins.entries[typeKey] = {
      ...ensureObject(nextConfig.plugins.entries[typeKey]),
      enabled: payloadPlugins.some(
        (item) => sanitizeChannelTypeKey(item.key) === typeKey && item.installed
      )
    };
  }

  const nextBindings = payloadChannels.flatMap((channel) => {
    const typeKey = channelLabelToKey(channel.type || channel.typeKey);
    const accountKey = normalizeString(channel.accountKey);
    const bindings = Array.isArray(channel.bindings) ? channel.bindings : [];
    return bindings
      .filter((binding: any) => binding?.enabled !== false && normalizeString(binding?.agentId))
      .map((binding: any) => {
        const matchType = normalizeString(binding.matchType || 'default');
        const matchValue = normalizeString(binding.matchValue);
        const match: Record<string, any> = { channel: typeKey };
        if (accountKey && !channel.isDefault) {
          match.accountId = accountKey;
        }
        if (matchType === 'peer' && matchValue) {
          match.peer = { kind: 'direct', id: matchValue };
        }
        if (matchType === 'group' && matchValue) {
          match.peer = { kind: 'group', id: matchValue };
        }
        return {
          agentId: normalizeString(binding.agentId),
          match
        };
      });
  });

  nextConfig.bindings = nextBindings;
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.lastTouchedAt = new Date().toISOString();
  return nextConfig;
}

async function ensureAgentFilesystem(agentId: string, agentDir: string) {
  const baseAgentRoot = path.join(openClawAgentsPath, agentId);
  await fs.mkdir(baseAgentRoot, { recursive: true });
  await fs.mkdir(path.join(baseAgentRoot, 'sessions'), { recursive: true });
  if (agentDir) {
    await fs.mkdir(agentDir, { recursive: true });
  }
}

function applyAgentsSyncToConfig(
  config: Record<string, any>,
  payloadAgents: Array<Record<string, any>>
) {
  const nextConfig = structuredClone(config);
  nextConfig.agents = ensureObject(nextConfig.agents);

  const normalizedAgents = payloadAgents.map((agent, index) => {
    const existing =
      Array.isArray(nextConfig.agents.list)
        ? nextConfig.agents.list.find((item: any) => String(item?.id ?? '') === String(agent.id ?? ''))
        : null;
    const entry = { ...ensureObject(existing) };
    entry.id = normalizeString(agent.id);
    entry.default =
      payloadAgents.some((candidate) => candidate.isDefault) ? Boolean(agent.isDefault) : index === 0;
    if (normalizeString(agent.name)) {
      entry.name = normalizeString(agent.name);
    } else {
      delete entry.name;
    }
    if (normalizeString(agent.workspace)) {
      entry.workspace = normalizeString(agent.workspace);
    } else {
      delete entry.workspace;
    }
    if (normalizeString(agent.agentDir)) {
      entry.agentDir = normalizeString(agent.agentDir);
    } else {
      delete entry.agentDir;
    }

    const primaryModel = normalizeString(agent.modelPrimary);
    const fallbackModels = normalizeStringArray(agent.modelFallbacks);
    if (primaryModel || fallbackModels.length) {
      entry.model = fallbackModels.length
        ? { primary: primaryModel, fallbacks: fallbackModels }
        : primaryModel;
    } else {
      delete entry.model;
    }

    const paramsText = normalizeString(agent.params);
    if (paramsText) {
      entry.params = JSON.parse(paramsText);
    } else {
      delete entry.params;
    }

    const identity = {
      name: normalizeString(agent.identityName),
      theme: normalizeString(agent.identityTheme),
      emoji: normalizeString(agent.identityEmoji),
      avatar: normalizeString(agent.identityAvatar)
    };
    if (Object.values(identity).some(Boolean)) {
      entry.identity = Object.fromEntries(
        Object.entries(identity).filter(([, value]) => Boolean(value))
      );
    } else {
      delete entry.identity;
    }

    const mentionPatterns = normalizeStringArray(agent.groupMentionPatterns);
    if (mentionPatterns.length) {
      entry.groupChat = { ...(ensureObject(entry.groupChat)), mentionPatterns };
    } else {
      delete entry.groupChat;
    }

    if (normalizeString(agent.runtimeType) === 'acp') {
      entry.runtime = {
        type: 'acp',
        acp: {
          agent: normalizeString(agent.runtimeAcpAgent),
          backend: normalizeString(agent.runtimeAcpBackend),
          mode: normalizeString(agent.runtimeAcpMode) || 'persistent',
          cwd: normalizeString(agent.runtimeAcpCwd)
        }
      };
    } else {
      entry.runtime = { type: 'embedded' };
    }

    const allowAgents = normalizeStringArray(agent.subagentAllowAgents);
    const subagentModel = normalizeString(agent.subagentModel);
    if (allowAgents.length || subagentModel) {
      entry.subagents = {};
      if (allowAgents.length) {
        entry.subagents.allowAgents = allowAgents;
      }
      if (subagentModel) {
        entry.subagents.model = subagentModel;
      }
    } else {
      delete entry.subagents;
    }

    entry.sandbox = {
      mode: safeSandboxMode(agent.sandboxMode),
      scope:
        agent.sandboxScope === 'session' || agent.sandboxScope === 'shared'
          ? agent.sandboxScope
          : 'agent',
      workspaceAccess:
        agent.sandboxWorkspaceAccess === 'none' ||
        agent.sandboxWorkspaceAccess === 'ro' ||
        agent.sandboxWorkspaceAccess === 'rw'
          ? agent.sandboxWorkspaceAccess
          : 'rw'
    };

    entry.tools = {
      profile: safeToolProfile(agent.toolProfile),
      allow: normalizeStringArray(agent.toolAllow),
      deny: normalizeStringArray(agent.toolDeny),
      elevated: {
        enabled: Boolean(agent.toolsElevatedEnabled)
      }
    };

    return entry;
  });

  nextConfig.agents.list = normalizedAgents;
  nextConfig.meta = ensureObject(nextConfig.meta);
  nextConfig.meta.lastTouchedAt = new Date().toISOString();
  return nextConfig;
}

async function runOpenClawSync(
  reason: string,
  update: (config: Record<string, any>) => Promise<Record<string, any>> | Record<string, any>,
  readback: () => Promise<{
    signature: string;
    mismatchFields?: string[];
    updatedAt?: string;
  }>,
  expectedSignature: string,
  successMessage: string
) {
  const current = await readOpenClawConfigUnsafe();
  const backupPath = await backupOpenClawConfig(current.raw, reason);
  const nextConfig = await update(current.config);

  try {
    await writeOpenClawConfigUnsafe(nextConfig);
    const validation = await validateOpenClawConfig();
    if (!validation.valid) {
      throw new Error(validation.error || 'OpenClaw 配置校验失败');
    }

    const readbackResult = await readback();
    if (readbackResult.signature !== expectedSignature) {
      throw new Error('回读校验未通过');
    }

    return {
      ok: true,
      message: successMessage,
      updatedAt: readbackResult.updatedAt || normalizeTimestamp(new Date()),
      backupPath,
      readbackMatched: true,
      mismatchFields: readbackResult.mismatchFields ?? [],
      validation
    } satisfies OpenClawSyncResult;
  } catch (error) {
    await restoreOpenClawConfigFromBackup(backupPath);
    const restoredValidation = await validateOpenClawConfig();
    throw Object.assign(
      new Error(error instanceof Error ? error.message : 'OpenClaw 同步失败'),
      {
        backupPath,
        validation: restoredValidation
      }
    );
  }
}

async function readJsonBody(req: NodeJS.ReadableStream) {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.from(chunk));
  }
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
}

export default defineConfig({
  plugins: [
    vue(),
    {
      name: 'local-action-runner',
      configureServer(server) {
        ensurePlatformSchedulerStarted();
        server.middlewares.use('/__local/models', async (req, res) => {
          try {
            const body = req.method === 'POST' ? await readJsonBody(req) : {};

            if (req.method === 'POST' && req.url === '/list') {
              const endpoint = String(body.endpoint ?? '').trim();
              const apiType = String(body.apiType ?? 'openai').trim();
              const apiKey = String(body.apiKey ?? '').trim();

              if (!endpoint) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '连接地址不能为空' }));
                return;
              }

              if (!/^https?:\/\//i.test(endpoint)) {
                res.statusCode = 400;
                res.end(
                  JSON.stringify({ ok: false, error: '连接地址格式不正确，请输入 http 或 https 地址' })
                );
                return;
              }

              if (!apiKey) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '请填写 API Key 后再获取模型清单' }));
                return;
              }

              const headers = buildModelApiHeaders(apiType, apiKey);
              const payload = await fetchRemoteJson(buildApiUrl(endpoint, '/models'), {
                method: 'GET',
                headers
              });
              const models = Array.from(new Set(extractModelIds(payload))).sort((a, b) =>
                a.localeCompare(b)
              );

              if (!models.length) {
                res.statusCode = 400;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: '远端服务已响应，但未返回可识别的模型列表'
                  })
                );
                return;
              }

              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  models,
                  provider: apiType,
                  endpoint
                })
              );
              return;
            }

            if (req.method === 'POST' && req.url === '/test') {
              const endpoint = String(body.endpoint ?? '').trim();
              const apiType = String(body.apiType ?? 'openai').trim();
              const models = Array.isArray(body.models)
                ? body.models.map((item) => String(item).trim()).filter(Boolean)
                : [];
              const apiKey = String(body.apiKey ?? '').trim();

              if (!endpoint) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '连接地址不能为空' }));
                return;
              }

              if (!/^https?:\/\//i.test(endpoint)) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '连接地址格式不正确，请输入 http 或 https 地址' }));
                return;
              }

              if (!models.length) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '请至少添加一个模型后再测试' }));
                return;
              }

              if (!apiKey) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '请填写 API Key 后再测试' }));
                return;
              }

              const headers = buildModelApiHeaders(apiType, apiKey);
              const testedModels: string[] = [];

              for (const model of models) {
                if (apiType === 'anthropic') {
                  await fetchRemoteJson(buildApiUrl(endpoint, '/messages'), {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                      model,
                      max_tokens: 1,
                      messages: [{ role: 'user', content: 'ping' }]
                    }),
                    timeoutMs: 30000
                  });
                } else {
                  await fetchRemoteJson(buildApiUrl(endpoint, '/chat/completions'), {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                      model,
                      messages: [{ role: 'user', content: 'ping' }],
                      max_tokens: 1,
                      stream: false
                    }),
                    timeoutMs: 30000
                  });
                }
                testedModels.push(model);
              }

              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  message: `测试通过：已成功校验 ${testedModels.length} 个模型`,
                  testedModels,
                  provider: apiType,
                  endpoint
                })
              );
              return;
            }

            if (req.method === 'POST' && req.url === '/assistant-uploads') {
              const sessionId = normalizeString(body.sessionId) || 'assistant-unsorted';
              const kind = normalizeUploadKind(normalizeString(body.kind));
              const files = Array.isArray(body.files) ? (body.files as AssistantLocalUploadBody[]) : [];
              const uploadConfigPayload = await readUploadStorageConfig();
              const uploadConfig = uploadConfigPayload.config;
              const uploadDir = resolveLocalUploadStorageDirectory(
                uploadConfig,
                'assistant-admin',
                'ningtang-assistant',
                sessionId
              );
              const uploadRoot = resolveUploadRootPath(uploadConfig);

              if (!uploadConfig.enabled) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '上传存储当前未启用' }));
                return;
              }

              if (!files.length) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '请至少选择一个文件后再上传' }));
                return;
              }

              await fs.mkdir(uploadDir, { recursive: true });

              const items = [];
              for (const file of files) {
                const name = normalizeString(file.name) || `upload-${Date.now()}`;
                const base64 = normalizeString(file.base64);
                const size = Number(file.size ?? 0) || 0;
                const contentType = normalizeString(file.contentType) || contentTypeFromFilePath(name);
                if (!base64) {
                  throw new Error(`文件 ${name} 缺少内容`);
                }
                const maxBytes = uploadConfig.maxFileSizeMb * 1024 * 1024;
                if (size > maxBytes) {
                  throw new Error(`文件 ${name} 超过大小限制`);
                }

                const uploadId = `assist_upl_${Math.random().toString(16).slice(2, 14)}`;
                const storedName = resolveLocalStoredUploadName(uploadConfig, uploadId, name);
                const targetPath = path.resolve(uploadDir, storedName);
                if (!targetPath.startsWith(uploadRoot)) {
                  throw new Error('上传文件路径无效');
                }

                const buffer = Buffer.from(base64, 'base64');
                await fs.writeFile(targetPath, buffer);
                await appendUploadIndexEntry({
                  fileId: uploadId,
                  originalName: name,
                  storedName,
                  storedPath: targetPath,
                  agentId: 'ningtang-assistant',
                  userId: 'assistant-admin',
                  sessionId,
                  size: buffer.byteLength,
                  mimeType: contentType
                });
                const extractedText = await readUploadTextExcerpt(targetPath, contentType, name);
                items.push({
                  uploadId,
                  kind,
                  name,
                  size: buffer.byteLength,
                  sizeLabel: formatBytes(buffer.byteLength),
                  contentType,
                  storedName,
                  storedPath: targetPath,
                  status: 'stored',
                  extractedTextAvailable: Boolean(extractedText)
                });
              }

              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: true, items }));
              return;
            }

            if (req.method === 'POST' && req.url === '/chat') {
              const endpoint = String(body.endpoint ?? '').trim();
              const apiType = String(body.apiType ?? 'openai').trim();
              const apiKey = String(body.apiKey ?? '').trim();
              const model = String(body.model ?? '').trim();
              const temperature = Number(body.temperature ?? 0.3);
              const attachments = Array.isArray(body.attachments)
                ? body.attachments
                    .map((item) => ({
                      name: normalizeString(item?.name),
                      kind: normalizeUploadKind(normalizeString(item?.kind)),
                      contentType: normalizeString(item?.contentType),
                      storedPath: normalizeString(item?.storedPath)
                    }))
                    .filter((item) => item.storedPath)
                : [];
              const messages = Array.isArray(body.messages)
                ? body.messages
                    .map((item) => {
                      const role = String(item?.role ?? '').trim();
                      const content = String(item?.content ?? '').trim();
                      return {
                        role,
                        content
                      };
                    })
                    .filter((item) =>
                      (item.role === 'system' || item.role === 'user' || item.role === 'assistant') &&
                      item.content
                    )
                : [];

              if (!endpoint) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '连接地址不能为空' }));
                return;
              }

              if (!/^https?:\/\//i.test(endpoint)) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '连接地址格式不正确，请输入 http 或 https 地址' }));
                return;
              }

              if (!apiKey) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '请填写 API Key 后再发送消息' }));
                return;
              }

              if (!model) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '请选择模型后再发送消息' }));
                return;
              }

              if (!messages.length) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '消息内容不能为空' }));
                return;
              }

              const headers = buildModelApiHeaders(apiType, apiKey);
              let payload: Record<string, any> | null;
              const latestUserIndex = [...messages]
                .map((item, index) => ({ item, index }))
                .reverse()
                .find((entry) => entry.item.role === 'user')?.index ?? -1;

              if (apiType === 'anthropic') {
                const system = messages
                  .filter((item) => item.role === 'system')
                  .map((item) => item.content)
                  .join('\n\n')
                  .trim();
                const anthropicMessages = await Promise.all(
                  messages
                    .filter((item) => item.role === 'user' || item.role === 'assistant')
                    .map(async (item, filteredIndex) => {
                      const originalIndex = messages.findIndex((candidate) => candidate === item);
                      const isLatestUser = item.role === 'user' && originalIndex === latestUserIndex;
                      const augmentedText = isLatestUser
                        ? await buildAttachmentAugmentedText(item.content, attachments)
                        : item.content;
                      const contentBlocks: Array<Record<string, any>> = [{ type: 'text', text: augmentedText }];
                      if (isLatestUser) {
                        for (const attachment of attachments) {
                          if (!isImageUpload(attachment.contentType, attachment.name)) {
                            continue;
                          }
                          const dataUrl = await encodeUploadImageDataUrl(
                            attachment.storedPath,
                            attachment.contentType
                          );
                          if (!dataUrl) {
                            continue;
                          }
                          const [meta, data] = dataUrl.split(',', 2);
                          const mediaType = /data:([^;]+);base64/i.exec(meta)?.[1] || 'image/png';
                          contentBlocks.push({
                            type: 'image',
                            source: {
                              type: 'base64',
                              media_type: mediaType,
                              data
                            }
                          });
                        }
                      }
                      return {
                        role: item.role,
                        content: contentBlocks
                      };
                    })
                );

                payload = await fetchRemoteJson(buildApiUrl(endpoint, '/messages'), {
                  method: 'POST',
                  headers,
                  body: JSON.stringify({
                    model,
                    system: system || undefined,
                    messages: anthropicMessages,
                    temperature: Number.isFinite(temperature) ? temperature : 0.3,
                    max_tokens: 2048
                  }),
                  timeoutMs: 90000
                });
              } else {
                const openAiMessages = await Promise.all(
                  messages.map(async (item, index) => {
                    if (item.role !== 'user' || index !== latestUserIndex) {
                      return item;
                    }
                    const augmentedText = await buildAttachmentAugmentedText(item.content, attachments);
                    const imageParts = await Promise.all(
                      attachments
                        .filter((attachment) => isImageUpload(attachment.contentType, attachment.name))
                        .map(async (attachment) => {
                          const dataUrl = await encodeUploadImageDataUrl(
                            attachment.storedPath,
                            attachment.contentType
                          );
                          return dataUrl
                            ? {
                                type: 'image_url',
                                image_url: {
                                  url: dataUrl
                                }
                              }
                            : null;
                        })
                    );
                    return {
                      role: item.role,
                      content: [
                        {
                          type: 'text',
                          text: augmentedText
                        },
                        ...imageParts.filter(Boolean)
                      ]
                    };
                  })
                );

                payload = await fetchRemoteJson(buildApiUrl(endpoint, '/chat/completions'), {
                  method: 'POST',
                  headers,
                  body: JSON.stringify({
                    model,
                    messages: openAiMessages,
                    temperature: Number.isFinite(temperature) ? temperature : 0.3,
                    stream: false
                  }),
                  timeoutMs: 90000
                });
              }

              const result = extractRemoteAssistantText(apiType, payload);
              if (!result.content) {
                res.statusCode = 502;
                res.end(JSON.stringify({ ok: false, error: '远端模型已响应，但未返回可识别的文本内容' }));
                return;
              }

              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  content: result.content,
                  provider: apiType,
                  endpoint,
                  model,
                  finishReason: result.finishReason
                })
              );
              return;
            }

            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: 'Not found' }));
          } catch (error) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                ok: false,
                error: error instanceof Error ? error.message : 'Unknown error'
              })
            );
          }
        });

        server.middlewares.use('/__local/actions', async (req, res) => {
          try {
            if (req.method === 'GET') {
              const data = await readActionsConfig();
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
              return;
            }

            const body = req.method === 'POST' ? await readJsonBody(req) : {};

            if (req.method === 'POST' && req.url === '/run') {
              const data = await readActionsConfig();
              const action = data.actions.find((item) => item.id === body.id);
              if (!action) {
                res.statusCode = 404;
                res.end(JSON.stringify({ ok: false, error: 'Action not found' }));
                return;
              }
              if (!action.command?.trim()) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: 'Action command is empty' }));
                return;
              }
              const { stdout, stderr } = await execAsync(action.command, {
                cwd: process.cwd(),
                maxBuffer: 1024 * 1024
              });
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: true, stdout, stderr }));
              return;
            }

            if (req.method === 'POST' && req.url === '/update') {
              const data = await readActionsConfig();
              const action = data.actions.find((item) => item.id === body.id);
              if (!action) {
                res.statusCode = 404;
                res.end(JSON.stringify({ ok: false, error: 'Action not found' }));
                return;
              }
              action.command = String(body.command ?? '');
              await writeActionsConfig(data);
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: true }));
              return;
            }

            if (req.method === 'GET' && req.url === '/service') {
              const data = await readActionsConfig();
              let running = false;
              let statusOutput = '';
              if (data.service.statusCommand?.trim()) {
                try {
                  const { stdout, stderr } = await execAsync(data.service.statusCommand, {
                    cwd: process.cwd(),
                    maxBuffer: 1024 * 1024
                  });
                  running = true;
                  statusOutput = [stdout, stderr].filter(Boolean).join('\n');
                } catch (error) {
                  running = false;
                  if (error instanceof Error) {
                    statusOutput = error.message;
                  }
                }
              }
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  service: data.service,
                  running,
                  statusOutput
                })
              );
              return;
            }

            res.statusCode = 404;
            res.end(JSON.stringify({ ok: false, error: 'Not found' }));
          } catch (error) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                ok: false,
                error: error instanceof Error ? error.message : 'Unknown error'
              })
            );
          }
        });

        // Helper to proxy requests to the backend server
        async function proxyToBackend(req: any, res: any, path: string) {
          return new Promise<void>((resolve) => {
            const options = {
              hostname: '127.0.0.1',
              port: 18794,
              path: path,
              method: req.method,
              headers: {
                ...req.headers,
                host: '127.0.0.1:18794'
              }
            };

            const proxyReq = http.request(options, (proxyRes) => {
              res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
              proxyRes.pipe(res);
              proxyRes.on('end', () => resolve());
            });

            proxyReq.on('error', () => {
              resolve();
            });

            if (req.method === 'POST') {
              req.pipe(proxyReq);
            } else {
              proxyReq.end();
            }
          });
        }

        server.middlewares.use('/__local/openclaw', async (req, res, next) => {
          try {
            // Try proxying to backend first
            const backendAvailable = await new Promise<boolean>((resolve) => {
              const check = http.request({ hostname: '127.0.0.1', port: 18794, path: '/api/health', method: 'GET', timeout: 500 }, (res) => {
                resolve(res.statusCode === 200);
              });
              check.on('error', () => resolve(false));
              check.on('timeout', () => { check.destroy(); resolve(false); });
              check.end();
            });

            if (backendAvailable) {
              await proxyToBackend(req, res, '/__local/openclaw' + req.url);
              return;
            }

            const body = req.method === 'POST' ? await readJsonBody(req) : {};

            if (req.method === 'GET' && req.url === '/runtime') {
              const actionConfig = await readActionsConfig();
              const [configPayload, healthResult, gatewayResult] = await Promise.all([
                readOpenClawConfig(),
                execCommand('openclaw health'),
                execCommand('openclaw gateway status')
              ]);

              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  ...(await buildOpenClawRuntimeSummary(
                    actionConfig.service,
                    configPayload,
                    healthResult,
                    gatewayResult
                  ))
                })
              );
              return;
            }

            if (req.method === 'GET' && req.url === '/config') {
              const configPayload = await readOpenClawConfig();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: configPayload.ok,
                  path: configPayload.path,
                  updatedAt: configPayload.updatedAt,
                  raw: configPayload.raw,
                  config: configPayload.config,
                  error: 'error' in configPayload ? configPayload.error : '',
                  summary: buildOpenClawConfigSummary(configPayload.config)
                })
              );
              return;
            }

            if (req.method === 'GET' && req.url === '/plugins') {
              const result = await execCommand('openclaw plugins list --json');
              const parsed = parseCommandJsonOutput<{ plugins?: Array<Record<string, any>> }>(
                result.output || result.stdout || ''
              );
              const plugins = (parsed?.plugins ?? [])
                .map((item) => ({
                  id: String(item.id ?? ''),
                  name: String(item.name ?? item.id ?? ''),
                  enabled: item.enabled !== false,
                  status: String(item.status ?? ''),
                  version: String(item.version ?? ''),
                  channelIds: Array.isArray(item.channelIds)
                    ? item.channelIds.map((entry: unknown) => String(entry))
                    : []
                }));
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: result.ok,
                  items: plugins,
                  command: 'openclaw plugins list --json',
                  error: result.ok ? '' : result.stderr || result.output || 'Plugin inventory load failed'
                })
              );
              return;
            }

            if (req.method === 'GET' && req.url === '/agents') {
              const configPayload = await readOpenClawConfig();
              const agentsPayload = await buildOpenClawAgentsSummary(configPayload);
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(agentsPayload));
              return;
            }

            if (req.method === 'GET' && req.url === '/sessions') {
              const sessionsPayload = await buildOpenClawSessionsSummary();
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(sessionsPayload));
              return;
            }

            if (req.method === 'GET' && req.url === '/diagnostics') {
              const diagnosticsPayload = await buildOpenClawDiagnosticsSummary();
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(diagnosticsPayload));
              return;
            }

            if (req.method === 'GET' && req.url === '/storage') {
              const storagePayload = await buildOpenClawStorageSummary();
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(storagePayload));
              return;
            }

            if (req.method === 'GET' && req.url?.startsWith('/upload-file?')) {
              const requestUrl = new URL(req.url, 'http://127.0.0.1');
              const realPath = await resolveSafeUploadPath(requestUrl.searchParams.get('path') ?? '');
              const fileBuffer = await fs.readFile(realPath);
              res.statusCode = 200;
              res.setHeader('Content-Type', contentTypeFromFilePath(realPath));
              res.setHeader('Content-Disposition', `inline; filename="${path.basename(realPath)}"`);
              res.end(fileBuffer);
              return;
            }

            if (req.method === 'POST' && req.url === '/storage/action') {
              const result = await runOpenClawStorageAction(normalizeString(body.action), body);
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: result.ok, ...result }));
              return;
            }

            if (req.method === 'POST' && req.url === '/storage/upload-config') {
              const current = await readUploadStorageConfig();
              const nextConfig = normalizeUploadStorageConfig({
                ...current.config,
                ...ensureObject(body)
              });
              const writeResult = await writeUploadStorageConfigUnsafe(nextConfig);
              const uploadStorage = await inspectUploadStorage();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  path: openClawUploadStoragePath,
                  updatedAt: normalizeTimestamp(new Date()),
                  config: writeResult.config,
                  uploadStorage
                })
              );
              return;
            }

            if (req.method === 'POST' && req.url === '/storage/backup-config') {
              const current = await readBackupRuntimeConfig();
              const nextConfig = normalizeBackupRuntimeConfig({
                ...current.config,
                ...ensureObject(body)
              });
              const writeResult = await writeBackupRuntimeConfigUnsafe(nextConfig);
              const storagePayload = await buildOpenClawStorageSummary();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  path: openClawBackupRuntimePath,
                  updatedAt: normalizeTimestamp(new Date()),
                  config: writeResult.config,
                  backupRuntime: storagePayload.backupRuntime,
                  backupHistory: storagePayload.backupHistory
                })
              );
              return;
            }

            if (req.method === 'GET' && req.url === '/platform-models') {
              const payload = await readPlatformModelsConfig();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: payload.ok,
                  path: payload.path,
                  updatedAt: payload.updatedAt,
                  raw: payload.raw,
                  config: payload.config,
                  items: payload.items,
                  error: 'error' in payload ? payload.error : ''
                })
              );
              return;
            }

            if (req.method === 'GET' && req.url === '/platform-channels') {
              const payload = await readPlatformChannelsConfig();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: payload.ok,
                  path: payload.path,
                  updatedAt: payload.updatedAt,
                  raw: payload.raw,
                  config: payload.config,
                  items: payload.items,
                  plugins: payload.plugins,
                  error: 'error' in payload ? payload.error : ''
                })
              );
              return;
            }

            if (req.method === 'GET' && req.url?.startsWith('/platform-channels/targets')) {
              const requestUrl = new URL(req.url, 'http://127.0.0.1');
              const channelType = normalizeString(requestUrl.searchParams.get('channelType'));
              if (!channelType) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: false,
                    updatedAt: '',
                    channelType: '',
                    accountId: '',
                    items: [],
                    error: 'channelType is required'
                  })
                );
                return;
              }

              const payload = await listPlatformChannelTargets({
                channelType,
                accountId: normalizeString(requestUrl.searchParams.get('accountId')) || undefined,
                query: normalizeString(requestUrl.searchParams.get('query')) || undefined
              });
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(payload));
              return;
            }

            if (req.method === 'GET' && req.url === '/platform-agents') {
              const payload = await readPlatformAgentsConfig();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: payload.ok,
                  path: payload.path,
                  updatedAt: payload.updatedAt,
                  raw: payload.raw,
                  config: payload.config,
                  items: payload.items,
                  error: 'error' in payload ? payload.error : ''
                })
              );
              return;
            }

            if (req.method === 'GET' && req.url === '/platform-scheduler') {
              const payload = await buildPlatformSchedulerSnapshot();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: payload.ok,
                  path: payload.path,
                  updatedAt: payload.updatedAt,
                  config: payload.config,
                  jobs: payload.jobs,
                  runs: payload.runs,
                  heartbeats: payload.heartbeats,
                  openClawMirror: payload.openClawMirror,
                  openClawStatusLabel: payload.openClawStatusLabel,
                  summary: payload.summary
                })
              );
              return;
            }

            if (req.method === 'GET' && req.url === '/platform-scheduler/openclaw') {
              const payload = await readOpenClawCronMirror();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: payload.ok,
                  updatedAt: payload.updatedAt,
                  items: payload.items,
                  statusLabel: payload.statusLabel,
                  enabled: payload.enabled,
                  issues: payload.issues,
                  error: payload.error
                })
              );
              return;
            }

            if (req.method === 'GET' && req.url === '/platform-scheduler/diagnostics') {
              const payload = await buildPlatformSchedulerDiagnosticsSummary();
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(payload));
              return;
            }

            if (req.method === 'GET' && req.url === '/platform-security') {
              const payload = await readPlatformSecurityConfig();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: payload.ok,
                  path: payload.path,
                  updatedAt: payload.updatedAt,
                  raw: payload.raw,
                  config: payload.config,
                  security: payload.security,
                  error: 'error' in payload ? payload.error : ''
                })
              );
              return;
            }

            if (req.method === 'GET' && req.url === '/platform-security/runtime') {
              const runtime = await buildPlatformSecurityFromRuntime();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  path: `${openClawConfigPath} + ${backendApplicationConfigPath}`,
                  updatedAt: runtime.updatedAt,
                  raw: `# OpenClaw\n${runtime.openClawPayload.raw}\n# Backend application.yml\n${runtime.backendPayload.raw}`,
                  config: null,
                  security: runtime.security
                })
              );
              return;
            }

            if (req.method === 'POST' && req.url === '/platform-security/save') {
              const security = normalizePlatformSecurityRecord(ensureObject(body.security));
              const current = await readPlatformSecurityConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformSecurityConfig(), null, 2)}\n`,
                'platform-security-save',
                'platform-security'
              );
              const nextConfig = applyPlatformSecurityConfigSave(current.config, security);
              const expectedSignature = normalizeSecurityPayloadForCompare(nextConfig.security);

              try {
                await writePlatformSecurityConfigUnsafe(nextConfig);
                const readback = await readPlatformSecurityConfig();
                const readbackSignature = normalizeSecurityPayloadForCompare(readback.security);

                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: '已保存平台安全配置',
                    updatedAt: readback.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    security: readback.security
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformSecurityPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台安全配置保存失败'),
                  { backupPath }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-security/sync-from-runtime') {
              const current = await readPlatformSecurityConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformSecurityConfig(), null, 2)}\n`,
                'platform-security-sync-from-runtime',
                'platform-security'
              );
              const runtime = await buildPlatformSecurityFromRuntime();
              const nextConfig = applyPlatformSecurityConfigSave(current.config, runtime.security);
              const expectedSignature = normalizeSecurityPayloadForCompare(nextConfig.security);

              try {
                await writePlatformSecurityConfigUnsafe(nextConfig);
                const readback = await readPlatformSecurityConfig();
                const readbackSignature = normalizeSecurityPayloadForCompare(readback.security);
                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: '已从运行配置同步安全配置到平台',
                    updatedAt: readback.updatedAt || runtime.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    security: readback.security
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformSecurityPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台安全配置同步失败'),
                  { backupPath }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-security/import') {
              const current = await readPlatformSecurityConfig();
              const security = normalizePlatformSecurityRecord(ensureObject(current.config?.security));
              const expectedSignature = normalizeSecurityPayloadForCompare(security);
              const openClawCurrent = await readOpenClawConfigUnsafe();
              const backendCurrent = await readBackendApplicationConfigUnsafe();
              const backupPath = await backupPlatformSecurityRuntime(
                openClawCurrent.raw,
                backendCurrent.raw,
                'platform-security-import'
              );

              try {
                const nextOpenClawConfig = applySecuritySyncToConfig(openClawCurrent.config, security);
                const nextBackendRaw = applyBackendCorsAllowedOrigins(
                  backendCurrent.raw,
                  security.corsAllowedOrigins
                );
                await writeOpenClawConfigUnsafe(nextOpenClawConfig);
                await writeBackendApplicationConfigUnsafe(nextBackendRaw);

                const runtime = await buildPlatformSecurityFromRuntime();
                const readbackSignature = normalizeSecurityPayloadForCompare(runtime.security);
                const validation = await validateOpenClawConfig();
                if (readbackSignature !== expectedSignature) {
                  throw new Error('运行配置回读校验未通过');
                }
                if (!validation.valid) {
                  throw new Error(validation.error || 'OpenClaw 配置校验失败');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: '已从平台安全配置导入运行配置',
                    updatedAt: runtime.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    mismatchFields: [],
                    validation
                  })
                );
                return;
              } catch (error) {
                await restorePlatformSecurityRuntimeFromBackup(backupPath);
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '安全配置导入失败'),
                  {
                    backupPath,
                    validation: await validateOpenClawConfig()
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-security/restore') {
              const backupPath = await resolveSafeSyncArchivePath(normalizeString(body.backupPath));
              const currentOpenClaw = await readOpenClawConfigUnsafe();
              const currentBackend = await readBackendApplicationConfigUnsafe();
              const currentBackupPath = await backupPlatformSecurityRuntime(
                currentOpenClaw.raw,
                currentBackend.raw,
                'platform-security-restore'
              );

              try {
                await restorePlatformSecurityRuntimeFromBackup(backupPath);
                const runtime = await buildPlatformSecurityFromRuntime();
                const validation = await validateOpenClawConfig();
                if (!validation.valid) {
                  throw new Error(validation.error || '恢复后的 OpenClaw 配置校验失败');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: '已恢复导入前的运行安全配置',
                    updatedAt: runtime.updatedAt || normalizeTimestamp(new Date()),
                    backupPath: currentBackupPath,
                    restoredFrom: backupPath,
                    readbackMatched: true,
                    mismatchFields: [],
                    validation
                  })
                );
                return;
              } catch (error) {
                await restorePlatformSecurityRuntimeFromBackup(currentBackupPath);
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '运行安全配置恢复失败'),
                  {
                    backupPath: currentBackupPath,
                    validation: await validateOpenClawConfig()
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-models/save') {
              const service = ensureObject(body.service);
              const normalized = normalizePlatformModelRecord(service);
              const keepStoredKey = body.keepStoredKey !== false;
              if (!normalized.id || !normalized.pid || !normalized.endpoint || !normalized.name) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '模型 ID、PID、名称和连接地址不能为空' }));
                return;
              }

              const current = await readPlatformModelsConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformModelsConfig(), null, 2)}\n`,
                'platform-models-save',
                'platform-models'
              );
              const nextConfig = applyPlatformModelsConfigSave(current.config, service, keepStoredKey);
              const expectedSignature = normalizePlatformModelsForCompare(nextConfig.records);

              try {
                await writePlatformModelsConfigUnsafe(nextConfig);
                const readback = await readPlatformModelsConfig();
                const readbackSignature = normalizePlatformModelsForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : []
                );

                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `已保存 ${normalized.name}`,
                    updatedAt: readback.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    item: readback.items.find((item: Record<string, any>) => item.id === normalized.id) ?? null,
                    items: readback.items
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformModelsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台模型配置保存失败'),
                  {
                    backupPath
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-channels/save') {
              const channel = ensureObject(body.channel);
              const plugins = Array.isArray(body.plugins)
                ? (body.plugins as Array<Record<string, any>>)
                : [];
              const normalized = normalizePlatformChannelRecord(channel);
              if (!normalized.id || !normalized.typeKey || !normalized.name) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '渠道 ID、类型和名称不能为空' }));
                return;
              }

              const current = await readPlatformChannelsConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformChannelsConfig(), null, 2)}\n`,
                'platform-channels-save',
                'platform-channels'
              );
              const nextConfig = applyPlatformChannelsConfigSave(current.config, channel, plugins);
              const expectedSignature = normalizeChannelPayloadForCompare(
                Array.isArray(nextConfig.channels) ? nextConfig.channels : [],
                Array.isArray(nextConfig.plugins) ? nextConfig.plugins : []
              );

              try {
                await writePlatformChannelsConfigUnsafe(nextConfig);
                const readback = await readPlatformChannelsConfig();
                const readbackSignature = normalizeChannelPayloadForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : [],
                  Array.isArray(readback.plugins) ? (readback.plugins as Array<Record<string, any>>) : []
                );

                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `已保存 ${normalized.name}`,
                    updatedAt: readback.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    item: readback.items.find((item: Record<string, any>) => item.id === normalized.id) ?? null,
                    items: readback.items,
                    plugins: readback.plugins
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformChannelsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台渠道配置保存失败'),
                  {
                    backupPath
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-agents/save') {
              const agent = ensureObject(body.agent);
              const normalized = normalizePlatformAgentRecord(agent);
              if (!normalized.id) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: 'Agent ID 不能为空' }));
                return;
              }

              const current = await readPlatformAgentsConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformAgentsConfig(), null, 2)}\n`,
                'platform-agents-save',
                'platform-agents'
              );
              const nextConfig = applyPlatformAgentsConfigSave(current.config, agent);
              const expectedSignature = normalizeAgentPayloadForCompare(
                Array.isArray(nextConfig.records) ? nextConfig.records : []
              );

              try {
                await writePlatformAgentsConfigUnsafe(nextConfig);
                const readback = await readPlatformAgentsConfig();
                const readbackSignature = normalizeAgentPayloadForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : []
                );
                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `已保存 ${normalized.id}`,
                    updatedAt: readback.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    item: readback.items.find((item: Record<string, any>) => item.id === normalized.id) ?? null,
                    items: readback.items
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformAgentsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台 Agent 配置保存失败'),
                  { backupPath }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-scheduler/save') {
              const job = ensureObject(body.job);
              const normalized = normalizePlatformSchedulerJobRecord(job);
              const jobId = normalizeString(job.id) || createLocalId('job');
              if (!normalized.name || !normalized.agentId) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '任务名称和 Agent 不能为空' }));
                return;
              }

              const current = await readPlatformSchedulerJobsConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformSchedulerJobsConfig(), null, 2)}\n`,
                'platform-scheduler-save',
                'platform-scheduler'
              );
              const nextConfig = applyPlatformSchedulerJobsConfigSave(current.config, {
                ...job,
                id: jobId
              });
              const expectedSignature = normalizeSchedulerJobsForCompare(
                Array.isArray(nextConfig.records) ? nextConfig.records : []
              );

              try {
                await writePlatformSchedulerJobsConfigUnsafe(nextConfig);
                const readback = await readPlatformSchedulerJobsConfig();
                const readbackSignature = normalizeSchedulerJobsForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : []
                );
                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                const snapshot = await buildPlatformSchedulerSnapshot();
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `已保存任务 ${normalized.name}`,
                    updatedAt: snapshot.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    jobs: snapshot.jobs,
                    runs: snapshot.runs,
                    heartbeats: snapshot.heartbeats,
                    openClawMirror: snapshot.openClawMirror,
                    openClawStatusLabel: snapshot.openClawStatusLabel,
                    summary: snapshot.summary
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformSchedulerJobsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台定时任务保存失败'),
                  { backupPath }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-models/delete') {
              const modelId = normalizeString(body.id);
              if (!modelId) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '模型 ID 不能为空' }));
                return;
              }

              const current = await readPlatformModelsConfig();
              const target = Array.isArray(current.items)
                ? current.items.find((item: Record<string, any>) => item.id === modelId)
                : null;
              if (!target) {
                res.statusCode = 404;
                res.end(JSON.stringify({ ok: false, error: '模型服务不存在' }));
                return;
              }

              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformModelsConfig(), null, 2)}\n`,
                'platform-models-delete',
                'platform-models'
              );
              const nextConfig = applyPlatformModelsConfigDelete(current.config, modelId);
              const expectedSignature = normalizePlatformModelsForCompare(nextConfig.records);

              try {
                await writePlatformModelsConfigUnsafe(nextConfig);
                const readback = await readPlatformModelsConfig();
                const readbackSignature = normalizePlatformModelsForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : []
                );

                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `${target.name} 已删除`,
                    updatedAt: readback.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    item: null,
                    items: readback.items
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformModelsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台模型配置删除失败'),
                  {
                    backupPath
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-channels/delete') {
              const channelId = normalizeString(body.id);
              const plugins = Array.isArray(body.plugins)
                ? (body.plugins as Array<Record<string, any>>)
                : [];
              if (!channelId) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '渠道 ID 不能为空' }));
                return;
              }

              const current = await readPlatformChannelsConfig();
              const target = Array.isArray(current.items)
                ? current.items.find((item: Record<string, any>) => item.id === channelId)
                : null;
              if (!target) {
                res.statusCode = 404;
                res.end(JSON.stringify({ ok: false, error: '渠道账号不存在' }));
                return;
              }

              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformChannelsConfig(), null, 2)}\n`,
                'platform-channels-delete',
                'platform-channels'
              );
              const nextConfig = applyPlatformChannelsConfigDelete(current.config, channelId, plugins);
              const expectedSignature = normalizeChannelPayloadForCompare(
                Array.isArray(nextConfig.channels) ? nextConfig.channels : [],
                Array.isArray(nextConfig.plugins) ? nextConfig.plugins : []
              );

              try {
                await writePlatformChannelsConfigUnsafe(nextConfig);
                const readback = await readPlatformChannelsConfig();
                const readbackSignature = normalizeChannelPayloadForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : [],
                  Array.isArray(readback.plugins) ? (readback.plugins as Array<Record<string, any>>) : []
                );

                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `${target.name} 已删除`,
                    updatedAt: readback.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    item: null,
                    items: readback.items,
                    plugins: readback.plugins
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformChannelsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台渠道配置删除失败'),
                  {
                    backupPath
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-agents/delete') {
              const agentId = normalizeString(body.id);
              if (!agentId) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: 'Agent ID 不能为空' }));
                return;
              }

              const current = await readPlatformAgentsConfig();
              const target = Array.isArray(current.items)
                ? current.items.find((item: Record<string, any>) => item.id === agentId)
                : null;
              if (!target) {
                res.statusCode = 404;
                res.end(JSON.stringify({ ok: false, error: 'Agent 不存在' }));
                return;
              }

              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformAgentsConfig(), null, 2)}\n`,
                'platform-agents-delete',
                'platform-agents'
              );
              const nextConfig = applyPlatformAgentsConfigDelete(current.config, agentId);
              const expectedSignature = normalizeAgentPayloadForCompare(
                Array.isArray(nextConfig.records) ? nextConfig.records : []
              );

              try {
                await writePlatformAgentsConfigUnsafe(nextConfig);
                const readback = await readPlatformAgentsConfig();
                const readbackSignature = normalizeAgentPayloadForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : []
                );
                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `${target.id} 已删除`,
                    updatedAt: readback.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    item: null,
                    items: readback.items
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformAgentsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台 Agent 配置删除失败'),
                  { backupPath }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-scheduler/delete') {
              const jobId = normalizeString(body.id);
              if (!jobId) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '任务 ID 不能为空' }));
                return;
              }

              const current = await readPlatformSchedulerJobsConfig();
              const target = current.items.find((item) => item.id === jobId);
              if (!target) {
                res.statusCode = 404;
                res.end(JSON.stringify({ ok: false, error: '任务不存在' }));
                return;
              }

              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformSchedulerJobsConfig(), null, 2)}\n`,
                'platform-scheduler-delete',
                'platform-scheduler'
              );
              const nextConfig = applyPlatformSchedulerJobsConfigDelete(current.config, jobId);
              const expectedSignature = normalizeSchedulerJobsForCompare(
                Array.isArray(nextConfig.records) ? nextConfig.records : []
              );

              try {
                await writePlatformSchedulerJobsConfigUnsafe(nextConfig);
                const heartbeatPayload = await readPlatformHeartbeatsConfig();
                const nextHeartbeatConfig = ensureObject(
                  structuredClone(heartbeatPayload.config ?? defaultPlatformHeartbeatsConfig())
                );
                nextHeartbeatConfig.meta = ensureObject(nextHeartbeatConfig.meta);
                nextHeartbeatConfig.meta.version = 1;
                nextHeartbeatConfig.meta.source = 'ningtang-openclaw-platform';
                nextHeartbeatConfig.meta.updatedAt = new Date().toISOString();
                nextHeartbeatConfig.records = (Array.isArray(nextHeartbeatConfig.records)
                  ? nextHeartbeatConfig.records
                  : []
                )
                  .map((item, index) => normalizePlatformHeartbeatRecord(ensureObject(item), index))
                  .filter((item) => item.sourceJobId !== jobId);
                await writePlatformHeartbeatsConfigUnsafe(nextHeartbeatConfig);

                const readback = await readPlatformSchedulerJobsConfig();
                const readbackSignature = normalizeSchedulerJobsForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : []
                );
                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                const snapshot = await buildPlatformSchedulerSnapshot();
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `${target.name} 已删除`,
                    updatedAt: snapshot.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    jobs: snapshot.jobs,
                    runs: snapshot.runs,
                    heartbeats: snapshot.heartbeats,
                    openClawMirror: snapshot.openClawMirror,
                    openClawStatusLabel: snapshot.openClawStatusLabel,
                    summary: snapshot.summary
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformSchedulerJobsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台定时任务删除失败'),
                  { backupPath }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-scheduler/toggle') {
              const jobId = normalizeString(body.id);
              if (!jobId) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '任务 ID 不能为空' }));
                return;
              }

              const current = await readPlatformSchedulerJobsConfig();
              const target = current.items.find((item) => item.id === jobId);
              if (!target) {
                res.statusCode = 404;
                res.end(JSON.stringify({ ok: false, error: '任务不存在' }));
                return;
              }

              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformSchedulerJobsConfig(), null, 2)}\n`,
                'platform-scheduler-toggle',
                'platform-scheduler'
              );
              const nextConfig = applyPlatformSchedulerJobsConfigToggle(current.config, jobId);
              const expectedSignature = normalizeSchedulerJobsForCompare(
                Array.isArray(nextConfig.records) ? nextConfig.records : []
              );

              try {
                await writePlatformSchedulerJobsConfigUnsafe(nextConfig);
                const readback = await readPlatformSchedulerJobsConfig();
                const readbackSignature = normalizeSchedulerJobsForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : []
                );
                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                const snapshot = await buildPlatformSchedulerSnapshot();
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `${target.name} 已${target.enabled ? '暂停' : '启用'}`,
                    updatedAt: snapshot.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    jobs: snapshot.jobs,
                    runs: snapshot.runs,
                    heartbeats: snapshot.heartbeats,
                    openClawMirror: snapshot.openClawMirror,
                    openClawStatusLabel: snapshot.openClawStatusLabel,
                    summary: snapshot.summary
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformSchedulerJobsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台定时任务状态更新失败'),
                  { backupPath }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-scheduler/run-now') {
              const jobId = normalizeString(body.id);
              if (!jobId) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '任务 ID 不能为空' }));
                return;
              }

              const current = await readPlatformSchedulerJobsConfig();
              const target = current.items.find((item) => item.id === jobId);
              if (!target) {
                res.statusCode = 404;
                res.end(JSON.stringify({ ok: false, error: '任务不存在' }));
                return;
              }

              await executePlatformSchedulerJob(target, 'manual');
              const snapshot = await buildPlatformSchedulerSnapshot();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  message: `${target.name} 已执行一次`,
                  updatedAt: snapshot.updatedAt || normalizeTimestamp(new Date()),
                  backupPath: '',
                  readbackMatched: true,
                  jobs: snapshot.jobs,
                  runs: snapshot.runs,
                  heartbeats: snapshot.heartbeats,
                  openClawMirror: snapshot.openClawMirror,
                  openClawStatusLabel: snapshot.openClawStatusLabel,
                  summary: snapshot.summary
                })
              );
              return;
            }

            if (req.method === 'POST' && req.url === '/platform-scheduler/sync-from-openclaw') {
              const current = await readPlatformSchedulerJobsConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformSchedulerJobsConfig(), null, 2)}\n`,
                'platform-scheduler-sync-from-openclaw',
                'platform-scheduler'
              );
              const remote = await readOpenClawCronMirror();
              if (remote.source === 'unavailable') {
                throw Object.assign(new Error(remote.error || 'OpenClaw cron 列表读取失败'), {
                  backupPath,
                  validation: {
                    valid: false,
                    path: 'openclaw cron list',
                    error: remote.error || remote.issues.join('；') || 'OpenClaw cron 列表读取失败'
                  }
                });
              }

              const managedRecords = remote.rawItems
                .map((item) => buildManagedPlatformJobFromOpenClawCron(item))
                .filter(Boolean) as PlatformSchedulerJobRecord[];
              const nextConfig = applyPlatformSchedulerJobsConfigSync(current.config, managedRecords);
              const expectedSignature = normalizeSchedulerJobsForCompare(
                Array.isArray(nextConfig.records) ? nextConfig.records : []
              );

              try {
                await writePlatformSchedulerJobsConfigUnsafe(nextConfig);
                const readback = await readPlatformSchedulerJobsConfig();
                const readbackSignature = normalizeSchedulerJobsForCompare(readback.items);
                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }
                const snapshot = await buildPlatformSchedulerSnapshot();
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `已从 OpenClaw 同步 ${managedRecords.length} 条平台托管 cron 任务`,
                    updatedAt: snapshot.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    jobs: snapshot.jobs,
                    runs: snapshot.runs,
                    heartbeats: snapshot.heartbeats,
                    openClawMirror: snapshot.openClawMirror,
                    openClawStatusLabel: snapshot.openClawStatusLabel,
                    summary: snapshot.summary,
                    validation: {
                      valid: true,
                      path: 'openclaw cron list'
                    }
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformSchedulerJobsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台定时任务同步失败'),
                  { backupPath }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-scheduler/import') {
              const current = await readPlatformSchedulerJobsConfig();
              const mirrorableJobs = current.items.filter(
                (item) =>
                  item.mirrorToOpenClaw &&
                  (item.actionId === 'heartbeat' || item.actionId === 'agent_prompt')
              );
              const remote = await readOpenClawCronMirror();
              if (remote.source === 'unavailable') {
                throw Object.assign(new Error(remote.error || 'OpenClaw cron 列表读取失败'), {
                  validation: {
                    valid: false,
                    path: 'openclaw cron list',
                    error: remote.error || remote.issues.join('；') || 'OpenClaw cron 列表读取失败'
                  }
                });
              }

              const backupPath = await backupLocalJsonSnapshot(
                remote.source === 'store-fallback'
                  ? (await readTextFile(openClawCronStorePath)) ||
                      `${JSON.stringify({ version: 1, jobs: remote.rawItems }, null, 2)}\n`
                  : remote.raw || JSON.stringify(remote.rawItems, null, 2),
                'platform-scheduler-import',
                'openclaw-cron'
              );
              const managedRemote = remote.rawItems.filter((item) =>
                Boolean(parsePlatformSchedulerMetadata(normalizeString(item.description))?.platformJobId)
              );
              const remoteByPlatformId = new Map(
                managedRemote.map((item) => [
                  parsePlatformSchedulerMetadata(normalizeString(item.description))?.platformJobId || '',
                  item
                ])
              );

              for (const remoteItem of managedRemote) {
                const platformJobId =
                  parsePlatformSchedulerMetadata(normalizeString(remoteItem.description))?.platformJobId || '';
                if (!platformJobId || mirrorableJobs.some((item) => item.id === platformJobId)) {
                  continue;
                }
                if (remote.source === 'store-fallback') {
                  continue;
                }
                const removeResult = await execCommand(
                  `openclaw cron rm --json ${shellEscapeArg(normalizeString(remoteItem.id))}`
                );
                assertSuccessfulSchedulerMirrorCommand(removeResult, `删除 OpenClaw cron ${normalizeString(remoteItem.id)} 失败`);
              }

              if (remote.source === 'store-fallback') {
                const unmanagedRemote = remote.rawItems.filter((item) => {
                  const metadata = parsePlatformSchedulerMetadata(normalizeString(item.description));
                  return !metadata?.platformJobId;
                });
                const nextManagedRemote = mirrorableJobs.map((job) => {
                  const matchedRemote =
                    remoteByPlatformId.get(job.id) ??
                    managedRemote.find((item) => normalizeString(item.id) === job.openClawCronId);
                  return buildManagedOpenClawCronStoreJob(job, matchedRemote);
                });
                await writeOpenClawCronStoreJobs([...unmanagedRemote, ...nextManagedRemote]);
              } else {
                for (const job of mirrorableJobs) {
                  const matchedRemote =
                    remoteByPlatformId.get(job.id) ??
                    managedRemote.find((item) => normalizeString(item.id) === job.openClawCronId);
                  if (matchedRemote?.id) {
                    const editResult = await execCommand(
                      buildOpenClawCronEditCommand(job, normalizeString(matchedRemote.id))
                    );
                    assertSuccessfulSchedulerMirrorCommand(editResult, `更新 OpenClaw cron ${normalizeString(matchedRemote.id)} 失败`);
                  } else {
                    const addResult = await execCommand(buildOpenClawCronAddCommand(job));
                    assertSuccessfulSchedulerMirrorCommand(addResult, `创建 OpenClaw cron ${job.name} 失败`);
                  }
                }
              }

              const latestRemote = await readOpenClawCronMirror();
              if (latestRemote.source === 'unavailable') {
                throw Object.assign(new Error(latestRemote.error || 'OpenClaw cron 回读失败'), {
                  backupPath,
                  validation: {
                    valid: false,
                    path: 'openclaw cron list',
                    error: latestRemote.error || latestRemote.issues.join('；') || 'OpenClaw cron 回读失败'
                  }
                });
              }

              const nextJobConfig = ensureObject(
                structuredClone(current.config ?? defaultPlatformSchedulerJobsConfig())
              );
              nextJobConfig.meta = ensureObject(nextJobConfig.meta);
              nextJobConfig.meta.version = 1;
              nextJobConfig.meta.source = 'ningtang-openclaw-platform';
              nextJobConfig.meta.updatedAt = new Date().toISOString();
              nextJobConfig.records = current.items.map((item) => {
                const matched = latestRemote.items.find((remoteItem) => remoteItem.platformJobId === item.id);
                return {
                  ...item,
                  openClawCronId: matched?.id || '',
                  updatedAt: nextJobConfig.meta.updatedAt
                };
              });
              await writePlatformSchedulerJobsConfigUnsafe(nextJobConfig);

              const snapshot = await buildPlatformSchedulerSnapshot();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  message:
                    remote.source === 'store-fallback'
                      ? `已将 ${mirrorableJobs.length} 条可镜像任务写入 OpenClaw 本地 cron 存储，待 Gateway RPC 恢复后生效`
                      : `已将 ${mirrorableJobs.length} 条可镜像任务导入 OpenClaw cron`,
                  updatedAt: snapshot.updatedAt || normalizeTimestamp(new Date()),
                  backupPath,
                  readbackMatched: true,
                  jobs: snapshot.jobs,
                  runs: snapshot.runs,
                  heartbeats: snapshot.heartbeats,
                  openClawMirror: snapshot.openClawMirror,
                  openClawStatusLabel: snapshot.openClawStatusLabel,
                  summary: snapshot.summary,
                  validation: {
                    valid: true,
                    path: remote.source === 'store-fallback' ? withTilde(openClawCronStorePath) : 'openclaw cron'
                  }
                })
              );
              return;
            }

            if (req.method === 'POST' && req.url === '/platform-scheduler/validate') {
              const current = await readPlatformSchedulerJobsConfig();
              const remote = await readOpenClawCronMirror();
              if (remote.source === 'unavailable') {
                throw Object.assign(new Error(remote.error || 'OpenClaw cron 校验失败'), {
                  validation: {
                    valid: false,
                    path: 'openclaw cron status',
                    error: remote.error || remote.issues.join('；') || 'OpenClaw cron 校验失败'
                  }
                });
              }

              const platformSignature = normalizePlatformSchedulerMirrorForCompare(current.items);
              const remoteSignature = normalizeOpenClawManagedCronForCompare(remote.rawItems);
              const matched = platformSignature === remoteSignature;
              const snapshot = await buildPlatformSchedulerSnapshot();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  message: matched ? '平台定时任务与 OpenClaw cron 镜像一致' : '检测到平台定时任务与 OpenClaw cron 存在差异',
                  updatedAt: snapshot.updatedAt || normalizeTimestamp(new Date()),
                  backupPath: '',
                  readbackMatched: matched,
                  jobs: snapshot.jobs,
                  runs: snapshot.runs,
                  heartbeats: snapshot.heartbeats,
                  openClawMirror: snapshot.openClawMirror,
                  openClawStatusLabel: snapshot.openClawStatusLabel,
                  summary: snapshot.summary,
                  validation: {
                    valid: matched,
                    path: remote.source === 'store-fallback' ? withTilde(openClawCronStorePath) : 'openclaw cron',
                    error: matched
                      ? ''
                      : remote.source === 'store-fallback'
                        ? '平台镜像任务与 OpenClaw 本地 cron 存储不一致'
                        : '平台镜像任务与 OpenClaw 托管 cron 不一致'
                  }
                })
              );
              return;
            }

            if (req.method === 'POST' && req.url === '/platform-scheduler/restart-gateway') {
              await execCommand('openclaw gateway restart');
              const payload = await buildPlatformSchedulerDiagnosticsSummary();
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(payload));
              return;
            }

            if (req.method === 'POST' && req.url === '/platform-models/sync-from-openclaw') {
              const current = await readPlatformModelsConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformModelsConfig(), null, 2)}\n`,
                'platform-models-sync-from-openclaw',
                'platform-models'
              );
              const openClawCurrent = await readOpenClawConfigUnsafe();
              const nextRecords = buildPlatformModelsFromOpenClawConfig(openClawCurrent.config);
              const nextConfig = applyPlatformModelsConfigSync(current.config, nextRecords);
              const expectedSignature = normalizePlatformModelsForCompare(nextConfig.records);

              try {
                await writePlatformModelsConfigUnsafe(nextConfig);
                const readback = await readPlatformModelsConfig();
                const readbackSignature = normalizePlatformModelsForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : []
                );

                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `已从 OpenClaw 同步 ${readback.items.length} 个模型服务到平台配置`,
                    updatedAt: readback.updatedAt || openClawCurrent.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    item: null,
                    items: readback.items
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformModelsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台模型配置同步失败'),
                  {
                    backupPath
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-channels/sync-from-openclaw') {
              const current = await readPlatformChannelsConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformChannelsConfig(), null, 2)}\n`,
                'platform-channels-sync-from-openclaw',
                'platform-channels'
              );
              const openClawCurrent = await readOpenClawConfigUnsafe();
              const nextPayload = buildPlatformChannelsFromOpenClawConfig(openClawCurrent.config);
              const nextConfig = applyPlatformChannelsConfigSync(
                current.config,
                nextPayload.channels,
                nextPayload.plugins
              );
              const expectedSignature = normalizeChannelPayloadForCompare(
                Array.isArray(nextConfig.channels) ? nextConfig.channels : [],
                Array.isArray(nextConfig.plugins) ? nextConfig.plugins : []
              );

              try {
                await writePlatformChannelsConfigUnsafe(nextConfig);
                const readback = await readPlatformChannelsConfig();
                const readbackSignature = normalizeChannelPayloadForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : [],
                  Array.isArray(readback.plugins) ? (readback.plugins as Array<Record<string, any>>) : []
                );

                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `已从 OpenClaw 同步 ${readback.items.length} 条消息渠道配置到平台`,
                    updatedAt: readback.updatedAt || openClawCurrent.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    item: null,
                    items: readback.items,
                    plugins: readback.plugins
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformChannelsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台渠道配置同步失败'),
                  {
                    backupPath
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-agents/sync-from-openclaw') {
              const current = await readPlatformAgentsConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultPlatformAgentsConfig(), null, 2)}\n`,
                'platform-agents-sync-from-openclaw',
                'platform-agents'
              );
              const payload = await buildOpenClawAgentsSummary(await readOpenClawConfig());
              const nextRecords = buildPlatformAgentsFromOpenClawSummary(
                payload.items as Array<Record<string, any>>
              );
              const nextConfig = applyPlatformAgentsConfigSync(current.config, nextRecords);
              const expectedSignature = normalizeAgentPayloadForCompare(
                Array.isArray(nextConfig.records) ? nextConfig.records : []
              );

              try {
                await writePlatformAgentsConfigUnsafe(nextConfig);
                const readback = await readPlatformAgentsConfig();
                const readbackSignature = normalizeAgentPayloadForCompare(
                  Array.isArray(readback.items) ? (readback.items as Array<Record<string, any>>) : []
                );
                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `已从 OpenClaw 同步 ${readback.items.length} 个 Agent 到平台配置`,
                    updatedAt: readback.updatedAt || payload.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    item: null,
                    items: readback.items
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformAgentsPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台 Agent 配置同步失败'),
                  { backupPath }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-models/import') {
              const current = await readPlatformModelsConfig();
              const services = Array.isArray(current.config?.records)
                ? current.config.records.map((item: Record<string, any>, index: number) =>
                    normalizePlatformModelRecord(ensureObject(item), index)
                  )
                : [];
              if (!services.length) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '当前平台模型配置为空，无法导入 OpenClaw' }));
                return;
              }

              const expectedSignature = normalizeModelPayloadForCompare(services);
              const result = await runOpenClawSync(
                'platform-models-import',
                (config) => applyModelsSyncToConfig(config, services),
                async () => {
                  const latest = await readOpenClawConfigUnsafe();
                  return {
                    signature: normalizeModelPayloadForCompare(buildModelsMirrorForCompare(latest.config)),
                    updatedAt: latest.updatedAt
                  };
                },
                expectedSignature,
                `已从平台模型配置导入 ${services.length} 个模型服务`
              );
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
              return;
            }

            if (req.method === 'POST' && req.url === '/platform-channels/import') {
              const current = await readPlatformChannelsConfig();
              const channels = Array.isArray(current.config?.channels)
                ? current.config.channels.map((item: Record<string, any>, index: number) =>
                    normalizePlatformChannelRecord(ensureObject(item), index)
                  )
                : [];
              const plugins = Array.isArray(current.config?.plugins)
                ? normalizePlatformChannelPlugins(current.config.plugins)
                : [];
              if (!channels.length) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '当前平台渠道配置为空，无法导入 OpenClaw' }));
                return;
              }

              const expectedSignature = normalizeChannelPayloadForCompare(channels, plugins);
              const result = await runOpenClawSync(
                'platform-channels-import',
                (config) => applyChannelsSyncToConfig(config, channels, plugins),
                async () => {
                  const latest = await readOpenClawConfigUnsafe();
                  const mirror = buildChannelsMirrorForCompare(latest.config);
                  return {
                    signature: normalizeChannelPayloadForCompare(mirror.channels, mirror.plugins),
                    updatedAt: latest.updatedAt
                  };
                },
                expectedSignature,
                `已从平台渠道配置导入 ${channels.length} 条消息渠道配置`
              );
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
              return;
            }

            if (req.method === 'POST' && req.url === '/platform-agents/import') {
              const current = await readPlatformAgentsConfig();
              const agents = Array.isArray(current.config?.records)
                ? current.config.records.map((item: Record<string, any>, index: number) =>
                    normalizePlatformAgentRecord(ensureObject(item), index)
                  )
                : [];
              if (!agents.length) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '当前平台 Agent 配置为空，无法导入 OpenClaw' }));
                return;
              }

              const expectedSignature = normalizeAgentPayloadForCompare(agents);
              const result = await runOpenClawSync(
                'platform-agents-import',
                async (config) => {
                  for (const agent of agents) {
                    const agentId = normalizeString(agent.id);
                    if (!agentId) {
                      continue;
                    }
                    const agentDir =
                      normalizeString(agent.agentDir) ||
                      path.join(openClawAgentsPath, agentId, 'agent');
                    await ensureAgentFilesystem(agentId, agentDir);
                  }
                  return applyAgentsSyncToConfig(config, agents);
                },
                async () => {
                  const latestConfig = await readOpenClawConfig();
                  const payload = await buildOpenClawAgentsSummary(latestConfig);
                  return {
                    signature: normalizeAgentPayloadForCompare(
                      buildAgentsMirrorForCompare(payload.items as Array<Record<string, any>>)
                    ),
                    updatedAt: payload.updatedAt
                  };
                },
                expectedSignature,
                `已从平台 Agent 配置导入 ${agents.length} 个 Agent`
              );
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
              return;
            }

            if (req.method === 'POST' && req.url === '/platform-models/restore') {
              const backupPath = await resolveSafeSyncArchivePath(normalizeString(body.backupPath));
              const current = await readOpenClawConfigUnsafe();
              const currentBackupPath = await backupOpenClawConfig(current.raw, 'platform-models-restore');

              try {
                await restoreOpenClawConfigFromBackup(backupPath);
                const validation = await validateOpenClawConfig();
                if (!validation.valid) {
                  throw new Error(validation.error || '恢复后的 OpenClaw 配置校验失败');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: '已恢复导入前的 OpenClaw 配置文件',
                    updatedAt: normalizeTimestamp(new Date()),
                    backupPath: currentBackupPath,
                    restoredFrom: backupPath,
                    readbackMatched: true,
                    mismatchFields: [],
                    validation
                  })
                );
                return;
              } catch (error) {
                await restoreOpenClawConfigFromBackup(currentBackupPath);
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : 'OpenClaw 配置恢复失败'),
                  {
                    backupPath: currentBackupPath,
                    validation: await validateOpenClawConfig()
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-channels/restore') {
              const backupPath = await resolveSafeSyncArchivePath(normalizeString(body.backupPath));
              const current = await readOpenClawConfigUnsafe();
              const currentBackupPath = await backupOpenClawConfig(current.raw, 'platform-channels-restore');

              try {
                await restoreOpenClawConfigFromBackup(backupPath);
                const validation = await validateOpenClawConfig();
                if (!validation.valid) {
                  throw new Error(validation.error || '恢复后的 OpenClaw 配置校验失败');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: '已恢复导入前的 OpenClaw 渠道配置',
                    updatedAt: normalizeTimestamp(new Date()),
                    backupPath: currentBackupPath,
                    restoredFrom: backupPath,
                    readbackMatched: true,
                    mismatchFields: [],
                    validation
                  })
                );
                return;
              } catch (error) {
                await restoreOpenClawConfigFromBackup(currentBackupPath);
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : 'OpenClaw 渠道配置恢复失败'),
                  {
                    backupPath: currentBackupPath,
                    validation: await validateOpenClawConfig()
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-agents/restore') {
              const backupPath = await resolveSafeSyncArchivePath(normalizeString(body.backupPath));
              const current = await readOpenClawConfigUnsafe();
              const currentBackupPath = await backupOpenClawConfig(current.raw, 'platform-agents-restore');

              try {
                await restoreOpenClawConfigFromBackup(backupPath);
                const validation = await validateOpenClawConfig();
                if (!validation.valid) {
                  throw new Error(validation.error || '恢复后的 OpenClaw 配置校验失败');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: '已恢复导入前的 OpenClaw Agent 配置',
                    updatedAt: normalizeTimestamp(new Date()),
                    backupPath: currentBackupPath,
                    restoredFrom: backupPath,
                    readbackMatched: true,
                    mismatchFields: [],
                    validation
                  })
                );
                return;
              } catch (error) {
                await restoreOpenClawConfigFromBackup(currentBackupPath);
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : 'OpenClaw Agent 配置恢复失败'),
                  {
                    backupPath: currentBackupPath,
                    validation: await validateOpenClawConfig()
                  }
                );
              }
            }

            if (req.method === 'GET' && req.url === '/platform-users') {
              const payload = await readPlatformUsersConfig();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: payload.ok,
                  path: payload.path,
                  updatedAt: payload.updatedAt,
                  raw: payload.raw,
                  config: payload.config,
                  items: payload.items,
                  error: 'error' in payload ? payload.error : ''
                })
              );
              return;
            }

            if (req.method === 'POST' && req.url === '/platform-users/save') {
              const user = normalizePlatformUserRecord(ensureObject(body.user));
              if (!user.id || !user.email || !user.name) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '用户 ID、邮箱和姓名不能为空' }));
                return;
              }

              const current = await readPlatformUsersConfig();
              const duplicate = current.items.find(
                (item) => item.email === user.email && item.id !== user.id
              );
              if (duplicate) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '该邮箱已存在，请勿重复创建' }));
                return;
              }

              const fallbackRaw = `${JSON.stringify(defaultPlatformUsersConfig(), null, 2)}\n`;
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || fallbackRaw,
                'platform-users-save',
                'platform-users'
              );
              const nextConfig = applyPlatformUsersConfigSave(current.config, user);
              const expectedSignature = normalizePlatformUsersForCompare(nextConfig.records);

              try {
                await writePlatformUsersConfigUnsafe(nextConfig);
                const readback = await readPlatformUsersConfig();
                const readbackSignature = normalizePlatformUsersForCompare(readback.items);

                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `已保存 ${user.name}`,
                    updatedAt: readback.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    item: readback.items.find((item) => item.id === user.id) ?? null,
                    items: readback.items
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformUsersPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台用户保存失败'),
                  {
                    backupPath
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/platform-users/toggle') {
              const userId = normalizeString(body.id);
              if (!userId) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: '用户 ID 不能为空' }));
                return;
              }

              const current = await readPlatformUsersConfig();
              const target = current.items.find((item) => item.id === userId);
              if (!target) {
                res.statusCode = 404;
                res.end(JSON.stringify({ ok: false, error: '用户不存在' }));
                return;
              }

              const fallbackRaw = `${JSON.stringify(defaultPlatformUsersConfig(), null, 2)}\n`;
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || fallbackRaw,
                'platform-users-toggle',
                'platform-users'
              );
              const nextConfig = applyPlatformUsersConfigToggle(current.config, userId);
              const expectedSignature = normalizePlatformUsersForCompare(nextConfig.records);

              try {
                await writePlatformUsersConfigUnsafe(nextConfig);
                const readback = await readPlatformUsersConfig();
                const readbackSignature = normalizePlatformUsersForCompare(readback.items);

                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                const nextUser = readback.items.find((item) => item.id === userId) ?? null;
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `${target.name} 已${nextUser?.status === 'active' ? '启用' : '停用'}`,
                    updatedAt: readback.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    item: nextUser,
                    items: readback.items
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformUsersPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台用户状态更新失败'),
                  {
                    backupPath
                  }
                );
              }
            }

            if (req.method === 'GET' && req.url === '/user-access') {
              const payload = await readOpenClawUserAccessConfig();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: payload.ok,
                  path: payload.path,
                  updatedAt: payload.updatedAt,
                  raw: payload.raw,
                  config: payload.config,
                  items: payload.items,
                  error: 'error' in payload ? payload.error : ''
                })
              );
              return;
            }

            if (req.method === 'GET' && req.url === '/platform-user-access') {
              const payload = await readPlatformUserAccessConfig();
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: payload.ok,
                  path: payload.path,
                  updatedAt: payload.updatedAt,
                  raw: payload.raw,
                  config: payload.config,
                  items: payload.items,
                  error: 'error' in payload ? payload.error : ''
                })
              );
              return;
            }

            if (req.method === 'POST' && req.url === '/platform-user-access/sync') {
              const records = Array.isArray(body.records)
                ? (body.records as Array<Record<string, any>>)
                : [];
              const current = await readPlatformUserAccessConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultUserAccessConfig(), null, 2)}\n`,
                'platform-user-access-sync',
                'platform-user-access'
              );
              const nextConfig = applyUserAccessSyncToConfig(
                current.config,
                records,
                'ningtang-openclaw-platform'
              );
              const expectedSignature = normalizeUserAccessPayloadForCompare(records);

              try {
                await writePlatformUserAccessConfigUnsafe(nextConfig);
                const readback = await readPlatformUserAccessConfig();
                const readbackSignature = normalizeUserAccessPayloadForCompare(readback.items);

                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `已安全保存 ${records.length} 条平台 Agent 权限关系`,
                    updatedAt: readback.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    mismatchFields: [],
                    validation: {
                      valid: true,
                      path: openClawPlatformUserAccessPath
                    }
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawPlatformUserAccessPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : '平台 Agent 权限保存失败'),
                  {
                    backupPath,
                    validation: {
                      valid: false,
                      path: openClawPlatformUserAccessPath,
                      error: error instanceof Error ? error.message : '平台 Agent 权限保存失败'
                    }
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/user-access/sync') {
              const records = Array.isArray(body.records)
                ? (body.records as Array<Record<string, any>>)
                : [];
              const current = await readOpenClawUserAccessConfig();
              const backupPath = await backupLocalJsonSnapshot(
                current.raw || `${JSON.stringify(defaultUserAccessConfig(), null, 2)}\n`,
                'user-access-sync',
                'user-access'
              );
              const nextConfig = applyUserAccessSyncToConfig(current.config, records);
              const expectedSignature = normalizeUserAccessPayloadForCompare(records);

              try {
                await writeOpenClawUserAccessConfigUnsafe(nextConfig);
                const readback = await readOpenClawUserAccessConfig();
                const readbackSignature = normalizeUserAccessPayloadForCompare(readback.items);

                if (readbackSignature !== expectedSignature) {
                  throw new Error('回读校验未通过');
                }

                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    ok: true,
                    message: `已安全同步 ${records.length} 条 Agent 权限关系`,
                    updatedAt: readback.updatedAt || normalizeTimestamp(new Date()),
                    backupPath,
                    readbackMatched: true,
                    mismatchFields: [],
                    validation: {
                      valid: true,
                      path: openClawUserAccessPath
                    }
                  })
                );
                return;
              } catch (error) {
                const backupRaw = await fs.readFile(backupPath, 'utf8');
                await fs.mkdir(openClawEnterprisePath, { recursive: true });
                await fs.writeFile(openClawUserAccessPath, backupRaw, 'utf8');
                throw Object.assign(
                  new Error(error instanceof Error ? error.message : 'Agent 权限同步失败'),
                  {
                    backupPath,
                    validation: {
                      valid: false,
                      path: openClawUserAccessPath,
                      error: error instanceof Error ? error.message : 'Agent 权限同步失败'
                    }
                  }
                );
              }
            }

            if (req.method === 'POST' && req.url === '/models/sync') {
              const services = Array.isArray(body.services)
                ? (body.services as Array<Record<string, any>>)
                : [];
              const expectedSignature = normalizeModelPayloadForCompare(services);
              const result = await runOpenClawSync(
                'models-sync',
                (config) => applyModelsSyncToConfig(config, services),
                async () => {
                  const latest = await readOpenClawConfigUnsafe();
                  return {
                    signature: normalizeModelPayloadForCompare(
                      buildModelsMirrorForCompare(latest.config)
                    ),
                    updatedAt: latest.updatedAt
                  };
                },
                expectedSignature,
                `已安全同步 ${services.length} 个模型服务`
              );
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
              return;
            }

            if (req.method === 'POST' && req.url === '/channels/sync') {
              const channels = Array.isArray(body.channels)
                ? (body.channels as Array<Record<string, any>>)
                : [];
              const plugins = Array.isArray(body.plugins)
                ? (body.plugins as Array<Record<string, any>>)
                : [];
              const expectedSignature = normalizeChannelPayloadForCompare(channels, plugins);
              const result = await runOpenClawSync(
                'channels-sync',
                (config) => applyChannelsSyncToConfig(config, channels, plugins),
                async () => {
                  const latest = await readOpenClawConfigUnsafe();
                  const mirror = buildChannelsMirrorForCompare(latest.config);
                  return {
                    signature: normalizeChannelPayloadForCompare(mirror.channels, mirror.plugins),
                    updatedAt: latest.updatedAt
                  };
                },
                expectedSignature,
                `已安全同步 ${channels.length} 条消息渠道配置`
              );
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
              return;
            }

            if (req.method === 'POST' && req.url === '/agents/sync') {
              const agents = Array.isArray(body.agents)
                ? (body.agents as Array<Record<string, any>>)
                : [];
              const expectedSignature = normalizeAgentPayloadForCompare(agents);
              const result = await runOpenClawSync(
                'agents-sync',
                async (config) => {
                  for (const agent of agents) {
                    const agentId = normalizeString(agent.id);
                    if (!agentId) {
                      continue;
                    }
                    const agentDir =
                      normalizeString(agent.agentDir) ||
                      path.join(openClawAgentsPath, agentId, 'agent');
                    await ensureAgentFilesystem(agentId, agentDir);
                  }
                  return applyAgentsSyncToConfig(config, agents);
                },
                async () => {
                  const latestConfig = await readOpenClawConfig();
                  const payload = await buildOpenClawAgentsSummary(latestConfig);
                  return {
                    signature: normalizeAgentPayloadForCompare(
                      buildAgentsMirrorForCompare(payload.items as Array<Record<string, any>>)
                    ),
                    updatedAt: payload.updatedAt
                  };
                },
                expectedSignature,
                `已安全同步 ${agents.length} 个 Agent 配置`
              );
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
              return;
            }

            if (req.method === 'POST' && req.url === '/security/sync') {
              const security = ensureObject(body.security);
              const expectedSignature = normalizeSecurityPayloadForCompare(security);
              const result = await runOpenClawSync(
                'security-sync',
                (config) => applySecuritySyncToConfig(config, security),
                async () => {
                  const latest = await readOpenClawConfigUnsafe();
                  return {
                    signature: normalizeSecurityPayloadForCompare({
                      port: latest.gateway?.port,
                      accessStrategy:
                        latest.gateway?.bind === '0.0.0.0' || latest.gateway?.bind === 'all'
                          ? 'lan'
                          : 'local-first',
                      toolProfile: latest.tools?.profile,
                      sandboxMode: latest.sandbox?.mode ?? 'off'
                    }),
                    validation: await validateOpenClawConfig()
                  };
                },
                expectedSignature
              );
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
              return;
            }

            if (req.method === 'POST' && req.url === '/channels/login') {
              const channel = channelLabelToKey(body.channel || body.type || '');
              const account = normalizeString(body.account || body.accountKey || body.id);
              if (!channel) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: 'Channel is required' }));
                return;
              }
              const command = [
                'openclaw channels login',
                `--channel ${channel}`,
                account ? `--account ${shellEscapeArg(account)}` : ''
              ]
                .filter(Boolean)
                .join(' ');
              const result = await execCommand(command);
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: result.ok,
                  command,
                  stdout: result.stdout,
                  stderr: result.stderr,
                  output: result.output,
                  exitCode: result.exitCode
                })
              );
              return;
            }

            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: 'Not found' }));
          } catch (error) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                ok: false,
                message: error instanceof Error ? error.message : 'Unknown error',
                error: error instanceof Error ? error.message : 'Unknown error',
                backupPath:
                  typeof error === 'object' && error && 'backupPath' in error
                    ? String((error as Record<string, unknown>).backupPath ?? '')
                    : '',
                validation:
                  typeof error === 'object' && error && 'validation' in error
                    ? (error as Record<string, unknown>).validation
                    : { valid: false, path: openClawConfigPath }
              })
            );
          }
        });
      }
    }
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: widgetProxyTarget,
        changeOrigin: true
      },
      '/actuator': {
        target: widgetProxyTarget,
        changeOrigin: true
      },
      '/__local': {
        target: 'http://127.0.0.1:18794',
        changeOrigin: true
      }
    }
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    proxy: {
      '/api': {
        target: widgetProxyTarget,
        changeOrigin: true
      },
      '/actuator': {
        target: widgetProxyTarget,
        changeOrigin: true
      }
    }
  }
});
