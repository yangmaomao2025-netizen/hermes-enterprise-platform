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

export interface PaperGenerationSectionItem {
  title: string;
  paragraphs: string[];
}

export interface PaperGenerationChartPreviewDatum {
  label: string;
  value: number;
  secondaryValue?: number | null;
}

export interface PaperGenerationChartPreviewEdge {
  source: string;
  target: string;
  value: number;
}

export interface PaperGenerationTablePreviewRow {
  cells: string[];
}

export interface PaperGenerationChartPreview {
  chartKey: string;
  code: string;
  title: string;
  previewType: string;
  description: string;
  data: PaperGenerationChartPreviewDatum[];
  edges: PaperGenerationChartPreviewEdge[];
  footnotes: string[];
  dataScopeNote?: string;
  regenerationError?: string;
  lastRegeneratedAt?: string;
  imageDataUrl?: string;
  cnImageDataUrl?: string;
  sciImageDataUrl?: string;
  methodKey?: string;
  dimensionKey?: string;
  dimensionLabel?: string;
  chartTypeLabel?: string;
  customRequestNote?: string;
}

export interface PaperGenerationTablePreview {
  tableKey: string;
  code: string;
  title: string;
  description: string;
  columns: string[];
  rows: PaperGenerationTablePreviewRow[];
  footnotes: string[];
  dataScopeNote?: string;
  regenerationError?: string;
  lastRegeneratedAt?: string;
}

export interface PaperGenerationChartRegenerateRequest {
  dataScopeNote?: string;
}

export interface PaperGenerationChartRegenerateResponse {
  taskId: string;
  message: string;
  chartPreview: PaperGenerationChartPreview;
}

export interface PaperGenerationCustomChartRequest {
  methodKey: string;
  chartType: string;
  dimensionKey?: string;
  dimensionLabel?: string;
  requestNote?: string;
}

export interface PaperGenerationCustomChartResponse {
  taskId: string;
  message: string;
  chartPreview: PaperGenerationChartPreview;
}

export interface PaperGenerationTableRegenerateRequest {
  dataScopeNote?: string;
}

export interface PaperGenerationTableRegenerateResponse {
  taskId: string;
  message: string;
  tablePreview: PaperGenerationTablePreview;
}

export interface PaperGenerationFieldAnalysisItem {
  fieldKey: string;
  fieldLabel: string;
  role: string;
  status: 'detected' | 'derived' | 'missing' | string;
  source: string;
  note: string;
}

export interface PaperGenerationPlanResult {
  generatedAt: string;
  researchTitle: string;
  adaptedTitle: string;
  titleSuggestion: string;
  summary: string;
  recommendedMethodKeys: string[];
  recommendedChartKeys: string[];
  recommendedTableKeys: string[];
  chartPreviews: PaperGenerationChartPreview[];
  tablePreviews: PaperGenerationTablePreview[];
  structuredSections: PaperGenerationSectionItem[];
  wordPreviewSections: PaperGenerationSectionItem[];
  fieldAnalyses?: PaperGenerationFieldAnalysisItem[];
  feasibilityLevel?: string;
  requiresMoreData?: boolean;
  autonomousActions?: string[];
}

export interface PaperGenerationDraftResult {
  generatedAt: string;
  researchTitle: string;
  adaptedTitle: string;
  sciTitle: string;
  summary: string;
  selectedMethodKeys: string[];
  selectedChartKeys: string[];
  selectedTableKeys: string[];
  cnStructuredSections: PaperGenerationSectionItem[];
  cnWordPreviewSections: PaperGenerationSectionItem[];
  sciStructuredSections: PaperGenerationSectionItem[];
  sciWordPreviewSections: PaperGenerationSectionItem[];
}

export type PaperGenerationTaskStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface PaperGenerationTaskSubmitResponse {
  taskId: string;
  status: PaperGenerationTaskStatus;
  message: string;
}

export interface PaperGenerationTaskHistoryItem {
  taskId: string;
  title: string;
  subtitle: string;
  status: PaperGenerationTaskStatus;
  generatedAt: string;
  updatedAt: string;
  meta?: string;
  planTaskId?: string;
  planStatus?: PaperGenerationTaskStatus | string;
  planUpdatedAt?: string;
  draftTaskId?: string;
  draftStatus?: PaperGenerationTaskStatus | string;
  draftUpdatedAt?: string;
}

