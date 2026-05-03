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

export type ClinicalEffectivenessTaskStatus = 'queued' | 'running' | 'completed' | 'failed';
export type ClinicalEffectivenessStage =
  | 'data_profile'
  | 'cleaning_ready'
  | 'analysis_ready'
  | 'report_ready';

export interface ClinicalEffectivenessMetricDetectionItem {
  metricName: string;
  detectedField: string;
  status: 'matched' | 'missing';
  defaultRange: string;
  nonEmptyCount: number;
  sampleValues: string[];
}

export interface ClinicalEffectivenessFieldOptionItem {
  fieldName: string;
  distinctValues: string[];
  nonEmptyCount: number;
  numeric: boolean;
}

export interface ClinicalEffectivenessDatasetProfile {
  primaryFileName: string;
  sourceFileNames: string[];
  rowCount: number;
  fieldCount: number;
  headers: string[];
  metricDetections: ClinicalEffectivenessMetricDetectionItem[];
  fieldOptions: ClinicalEffectivenessFieldOptionItem[];
}

export interface ClinicalEffectivenessCleaningCondition {
  fieldName: string;
  criteriaValue: string;
}

export interface ClinicalEffectivenessCleaningRequest {
  conditions: ClinicalEffectivenessCleaningCondition[];
}

export interface ClinicalEffectivenessCleaningConditionSummaryItem {
  fieldName: string;
  criteriaValue: string;
  validCount: number;
  invalidCount: number;
  missingCount: number;
  sampleValues: string[];
}

export interface ClinicalEffectivenessCleaningSummary {
  originalRowCount: number;
  keptRowCount: number;
  excludedRowCount: number;
  conditionSummaries: ClinicalEffectivenessCleaningConditionSummaryItem[];
}

export interface ClinicalEffectivenessFieldRule {
  fieldName: string;
  expectedValue: string;
}

export interface ClinicalEffectivenessEndpointSelection {
  fieldName: string;
  criteriaValue: string;
}

export interface ClinicalEffectivenessAnalysisConfig {
  baselineDefinition: string;
  endpointDefinition: string;
  effectiveRules: ClinicalEffectivenessFieldRule[];
  ineffectiveRules: ClinicalEffectivenessFieldRule[];
  primaryEndpoints: ClinicalEffectivenessEndpointSelection[];
  secondaryEndpoints: ClinicalEffectivenessEndpointSelection[];
  safetyIndicators: ClinicalEffectivenessEndpointSelection[];
  subgroupFields: ClinicalEffectivenessEndpointSelection[];
  chartRequests: ClinicalEffectivenessChartRequest[];
}

export interface ClinicalEffectivenessChartRequest {
  chartId: string;
  title: string;
  metricLabel: string;
  groupDimension: string;
  chartType: 'bar' | 'pie';
  scopeNote: string;
}

export interface ClinicalEffectivenessChartSeries {
  name: string;
  values: number[];
}

export interface ClinicalEffectivenessChartPreview {
  categories: string[];
  series: ClinicalEffectivenessChartSeries[];
}

export interface ClinicalEffectivenessChartRecommendation {
  chartId: string;
  title: string;
  chartType: 'bar' | 'pie';
  supportedTypes: Array<'bar' | 'pie'>;
  metricLabel: string;
  groupDimension: string;
  methodSummary: string;
  rationale: string;
  caption: string;
  scopeNote: string;
  available: boolean;
  selected: boolean;
  preview: ClinicalEffectivenessChartPreview;
}

export interface ClinicalEffectivenessSectionItem {
  title: string;
  paragraphs: string[];
}

export interface ClinicalEffectivenessSourceStatusItem {
  id: string;
  label: string;
  status: 'queued' | 'running' | 'success' | 'warning' | 'danger' | string;
  detail: string;
}

