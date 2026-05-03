import type { AgentItem, ModelService, UserItem } from '../mock/data';
import {
  modelServices as fallbackModelServices,
  users as fallbackUsers
} from '../mock/data';
import {
  fetchOpenClawConfig,
  fetchOpenClawSessions,
  fetchPlatformAgents,
  fetchPlatformUserAccess,
  fetchPlatformUsers,
  mapOpenClawModelsToPlatform
} from './openclawLocalApi';
import { resolveApiBase } from './apiBase';

type UploadKind = 'file' | 'image';
type AuthTone = 'success' | 'warning' | 'danger';
const WIDGET_SEND_TIMEOUT_MS = 100_000;

export interface WidgetAuthStatus {
  code: 'verified' | 'identified' | 'pending';
  label: string;
  tone: AuthTone;
}

export interface WidgetUserProfile {
  id: string;
  name: string;
  email: string;
}

export interface WidgetAgentOption {
  id: string;
  name: string;
  enabled: boolean;
  isDefault?: boolean;
}

export interface WidgetModelOption {
  value: string;
  label: string;
  enabled?: boolean;
  status?: 'available' | 'temporarily_unavailable' | string;
  note?: string;
  supportsImage?: boolean;
}

export interface WidgetFeatureFlags {
  canUploadFile: boolean;
  canUploadImage: boolean;
  canRenameSession: boolean;
  canDeleteSession: boolean;
}

export type WidgetAccessMode = 'readonly' | 'test';

export interface WidgetExchangePayload {
  token: string;
  userId: string;
  agentId?: string;
  mode?: 'widget' | 'fullscreen';
  accessMode?: WidgetAccessMode;
  sourceApp?: string;
  clientNonce?: string;
}

export interface WidgetBootstrapResponse {
  widgetToken: string;
  expiresIn: number;
  authStatus: WidgetAuthStatus;
  user: WidgetUserProfile;
  accessMode: WidgetAccessMode;
  defaultAgentId: string;
  availableAgents: WidgetAgentOption[];
  modelOptions: WidgetModelOption[];
  features: WidgetFeatureFlags;
}

export interface WidgetSessionSummary {
  id: string;
  userId: string;
  agentId: string;
  title: string;
  updatedAt: string;
  model: string;
  lastMessagePreview: string;
  nativeSession?: WidgetNativeSessionLink | null;
}

export interface WidgetUploadReference {
  id: string;
  name: string;
  kind: UploadKind;
  storedName?: string;
  storedPath?: string;
  contentType?: string;
  status?: string;
}

export interface WidgetMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  time: string;
  uploads?: WidgetUploadReference[];
}

export interface WidgetSessionDetail {
  session: {
    id: string;
    agentId: string;
    title: string;
    model: string;
    nativeSession?: WidgetNativeSessionLink | null;
  };
  messages: WidgetMessage[];
}

export interface WidgetNativeSessionLink {
  nativeSessionId: string;
  title: string;
  userLabel: string;
  channel: string;
  updatedAt: string;
  confidence: 'high' | 'medium' | string;
  sessionFile: string;
  source?: 'auto' | 'manual' | string | null;
  linkedAt?: string | null;
  linkedBy?: string | null;
}

export interface WidgetListResponse {
  items: WidgetSessionSummary[];
  nextCursor: string | null;
}

export interface WidgetAdminSessionListResponse {
  items: WidgetSessionSummary[];
  total: number;
}

export interface WidgetModelsResponse {
  agentId: string;
  allowModelSwitch: boolean;
  defaultModel: string;
  items: WidgetModelOption[];
}

export interface WidgetCreateSessionPayload {
  agentId: string;
  title?: string;
}

export interface WidgetRenameSessionPayload {
  title: string;
}

export interface WidgetUpdateSessionModelPayload {
  model: string;
}

export interface WidgetNativeSessionLinkPayload {
  nativeSessionId: string;
}

export interface WidgetSendMessagePayload {
  sessionId?: string;
  agentId: string;
  model?: string;
  content: string;
  uploads: Array<{
    uploadId: string;
    kind: UploadKind;
  }>;
  stream?: boolean;
}

export interface WidgetSendMessageResponse {
  sessionId: string;
  requestId: string;
  userMessage: WidgetMessage;
  assistantMessage: WidgetMessage;
  stream: {
    enabled: boolean;
    url: string | null;
  };
}

export interface WidgetSendStreamStartPayload {
  requestId: string;
  sessionId: string;
  userMessage: WidgetMessage;
  assistantMessage: WidgetMessage;
  model: string;
}

export interface WidgetSendStreamChunkPayload {
  sessionId: string;
  messageId: string;
  content: string;
}

export interface WidgetSendStreamDonePayload {
  requestId: string;
  sessionId: string;
  userMessage: WidgetMessage;
  assistantMessage: WidgetMessage;
  summary: WidgetSessionSummary;
}

export interface WidgetSendStreamErrorPayload {
  code?: string;
  message?: string;
}

export interface WidgetSendStreamStatusPayload {
  requestId: string;
  sessionId: string;
  phase: string;
  message: string;
  timestamp: string;
  elapsedSeconds?: number;
}

export interface WidgetUploadItem {
  uploadId: string;
  kind: UploadKind;
  name: string;
  size: number;
  contentType: string;
  expiresAt: string;
  storedName?: string;
  storedPath?: string;
  status?: string;
  referencedInMessages?: boolean;
}

export interface WidgetUploadListResponse {
  items: WidgetUploadItem[];
}

export interface WidgetNativeSessionSummary {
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
  messageCount: number;
  sessionFile: string;
}

export interface WidgetNativeSessionListResponse {
  items: WidgetNativeSessionSummary[];
  total: number;
}

export interface WidgetNativeSessionAuditItem {
  id: string;
  sessionId: string;
  userId: string;
  agentId: string;
  action: string;
  previousNativeSessionId?: string | null;
  previousTitle?: string | null;
  currentNativeSessionId?: string | null;
  currentTitle?: string | null;
  source?: string | null;
  operator?: string | null;
  createdAt: string;
}

export interface WidgetNativeSessionAuditListResponse {
  items: WidgetNativeSessionAuditItem[];
  total: number;
}

interface StoredWidgetToken {
  widgetToken: string;
  rawToken: string;
  userId: string;
  agentId: string;
  accessMode: WidgetAccessMode;
  expiresAt: string;
  sourceApp: string;
}

interface StoredUpload extends WidgetUploadItem {
  userId: string;
  agentId: string;
  sessionId?: string;
}

