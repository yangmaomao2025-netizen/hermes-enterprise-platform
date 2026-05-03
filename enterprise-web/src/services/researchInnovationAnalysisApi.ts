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
  const response = await fetch(apiUrl(path), init);
  if (!response.ok) {
    await throwApiError(response);
  }
  return response.json() as Promise<T>;
}

export interface ResearchInnovationFormPayload {
  researchDisease: string;
  therapyType: string;
  syndromePattern: string;
  tcmDisease: string;
  westernDisease: string;
  population: string;
  researchType: string;
  outputUsage: string;
  reportMode: 'single_paper' | 'multi_literature' | 'topic_analysis';
  innovationClaim: string;
}

export interface ResearchInnovationSourceStatusItem {
  id: string;
  label: string;
  status: 'success' | 'warning' | 'danger' | string;
  detail: string;
  itemCount?: number | null;
}

export interface ResearchInnovationCorpusProfile {
  reportModeLabel: string;
  literatureCount: number;
  literatureSignals: string[];
  evidenceSummary: string;
  dataSupportSummary: string;
}

export interface ResearchInnovationStructuredBreakdown {
  researchGoals: string[];
  researchDirections: string[];
  evaluationMetrics: string[];
  innovationClaims: string[];
}

export interface ResearchInnovationStatusSummary {
  wellStudied: string[];
  risingHotspots: string[];
  promisingLowEvidence: string[];
  controversies: string[];
}

export interface ResearchInnovationAssessmentItem {
  dimension: string;
  existingResearch: string;
  innovationDegreeAnalysis: string;
  feasibilityAnalysis: string;
  recommendation: string;
}

export interface ResearchInnovationPointItem {
  title: string;
  value: string;
  researchIdea: string;
  priority: string;
  safetyFocus: string;
  economicFocus: string;
}

export interface ResearchInnovationWordSectionItem {
  title: string;
  paragraphs: string[];
}

export interface ResearchInnovationAnalysisResponse {
  analysisStage: 'breakdown_only' | 'full_report';
  generatedAt: string;
  directionSummary: string;
  sourceStatuses: ResearchInnovationSourceStatusItem[];
  corpusProfile: ResearchInnovationCorpusProfile;
  structuredBreakdown: ResearchInnovationStructuredBreakdown;
  researchStatusSummary: ResearchInnovationStatusSummary;
  innovationAssessments: ResearchInnovationAssessmentItem[];
  researchPoints: ResearchInnovationPointItem[];
  safetyAnalysis: string;
  economicAnalysis: string;
  hotspotSuggestions: string[];
  recommendationConclusion: string;
  wordPreviewSections: ResearchInnovationWordSectionItem[];
}

export type ResearchInnovationTaskStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface ResearchInnovationTaskSubmitResponse {
  taskId: string;
  status: ResearchInnovationTaskStatus;
  message: string;
}

export interface ResearchInnovationTaskStatusResponse {
  taskId: string;
  status: ResearchInnovationTaskStatus;
  message: string;
  generatedAt: string;
  updatedAt: string;
  form: ResearchInnovationFormPayload;
  result: ResearchInnovationAnalysisResponse | null;
}

export interface ResearchInnovationTaskHistoryItem {
  taskId: string;
  title: string;
  subtitle: string;
  status: ResearchInnovationTaskStatus;
  generatedAt: string;
  updatedAt: string;
  literatureCount?: number | null;
}

export interface ResearchInnovationExportPayload extends ResearchInnovationFormPayload {
  literatureFileNames?: string[];
  result?: ResearchInnovationAnalysisResponse | null;
}

function createFormData(payload: ResearchInnovationFormPayload, literatureFiles: File[]) {
  const formData = new FormData();
  formData.append('researchDisease', payload.researchDisease);
  formData.append('therapyType', payload.therapyType);
  formData.append('syndromePattern', payload.syndromePattern);
  formData.append('tcmDisease', payload.tcmDisease);
  formData.append('westernDisease', payload.westernDisease);
  formData.append('population', payload.population);
  formData.append('researchType', payload.researchType);
  formData.append('outputUsage', payload.outputUsage);
  formData.append('reportMode', payload.reportMode);
  formData.append('innovationClaim', payload.innovationClaim);
  literatureFiles.forEach((file) => formData.append('literatureFiles', file));
  return formData;
}

export async function analyzeResearchInnovation(payload: ResearchInnovationFormPayload, literatureFiles: File[]) {
  const response = await fetch(apiUrl('/api/research-innovation-analysis/analyze'), {
    method: 'POST',
    body: createFormData(payload, literatureFiles)
  });
  if (!response.ok) {
    await throwApiError(response);
  }
  return response.json() as Promise<ResearchInnovationAnalysisResponse>;
}

export async function submitResearchInnovationTask(payload: ResearchInnovationFormPayload, literatureFiles: File[]) {
  const response = await fetch(apiUrl('/api/research-innovation-analysis/tasks'), {
    method: 'POST',
    body: createFormData(payload, literatureFiles)
  });
  if (!response.ok) {
    await throwApiError(response);
  }
  return response.json() as Promise<ResearchInnovationTaskSubmitResponse>;
}

export async function fetchResearchInnovationTask(taskId: string) {
  return requestJson<ResearchInnovationTaskStatusResponse>(
    `/api/research-innovation-analysis/tasks/${encodeURIComponent(taskId)}`
  );
}

export async function fetchResearchInnovationTasks() {
  return requestJson<ResearchInnovationTaskHistoryItem[]>('/api/research-innovation-analysis/tasks');
}

export async function confirmResearchInnovationTask(
  taskId: string,
  structuredBreakdown: ResearchInnovationStructuredBreakdown
) {
  const response = await fetch(
    apiUrl(`/api/research-innovation-analysis/tasks/${encodeURIComponent(taskId)}/confirm`),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ structuredBreakdown })
    }
  );
  if (!response.ok) {
    await throwApiError(response);
  }
  return response.json() as Promise<ResearchInnovationTaskSubmitResponse>;
}

export async function deleteResearchInnovationTask(taskId: string) {
  const response = await fetch(apiUrl(`/api/research-innovation-analysis/tasks/${encodeURIComponent(taskId)}`), {
    method: 'DELETE'
  });
  if (!response.ok) {
    await throwApiError(response);
  }
}

export async function exportResearchInnovationDocx(payload: ResearchInnovationExportPayload) {
  const response = await fetch(apiUrl('/api/research-innovation-analysis/export.docx'), {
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
  const fileName = decodeURIComponent(match?.[1] || match?.[2] || '科研创新性分析报告.docx');
  const blob = await response.blob();
  return { blob, fileName };
}
