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

export interface LiteratureAnalysisFormPayload {
  researchDisease: string;
  therapyType: string;
  syndromePattern: string;
  tcmDisease: string;
  westernDisease: string;
  population: string;
  literatureTypes: string;
  timeRange: string;
  studyDesignTypes: string;
  analysisMode: 'direct_model' | 'hermes';
}

export interface LiteratureAnalysisSourceStatusItem {
  id: string;
  label: string;
  status: 'queued' | 'running' | 'success' | 'warning' | 'danger' | string;
  detail: string;
  itemCount?: number | null;
}

export interface LiteratureDocumentAnalysisItem {
  id: string;
  fileName: string;
  title: string;
  authors: string;
  journal: string;
  year: string;
  abstractText: string;
  fullTextStructure: string[];
  studyDesign: string;
  population: string;
  interventions: string;
  outcomes: string;
  mainResults: string;
  coreConclusion: string;
  literaturePositioning: string;
  clinicalApplicability: string;
  innovationPoints: string;
  methodologyQuality: string;
  outcomeInterpretation: string;
  tcmSyndromeRelevance: string;
  projectBasisFit: string;
  reviewCitationFit: string;
  evidenceAggregationFit: string;
  valueAndLimitations: string;
}

export interface LiteratureComparisonSummary {
  overview: string;
  highEvidenceDocs: string[];
  clinicalReferenceDocs: string[];
  projectBasisDocs: string[];
  weakMethodologyDocs: string[];
  evidenceAggregationDocs: string[];
  comparisonHighlights: string[];
}

export interface LiteratureAnalysisWordSectionItem {
  title: string;
  paragraphs: string[];
}

export interface LiteratureAnalysisResponse {
  generatedAt: string;
  directionSummary: string;
  sourceStatuses: LiteratureAnalysisSourceStatusItem[];
  documents: LiteratureDocumentAnalysisItem[];
  comparisonSummary: LiteratureComparisonSummary;
  wordPreviewSections: LiteratureAnalysisWordSectionItem[];
}

export type LiteratureAnalysisTaskStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface LiteratureAnalysisTaskSubmitResponse {
  taskId: string;
  status: LiteratureAnalysisTaskStatus;
  message: string;
}

export interface LiteratureAnalysisTaskStatusResponse {
  taskId: string;
  status: LiteratureAnalysisTaskStatus;
  message: string;
  generatedAt: string;
  updatedAt: string;
  form: LiteratureAnalysisFormPayload;
  result: LiteratureAnalysisResponse | null;
}

export interface LiteratureAnalysisExportPayload extends LiteratureAnalysisFormPayload {
  result?: LiteratureAnalysisResponse | null;
}

export interface LiteratureAnalysisTaskHistoryItem {
  taskId: string;
  title: string;
  subtitle: string;
  status: LiteratureAnalysisTaskStatus;
  generatedAt: string;
  updatedAt: string;
  documentCount?: number | null;
  analyzedCount?: number | null;
}

function createFormData(payload: LiteratureAnalysisFormPayload, files: File[]) {
  const formData = new FormData();
  formData.append('researchDisease', payload.researchDisease);
  formData.append('therapyType', payload.therapyType);
  formData.append('syndromePattern', payload.syndromePattern);
  formData.append('tcmDisease', payload.tcmDisease);
  formData.append('westernDisease', payload.westernDisease);
  formData.append('population', payload.population);
  formData.append('literatureTypes', payload.literatureTypes);
  formData.append('timeRange', payload.timeRange);
  formData.append('studyDesignTypes', payload.studyDesignTypes);
  formData.append('analysisMode', payload.analysisMode);
  files.forEach((file) => formData.append('file', file));
  return formData;
}

export async function analyzeLiteratureFiles(
  payload: LiteratureAnalysisFormPayload,
  files: File[]
) {
  const response = await fetch(apiUrl('/api/literature-analysis/analyze'), {
    method: 'POST',
    body: createFormData(payload, files)
  });
  if (!response.ok) {
    await throwApiError(response);
  }
  return response.json() as Promise<LiteratureAnalysisResponse>;
}

export async function submitLiteratureAnalysisTask(
  payload: LiteratureAnalysisFormPayload,
  files: File[]
) {
  const response = await fetch(apiUrl('/api/literature-analysis/tasks'), {
    method: 'POST',
    body: createFormData(payload, files)
  });
  if (!response.ok) {
    await throwApiError(response);
  }
  return response.json() as Promise<LiteratureAnalysisTaskSubmitResponse>;
}

export async function fetchLiteratureAnalysisTask(taskId: string) {
  return requestJson<LiteratureAnalysisTaskStatusResponse>(
    `/api/literature-analysis/tasks/${encodeURIComponent(taskId)}`
  );
}

export async function fetchLiteratureAnalysisTasks() {
  return requestJson<LiteratureAnalysisTaskHistoryItem[]>('/api/literature-analysis/tasks');
}

export async function deleteLiteratureAnalysisTask(taskId: string) {
  const response = await fetch(apiUrl(`/api/literature-analysis/tasks/${encodeURIComponent(taskId)}`), {
    method: 'DELETE'
  });
  if (!response.ok) {
    await throwApiError(response);
  }
}

export async function rerunLiteratureAnalysisDocument(taskId: string, documentId: string) {
  return requestJson<LiteratureAnalysisTaskStatusResponse>(
    `/api/literature-analysis/tasks/${encodeURIComponent(taskId)}/documents/${encodeURIComponent(documentId)}/rerun`,
    {
      method: 'POST'
    }
  );
}

export async function exportLiteratureAnalysisDocx(payload: LiteratureAnalysisExportPayload) {
  const response = await fetch(apiUrl('/api/literature-analysis/export.docx'), {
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
  const fileName = decodeURIComponent(match?.[1] || match?.[2] || '文献分析总结.docx');
  const blob = await response.blob();
  return { blob, fileName };
}

export function buildLiteratureAnalysisDocumentSourceUrl(taskId: string, documentId: string) {
  return apiUrl(
    `/api/literature-analysis/tasks/${encodeURIComponent(taskId)}/documents/${encodeURIComponent(documentId)}/source`
  );
}
