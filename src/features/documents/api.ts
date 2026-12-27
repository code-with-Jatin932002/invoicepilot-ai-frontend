import { baseApi } from '../../app/baseApi';

/** Files and AI readings work the same for every record that has them, such as "/invoices/<id>". */

export interface StoredDocument {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
}

export type Confidence = 'HIGH' | 'MEDIUM' | 'LOW';

/** One reading of the document by the AI. */
export interface Extraction {
  id: string;
  status: 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';
  requestedBy: string | null;
  model: string;
  attempts: number;
  inputTokens: number | null;
  outputTokens: number | null;
  confidence: Confidence | null;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface ReviewSummary {
  /** Without a field, the issue concerns the whole record. */
  issues: { field: string | null; message: string }[];
  confidence: Confidence | null;
  confirmedBy: string | null;
}

/** Values exactly as the AI returned them. */
export interface ExtractionResult {
  items: Record<string, string | null>[];
  [field: string]: unknown;
}

export const documentsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getExtraction: build.query<ExtractionResult, { recordUrl: string; id: string }>({
      query: ({ recordUrl, id }) => `${recordUrl}/extractions/${id}`,
    }),
  }),
});

export const { useGetExtractionQuery } = documentsApi;