interface StoredSession {
  id: string;
  userId: string;
  agentId: string;
  title: string;
  updatedAt: string;
  model: string;
  nativeSession?: WidgetNativeSessionLink | null;
  messages: WidgetMessage[];
}

interface StoredNativeSessionAudit {
  id: string;
  sessionId: string;
  userId: string;
  agentId: string;
  action: string;
  previousNativeSessionId?: string | null;
  previousTitle?: string | null;
  currentNativeSessionId?: string | null;
  currentTitle?: string | null;
  source?: string | null;
  operator?: string | null;
  createdAt: string;
}

interface WidgetPersistedState {
  tokens: StoredWidgetToken[];
  uploads: StoredUpload[];
  sessions: StoredSession[];
  nativeSessionAudits: StoredNativeSessionAudit[];
}

const STORAGE_KEY = 'nt-openclaw-web-widget-api';
const USER_ACCESS_STORAGE_KEY = 'nt-openclaw-web-widget-user-access';
const RECENT_MODEL_STORAGE_KEY = 'nt-openclaw-web-widget-recent-models';
const TOKEN_TTL_SECONDS = 30 * 60;
const API_BASE = resolveApiBase(import.meta.env.VITE_WIDGET_API_BASE_URL);
const USE_REMOTE_API = Boolean(API_BASE);
let userAccessAgentMapCache: Record<string, string[]> | null = null;

const featureFlags: WidgetFeatureFlags = {
  canUploadFile: true,
  canUploadImage: true,
  canRenameSession: true,
  canDeleteSession: true
};

function resolveFeatureFlags(accessMode: WidgetAccessMode): WidgetFeatureFlags {
  if (accessMode === 'readonly') {
    return {
      canUploadFile: false,
      canUploadImage: false,
      canRenameSession: false,
      canDeleteSession: false
    };
  }
  return featureFlags;
}

function normalizeAccessMode(value?: string | null): WidgetAccessMode {
  return value === 'readonly' ? 'readonly' : 'test';
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function apiUrl(path: string) {
  return `${API_BASE}${path}`;
}

function delay(ms = 120) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function nowDate() {
  return new Date();
}

function formatTimestamp(value = nowDate()) {
  return value.toLocaleString('zh-CN', { hour12: false });
}

function formatMessageTime(value = nowDate()) {
  return value.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

function safeStorageGet() {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.localStorage.getItem(STORAGE_KEY);
}

function safeStorageSet(value: WidgetPersistedState) {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

function safeUserAccessStorageGet() {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.localStorage.getItem(USER_ACCESS_STORAGE_KEY);
}

function safeUserAccessStorageSet(value: Record<string, string[]>) {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(USER_ACCESS_STORAGE_KEY, JSON.stringify(value));
}

function safeRecentModelStorageGet() {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.localStorage.getItem(RECENT_MODEL_STORAGE_KEY);
}

function safeRecentModelStorageSet(value: Record<string, string>) {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(RECENT_MODEL_STORAGE_KEY, JSON.stringify(value));
}

function readRecentModelMap() {
  const raw = safeRecentModelStorageGet();
  if (!raw) {
    return {} as Record<string, string>;
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, string>;
    return Object.fromEntries(
      Object.entries(parsed).filter(([key, value]) => Boolean(key) && typeof value === 'string' && value.trim())
    );
  } catch {
    return {} as Record<string, string>;
  }
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {})
    }
  });
  if (!response.ok) {
    await throwRemoteError(response);
  }
  return response.json() as Promise<T>;
}

async function requestJsonWithTimeout<T>(
  path: string,
  timeoutMs: number,
  init: RequestInit = {}
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(apiUrl(path), {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers ?? {})
      }
    });
    if (!response.ok) {
      await throwRemoteError(response);
    }
    return response.json() as Promise<T>;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('WIDGET_REQUEST_TIMEOUT');
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function requestWithoutJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(apiUrl(path), init);
  if (!response.ok) {
    await throwRemoteError(response);
  }
  return response.json() as Promise<T>;
}

async function throwRemoteError(response: Response) {
  try {
    const payload = (await response.json()) as { code?: string; message?: string };
    const code = payload.code?.trim();
    const message = payload.message?.trim();
    if (code) {
      throw new Error(message && message !== code ? `${code}::${message}` : code);
    }
    if (response.status === 504 || response.status === 408) {
      throw new Error('WIDGET_GATEWAY_TIMEOUT');
    }
    if (message?.includes('超时') || message?.includes('Gateway Timeout')) {
      throw new Error('WIDGET_GATEWAY_TIMEOUT');
    }
    throw new Error(message || `HTTP_${response.status}`);
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    if (response.status === 504 || response.status === 408) {
      throw new Error('WIDGET_GATEWAY_TIMEOUT');
    }
    throw new Error(`HTTP_${response.status}`);
  }
}

function getAuthStatus(rawToken: string, userId: string): WidgetAuthStatus {
  if (rawToken.startsWith('nt_')) {
    return {
      code: 'verified',
      label: '已完成身份验证',
      tone: 'success'
    };
  }
  if (userId) {
    return {
      code: 'identified',
      label: '已识别用户',
      tone: 'warning'
    };
  }
  return {
    code: 'pending',
    label: '待登录',
    tone: 'danger'
  };
}

async function readPlatformUsersCatalog() {
  try {
    const payload = await fetchPlatformUsers();
    return payload.items;
  } catch {
    return fallbackUsers;
  }
}

async function readPlatformAgentsCatalog() {
  try {
    const payload = await fetchPlatformAgents();
    return payload.items;
  } catch {
    return [];
  }
}

async function readPlatformModelsCatalog() {
  try {
    const payload = await fetchOpenClawConfig();
    return mapOpenClawModelsToPlatform(payload);
  } catch {
    return fallbackModelServices;
  }
}

async function resolvePlatformUser(userId: string): Promise<UserItem> {
  const users = await readPlatformUsersCatalog();
  return users.find((item) => item.id === userId) ?? {
    id: userId,
    name: '产品演示账号',
    email: 'demo@ningtang.health',
    role: '演示用户',
    status: 'active',
    createdAt: formatTimestamp()
  };
}

async function readLocalUserAccessAgentMap() {
  try {
    const payload = await fetchPlatformUserAccess();
    userAccessAgentMapCache = Object.fromEntries(
      payload.items.map((item) => [item.userId, Array.isArray(item.agentIds) ? item.agentIds : []])
    );
    safeUserAccessStorageSet(userAccessAgentMapCache);
    return userAccessAgentMapCache;
  } catch {
    if (userAccessAgentMapCache) {
      return userAccessAgentMapCache;
    }
  }

  const stored = safeUserAccessStorageGet();
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as Record<string, string[]>;
      userAccessAgentMapCache = Object.fromEntries(
        Object.entries(parsed).map(([userId, agentIds]) => [
          userId,
          Array.isArray(agentIds) ? agentIds.filter((item) => typeof item === 'string') : []
        ])
      );
      return userAccessAgentMapCache;
    } catch {
      // ignore malformed local cache
    }
  }

  userAccessAgentMapCache = {};
  return userAccessAgentMapCache;
}

