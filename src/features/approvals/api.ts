import { baseApi, type ListQuery, type Page } from '../../app/baseApi';
import type { Tone } from '../../components/ui/Badge';
import type { Invoice } from '../invoices/api';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED';
export const APPROVAL_STATUS: Record<ApprovalStatus, { label: string; tone: Tone }> = {
  PENDING: { label: 'Waiting', tone: 'info' },
  APPROVED: { label: 'Approved', tone: 'positive' },
  REJECTED: { label: 'Rejected', tone: 'negative' },
  CHANGES_REQUESTED: { label: 'Changes requested', tone: 'caution' },
};

interface Person {
  id: string;
  name: string;
}

/** One request for a decision. */
export interface ApprovalRequest {
  id: string;
  status: ApprovalStatus;
  requestedByName: string;
  requestedAt: string;
  note: string | null;
  /** Null: everyone who may approve can decide. */
  assignee: Person | null;
  decidedByName: string | null;
  decidedAt: string | null;
  comment: string | null;
}

export interface Approval extends ApprovalRequest {
  invoice: Invoice;
  canDecide: boolean;
  canApprove: boolean;
}

export interface Check {
  source: 'DETAILS' | 'DUPLICATE' | 'ORDER';
  message: string;
  field: string | null;
  invoiceId: string | null;
}

/** Where an invoice stands and what this user can do next. The backend enforces the same rules. */
export interface Workflow {
  checks: { blockers: Check[]; warnings: Check[]; order: { id: string; poNumber: string | null } | null } | null;
  pending: ApprovalRequest | null;
  history: ApprovalRequest[];
  comments: { id: string; body: string; authorName: string; createdAt: string }[];
  approvers: Person[];
  approveBlockedReason: string | null;
  can: Record<
    'completeReview' | 'submit' | 'assign' | 'approve' | 'requestChanges' | 'reject' | 'markPaid' | 'comment',
    boolean
  >;
}

export type Decision = 'approve' | 'reject' | 'request-changes';
type Step =
  | { step: 'complete-review' }
  | { step: 'submit'; assigneeId?: string | null; comment?: string }
  | { step: Decision; approvalId: string | null; comment?: string }
  | { step: 'mark-paid'; comment?: string };

export interface ApprovalSettings {
  allowSelfApproval: boolean;
  requireOrder: boolean;
}
export interface ApprovalSettingsState extends ApprovalSettings {
  history: {
    id: string;
    actorName: string | null;
    createdAt: string;
    changes: { field: keyof ApprovalSettings; to: boolean }[];
  }[];
}

export const approvalsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listApprovals: build.query<Page<Approval>, ListQuery>({
      query: (params) => ({ url: '/approvals', params }),
      providesTags: ['Approval'],
    }),
    getWorkflow: build.query<Workflow, string>({
      query: (invoiceId) => `/invoices/${invoiceId}/workflow`,
      // The checks depend on the invoice, its order and other invoices.
      providesTags: ['Approval', 'Invoice', 'PurchaseOrder'],
    }),
    takeStep: build.mutation<Workflow, { invoiceId: string } & Step>({
      query: ({ invoiceId, step, ...data }) => ({ url: `/invoices/${invoiceId}/${step}`, method: 'post', data }),
      // Also after an error: somebody else may have been faster.
      invalidatesTags: ['Approval', 'Invoice', 'PurchaseOrder', 'Notification', 'Report', 'Insight'],
    }),
    assignApproval: build.mutation<Workflow, { invoiceId: string; approvalId: string; assigneeId: string | null }>({
      query: ({ invoiceId, ...data }) => ({ url: `/invoices/${invoiceId}/assignee`, method: 'put', data }),
      invalidatesTags: ['Approval', 'Invoice', 'Notification'],
    }),
    addComment: build.mutation<Workflow, { invoiceId: string; body: string }>({
      query: ({ invoiceId, body }) => ({ url: `/invoices/${invoiceId}/comments`, method: 'post', data: { body } }),
      invalidatesTags: ['Approval'],
    }),
    getApprovalSettings: build.query<ApprovalSettingsState, void>({ query: () => '/organizations/current/approvals' }),
    saveApprovalSettings: build.mutation<ApprovalSettingsState, ApprovalSettings>({
      query: (data) => ({ url: '/organizations/current/approvals', method: 'put', data }),
      invalidatesTags: ['Approval'],
      async onQueryStarted(_input, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled.catch(() => ({ data: null }));
        if (data) dispatch(approvalsApi.util.updateQueryData('getApprovalSettings', undefined, () => data));
      },
    }),
  }),
});

export const {
  useListApprovalsQuery,
  useGetWorkflowQuery,
  useTakeStepMutation,
  useAssignApprovalMutation,
  useAddCommentMutation,
  useGetApprovalSettingsQuery,
  useSaveApprovalSettingsMutation,
} = approvalsApi;
