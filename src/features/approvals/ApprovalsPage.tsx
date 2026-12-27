import { Badge } from '../../components/ui/Badge';
import { DataTable, type Column } from '../../components/ui/DataTable';
import { SelectField } from '../../components/ui/Field';
import { FilterBar } from '../../components/ui/FilterBar';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, QueryView } from '../../components/ui/States';
import { useListParams } from '../../hooks/useListParams';
import { formatDate, formatDateTime } from '../../lib/format';
import { invoiceMoney, invoiceName } from '../invoices/api';
import { MatchStatusBadge } from '../matching/MatchStatusBadge';
import { APPROVAL_STATUS, useListApprovalsQuery, type Approval } from './api';
import { DecisionButtons } from './DecisionButtons';

const PersonAndTime = ({ name, time }: { name: string | null; time: string | null }) => (
  <>
    {name}
    {time && <span className="block text-muted">{formatDateTime(time)}</span>}
  </>
);

const COMMON: Column<Approval>[] = [
  { header: 'Invoice', cell: (a) => invoiceName(a.invoice) },
  { header: 'Vendor', cell: (a) => a.invoice.vendorName ?? 'Not set' },
  { header: 'Submitted by', cell: (a) => <PersonAndTime name={a.requestedByName} time={a.requestedAt} /> },
];
const AMOUNT: Column<Approval> = {
  header: 'Amount',
  align: 'right',
  cell: (a) => invoiceMoney(a.invoice.total, a.invoice.currency),
};

const PENDING: Column<Approval>[] = [
  ...COMMON,
  { header: 'Approver', cell: (a) => a.assignee?.name ?? 'Anyone' },
  { header: 'Due', cell: (a) => formatDate(a.invoice.dueDate) },
  {
    header: 'Order match',
    cell: (a) => (a.invoice.matchStatus ? <MatchStatusBadge status={a.invoice.matchStatus} /> : 'Not compared'),
  },
  AMOUNT,
  {
    header: 'Decision',
    actions: true,
    cell: (a) =>
      a.canApprove ? (
        <DecisionButtons invoiceId={a.invoice.id} approvalId={a.id} label={invoiceName(a.invoice)} allowed={['approve']} />
      ) : (
        <span className="text-muted">{a.canDecide ? 'Your own invoice' : 'Assigned to somebody else'}</span>
      ),
  },
];
const ANSWERED: Column<Approval>[] = [
  ...COMMON,
  { header: 'Decision', cell: (a) => <Badge tone={APPROVAL_STATUS[a.status].tone}>{APPROVAL_STATUS[a.status].label}</Badge> },
  { header: 'Decided by', cell: (a) => <PersonAndTime name={a.decidedByName} time={a.decidedAt} /> },
  { header: 'Comment', cell: (a) => a.comment ?? 'None' },
  AMOUNT,
];

export function Component() {
  const list = useListParams();
  const status = list.get('status') || 'PENDING';
  const query = useListApprovalsQuery({ ...list.query, status });

  return (
    <>
      <PageHeader
        title="Approvals"
        description="Submitted invoices. Open one to see its checks, request changes or reject it."
      />
      <FilterBar list={list} searchLabel="Search number or vendor">
        <div className="w-48">
          <SelectField
            label="Status"
            hideLabel
            value={status}
            onChange={(e) => list.set('status', e.target.value === 'PENDING' ? '' : e.target.value)}
            options={Object.entries(APPROVAL_STATUS).map(([value, { label }]) => ({ value, label }))}
          />
        </div>
        <div className="w-48">
          <SelectField
            label="Approver"
            hideLabel
            value={list.get('assignee')}
            onChange={(e) => list.set('assignee', e.target.value)}
            options={[
              { value: '', label: 'All approvers' },
              { value: 'me', label: 'Assigned to me' },
              { value: 'none', label: 'Assigned to nobody' },
            ]}
          />
        </div>
      </FilterBar>
      <Panel flush>
        <QueryView query={query}>
          {({ items, total, pageSize }) =>
            items.length === 0 ? (
              <EmptyState title={list.isFiltered ? 'No requests match these filters' : 'Nothing is waiting for a decision'} />
            ) : (
              <>
                <DataTable
                  caption="Approvals"
                  rows={items}
                  columns={status === 'PENDING' ? PENDING : ANSWERED}
                  rowLink={(a) => `/invoices/${a.invoice.id}`}
                />
                <Pagination page={list.page} pageSize={pageSize} total={total} onChange={list.setPage} />
              </>
            )
          }
        </QueryView>
      </Panel>
    </>
  );
}