export async function getWidgetUserAccessMap() {
  return readLocalUserAccessAgentMap();
}

export function getRecentWidgetModel(agentId: string) {
  if (!agentId) {
    return '';
  }
  return readRecentModelMap()[agentId] ?? '';
}

export function setRecentWidgetModel(agentId: string, model: string) {
  if (!agentId || !model.trim()) {
    return;
  }
  const next = readRecentModelMap();
  next[agentId] = model.trim();
  safeRecentModelStorageSet(next);
}

export function resolvePreferredWidgetModel(
  agentId: string,
  options: WidgetModelOption[],
  fallbackModel = ''
) {
  const selectableOptions = options.filter((item) => item.enabled !== false);
  const allowedValues = new Set(selectableOptions.map((item) => item.value));
  const recentModel = getRecentWidgetModel(agentId);
  if (recentModel && allowedValues.has(recentModel)) {
    return recentModel;
  }
  if (fallbackModel && allowedValues.has(fallbackModel)) {
    return fallbackModel;
  }
  return selectableOptions[0]?.value ?? options[0]?.value ?? fallbackModel ?? '';
}

async function allowedAgents(userId: string) {
  const accessMap = await readLocalUserAccessAgentMap();
  const ids = accessMap[userId] ?? [];
  const agents = await readPlatformAgentsCatalog();
  return ids
    .map((id) => agents.find((item) => item.id === id))
    .filter((item): item is AgentItem => Boolean(item));
}

function mapModelOptions(services: ModelService[]) {
  return services
    .filter((item) => item.enabled)
    .flatMap((service) =>
      service.models.map((model) => ({
        value: `${model} · ${service.pid}`,
        label: `${model} · ${service.pid}`,
        enabled: true,
        status: 'available',
        note: '',
        supportsImage: false
      }))
    );
}

async function getAgentModelOptions(agentId: string) {
  if (!agentId) {
    return {
      defaultModel: '',
      items: []
    };
  }
  const [agents, modelServices] = await Promise.all([
    readPlatformAgentsCatalog(),
    readPlatformModelsCatalog()
  ]);
  const agent = agents.find((item) => item.id === agentId);
  const options = mapModelOptions(modelServices);
  const modelName = agent?.modelPrimary.split('/')[1] ?? '';
  const defaultModel =
    options.find((item) => item.value.startsWith(modelName))?.value ??
    options[0]?.value ??
    '默认模型';
  return {
    defaultModel,
    items: options
  };
}

function seedSessions(): StoredSession[] {
  return [
    {
      id: 'widget_session_1',
      userId: 'user-2',
      agentId: 'main',
      title: '业务咨询',
      updatedAt: '今天 10:18',
      model: 'glm-5 · zai',
      messages: [
        {
          id: 'widget_msg_1',
          role: 'assistant',
          content: '你好，我是企业智能体服务平台接入的消息助手，请问需要我协助什么？',
          time: '10:18'
        }
      ]
    },
    {
      id: 'widget_session_2',
      userId: 'user-2',
      agentId: 'reporting',
      title: '日报分析',
      updatedAt: '今天 09:42',
      model: 'MiniMax-M2.7 · minimax',
      messages: [
        {
          id: 'widget_msg_2',
          role: 'assistant',
          content: '已接入报表分析 Agent，可继续输入日期范围、指标或部门名称。',
          time: '09:42'
        }
      ]
    }
  ];
}

function getState(): WidgetPersistedState {
  const raw = safeStorageGet();
  if (!raw) {
    const state = {
      tokens: [],
      uploads: [],
      sessions: seedSessions(),
      nativeSessionAudits: []
    };
    safeStorageSet(state);
    return state;
  }

  try {
    const parsed = JSON.parse(raw) as WidgetPersistedState;
    return {
      tokens: parsed.tokens ?? [],
      uploads: parsed.uploads ?? [],
      sessions: parsed.sessions ?? seedSessions(),
      nativeSessionAudits: parsed.nativeSessionAudits ?? []
    };
  } catch {
    const resetState = {
      tokens: [],
      uploads: [],
      sessions: seedSessions(),
      nativeSessionAudits: []
    };
    safeStorageSet(resetState);
    return resetState;
  }
}

function getStoredStateWithoutSeed(): WidgetPersistedState {
  const raw = safeStorageGet();
  if (!raw) {
    return {
      tokens: [],
      uploads: [],
      sessions: [],
      nativeSessionAudits: []
    };
  }

  try {
    const parsed = JSON.parse(raw) as WidgetPersistedState;
    return {
      tokens: parsed.tokens ?? [],
      uploads: parsed.uploads ?? [],
      sessions: parsed.sessions ?? [],
      nativeSessionAudits: parsed.nativeSessionAudits ?? []
    };
  } catch {
    return {
      tokens: [],
      uploads: [],
      sessions: [],
      nativeSessionAudits: []
    };
  }
}

function saveState(state: WidgetPersistedState) {
  safeStorageSet(state);
}

function pushNativeSessionAudit(
  state: WidgetPersistedState,
  payload: Omit<StoredNativeSessionAudit, 'id' | 'createdAt'>
) {
  state.nativeSessionAudits = [
    {
      id: uid('link_audit'),
      createdAt: formatTimestamp(),
      ...payload
    },
    ...state.nativeSessionAudits
  ].slice(0, 300);
}

function assertToken(widgetToken: string) {
  const state = getState();
  const token = state.tokens.find((item) => item.widgetToken === widgetToken);
  if (!token) {
    throw new Error('WIDGET_TOKEN_EXPIRED');
  }
  if (new Date(token.expiresAt).getTime() < Date.now()) {
    state.tokens = state.tokens.filter((item) => item.widgetToken !== widgetToken);
    saveState(state);
    throw new Error('WIDGET_TOKEN_EXPIRED');
  }
  return {
    token,
    state
  };
}

function assertWritableToken(token: StoredWidgetToken) {
  if (normalizeAccessMode(token.accessMode) === 'readonly') {
    throw new Error('WIDGET_READONLY_MODE');
  }
}

