import { baseApi, type ListQuery, type Page } from '../../app/baseApi';
import type { Tone } from '../../components/ui/Badge';
import type { Option } from '../../components/ui/Field';
import { formatMoney } from '../../lib/format';
import type { CategoryState } from '../ai/api';
import type { Extraction, ReviewSummary, StoredDocument } from '../documents/api';
import type { MatchStatus } from '../matching/api';
import type { PurchaseOrderStatus } from '../purchase-orders/api';
import type { InvoiceField } from './fields';

export type InvoiceStatus =
  | 'UPLOADED'
  | 'PROCESSING'
  | 'FAILED'
  | 'NEEDS_REVIEW'
  | 'READY_FOR_APPROVAL'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'PAID';

export const INVOICE_STATUS: Record<InvoiceStatus, { label: string; tone: Tone }> = {
  UPLOADED: { label: 'Details missing', tone: 'neutral' },
  PROCESSING: { label: 'Reading', tone: 'info' },
  FAILED: { label: 'Reading failed', tone: 'negative' },
  NEEDS_REVIEW: { label: 'Needs review', tone: 'caution' },
  READY_FOR_APPROVAL: { label: 'Ready for approval', tone: 'neutral' },
  PENDING_APPROVAL: { label: 'Pending approval', tone: 'info' },
  APPROVED: { label: 'Approved', tone: 'positive' },
  REJECTED: { label: 'Rejected', tone: 'negative' },
  PAID: { label: 'Paid', tone: 'positive' },
};
export const invoiceStatusOptions: Option[] = Object.entries(INVOICE_STATUS).map(([value, { label }]) => ({
  value,
  label,
}));

/** Money is a decimal string in the currency of the record. Dates are YYYY-MM-DD. Unknown details are null. */
export interface Invoice {
  id: string;
  status: InvoiceStatus;
  invoiceNumber: string | null;
  vendorName: string | null;
  issueDate: string | null;
  dueDate: string | null;
  currency: string | null;
  total: string | null;
  fileName: string | null;
  createdAt: string;
  /** Only in lists. Null until the details are known. */
  matchStatus?: MatchStatus | null;
}

export interface InvoiceItem {
  name: string | null;
  description: string | null;
  quantity: string | null;
  unit: string | null;
  unitPrice: string | null;
  taxRate: string | null;
  taxAmount: string | null;
  total: string | null;
}

export type InvoiceInput = Record<InvoiceField, string | null> & { items: InvoiceItem[] };

/** A purchase order as shown on an invoice. */
export interface LinkedOrder {
  id: string;
  poNumber: string | null;
  status: PurchaseOrderStatus;
  currency: string | null;
  total: string | null;
  vendorName: string | null;
}

export interface Review extends ReviewSummary {
  /** Amounts that are not printed on the invoice but follow from others. */
  calculated: Partial<Record<InvoiceField, string>>;
  /** Fields that a person changed, with the value the AI had read. */
  corrected: Partial<Record<InvoiceField | 'items', string | null>>;
}

export interface InvoiceDetail extends Invoice, CategoryState, Record<InvoiceField, string | null> {
  items: (InvoiceItem & { id: string })[];
  documents: StoredDocument[];
  history: {
    id: string;
    description: string;
    note: string | null;
    actorName: string | null;
    changedFields: string[];
    createdAt: string;
  }[];
  extractions: Extraction[];
  review: Review;
  purchaseOrder: LinkedOrder | null;
  /** Has the number that is printed on the invoice. */
  suggestedOrder: LinkedOrder | null;
  isEditable: boolean;
  isDeletable: boolean;
  isExtractable: boolean;
}

export const invoiceName = (invoice: Pick<Invoice, 'invoiceNumber' | 'fileName'>) => invoice.invoiceNumber ?? invoice.fileName ?? 'Invoice';

export const invoiceMoney = (value: string | null, currency: string | null) =>
  value === null ? 'Not set' : currency === null ? value : formatMoney(value, currency);

export const invoicesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listInvoices: build.query<Page<Invoice>, ListQuery>({
      query: (params) => ({ url: '/invoices', params }),
      providesTags: [{ type: 'Invoice', id: 'LIST' }],
    }),
    getInvoice: build.query<InvoiceDetail, string>({
      query: (id) => `/invoices/${id}`,
      providesTags: ['Invoice'],
    }),
    updateInvoice: build.mutation<InvoiceDetail, { id: string; data: InvoiceInput }>({
      query: ({ id, data }) => ({ url: `/invoices/${id}`, method: 'put', data }),
      invalidatesTags: ['Invoice', 'Report'],
    }),
    extractInvoice: build.mutation<InvoiceDetail, string>({
      query: (id) => ({ url: `/invoices/${id}/extractions`, method: 'post' }),
      invalidatesTags: ['Invoice', 'Report'],
    }),
    linkOrder: build.mutation<InvoiceDetail, { id: string; purchaseOrderId: string | null }>({
      query: ({ id, purchaseOrderId }) => ({
        url: `/invoices/${id}/purchase-order`,
        method: 'put',
        data: { purchaseOrderId },
      }),
      invalidatesTags: ['Invoice', 'PurchaseOrder', 'Report'],
    }),
    deleteInvoice: build.mutation<unknown, string>({
      query: (id) => ({ url: `/invoices/${id}`, method: 'delete' }),
      // Only the lists: the open invoice would be fetched again and not be found.
      invalidatesTags: [{ type: 'Invoice', id: 'LIST' }, 'Report'],
    }),
  }),
});

export const {
  useListInvoicesQuery,
  useGetInvoiceQuery,
  useUpdateInvoiceMutation,
  useExtractInvoiceMutation,
  useLinkOrderMutation,
  useDeleteInvoiceMutation,
} = invoicesApi;