export interface ClinicalEffectivenessAnalysisResult {
  stage: ClinicalEffectivenessStage;
  generatedAt: string;
  directionSummary: string;
  sourceStatuses: ClinicalEffectivenessSourceStatusItem[];
  datasetProfile: ClinicalEffectivenessDatasetProfile | null;
  cleaningConditions: ClinicalEffectivenessCleaningRequest | null;
  cleaningSummary: ClinicalEffectivenessCleaningSummary | null;
  analysisConfig: ClinicalEffectivenessAnalysisConfig | null;
  chartRecommendations: ClinicalEffectivenessChartRecommendation[];
  structuredSections: ClinicalEffectivenessSectionItem[];
  wordPreviewSections: ClinicalEffectivenessSectionItem[];
  conclusion: string;
}

export interface ClinicalEffectivenessTaskSubmitResponse {
  taskId: string;
  status: ClinicalEffectivenessTaskStatus;
  message: string;
}

export interface ClinicalEffectivenessTaskStatusResponse {
  taskId: string;
  status: ClinicalEffectivenessTaskStatus;
  message: string;
  generatedAt: string;
  updatedAt: string;
  result: ClinicalEffectivenessAnalysisResult | null;
}

export interface ClinicalEffectivenessTaskHistoryItem {
  taskId: string;
  title: string;
  subtitle: string;
  status: ClinicalEffectivenessTaskStatus;
  generatedAt: string;
  updatedAt: string;
  dataFileCount?: number | null;
  rowCount?: number | null;
}

export interface ClinicalEffectivenessReportRequest {
  selectedCharts: Array<{
    chartId: string;
    chartType: 'bar' | 'pie';
    selected: boolean;
  }>;
}

export interface ClinicalEffectivenessExportPayload {
  result: ClinicalEffectivenessAnalysisResult;
}

function createDataFormData(files: File[]) {
  const formData = new FormData();
  files.forEach((file) => formData.append('dataFiles', file));
  return formData;
}

export async function submitClinicalEffectivenessTask(files: File[]) {
  return requestJson<ClinicalEffectivenessTaskSubmitResponse>('/api/clinical-effectiveness-analysis/tasks', {
    method: 'POST',
    body: createDataFormData(files)
  });
}

export async function fetchClinicalEffectivenessTasks() {
  return requestJson<ClinicalEffectivenessTaskHistoryItem[]>('/api/clinical-effectiveness-analysis/tasks');
}

export async function fetchClinicalEffectivenessTask(taskId: string) {
  return requestJson<ClinicalEffectivenessTaskStatusResponse>(
    `/api/clinical-effectiveness-analysis/tasks/${encodeURIComponent(taskId)}`
  );
}

export async function deleteClinicalEffectivenessTask(taskId: string) {
  const response = await fetch(
    apiUrl(`/api/clinical-effectiveness-analysis/tasks/${encodeURIComponent(taskId)}`),
    {
    method: 'DELETE'
    }
  );
  if (!response.ok) {
    await throwApiError(response);
  }
}

export async function applyClinicalEffectivenessCleaning(
  taskId: string,
  payload: ClinicalEffectivenessCleaningRequest
) {
  return requestJson<ClinicalEffectivenessTaskStatusResponse>(
    `/api/clinical-effectiveness-analysis/tasks/${encodeURIComponent(taskId)}/cleaning`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }
  );
}

export async function applyClinicalEffectivenessAnalysisConfig(
  taskId: string,
  payload: ClinicalEffectivenessAnalysisConfig
) {
  return requestJson<ClinicalEffectivenessTaskStatusResponse>(
    `/api/clinical-effectiveness-analysis/tasks/${encodeURIComponent(taskId)}/analysis-config`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }
  );
}

export async function generateClinicalEffectivenessReport(
  taskId: string,
  payload: ClinicalEffectivenessReportRequest
) {
  return requestJson<ClinicalEffectivenessTaskStatusResponse>(
    `/api/clinical-effectiveness-analysis/tasks/${encodeURIComponent(taskId)}/report`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }
  );
}

export async function exportClinicalEffectivenessDocx(payload: ClinicalEffectivenessExportPayload) {
  const response = await fetch(apiUrl('/api/clinical-effectiveness-analysis/export.docx'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await throwApiError(response);
  }
  const blob = await response.blob();
  const fileName = '临床有效性分析报告.docx';
  return { blob, fileName };
}