function buildSummary(session: StoredSession): WidgetSessionSummary {
  const lastMessage = session.messages[session.messages.length - 1];
  return {
    id: session.id,
    userId: session.userId,
    agentId: session.agentId,
    title: session.title,
    updatedAt: session.updatedAt,
    model: session.model,
    lastMessagePreview: lastMessage?.content ?? '',
    nativeSession: session.nativeSession ?? null
  };
}

async function resolveAgentName(agentId: string) {
  const agents = await readPlatformAgentsCatalog();
  return agents.find((item) => item.id === agentId)?.name ?? agentId;
}

async function assistantReply(
  agentId: string,
  userName: string,
  content: string,
  uploads: WidgetUploadReference[]
) {
  const agentName = await resolveAgentName(agentId);
  if (uploads.length) {
    return `已按 ${agentName} 接收来自 ${userName} 的消息与上传内容，可继续进行识别、分析或转交处理。`;
  }
  return `已按 ${agentName} 接收来自 ${userName} 的消息：“${content}”。正式版将基于 Hermes 会话上下文与真实模型服务返回内容。`;
}

export async function exchangeWidgetToken(payload: WidgetExchangePayload): Promise<WidgetBootstrapResponse> {
  if (USE_REMOTE_API) {
    return requestJson<WidgetBootstrapResponse>('/api/web-widget/auth/exchange', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  await delay();

  const state = getState();
  const user = await resolvePlatformUser(payload.userId);
  const availableAgents = (await allowedAgents(user.id)).map((item) => ({
    id: item.id,
    name: item.name,
    enabled: true,
    isDefault: item.isDefault
  }));
  const defaultAgentId =
    availableAgents.find((item) => item.id === payload.agentId)?.id ??
    availableAgents[0]?.id ??
    '';
  const accessMode = normalizeAccessMode(payload.accessMode);
  const widgetToken = uid('widget_token');
  const expiresAt = new Date(Date.now() + TOKEN_TTL_SECONDS * 1000).toISOString();

  state.tokens = state.tokens
    .filter((item) => !(item.userId === user.id && item.sourceApp === (payload.sourceApp ?? 'portal')))
    .concat({
      widgetToken,
      rawToken: payload.token,
      userId: user.id,
      agentId: defaultAgentId,
      accessMode,
      expiresAt,
      sourceApp: payload.sourceApp ?? 'portal'
    });
  saveState(state);

  const modelSet = await getAgentModelOptions(defaultAgentId);

  return {
    widgetToken,
    expiresIn: TOKEN_TTL_SECONDS,
    authStatus: getAuthStatus(payload.token, user.id),
    user: {
      id: user.id,
      name: user.name,
      email: user.email
    },
    accessMode,
    defaultAgentId,
    availableAgents,
    modelOptions: modelSet.items,
    features: resolveFeatureFlags(accessMode)
  };
}

export async function refreshWidgetToken(widgetToken: string) {
  if (USE_REMOTE_API) {
    return requestJson<{ widgetToken: string; expiresIn: number }>('/api/web-widget/auth/refresh', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${widgetToken}`
      }
    });
  }

  await delay(80);
  const { token, state } = assertToken(widgetToken);
  const nextToken = uid('widget_token');
  const expiresAt = new Date(Date.now() + TOKEN_TTL_SECONDS * 1000).toISOString();

  state.tokens = state.tokens
    .filter((item) => item.widgetToken !== widgetToken)
    .concat({
      ...token,
      widgetToken: nextToken,
      expiresAt
    });
  saveState(state);

  return {
    widgetToken: nextToken,
    expiresIn: TOKEN_TTL_SECONDS
  };
}

export async function getWidgetBootstrap(widgetToken: string, agentId?: string): Promise<WidgetBootstrapResponse> {
  if (USE_REMOTE_API) {
    const query = agentId ? `?agentId=${encodeURIComponent(agentId)}` : '';
    return requestJson<WidgetBootstrapResponse>(`/api/web-widget/bootstrap${query}`, {
      headers: {
        Authorization: `Bearer ${widgetToken}`
      }
    });
  }

  await delay();
  const { token } = assertToken(widgetToken);
  const user = await resolvePlatformUser(token.userId);
  const availableAgents = (await allowedAgents(token.userId)).map((item) => ({
    id: item.id,
    name: item.name,
    enabled: true,
    isDefault: item.isDefault
  }));
  const defaultAgentId =
    availableAgents.find((item) => item.id === (agentId ?? token.agentId))?.id ??
    availableAgents[0]?.id ??
    '';
  const modelSet = await getAgentModelOptions(defaultAgentId);

  return {
    widgetToken: token.widgetToken,
    expiresIn: Math.max(1, Math.floor((new Date(token.expiresAt).getTime() - Date.now()) / 1000)),
    authStatus: getAuthStatus(token.rawToken, token.userId),
    user: {
      id: user.id,
      name: user.name,
      email: user.email
    },
    accessMode: normalizeAccessMode(token.accessMode),
    defaultAgentId,
    availableAgents,
    modelOptions: modelSet.items,
    features: resolveFeatureFlags(normalizeAccessMode(token.accessMode))
  };
}

export async function listWidgetAgents(widgetToken: string) {
  if (USE_REMOTE_API) {
    return requestJson<{ items: WidgetAgentOption[] }>('/api/web-widget/agents', {
      headers: {
        Authorization: `Bearer ${widgetToken}`
      }
    });
  }

  await delay(80);
  const { token } = assertToken(widgetToken);
  return {
    items: (await allowedAgents(token.userId)).map((item) => ({
      id: item.id,
      name: item.name,
      enabled: true,
      isDefault: item.isDefault
    }))
  };
}

export async function listWidgetAgentModels(widgetToken: string, agentId: string): Promise<WidgetModelsResponse> {
  if (USE_REMOTE_API) {
    return requestJson<WidgetModelsResponse>(`/api/web-widget/agents/${encodeURIComponent(agentId)}/models`, {
      headers: {
        Authorization: `Bearer ${widgetToken}`
      }
    });
  }

  await delay(80);
  assertToken(widgetToken);
  const modelSet = await getAgentModelOptions(agentId);
  return {
    agentId,
    allowModelSwitch: true,
    defaultModel: modelSet.defaultModel,
    items: modelSet.items
  };
}

export async function listWidgetSessions(
  widgetToken: string,
  params: { agentId: string; keyword?: string; cursor?: string; limit?: number; sessionId?: string }
): Promise<WidgetListResponse> {
  if (USE_REMOTE_API) {
    const search = new URLSearchParams({
      agentId: params.agentId
    });
    if (params.keyword?.trim()) {
      search.set('keyword', params.keyword.trim());
    }
    if (params.cursor?.trim()) {
      search.set('cursor', params.cursor.trim());
    }
    if (typeof params.limit === 'number' && params.limit > 0) {
      search.set('limit', String(params.limit));
    }
    if (params.sessionId?.trim()) {
      search.set('sessionId', params.sessionId.trim());
    }
    return requestJson<WidgetListResponse>(`/api/web-widget/sessions?${search.toString()}`, {
      headers: {
        Authorization: `Bearer ${widgetToken}`
      }
    });
  }

  await delay();
  const { token, state } = assertToken(widgetToken);
  const keyword = params.keyword?.trim();
  const pageSize = typeof params.limit === 'number' && params.limit > 0 ? params.limit : 40;
  const offset = Number.parseInt(params.cursor ?? '0', 10);
  const normalizedOffset = Number.isFinite(offset) && offset > 0 ? offset : 0;
  const allItems = state.sessions
    .filter((item) => item.userId === token.userId && item.agentId === params.agentId)
    .filter((item) => {
      const lastMessage = item.messages[item.messages.length - 1];
      return !keyword || item.title.includes(keyword) || lastMessage?.content.includes(keyword);
    })
    .sort((a, b) => b.id.localeCompare(a.id))
    .map(buildSummary);

  let pinnedItem: WidgetSessionSummary | undefined;
  const pagedPool = [...allItems];
  if (!normalizedOffset && params.sessionId?.trim()) {
    const pinnedIndex = pagedPool.findIndex((item) => item.id === params.sessionId);
    if (pinnedIndex >= 0) {
      pinnedItem = pagedPool[pinnedIndex];
      pagedPool.splice(pinnedIndex, 1);
    }
  }

  const sliceSize = Math.max(1, pageSize - (pinnedItem ? 1 : 0));
  const nextOffset = Math.min(normalizedOffset + sliceSize, pagedPool.length);
  const items = pinnedItem
    ? [pinnedItem, ...pagedPool.slice(normalizedOffset, nextOffset)]
    : pagedPool.slice(normalizedOffset, nextOffset);

  return {
    items,
    nextCursor: nextOffset < pagedPool.length ? String(nextOffset) : null
  };
}

export async function createWidgetSession(widgetToken: string, payload: WidgetCreateSessionPayload) {
  if (USE_REMOTE_API) {
    return requestJson<WidgetSessionSummary>('/api/web-widget/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${widgetToken}`
      },
      body: JSON.stringify(payload)
    });
  }

  await delay();
  const { token, state } = assertToken(widgetToken);
  assertWritableToken(token);
  const user = await resolvePlatformUser(token.userId);
  const modelSet = await getAgentModelOptions(payload.agentId);
  const agentName = await resolveAgentName(payload.agentId);
  const session: StoredSession = {
    id: uid('sess'),
    userId: token.userId,
    agentId: payload.agentId,
    title: payload.title?.trim() || '新建会话',
    updatedAt: '刚刚',
    model: modelSet.defaultModel,
    nativeSession: null,
    messages: [
      {
        id: uid('msg'),
        role: 'assistant',
        content: `已为 ${user.name} 创建新的 ${agentName} 会话。`,
        time: formatMessageTime()
      }
    ]
  };
  state.sessions.unshift(session);
  saveState(state);
  return buildSummary(session);
}

