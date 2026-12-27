import { Badge } from '../../components/ui/Badge';
import { DataTable, type Column } from '../../components/ui/DataTable';
import { formatDate } from '../../lib/format';
import { MatchStatusBadge } from '../matching/MatchStatusBadge';
import { INVOICE_STATUS, invoiceMoney, invoiceName, type Invoice, type InvoiceStatus } from './api';

export const InvoiceStatusBadge = ({ status }: { status: InvoiceStatus }) => (
  <Badge tone={INVOICE_STATUS[status].tone}>{INVOICE_STATUS[status].label}</Badge>
);

const columns: Column<Invoice>[] = [
  { header: 'Invoice', cell: invoiceName },
  { header: 'Vendor', cell: (i) => i.vendorName ?? 'Not set' },
  { header: 'Uploaded', cell: (i) => formatDate(i.createdAt) },
  { header: 'Issued', cell: (i) => formatDate(i.issueDate) },
  { header: 'Due', cell: (i) => formatDate(i.dueDate) },
  { header: 'Status', cell: (i) => <InvoiceStatusBadge status={i.status} /> },
  {
    header: 'Order match',
    cell: (i) => (i.matchStatus ? <MatchStatusBadge status={i.matchStatus} /> : 'Not compared'),
  },
  { header: 'Amount', align: 'right', cell: (i) => invoiceMoney(i.total, i.currency) },
];

export function InvoiceTable({ invoices, caption }: { invoices: Invoice[]; caption: string }) {
  // Not every list comes with results.
  const shown = invoices.some((i) => i.matchStatus !== undefined) ? columns : columns.filter((c) => c.header !== 'Order match');
  return <DataTable caption={caption} rows={invoices} columns={shown} rowLink={(i) => `/invoices/${i.id}`} />;
}
