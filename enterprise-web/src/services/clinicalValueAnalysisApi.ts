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

export interface ClinicalValueAnalysisFormPayload {
  researchDisease: string;
  therapyType: string;
  syndromePattern: string;
  tcmDisease: string;
  westernDisease: string;
  population: string;
  researchType: string;
  outputPurpose: string;
}

export interface ClinicalValueSourceStatusItem {
  id: string;
  label: string;
  status: 'queued' | 'running' | 'success' | 'warning' | 'danger' | string;
  detail: string;
  itemCount?: number | null;
}

export interface ClinicalValueDimensionScoreItem {
  title: string;
  score: number;
  scoreLabel: string;
  summary: string;
}

export interface ClinicalValueUploadedAssetItem {
  id: string;
  fileName: string;
  kind: string;
  summary: string;
  rowCount?: number | null;
  fieldCount?: number | null;
}

export interface ClinicalPainPointItem {
  title: string;
  priority: string;
  rationale: string;
  evidenceHint: string;
}

export interface StructuredEvidenceItem {
  id: string;
  sourceFileName: string;
  diseasePopulation: string;
  researchQuestion: string;
  studyDesign: string;
  inclusionCriteria: string;
  exclusionCriteria: string;
  baselineFeatures: string;
  exposureOrTreatment: string;
  comparator: string;
  timeline: string;
  followUpDuration: string;
  outcomes: string;
  lossToFollowUp: string;
  confounders: string;
  mainConclusion: string;
  evidenceLevel: string;
  limitations: string;
}

export interface RequiredFieldItem {
  category: string;
  fieldName: string;
  definition: string;
  priority: string;
}

export interface FieldMappingItem {
  researchField: string;
  literatureDefinition: string;
  dataField: string;
  existence: string;
  namingConsistency: string;
  definitionConsistency: string;
  standardization: string;
  missingRate: string;
  availableSampleSize: string;
  conclusion: string;
  remark: string;
}

export interface FeasibilitySummary {
  level: string;
  rationale: string;
  matchedFieldCount: number;
  totalFieldCount: number;
  estimatedSampleSize: number;
}

export interface SupportedQuestionItem {
  title: string;
  clinicalValue: string;
  literatureSupport: string;
  requiredFields: string[];
  dataMatch: string;
  estimatedSampleSize: string;
  suggestedDesign: string;
  mainRisks: string;
  priority: string;
}

export interface RecommendationSummary {
  title: string;
  rationale: string;
  suggestedDesign: string;
  expectedDeliverable: string;
}

export interface WordSectionItem {
  title: string;
  paragraphs: string[];
}

export interface ClinicalValueAnalysisResponse {
  generatedAt: string;
  directionSummary: string;
  sourceStatuses: ClinicalValueSourceStatusItem[];
  priorityDimensionScores: ClinicalValueDimensionScoreItem[];
  uploadedLiteratures: ClinicalValueUploadedAssetItem[];
  uploadedDataFiles: ClinicalValueUploadedAssetItem[];
  clinicalProblemDefinition: string;
  painPoints: ClinicalPainPointItem[];
  evidenceTable: StructuredEvidenceItem[];
  requiredFields: RequiredFieldItem[];
  fieldMappings: FieldMappingItem[];
  feasibilitySummary: FeasibilitySummary;
  supportedQuestions: SupportedQuestionItem[];
  recommendationSummary: RecommendationSummary;
  risksAndLimitations: string[];
  conclusion: string;
  wordPreviewSections: WordSectionItem[];
}

export type ClinicalValueTaskStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface ClinicalValueAnalysisTaskSubmitResponse {
  taskId: string;
  status: ClinicalValueTaskStatus;
  message: string;
}

export interface ClinicalValueAnalysisTaskStatusResponse {
  taskId: string;
  status: ClinicalValueTaskStatus;
  message: string;
  generatedAt: string;
  updatedAt: string;
  form: ClinicalValueAnalysisFormPayload;
  result: ClinicalValueAnalysisResponse | null;
}

export interface ClinicalValueAnalysisTaskHistoryItem {
  taskId: string;
  title: string;
  subtitle: string;
  status: ClinicalValueTaskStatus;
  generatedAt: string;
  updatedAt: string;
  literatureCount?: number | null;
  dataFileCount?: number | null;
}

export interface ClinicalValueAnalysisExportPayload extends ClinicalValueAnalysisFormPayload {
  result?: ClinicalValueAnalysisResponse | null;
}

function createFormData(payload: ClinicalValueAnalysisFormPayload, literatureFiles: File[], dataFiles: File[]) {
  const formData = new FormData();
  formData.append('researchDisease', payload.researchDisease);
  formData.append('therapyType', payload.therapyType);
  formData.append('syndromePattern', payload.syndromePattern);
  formData.append('tcmDisease', payload.tcmDisease);
  formData.append('westernDisease', payload.westernDisease);
  formData.append('population', payload.population);
  formData.append('researchType', payload.researchType);
  formData.append('outputPurpose', payload.outputPurpose);
  literatureFiles.forEach((file) => formData.append('literatureFile', file));
  dataFiles.forEach((file) => formData.append('dataFile', file));
  return formData;
}

export async function analyzeClinicalValueFiles(
  payload: ClinicalValueAnalysisFormPayload,
  literatureFiles: File[],
  dataFiles: File[]
) {
  const response = await fetch(apiUrl('/api/clinical-value-analysis/analyze'), {
    method: 'POST',
    body: createFormData(payload, literatureFiles, dataFiles)
  });
  if (!response.ok) {
    await throwApiError(response);
  }
  return response.json() as Promise<ClinicalValueAnalysisResponse>;
}

export async function submitClinicalValueAnalysisTask(
  payload: ClinicalValueAnalysisFormPayload,
  literatureFiles: File[],
  dataFiles: File[]
) {
  const response = await fetch(apiUrl('/api/clinical-value-analysis/tasks'), {
    method: 'POST',
    body: createFormData(payload, literatureFiles, dataFiles)
  });
  if (!response.ok) {
    await throwApiError(response);
  }
  return response.json() as Promise<ClinicalValueAnalysisTaskSubmitResponse>;
}

export async function fetchClinicalValueAnalysisTask(taskId: string) {
  return requestJson<ClinicalValueAnalysisTaskStatusResponse>(
    `/api/clinical-value-analysis/tasks/${encodeURIComponent(taskId)}`
  );
}

export async function fetchClinicalValueAnalysisTasks() {
  return requestJson<ClinicalValueAnalysisTaskHistoryItem[]>('/api/clinical-value-analysis/tasks');
}

export async function deleteClinicalValueAnalysisTask(taskId: string) {
  const response = await fetch(apiUrl(`/api/clinical-value-analysis/tasks/${encodeURIComponent(taskId)}`), {
    method: 'DELETE'
  });
  if (!response.ok) {
    await throwApiError(response);
  }
}

export async function exportClinicalValueAnalysisDocx(payload: ClinicalValueAnalysisExportPayload) {
  const response = await fetch(apiUrl('/api/clinical-value-analysis/export.docx'), {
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
  const fileName = decodeURIComponent(match?.[1] || match?.[2] || '潜在临床价值发现分析报告.docx');
  const blob = await response.blob();
  return { blob, fileName };
}
