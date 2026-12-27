import { baseApi } from '../../app/baseApi';

export interface ReportColumn {
  title: string;
  type: 'text' | 'money' | 'number' | 'date' | 'dateTime' | 'currency';
}
export interface ReportTable {
  columns: ReportColumn[];
  rows: (string | null)[][];
}
export interface Report {
  title: string;
  notes: string[];
  summary: ReportTable;
  /** Only the first rows. The export has all of them. */
  details: ReportTable;
  rowCount: number;
}

export const REPORTS = {
  invoices: 'Invoices',
  vendors: 'Vendors',
  expenses: 'Expenses',
  'purchase-orders': 'Purchase orders',
  approvals: 'Approvals',
  discrepancies: 'Discrepancies',
};
export type ReportType = keyof typeof REPORTS;

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getReport: build.query<Report, { type: ReportType; params: Record<string, string> }>({
      query: ({ type, params }) => ({ url: `/reports/${type}`, params }),
      providesTags: ['Report', 'Invoice', 'PurchaseOrder', 'Approval'],
    }),
  }),
});

export const { useGetReportQuery } = reportsApi;
