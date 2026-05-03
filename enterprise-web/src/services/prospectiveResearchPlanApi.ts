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

export interface ProspectiveResearchPlanPreviewSectionItem {
  title: string;
  paragraphs: string[];
}

export interface ProspectiveResearchPlanExportPayload {
  title: string;
  generatedAt?: string;
  researchType?: string;
  primaryEndpoint?: string;
  secondaryEndpoint?: string;
  version?: string;
  selectedQuestionLabel?: string;
  selectedQuestionTitle?: string;
  designRecommendation?: string;
  previewSections: ProspectiveResearchPlanPreviewSectionItem[];
}

export async function exportProspectiveResearchPlanDocx(payload: ProspectiveResearchPlanExportPayload) {
  const response = await fetch(apiUrl('/api/prospective-research-plan/export.docx'), {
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
  const fileName = decodeURIComponent(match?.[1] || match?.[2] || '前瞻性研究方案.docx');
  const blob = await response.blob();
  return { blob, fileName };
}
