export type WorkspaceTaskKind = 'one_off' | 'recurring'
export type WorkspaceRunStatus = 'running' | 'waiting_input' | 'success' | 'canceled'
export type WorkspaceStepStatus = 'pending' | 'running' | 'waiting_input' | 'success'

export interface WorkspaceMetricItem {
  label: string
  value: string
}

export interface WorkspaceTaskEntryItem {
  id: string
  agentId: string
  name: string
  summary: string
  taskKinds: string[]
  recommended: boolean
  lastUsedAt: string | null
}

export interface WorkspaceAgentItem {
  id: string
  name: string
  description: string
  icon: string
  enabled: boolean
  order: number
  taskEntries: WorkspaceTaskEntryItem[]
}

export interface WorkspaceAgentResponse {
  items: WorkspaceAgentItem[]
}

export interface WorkspaceRunListItem {
  id: string
  definitionId: string | null
  agentId: string
  entryId: string
  title: string
  taskKind: WorkspaceTaskKind
  status: WorkspaceRunStatus
  triggerSource: string
  currentStepId: string | null
  currentStepTitle: string | null
  updatedAt: string
  startedAt: string | null
  finishedAt: string | null
  definitionSummary: string
}

export interface WorkspaceRunListResponse {
  items: WorkspaceRunListItem[]
  page: number
  pageSize: number
  total: number
}

export interface WorkspaceAttachmentItem {
  id: string
  kind: 'image' | 'file' | string
  name: string
  size: number
  contentType: string | null
  storageKey: string
  createdAt: string
}

export interface WorkspaceMessageItem {
  id: string
  runId: string
  role: 'user' | 'assistant' | 'system' | string
  type: string
  content: string
  createdAt: string
  attachments: WorkspaceAttachmentItem[]
}

export interface WorkspaceStepItem {
  id: string
  runId: string
  code: string
  title: string
  detail: string
  required: boolean
  status: WorkspaceStepStatus
  waitingReason: string | null
  updatedAt: string
  metrics: WorkspaceMetricItem[]
}

export interface WorkspaceArtifactItem {
  id: string
  runId: string
  sourceStepId: string | null
  name: string
  type: string
  status: string
  version: number
  editable: boolean
  previewable: boolean
  previewUrl: string | null
  downloadUrl: string | null
  updatedAt: string
}

export interface WorkspaceScenarioPayload {
  type: string
  projectName: string
  datasetName: string
  diseaseName: string
  summary: Record<string, unknown>
}

export interface WorkspaceRunItem extends WorkspaceRunListItem {}

export interface WorkspaceRunDetailResponse {
  run: WorkspaceRunItem
  messages: WorkspaceMessageItem[]
  steps: WorkspaceStepItem[]
  artifacts: WorkspaceArtifactItem[]
  scenario: WorkspaceScenarioPayload | null
}

export interface WorkspaceArtifactDetailResponse extends WorkspaceArtifactItem {
  content: string
}

export interface CreateWorkspaceRunPayload {
  agentId: string
  entryId: string
  title: string
  taskKind: WorkspaceTaskKind
  description?: string
  structuredInputs?: Record<string, unknown>
  outputRequirements?: string
}

export interface CreateWorkspaceRunResponse {
  runId: string
  status: WorkspaceRunStatus
}

export interface AppendWorkspaceMessagePayload {
  content: string
  attachmentIds?: string[]
}

export interface AppendWorkspaceMessageResponse {
  runId: string
  accepted: boolean
  status: WorkspaceRunStatus
  messageId: string
}

export interface SaveWorkspaceArtifactDraftPayload {
  content: string
  editorMeta?: Record<string, unknown>
}

import { resolveApiBase } from './apiBase'

export interface SaveWorkspaceArtifactDraftResponse {
  artifactId: string
  version: number
  updatedAt: string
}

export interface WorkspaceSuccessResponse {
  success: boolean
}

// The workspace API currently lives behind the same local Spring Boot service
// as the web widget. Reuse that base URL by default so the workspace can boot
// in local development without requiring a second env var.
const API_BASE = resolveApiBase(
  import.meta.env.VITE_WORKSPACE_API_BASE_URL,
  import.meta.env.VITE_WIDGET_API_BASE_URL
)

