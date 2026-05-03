import { resolveApiBase } from './apiBase';

const API_BASE = resolveApiBase(
  import.meta.env.VITE_WORKSPACE_API_BASE_URL,
  import.meta.env.VITE_WIDGET_API_BASE_URL
);

function apiUrl(path: string) {
  return `${API_BASE}${path}`;
}

async function throwApiError(response: Response) {
  try {
    const payload = (await response.json()) as { code?: string; message?: string };
    throw new Error(payload.message || payload.code || `HTTP_${response.status}`);
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error(`HTTP_${response.status}`);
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
    await throwApiError(response);
  }
  return response.json() as Promise<T>;
}

export interface LiteratureSearchFormPayload {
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

export interface LiteratureSourceStatusItem {
  id: string;
  label: string;
  status: 'success' | 'warning' | 'danger' | string;
  detail: string;
  itemCount?: number | null;
  actionLabel?: string | null;
  actionUrl?: string | null;
}

export interface LiteratureRecommendedPaperItem {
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

export interface LiteratureHotspotItem {
  id: string;
  order: number;
  title: string;
  summary: string;
  focus: string;
  searchKeywords: string[];
  hotspotReasons: string[];
  papers: LiteratureRecommendedPaperItem[];
}

export interface LiteratureWordPreviewSectionItem {
  title: string;
  paragraphs: string[];
}

export interface LiteratureRecommendationResponse {
  generatedAt: string;
  normalizationNote: string;
  directionSummary: string;
  sourceStatuses: LiteratureSourceStatusItem[];
  hotspots: LiteratureHotspotItem[];
  wordPreviewSections: LiteratureWordPreviewSectionItem[];
}

export interface LiteratureHotspotTaskSubmitResponse {
  taskId: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  message: string;
}

export interface LiteratureHotspotTaskStatusResponse {
  taskId: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  message: string;
  generatedAt: string;
  updatedAt: string;
  form: LiteratureSearchFormPayload;
  result: LiteratureRecommendationResponse | null;
}

export interface LiteratureHotspotTaskHistoryItem {
  taskId: string;
  title: string;
  subtitle: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  generatedAt: string;
  updatedAt: string;
  hotspotCount?: number | null;
  paperCount?: number | null;
}

export interface LiteratureExportPayload extends LiteratureSearchFormPayload {
  result?: LiteratureRecommendationResponse | null;
}

export async function generateLiteratureRecommendations(payload: LiteratureSearchFormPayload) {
  return requestJson<LiteratureRecommendationResponse>('/api/literature-hotspot/recommendations', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function submitLiteratureHotspotTask(payload: LiteratureSearchFormPayload) {
  return requestJson<LiteratureHotspotTaskSubmitResponse>('/api/literature-hotspot/tasks', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function fetchLiteratureHotspotTasks() {
  return requestJson<LiteratureHotspotTaskHistoryItem[]>('/api/literature-hotspot/tasks');
}

export async function fetchLiteratureHotspotTask(taskId: string) {
  return requestJson<LiteratureHotspotTaskStatusResponse>(
    `/api/literature-hotspot/tasks/${encodeURIComponent(taskId)}`
  );
}

export async function deleteLiteratureHotspotTask(taskId: string) {
  const response = await fetch(apiUrl(`/api/literature-hotspot/tasks/${encodeURIComponent(taskId)}`), {
    method: 'DELETE'
  });
  if (!response.ok) {
    await throwApiError(response);
  }
}

export async function exportLiteratureRecommendationsDocx(payload: LiteratureExportPayload) {
  const response = await fetch(apiUrl('/api/literature-hotspot/export.docx'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await throwApiError(response);
  }
  const disposition = response.headers.get('content-disposition') || '';
  const match = disposition.match(/filename\*=UTF-8''([^;]+)|filename=\"?([^\";]+)\"?/i);
  const fileName = decodeURIComponent(match?.[1] || match?.[2] || '研究热点与文献述评.docx');
  const blob = await response.blob();
  return { blob, fileName };
}

export function buildLiteratureHotspotPaperSourceUrl(taskId: string, hotspotId: string, paperId: string) {
  return apiUrl(
    `/api/literature-hotspot/tasks/${encodeURIComponent(taskId)}/hotspots/${encodeURIComponent(hotspotId)}/papers/${encodeURIComponent(paperId)}/source`
  );
}
