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

async function requestJson<T>(path: string, init: RequestInit = {}) {
  const response = await fetch(apiUrl(path), init);
  if (!response.ok) {
    await throwApiError(response);
  }
  return response.json() as Promise<T>;
}

export interface TopicSelectionFormPayload {
  specialty: string;
  researchGoal: string;
  researchType: string;
  diseaseArea: string;
  population: string;
  researchData: string;
  researchSamples: string;
  dataScale: string;
  availability: string;
  researchDirections: string;
  statisticsSoftware: string;
  technicalSkills: string;
  targetJournal: string;
  timeLimit: string;
  fundingConditions: string;
}

export interface TopicSelectionScenarioItem {
  title: string;
  content: string;
}

export interface TopicSelectionTopicItem {
  id: string;
  title: string;
  topicType: string;
  directionLabel: string;
  designSuggestion: string;
  matchReason: string;
  innovationPoint: string;
  difficulty: string;
  expectedOutcome: string;
  limitations: string[];
  priorityLevel: string;
  priorityClass: string;
  priorityReason: string;
}

export interface TopicSelectionEasyWin {
  title: string;
  summary: string;
  reasons: string[];
}

export interface TopicSelectionPriorityScoreItem {
  priorityLevel: string;
  title: string;
  researchGoalMatch: number;
  resourceMatch: number;
  designComplexity: number;
  statisticalFeasibility: number;
  innovationPublicationPotential: number;
  timeRiskControl: number;
  compositeScore: number;
}

export interface TopicSelectionWordSectionItem {
  title: string;
  paragraphs: string[];
}

export interface TopicSelectionReportResponse {
  generatedAt: string;
  summary: string;
  scenario: TopicSelectionScenarioItem[];
  topics: TopicSelectionTopicItem[];
  priorityMatrix: TopicSelectionPriorityScoreItem[];
  easyWin: TopicSelectionEasyWin;
  comprehensiveSuggestions: string[];
  wordPreviewSections: TopicSelectionWordSectionItem[];
}

export type TopicSelectionTaskStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface TopicSelectionTaskSubmitResponse {
  taskId: string;
  status: TopicSelectionTaskStatus;
  message: string;
}

export interface TopicSelectionTaskStatusResponse {
  taskId: string;
  status: TopicSelectionTaskStatus;
  message: string;
  generatedAt: string;
  updatedAt: string;
  form: TopicSelectionFormPayload;
  result: TopicSelectionReportResponse | null;
}

export interface TopicSelectionTaskHistoryItem {
  taskId: string;
  title: string;
  subtitle: string;
  status: TopicSelectionTaskStatus;
  generatedAt: string;
  updatedAt: string;
}

export interface TopicSelectionExportPayload extends TopicSelectionFormPayload {
  result?: TopicSelectionReportResponse | null;
}

export async function submitTopicSelectionTask(payload: TopicSelectionFormPayload) {
  return requestJson<TopicSelectionTaskSubmitResponse>('/api/topic-selection/tasks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
}

export async function fetchTopicSelectionTask(taskId: string) {
  return requestJson<TopicSelectionTaskStatusResponse>(
    `/api/topic-selection/tasks/${encodeURIComponent(taskId)}`
  );
}

export async function fetchTopicSelectionTasks() {
  return requestJson<TopicSelectionTaskHistoryItem[]>('/api/topic-selection/tasks');
}

export async function deleteTopicSelectionTask(taskId: string) {
  const response = await fetch(apiUrl(`/api/topic-selection/tasks/${encodeURIComponent(taskId)}`), {
    method: 'DELETE'
  });
  if (!response.ok) {
    await throwApiError(response);
  }
}

export async function exportTopicSelectionDocx(payload: TopicSelectionExportPayload) {
  const response = await fetch(apiUrl('/api/topic-selection/export.docx'), {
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
  const fileName = decodeURIComponent(match?.[1] || match?.[2] || '辅助科研选题分析报告.docx');
  const blob = await response.blob();
  return { blob, fileName };
}
