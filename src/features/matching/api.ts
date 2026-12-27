import { baseApi } from '../../app/baseApi';
import type { Tone } from '../../components/ui/Badge';
import { formatMoney, formatNumber } from '../../lib/format';
import type { Confidence } from '../documents/api';
import type { LinkedOrder } from '../invoices/api';

export type MatchStatus = 'MATCHED' | 'PARTIALLY_MATCHED' | 'MISMATCHED' | 'REQUIRES_REVIEW';
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export const MATCH_STATUS: Record<MatchStatus, { label: string; tone: Tone }> = {
  MATCHED: { label: 'Matched', tone: 'positive' },
  PARTIALLY_MATCHED: { label: 'Partially matched', tone: 'info' },
  MISMATCHED: { label: 'Mismatched', tone: 'negative' },
  REQUIRES_REVIEW: { label: 'Requires review', tone: 'caution' },
};
export const SEVERITY: Record<Severity, { label: string; tone: Tone }> = {
  LOW: { label: 'Low', tone: 'neutral' },
  MEDIUM: { label: 'Medium', tone: 'caution' },
  HIGH: { label: 'High', tone: 'negative' },
  CRITICAL: { label: 'Critical', tone: 'negative' },
};
export const FINDING_TITLES = {
  VENDOR_MISMATCH: 'Vendor mismatch',
  MISSING_PO: 'Missing purchase order',
  INCORRECT_PO_NUMBER: 'Incorrect PO number',
  CURRENCY_MISMATCH: 'Currency mismatch',
  QUANTITY_MISMATCH: 'Quantity mismatch',
  UNIT_PRICE_MISMATCH: 'Unit price mismatch',
  TAX_MISMATCH: 'Tax mismatch',
  SUBTOTAL_MISMATCH: 'Subtotal mismatch',
  TOTAL_MISMATCH: 'Total amount mismatch',
  MISSING_ITEM: 'Item not billed',
  ADDITIONAL_ITEM: 'Additional item',
  UNCONFIRMED_ITEM: 'Item pair to confirm',
  MISSING_VALUE: 'Missing value',
};

/** Numbers are decimal strings. The difference is invoice minus order. */
interface Values {
  kind: 'text' | 'money' | 'quantity' | 'percent';
  expected: string | null;
  actual: string | null;
  difference: string | null;
}

export interface Comparison extends Values {
  field: 'vendor' | 'poNumber' | 'currency' | 'quantity' | 'unitPrice' | 'taxRate' | 'subtotal' | 'taxAmount' | 'total';
  result: 'MATCH' | 'WITHIN_TOLERANCE' | 'DIFFERENT' | 'UNKNOWN';
  /** Value of the whole order, if the invoice is only expected to cover a part of it. */
  ordered?: string;
  invoicedBefore?: string;
}

export interface Finding extends Values {
  code: keyof typeof FINDING_TITLES;
  severity: Severity;
  isCertain: boolean;
  item: string | null;
  reason: string;
  action: string;
}

export interface ItemComparison {
  invoiceItemId: string | null;
  orderItemId: string | null;
  invoiceText: string | null;
  orderText: string | null;
  /** EXACT: the descriptions are the same. Null: not paired. */
  source: 'EXACT' | 'AI' | 'PERSON' | null;
  confidence: Confidence | null;
  reason: string | null;
  rows: Comparison[];
}

export interface Matching {
  status: MatchStatus;
  summary: string;
  findings: Finding[];
  comparisons: Comparison[];
  items: ItemComparison[];
  order: LinkedOrder | null;
  /** False if the order was only found by the number on the invoice. */
  isLinked: boolean;
  /** Currency of the order */
  currency: string | null;
  invoiceCurrency: string | null;
  orderItems: { id: string; description: string | null }[];
  candidates: LinkedOrder[];
  limits: { quantityPercent: string; pricePercent: string; amountPercent: string; amount: string | null };
  isEditable: boolean;
  canAskAi: boolean;
}

/** Prices can have 4 decimals. Rounding them would hide a difference. */
function showMoney(value: string, currency: string | null) {
  if (!currency) return value;
  if (!/\.\d{3,}$/.test(value)) return formatMoney(value, currency);
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 4 }).format(Number(value));
}

export function showValue(value: string | null, kind: Values['kind'], currency: string | null, isDifference = false) {
  if (value === null) return null;
  if (kind === 'text') return value;
  const sign = isDifference && Number(value) > 0 ? '+' : '';
  if (kind === 'money') return sign + showMoney(value, currency);
  return `${sign}${formatNumber(value)}${kind === 'percent' ? '%' : ''}`;
}

export interface MatchingSettings {
  quantityPercent: string;
  pricePercent: string;
  amountPercent: string;
  amounts: { currency: string; amount: string }[];
}

export const matchingApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMatching: build.query<Matching, string>({
      query: (invoiceId) => `/invoices/${invoiceId}/matching`,
      providesTags: ['Invoice', 'PurchaseOrder', 'Vendor'],
    }),
    decideItems: build.mutation<
      Matching,
      { invoiceId: string; items: { invoiceItemId: string; orderItemId: string | null }[] }
    >({
      query: ({ invoiceId, items }) => ({ url: `/invoices/${invoiceId}/matching/items`, method: 'put', data: { items } }),
      invalidatesTags: ['Invoice', 'PurchaseOrder'],
    }),
    suggestItems: build.mutation<Matching, string>({
      query: (invoiceId) => ({ url: `/invoices/${invoiceId}/matching/suggestions`, method: 'post' }),
      invalidatesTags: ['Invoice', 'PurchaseOrder'],
    }),
    getMatchingSettings: build.query<MatchingSettings, void>({ query: () => '/organizations/current/matching' }),
    saveMatchingSettings: build.mutation<MatchingSettings, MatchingSettings>({
      query: (data) => ({ url: '/organizations/current/matching', method: 'put', data }),
      invalidatesTags: ['Invoice', 'PurchaseOrder'],
    }),
  }),
});

export const {
  useGetMatchingQuery,
  useDecideItemsMutation,
  useSuggestItemsMutation,
  useGetMatchingSettingsQuery,
  useSaveMatchingSettingsMutation,
} = matchingApi;
