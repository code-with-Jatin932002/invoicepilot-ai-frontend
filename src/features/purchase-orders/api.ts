import { baseApi, type ListQuery, type Page } from '../../app/baseApi';
import type { Tone } from '../../components/ui/Badge';
import { formatMoney } from '../../lib/format';
import type { Extraction, ReviewSummary, StoredDocument } from '../documents/api';
import type { Invoice } from '../invoices/api';
import type { Vendor, VendorInput } from '../vendors/api';

export type PurchaseOrderStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'PARTIALLY_RECEIVED'
  | 'COMPLETED'
  | 'CANCELLED';

export const PO_STATUS: Record<PurchaseOrderStatus, { label: string; tone: Tone }> = {
  DRAFT: { label: 'Draft', tone: 'neutral' },
  SUBMITTED: { label: 'Submitted', tone: 'info' },
  APPROVED: { label: 'Approved', tone: 'positive' },
  PARTIALLY_RECEIVED: { label: 'Partly received', tone: 'caution' },
  COMPLETED: { label: 'Completed', tone: 'positive' },
  CANCELLED: { label: 'Cancelled', tone: 'negative' },
};

/** Vendor, dates and amounts can be missing in a draft. */
export interface PurchaseOrder {
  id: string;
  poNumber: string | null;
  fileName: string | null;
  vendor: { id: string; name: string } | null;
  status: PurchaseOrderStatus;
  orderDate: string | null;
  expectedDate: string | null;
  currency: string | null;
  total: string | null;
  invoicedTotal: string;
  isReading: boolean;
  createdAt: string;
}

export interface PurchaseOrderItem {
  id: string;
  description: string | null;
  quantity: string | null;
  receivedQuantity: string;
  unit: string | null;
  unitPrice: string | null;
  taxRate: string | null;
  taxAmount: string | null;
  total: string | null;
}

export interface PurchaseOrderDetail extends PurchaseOrder {
  vendor: Pick<Vendor, 'id' | 'name' | 'email' | 'phone' | 'taxId' | 'address'> | null;
  buyerName: string | null;
  deliveryAddress: string | null;
  terms: string | null;
  notes: string | null;
  subtotal: string | null;
  taxAmount: string | null;
  items: PurchaseOrderItem[];
  documents: StoredDocument[];
  invoices: Invoice[];
  history: {
    id: string;
    description: string;
    note: string | null;
    actorName: string | null;
    changedFields: string[];
    createdAt: string;
  }[];
  extractions: Extraction[];
  /** Only for drafts. */
  review: (ReviewSummary & { suggestedVendor: VendorInput | null }) | null;
  isEditable: boolean;
  isDeletable: boolean;
  isReceivable: boolean;
  isExtractable: boolean;
  availableStatuses: PurchaseOrderStatus[];
}

export interface PurchaseOrderInput {
  poNumber: string | null;
  vendorId: string | null;
  buyerName: string | null;
  orderDate: string | null;
  expectedDate: string | null;
  currency: string | null;
  deliveryAddress: string | null;
  terms: string | null;
  notes: string | null;
  items: Record<'description' | 'quantity' | 'unit' | 'unitPrice' | 'taxRate', string | null>[];
}

const FIELD_LABELS: Record<string, string> = {
  poNumber: 'PO number',
  vendorId: 'Vendor',
  vendorName: 'Vendor',
  vendorAddress: 'Vendor address',
  vendorGstin: 'Vendor tax ID',
  vendorEmail: 'Vendor email',
  vendorPhone: 'Vendor phone',
  buyerName: 'Buyer',
  orderDate: 'Order date',
  expectedDate: 'Expected delivery',
  currency: 'Currency',
  subtotal: 'Subtotal',
  taxAmount: 'Tax',
  total: 'Grand total',
  deliveryAddress: 'Delivery address',
  terms: 'Terms and conditions',
  notes: 'Notes',
};
export const orderFieldLabel = (field: string) => FIELD_LABELS[field] ?? 'Line items';
/** Fields of an AI reading. */
export const READING_FIELDS = Object.entries(FIELD_LABELS)
  .filter(([name]) => name !== 'vendorId')
  .map(([name, label]) => ({ name, label }));

export const orderName = (order: PurchaseOrder) => order.poNumber ?? order.fileName ?? 'Purchase order';
export const orderMoney = (value: string | null, currency: string | null) =>
  value === null ? 'Not set' : currency === null ? value : formatMoney(value, currency);

/** Unit prices can have 4 decimals. Rounded ones would not match the line total. */
export const orderUnitPrice = (value: string | null, currency: string | null) =>
  value !== null && currency !== null && /\.\d{3,}$/.test(value)
    ? new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 4 }).format(Number(value))
    : orderMoney(value, currency);

export const purchaseOrdersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listPurchaseOrders: build.query<Page<PurchaseOrder>, ListQuery>({
      query: (params) => ({ url: '/purchase-orders', params }),
      providesTags: [{ type: 'PurchaseOrder', id: 'LIST' }],
    }),
    getPurchaseOrder: build.query<PurchaseOrderDetail, string>({
      query: (id) => `/purchase-orders/${id}`,
      providesTags: ['PurchaseOrder'],
    }),
    savePurchaseOrder: build.mutation<PurchaseOrderDetail, { id?: string; data: PurchaseOrderInput }>({
      query: ({ id, data }) => ({
        url: id ? `/purchase-orders/${id}` : '/purchase-orders',
        method: id ? 'put' : 'post',
        data,
      }),
      invalidatesTags: ['PurchaseOrder', 'Vendor', 'Report'],
    }),
    changeOrderStatus: build.mutation<
      PurchaseOrderDetail,
      { id: string; status: PurchaseOrderStatus; reason?: string }
    >({
      query: ({ id, ...data }) => ({ url: `/purchase-orders/${id}/status`, method: 'post', data }),
      // Also after a failure: the order may have changed meanwhile.
      invalidatesTags: ['PurchaseOrder', 'Report'],
    }),
    receiveGoods: build.mutation<
      PurchaseOrderDetail,
      { id: string; items: { id: string; receivedQuantity: string }[] }
    >({
      query: ({ id, items }) => ({ url: `/purchase-orders/${id}/received`, method: 'put', data: { items } }),
      invalidatesTags: ['PurchaseOrder', 'Report'],
    }),
    extractPurchaseOrder: build.mutation<PurchaseOrderDetail, string>({
      query: (id) => ({ url: `/purchase-orders/${id}/extractions`, method: 'post' }),
      invalidatesTags: ['PurchaseOrder'],
    }),
    deletePurchaseOrder: build.mutation<unknown, string>({
      query: (id) => ({ url: `/purchase-orders/${id}`, method: 'delete' }),
      // Only the lists: the open order would be fetched again and not be found.
      invalidatesTags: [{ type: 'PurchaseOrder', id: 'LIST' }, 'Vendor', 'Report'],
    }),
  }),
});

export const {
  useListPurchaseOrdersQuery,
  useGetPurchaseOrderQuery,
  useSavePurchaseOrderMutation,
  useChangeOrderStatusMutation,
  useReceiveGoodsMutation,
  useExtractPurchaseOrderMutation,
  useDeletePurchaseOrderMutation,
} = purchaseOrdersApi;