function apiUrl(path: string) {
  return `${API_BASE}${path}`
}

async function throwWorkspaceError(response: Response) {
  try {
    const payload = (await response.json()) as { code?: string; message?: string }
    throw new Error(payload.message || payload.code || `HTTP_${response.status}`)
  } catch (error) {
    if (error instanceof Error) {
      throw error
    }
    throw new Error(`HTTP_${response.status}`)
  }
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {})
    }
  })
  if (!response.ok) {
    await throwWorkspaceError(response)
  }
  return response.json() as Promise<T>
}

async function requestForm<T>(path: string, body: FormData, init: RequestInit = {}): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    body
  })
  if (!response.ok) {
    await throwWorkspaceError(response)
  }
  return response.json() as Promise<T>
}

export async function fetchWorkspaceAgents() {
  return requestJson<WorkspaceAgentResponse>('/api/workspace/agents')
}

export async function fetchWorkspaceRuns(params?: {
  taskKind?: string
  status?: string
  keyword?: string
  page?: number
  pageSize?: number
}) {
  const search = new URLSearchParams()
  if (params?.taskKind) {
    search.set('taskKind', params.taskKind)
  }
  if (params?.status) {
    search.set('status', params.status)
  }
  if (params?.keyword) {
    search.set('keyword', params.keyword)
  }
  if (typeof params?.page === 'number') {
    search.set('page', String(params.page))
  }
  if (typeof params?.pageSize === 'number') {
    search.set('pageSize', String(params.pageSize))
  }
  const suffix = search.toString() ? `?${search.toString()}` : ''
  return requestJson<WorkspaceRunListResponse>(`/api/workspace/runs${suffix}`)
}

export async function fetchWorkspaceRunDetail(runId: string) {
  return requestJson<WorkspaceRunDetailResponse>(`/api/workspace/runs/${encodeURIComponent(runId)}`)
}

export async function createWorkspaceRun(payload: CreateWorkspaceRunPayload) {
  return requestJson<CreateWorkspaceRunResponse>('/api/workspace/runs', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}

export async function uploadWorkspaceAttachments(runId: string, files: File[]) {
  const form = new FormData()
  files.forEach((file) => {
    form.append('file', file)
  })
  return requestForm<WorkspaceAttachmentItem[]>(
    `/api/workspace/runs/${encodeURIComponent(runId)}/attachments`,
    form,
    { method: 'POST' }
  )
}

export async function appendWorkspaceMessage(runId: string, payload: AppendWorkspaceMessagePayload) {
  return requestJson<AppendWorkspaceMessageResponse>(`/api/workspace/runs/${encodeURIComponent(runId)}/messages`, {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}

export async function fetchWorkspaceSteps(runId: string) {
  return requestJson<WorkspaceStepItem[]>(`/api/workspace/runs/${encodeURIComponent(runId)}/steps`)
}

export async function fetchWorkspaceArtifacts(runId: string) {
  return requestJson<WorkspaceArtifactItem[]>(`/api/workspace/runs/${encodeURIComponent(runId)}/artifacts`)
}

export async function fetchWorkspaceArtifactDetail(artifactId: string) {
  return requestJson<WorkspaceArtifactDetailResponse>(`/api/workspace/artifacts/${encodeURIComponent(artifactId)}`)
}

export async function saveWorkspaceArtifactDraft(
  artifactId: string,
  payload: SaveWorkspaceArtifactDraftPayload
) {
  return requestJson<SaveWorkspaceArtifactDraftResponse>(
    `/api/workspace/artifacts/${encodeURIComponent(artifactId)}/draft`,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  )
}

export async function cancelWorkspaceRun(runId: string) {
  return requestJson<WorkspaceSuccessResponse>(`/api/workspace/runs/${encodeURIComponent(runId)}/cancel`, {
    method: 'POST'
  })
}

export async function rerunWorkspaceRun(runId: string) {
  return requestJson<CreateWorkspaceRunResponse>(`/api/workspace/runs/${encodeURIComponent(runId)}/rerun`, {
    method: 'POST'
  })
}

export function workspaceArtifactDownloadUrl(artifactId: string) {
  return apiUrl(`/api/workspace/artifacts/${encodeURIComponent(artifactId)}/download`)
}