export async function renameWidgetSession(widgetToken: string, sessionId: string, payload: WidgetRenameSessionPayload) {
  if (USE_REMOTE_API) {
    return requestJson<WidgetSessionSummary>(`/api/web-widget/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${widgetToken}`
      },
      body: JSON.stringify(payload)
    });
  }

  await delay(80);
  const { token, state } = assertToken(widgetToken);
  assertWritableToken(token);
  const session = state.sessions.find((item) => item.id === sessionId && item.userId === token.userId);
  if (!session) {
    throw new Error('SESSION_NOT_FOUND');
  }
  session.title = payload.title.trim() || session.title;
  session.updatedAt = formatTimestamp();
  saveState(state);
  return buildSummary(session);
}

export async function updateWidgetSessionModel(
  widgetToken: string,
  sessionId: string,
  payload: WidgetUpdateSessionModelPayload
) {
  if (USE_REMOTE_API) {
    return requestJson<WidgetSessionSummary>(`/api/web-widget/sessions/${encodeURIComponent(sessionId)}/model`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${widgetToken}`
      },
      body: JSON.stringify(payload)
    });
  }

  await delay(80);
  const { token, state } = assertToken(widgetToken);
  assertWritableToken(token);
  const session = state.sessions.find((item) => item.id === sessionId && item.userId === token.userId);
  if (!session) {
    throw new Error('SESSION_NOT_FOUND');
  }

  const modelSet = await getAgentModelOptions(session.agentId);
  const allowedModels = new Set(modelSet.items.map((item) => item.value));
  if (!allowedModels.has(payload.model)) {
    throw new Error('MODEL_NOT_ALLOWED');
  }

  session.model = payload.model;
  session.updatedAt = formatTimestamp();
  saveState(state);
  return buildSummary(session);
}

export async function confirmWidgetNativeSessionLink(
  widgetToken: string,
  sessionId: string,
  payload: WidgetNativeSessionLinkPayload
) {
  if (USE_REMOTE_API) {
    return requestJson<WidgetSessionSummary>(
      `/api/web-widget/sessions/${encodeURIComponent(sessionId)}/native-link`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${widgetToken}`
        },
        body: JSON.stringify(payload)
      }
    );
  }

  await delay(80);
  const { token, state } = assertToken(widgetToken);
  assertWritableToken(token);
  const session = state.sessions.find((item) => item.id === sessionId && item.userId === token.userId);
  if (!session) {
    throw new Error('SESSION_NOT_FOUND');
  }
  const nativeSessions = await listNativeOpenClawSessions({ agentId: session.agentId, limit: 200 });
  const matched = nativeSessions.items.find((item) => item.id === payload.nativeSessionId);
  if (!matched) {
    throw new Error('NATIVE_SESSION_NOT_FOUND');
  }
  session.nativeSession = {
    nativeSessionId: matched.id,
    title: matched.title,
    userLabel: matched.userLabel,
    channel: matched.channel,
    updatedAt: matched.updatedAt,
    confidence: 'confirmed',
    sessionFile: matched.sessionFile,
    source: 'manual',
    linkedAt: formatTimestamp(),
    linkedBy: 'local-session-view'
  };
  pushNativeSessionAudit(state, {
    sessionId: session.id,
    userId: session.userId,
    agentId: session.agentId,
    action: 'linked',
    previousNativeSessionId: session.nativeSession?.nativeSessionId ?? null,
    previousTitle: session.nativeSession?.title ?? null,
    currentNativeSessionId: matched.id,
    currentTitle: matched.title,
    source: 'manual',
    operator: 'local-session-view'
  });
  saveState(state);
  return buildSummary(session);
}

