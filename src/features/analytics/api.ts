import { baseApi } from '../../app/baseApi';
import type { ExpenseCategory } from '../ai/api';
import type { Approval } from '../approvals/api';
import type { Invoice, InvoiceStatus } from '../invoices/api';
import type { FINDING_TITLES, MatchStatus } from '../matching/api';
import type { PurchaseOrderStatus } from '../purchase-orders/api';

/** Amounts are decimal strings in the currency of the block they are in. */
export interface Totals {
  total: string;
  count: number;
}
interface Ranking<Name> {
  /** The highest first. Null: unknown vendor or no category */
  items: (Totals & { key: string; name: Name | null; share: number })[];
  others: (Totals & { groups: number }) | null;
}

export interface CurrencyOverview {
  currency: string;
  expenses: Totals;
  approved: Totals;
  pending: Totals;
  paid: Totals;
  rejected: Totals;
  /** Today, whatever the period is */
  outstanding: Totals & { overdue: Totals };
  orders: Totals & { statuses: (Totals & { status: PurchaseOrderStatus })[] };
  statuses: (Totals & { status: InvoiceStatus })[];
  monthly: Record<'month' | 'total' | 'approved' | 'pending' | 'ordered', string>[];
  yearly: (Record<'total' | 'approved' | 'pending', string> & { year: number })[];
  vendors: Ranking<string>;
  categories: Ranking<ExpenseCategory>;
}

export interface Overview {
  from: string;
  to: string;
  /** The most used one first */
  currencies: CurrencyOverview[];
  /** Invoices without date, amount or currency, which are in no total */
  incomplete: number;
}

export interface Discrepancies {
  compared: number;
  total: number;
  statuses: Record<MatchStatus, number>;
  kinds: { code: keyof typeof FINDING_TITLES; count: number }[];
  amounts: { currency: string; above: string; below: string }[];
}

export interface Dashboard {
  counts: Record<'total' | 'review' | 'pending' | 'approved' | 'paid' | 'rejected' | 'duplicates', number>;
  statuses: { status: InvoiceStatus; count: number }[];
  recentInvoices: Invoice[];
  recentActivity: {
    id: string;
    description: string;
    note: string | null;
    actorName: string | null;
    createdAt: string;
    invoiceId: string;
  }[];
  /** Null for people who cannot approve */
  pendingApprovals: { items: Approval[]; total: number } | null;
}

export interface Period {
  from: string;
  to: string;
}

const analyticsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getDashboard: build.query<Dashboard, void>({
      query: () => '/dashboard',
      providesTags: ['Report', 'Invoice', 'Approval'],
    }),
    getOverview: build.query<Overview, Period>({
      query: (params) => ({ url: '/analytics/overview', params }),
      providesTags: ['Report', 'Invoice', 'PurchaseOrder'],
    }),
    getDiscrepancies: build.query<Discrepancies, Period>({
      query: (params) => ({ url: '/analytics/discrepancies', params }),
      providesTags: ['Report', 'Invoice', 'PurchaseOrder'],
    }),
  }),
});

export const { useGetDashboardQuery, useGetOverviewQuery, useGetDiscrepanciesQuery } = analyticsApi;
