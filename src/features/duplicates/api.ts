import { baseApi, type ListQuery, type Page } from '../../app/baseApi';
import type { Tone } from '../../components/ui/Badge';
import type { Invoice } from '../invoices/api';

export type DuplicateKind = 'EXACT' | 'POSSIBLE';
export const DUPLICATE_KIND: Record<DuplicateKind, { label: string; tone: Tone }> = {
  EXACT: { label: 'Exact duplicate', tone: 'negative' },
  POSSIBLE: { label: 'Possible duplicate', tone: 'caution' },
};

export type DuplicateStatus = 'OPEN' | 'CONFIRMED' | 'DISMISSED' | 'RESOLVED';
export const DUPLICATE_STATUS: Record<DuplicateStatus, { label: string; tone: Tone }> = {
  OPEN: { label: 'To check', tone: 'info' },
  CONFIRMED: { label: 'Confirmed', tone: 'negative' },
  DISMISSED: { label: 'Not a duplicate', tone: 'neutral' },
  RESOLVED: { label: 'One was rejected', tone: 'positive' },
};

/** What both invoices have in common. */
export type Sign = 'FILE' | 'VENDOR' | 'NUMBER' | 'DATE' | 'AMOUNT';

export interface DuplicatePair {
  id: string;
  kind: DuplicateKind;
  status: DuplicateStatus;
  signs: Sign[];
  hasSimilarVendor: boolean;
  reason: string;
  original: Invoice;
  duplicate: Invoice;
  decidedByName: string | null;
  decidedAt: string | null;
  note: string | null;
}

const duplicatesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listDuplicates: build.query<Page<DuplicatePair> & { isComplete: boolean }, ListQuery>({
      query: (params) => ({ url: '/duplicates', params }),
      providesTags: ['Duplicate', 'Invoice'],
    }),
    getDuplicatesOf: build.query<DuplicatePair[], string>({
      query: (invoiceId) => `/duplicates/invoices/${invoiceId}`,
      providesTags: ['Duplicate', 'Invoice'],
    }),
    decideDuplicate: build.mutation<
      DuplicatePair[],
      { originalId: string; duplicateId: string; decision: 'CONFIRMED' | 'DISMISSED' | null; note?: string }
    >({
      query: (data) => ({ url: '/duplicates/decision', method: 'put', data }),
      // The checks before an approval depend on it.
      invalidatesTags: ['Duplicate', 'Invoice', 'Approval', 'Report', 'Insight'],
    }),
  }),
});

export const { useListDuplicatesQuery, useGetDuplicatesOfQuery, useDecideDuplicateMutation } = duplicatesApi;