export async function clearWidgetNativeSessionLink(widgetToken: string, sessionId: string) {
  if (USE_REMOTE_API) {
    return requestJson<WidgetSessionSummary>(
      `/api/web-widget/sessions/${encodeURIComponent(sessionId)}/native-link`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${widgetToken}`
        }
      }
    );
  }

  await delay(80);
  const { token, state } = assertToken(widgetToken);
  assertWritableToken(token);
  const session = state.sessions.find((item) => item.id === sessionId && item.userId === token.userId);
  if (!session) {
    throw new Error('SESSION_NOT_FOUND');
  }
  pushNativeSessionAudit(state, {
    sessionId: session.id,
    userId: session.userId,
    agentId: session.agentId,
    action: 'unlinked',
    previousNativeSessionId: session.nativeSession?.nativeSessionId ?? null,
    previousTitle: session.nativeSession?.title ?? null,
    currentNativeSessionId: null,
    currentTitle: null,
    source: 'manual',
    operator: 'local-session-view'
  });
  session.nativeSession = null;
  saveState(state);
  return buildSummary(session);
}

export async function deleteWidgetSession(widgetToken: string, sessionId: string) {
  if (USE_REMOTE_API) {
    return requestJson<{ success: boolean }>(`/api/web-widget/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${widgetToken}`
      }
    });
  }

  await delay(80);
  const { token, state } = assertToken(widgetToken);
  assertWritableToken(token);
  state.sessions = state.sessions.filter((item) => !(item.id === sessionId && item.userId === token.userId));
  saveState(state);
  return { success: true };
}

export async function getWidgetSessionMessages(widgetToken: string, sessionId: string): Promise<WidgetSessionDetail> {
  if (USE_REMOTE_API) {
    return requestJson<WidgetSessionDetail>(`/api/web-widget/sessions/${encodeURIComponent(sessionId)}/messages`, {
      headers: {
        Authorization: `Bearer ${widgetToken}`
      }
    });
  }

  await delay();
  const { token, state } = assertToken(widgetToken);
  const session = state.sessions.find((item) => item.id === sessionId && item.userId === token.userId);
  if (!session) {
    throw new Error('SESSION_NOT_FOUND');
  }
  return {
    session: {
      id: session.id,
      agentId: session.agentId,
      title: session.title,
      model: session.model,
      nativeSession: session.nativeSession ?? null
    },
    messages: structuredClone(session.messages)
  };
}

export async function uploadWidgetFiles(
  widgetToken: string,
  payload: { agentId: string; sessionId?: string; files: File[]; kind: UploadKind }
): Promise<WidgetUploadItem[]> {
  if (USE_REMOTE_API) {
    const form = new FormData();
    payload.files.forEach((file) => form.append('file', file));
    form.set('agentId', payload.agentId);
    form.set('kind', payload.kind);
    if (payload.sessionId) {
      form.set('sessionId', payload.sessionId);
    }
    return requestWithoutJson<WidgetUploadItem[]>('/api/web-widget/uploads', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${widgetToken}`
      },
      body: form
    });
  }

  await delay(160);
  const { token, state } = assertToken(widgetToken);
  assertWritableToken(token);
  const created = payload.files.map((file) => {
    const upload: StoredUpload = {
      uploadId: uid('upl'),
      userId: token.userId,
      agentId: payload.agentId,
      sessionId: payload.sessionId,
      kind: payload.kind,
      name: file.name,
      size: file.size,
      contentType: file.type || (payload.kind === 'image' ? 'image/*' : 'application/octet-stream'),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString()
    };
    state.uploads.push(upload);
    return upload;
  });
  saveState(state);
  return created.map((item) => ({
    uploadId: item.uploadId,
    kind: item.kind,
    name: item.name,
    size: item.size,
    contentType: item.contentType,
    expiresAt: item.expiresAt
  }));
}

export async function listWidgetUploads(
  widgetToken: string,
  params: { agentId: string; sessionId?: string }
): Promise<WidgetUploadItem[]> {
  if (USE_REMOTE_API) {
    const search = new URLSearchParams({
      agentId: params.agentId
    });
    if (params.sessionId?.trim()) {
      search.set('sessionId', params.sessionId.trim());
    }
    const response = await requestJson<WidgetUploadListResponse>(`/api/web-widget/uploads?${search.toString()}`, {
      headers: {
        Authorization: `Bearer ${widgetToken}`
      }
    });
    return response.items;
  }

  await delay(80);
  const { token, state } = assertToken(widgetToken);
  return state.uploads.filter(
    (item) =>
      item.userId === token.userId &&
      item.agentId === params.agentId &&
      (!params.sessionId?.trim() || item.sessionId === params.sessionId.trim())
  );
}

export async function deleteWidgetUpload(widgetToken: string, uploadId: string) {
  if (USE_REMOTE_API) {
    return requestJson<{ success: boolean }>(`/api/web-widget/uploads/${encodeURIComponent(uploadId)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${widgetToken}`
      }
    });
  }

  await delay(60);
  const { token, state } = assertToken(widgetToken);
  assertWritableToken(token);
  state.uploads = state.uploads.filter((item) => !(item.uploadId === uploadId && item.userId === token.userId));
  saveState(state);
  return { success: true };
}