export interface PaperGenerationPlanTaskStatusResponse {
  taskId: string;
  status: PaperGenerationTaskStatus;
  message: string;
  generatedAt: string;
  updatedAt: string;
  form: {
    researchTitle: string;
  };
  result: PaperGenerationPlanResult | null;
}

export interface PaperGenerationDraftTaskStatusResponse {
  taskId: string;
  status: PaperGenerationTaskStatus;
  message: string;
  generatedAt: string;
  updatedAt: string;
  request: {
    planTaskId: string;
    researchTitle: string;
    selectedMethodKeys: string[];
    selectedChartKeys: string[];
    selectedTableKeys: string[];
  };
  result: PaperGenerationDraftResult | null;
}

export async function submitPaperGenerationPlanTask(researchTitle: string, dataFiles: File[]) {
  const formData = new FormData();
  formData.append('researchTitle', researchTitle);
  dataFiles.forEach((file) => formData.append('dataFiles', file));

  const response = await fetch(apiUrl('/api/paper-generation/plan/tasks'), {
    method: 'POST',
    body: formData
  });
  if (!response.ok) {
    await throwApiError(response);
  }
  return response.json() as Promise<PaperGenerationTaskSubmitResponse>;
}

export async function fetchPaperGenerationPlanTask(taskId: string) {
  return requestJson<PaperGenerationPlanTaskStatusResponse>(
    `/api/paper-generation/plan/tasks/${encodeURIComponent(taskId)}`
  );
}

export async function regeneratePaperGenerationPlanChart(
  taskId: string,
  chartKey: string,
  payload: PaperGenerationChartRegenerateRequest
) {
  return requestJson<PaperGenerationChartRegenerateResponse>(
    `/api/paper-generation/plan/tasks/${encodeURIComponent(taskId)}/charts/${encodeURIComponent(chartKey)}/regenerate`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }
  );
}

export async function createPaperGenerationPlanCustomChart(
  taskId: string,
  payload: PaperGenerationCustomChartRequest
) {
  return requestJson<PaperGenerationCustomChartResponse>(
    `/api/paper-generation/plan/tasks/${encodeURIComponent(taskId)}/charts/custom`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }
  );
}

export async function regeneratePaperGenerationPlanTable(
  taskId: string,
  tableKey: string,
  payload: PaperGenerationTableRegenerateRequest
) {
  return requestJson<PaperGenerationTableRegenerateResponse>(
    `/api/paper-generation/plan/tasks/${encodeURIComponent(taskId)}/tables/${encodeURIComponent(tableKey)}/regenerate`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }
  );
}

export async function submitPaperGenerationDraftTask(payload: {
  planTaskId: string;
  researchTitle: string;
  selectedMethodKeys: string[];
  selectedChartKeys: string[];
  selectedTableKeys: string[];
}) {
  return requestJson<PaperGenerationTaskSubmitResponse>('/api/paper-generation/draft/tasks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
}

export async function fetchPaperGenerationDraftTask(taskId: string) {
  return requestJson<PaperGenerationDraftTaskStatusResponse>(
    `/api/paper-generation/draft/tasks/${encodeURIComponent(taskId)}`
  );
}

export async function fetchPaperGenerationTasks() {
  return requestJson<PaperGenerationTaskHistoryItem[]>('/api/paper-generation/tasks');
}

export async function deletePaperGenerationTask(taskId: string) {
  const response = await fetch(apiUrl(`/api/paper-generation/tasks/${encodeURIComponent(taskId)}`), {
    method: 'DELETE'
  });
  if (!response.ok) {
    await throwApiError(response);
  }
}

export async function exportPaperGenerationPlanDocx(payload: {
  researchTitle: string;
  result: PaperGenerationPlanResult | null;
}) {
  const response = await fetch(apiUrl('/api/paper-generation/plan/export.docx'), {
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
  const fileName = decodeURIComponent(match?.[1] || match?.[2] || '统计分析方法和图表规划.docx');
  const blob = await response.blob();
  return { blob, fileName };
}

export async function exportPaperGenerationDraftDocx(payload: {
  researchTitle: string;
  draftType: 'cn' | 'sci';
  result: PaperGenerationDraftResult | null;
  chartPreviews?: PaperGenerationChartPreview[];
  tablePreviews?: PaperGenerationTablePreview[];
}) {
  const response = await fetch(apiUrl('/api/paper-generation/draft/export.docx'), {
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
  const fileName = decodeURIComponent(match?.[1] || match?.[2] || '智能论文生成.docx');
  const blob = await response.blob();
  return { blob, fileName };
}