export async function sendWidgetMessage(widgetToken: string, payload: WidgetSendMessagePayload): Promise<WidgetSendMessageResponse> {
  if (USE_REMOTE_API) {
    return requestJsonWithTimeout<WidgetSendMessageResponse>('/api/web-widget/messages', WIDGET_SEND_TIMEOUT_MS, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${widgetToken}`
      },
      body: JSON.stringify(payload)
    });
  }

  await delay(180);
  const { token, state } = assertToken(widgetToken);
  assertWritableToken(token);
  const user = await resolvePlatformUser(token.userId);
  const uploads = state.uploads
    .filter((item) => payload.uploads.some((upload) => upload.uploadId === item.uploadId))
    .map((item) => ({
      id: item.uploadId,
      name: item.name,
      kind: item.kind,
      contentType: item.contentType
    }));

  let session = payload.sessionId
    ? state.sessions.find((item) => item.id === payload.sessionId && item.userId === token.userId)
    : undefined;

  if (!session) {
    const modelSet = await getAgentModelOptions(payload.agentId);
    session = {
      id: uid('sess'),
      userId: token.userId,
      agentId: payload.agentId,
      title: '新建会话',
      updatedAt: '刚刚',
      model: payload.model || modelSet.defaultModel,
      nativeSession: null,
      messages: []
    };
    state.sessions.unshift(session);
  }

  const content = payload.content.trim() || '请查看上传内容';
  const userMessage: WidgetMessage = {
    id: uid('msg'),
    role: 'user',
    content,
    time: formatMessageTime(),
    uploads: uploads.length ? uploads : undefined
  };
  const assistantMessage: WidgetMessage = {
    id: uid('msg'),
    role: 'assistant',
    content: await assistantReply(payload.agentId, user.name, content, uploads),
    time: formatMessageTime()
  };

  session.agentId = payload.agentId;
  session.model = payload.model || session.model;
  session.updatedAt = '刚刚';
  if (session.title === '新建会话') {
    session.title = payload.content.trim().slice(0, 12) || uploads[0]?.name.slice(0, 12) || '新建会话';
  }
  session.messages.push(userMessage, assistantMessage);

  state.uploads = state.uploads.filter((item) => !payload.uploads.some((upload) => upload.uploadId === item.uploadId));
  saveState(state);

  return {
    sessionId: session.id,
    requestId: uid('req'),
    userMessage,
    assistantMessage,
    stream: {
      enabled: false,
      url: null
    }
  };
}

export async function streamWidgetMessage(
  widgetToken: string,
  payload: WidgetSendMessagePayload,
  handlers: {
    onStart?: (data: WidgetSendStreamStartPayload) => void;
    onChunk?: (data: WidgetSendStreamChunkPayload) => void;
    onDone?: (data: WidgetSendStreamDonePayload) => void;
    onProgress?: (data: WidgetSendStreamStatusPayload) => void;
    onHeartbeat?: (data: WidgetSendStreamStatusPayload) => void;
    onError?: (data: WidgetSendStreamErrorPayload) => void;
  } = {},
  options?: {
    signal?: AbortSignal;
  }
): Promise<WidgetSendStreamDonePayload | null> {
  const throwIfAborted = () => {
    if (options?.signal?.aborted) {
      throw new DOMException('The operation was aborted.', 'AbortError');
    }
  };

  const processEventBlocks = (
    rawBuffer: string,
    onFinalPayload: (payload: WidgetSendStreamDonePayload) => void
  ) => {
    const blocks = rawBuffer.split('\n\n');
    let remainder = blocks.pop() ?? '';

    for (const block of blocks) {
      if (!block.trim()) {
        continue;
      }

      let eventType = '';
      let dataText = '';

      for (const rawLine of block.split('\n')) {
        const line = rawLine.trimEnd();
        if (!line) {
          continue;
        }

        const separatorIndex = line.indexOf(':');
        if (separatorIndex <= 0) {
          continue;
        }

        const field = line.slice(0, separatorIndex).trim();
        const value = line.slice(separatorIndex + 1).trimStart();

        if (field === 'event') {
          eventType = value;
        } else if (field === 'data') {
          dataText += (dataText ? '\n' : '') + value;
        }
      }

      if (!eventType || !dataText) {
        continue;
      }

      const parsed = JSON.parse(dataText) as
        | WidgetSendStreamStartPayload
        | WidgetSendStreamChunkPayload
        | WidgetSendStreamDonePayload
        | WidgetSendStreamStatusPayload
        | WidgetSendStreamErrorPayload;

      switch (eventType) {
        case 'start':
          handlers.onStart?.(parsed as WidgetSendStreamStartPayload);
          break;
        case 'chunk':
          handlers.onChunk?.(parsed as WidgetSendStreamChunkPayload);
          break;
        case 'done': {
          const donePayload = parsed as WidgetSendStreamDonePayload;
          onFinalPayload(donePayload);
          handlers.onDone?.(donePayload);
          break;
        }
        case 'progress':
          handlers.onProgress?.(parsed as WidgetSendStreamStatusPayload);
          break;
        case 'heartbeat':
          handlers.onHeartbeat?.(parsed as WidgetSendStreamStatusPayload);
          break;
        case 'error': {
          const errorPayload = parsed as WidgetSendStreamErrorPayload;
          handlers.onError?.(errorPayload);
          if (errorPayload.code) {
            throw new Error(
              errorPayload.message && errorPayload.message !== errorPayload.code
                ? `${errorPayload.code}::${errorPayload.message}`
                : errorPayload.code
            );
          }
          throw new Error(errorPayload.message || 'WIDGET_STREAM_FAILED');
        }
        default:
          break;
      }
    }

    return remainder;
  };

  if (USE_REMOTE_API) {
    throwIfAborted();
    const response = await fetch(apiUrl('/api/web-widget/messages/stream'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${widgetToken}`,
        'Content-Type': 'application/json'
      },
      signal: options?.signal,
      body: JSON.stringify({
        ...payload,
        stream: true
      })
    });

    if (!response.ok || !response.body) {
      await throwRemoteError(response);
      return null;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalPayload: WidgetSendStreamDonePayload | null = null;

    while (true) {
      throwIfAborted();
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      buffer = processEventBlocks(buffer, (payload) => {
        finalPayload = payload;
      });
    }

    if (buffer.trim()) {
      processEventBlocks(`${buffer}\n\n`, (payload) => {
        finalPayload = payload;
      });
    }

    return finalPayload;
  }

  throwIfAborted();
  const response = await sendWidgetMessage(widgetToken, {
    ...payload,
    stream: false
  });

  const startPayload: WidgetSendStreamStartPayload = {
    requestId: response.requestId,
    sessionId: response.sessionId,
    userMessage: response.userMessage,
    assistantMessage: {
      ...response.assistantMessage,
      content: ''
    },
    model: payload.model || ''
  };
  handlers.onStart?.(startPayload);

  const content = response.assistantMessage.content;
  const step = Math.max(1, Math.ceil(content.length / 24));
  for (let cursor = 0; cursor < content.length; cursor += step) {
    throwIfAborted();
    await delay(16);
    handlers.onChunk?.({
      sessionId: response.sessionId,
      messageId: response.assistantMessage.id,
      content: content.slice(cursor, cursor + step)
    });
  }

  const donePayload: WidgetSendStreamDonePayload = {
    requestId: response.requestId,
    sessionId: response.sessionId,
    userMessage: response.userMessage,
    assistantMessage: response.assistantMessage,
    summary: {
      id: response.sessionId,
      userId: '',
      agentId: payload.agentId,
      title: response.userMessage.content.slice(0, 12) || '新建会话',
      updatedAt: '刚刚',
      model: payload.model || '',
      lastMessagePreview: response.assistantMessage.content,
      nativeSession: null
    }
  };
  handlers.onDone?.(donePayload);
  return donePayload;
}

export async function syncWidgetUserAccess(records: Array<{ userId: string; agentIds: string[] }>) {
  const normalized = Object.fromEntries(
    records.map((item) => [
      item.userId,
      Array.from(new Set(item.agentIds.filter((agentId) => Boolean(agentId))))
    ])
  );

  userAccessAgentMapCache = normalized;
  safeUserAccessStorageSet(normalized);

  if (USE_REMOTE_API) {
    return requestJson<{ success: boolean }>('/api/web-widget/admin/user-access/sync', {
      method: 'POST',
      body: JSON.stringify({ records })
    });
  }

  await delay(60);
  return { success: true };
}

export async function purgeWidgetSessionsByUserAgents(userId: string, agentIds: string[]) {
  const normalizedAgentIds = Array.from(new Set(agentIds.filter(Boolean)));
  if (!userId || !normalizedAgentIds.length) {
    return { success: true };
  }

  if (USE_REMOTE_API) {
    return requestJson<{ success: boolean }>('/api/web-widget/admin/sessions/purge', {
      method: 'POST',
      body: JSON.stringify({
        userId,
        agentIds: normalizedAgentIds
      })
    });
  }

  await delay(60);
  const state = getState();
  state.sessions = state.sessions.filter(
    (item) => !(item.userId === userId && normalizedAgentIds.includes(item.agentId))
  );
  state.uploads = state.uploads.filter(
    (item) => !(item.userId === userId && normalizedAgentIds.includes(item.agentId))
  );
  saveState(state);
  return { success: true };
}

export async function listWidgetAdminSessions(params: {
  userId?: string;
  agentIds?: string[];
  keyword?: string;
  limit?: number;
} = {}): Promise<WidgetAdminSessionListResponse> {
  if (USE_REMOTE_API) {
    const search = new URLSearchParams();
    if (params.userId?.trim()) {
      search.set('userId', params.userId.trim());
    }
    if (params.keyword?.trim()) {
      search.set('keyword', params.keyword.trim());
    }
    if (typeof params.limit === 'number' && params.limit > 0) {
      search.set('limit', String(params.limit));
    }
    for (const agentId of params.agentIds ?? []) {
      if (agentId.trim()) {
        search.append('agentId', agentId.trim());
      }
    }
    return requestJson<WidgetAdminSessionListResponse>(
      `/api/web-widget/admin/sessions${search.toString() ? `?${search.toString()}` : ''}`
    );
  }

  await delay(60);
  const state = getStoredStateWithoutSeed();
  const userId = params.userId?.trim() ?? '';
  const keyword = params.keyword?.trim() ?? '';
  const agentIds = new Set((params.agentIds ?? []).map((item) => item.trim()).filter(Boolean));
  const filtered = state.sessions
    .filter((item) => (!userId ? true : item.userId === userId))
    .filter((item) => (!agentIds.size ? true : agentIds.has(item.agentId)))
    .filter((item) => {
      if (!keyword) {
        return true;
      }
      const lastMessage = item.messages[item.messages.length - 1];
      return item.title.includes(keyword) || lastMessage?.content.includes(keyword);
    })
    .sort((left, right) => String(right.updatedAt).localeCompare(String(left.updatedAt)));

  const items =
    typeof params.limit === 'number' && params.limit > 0
      ? filtered.slice(0, params.limit)
      : filtered;

  return {
    items: items.map(buildSummary),
    total: filtered.length
  };
}

export async function listNativeOpenClawSessions(params: {
  agentId?: string;
  keyword?: string;
  limit?: number;
}) {
  if (USE_REMOTE_API) {
    const search = new URLSearchParams();
    if (params.agentId?.trim()) {
      search.set('agentId', params.agentId.trim());
    }
    if (params.keyword?.trim()) {
      search.set('keyword', params.keyword.trim());
    }
    if (typeof params.limit === 'number' && params.limit > 0) {
      search.set('limit', String(params.limit));
    }
    const query = search.toString();
    return requestJson<WidgetNativeSessionListResponse>(
      `/api/web-widget/admin/native-sessions${query ? `?${query}` : ''}`
    );
  }

  const payload = await fetchOpenClawSessions();
  const keyword = params.keyword?.trim() ?? '';
  const items = payload.items.filter((item) => {
    if (params.agentId?.trim() && item.agentId !== params.agentId.trim()) {
      return false;
    }
    if (!keyword) {
      return true;
    }
    return (
      item.title.includes(keyword) ||
      item.preview.includes(keyword) ||
      item.userLabel.includes(keyword) ||
      item.userId.includes(keyword)
    );
  });
  const limitedItems =
    typeof params.limit === 'number' && params.limit > 0
      ? items.slice(0, params.limit)
      : items;

  return {
    items: limitedItems.map((item) => ({
      id: item.id,
      sessionKey: item.sessionKey,
      agentId: item.agentId,
      userId: item.userId,
      userLabel: item.userLabel,
      channel: item.channel,
      title: item.title,
      preview: item.preview,
      updatedAt: item.updatedAt,
      model: item.model,
      messageCount: item.messages.length,
      sessionFile: ''
    })),
    total: items.length
  } satisfies WidgetNativeSessionListResponse;
}

export async function listNativeSessionAudits(params: {
  sessionId?: string;
  userId?: string;
  agentId?: string;
  limit?: number;
}) {
  if (USE_REMOTE_API) {
    const search = new URLSearchParams();
    if (params.sessionId?.trim()) {
      search.set('sessionId', params.sessionId.trim());
    }
    if (params.userId?.trim()) {
      search.set('userId', params.userId.trim());
    }
    if (params.agentId?.trim()) {
      search.set('agentId', params.agentId.trim());
    }
    if (typeof params.limit === 'number' && params.limit > 0) {
      search.set('limit', String(params.limit));
    }
    const query = search.toString();
    return requestJson<WidgetNativeSessionAuditListResponse>(
      `/api/web-widget/admin/native-link-audits${query ? `?${query}` : ''}`
    );
  }

  await delay(60);
  const state = getState();
  const items = state.nativeSessionAudits
    .filter((item) => !params.sessionId?.trim() || item.sessionId === params.sessionId.trim())
    .filter((item) => !params.userId?.trim() || item.userId === params.userId.trim())
    .filter((item) => !params.agentId?.trim() || item.agentId === params.agentId.trim())
    .slice(0, typeof params.limit === 'number' && params.limit > 0 ? params.limit : 80);

  return {
    items,
    total: items.length
  } satisfies WidgetNativeSessionAuditListResponse;
}
