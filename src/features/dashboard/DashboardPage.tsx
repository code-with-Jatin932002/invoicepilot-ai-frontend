import { Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { StatGrid } from '../../components/ui/StatGrid';
import { EmptyState, ErrorState, QueryView } from '../../components/ui/States';
import { Timeline } from '../../components/ui/Timeline';
import { useListParams } from '../../hooks/useListParams';
import { usePeriod } from '../../hooks/usePeriod';
import { formatMoney, formatNumber } from '../../lib/format';
import { useGetDashboardQuery, useGetOverviewQuery, type Dashboard } from '../analytics/api';
import {
  CategoryExpenses,
  chooseCurrency,
  CurrencySelect,
  invoiceCount,
  moneyStat,
  MonthlyExpenses,
  VendorExpenses,
} from '../analytics/charts';
import { useCan, useSession } from '../auth/hooks';
import { invoiceMoney, invoiceName } from '../invoices/api';
import { InvoiceTable } from '../invoices/InvoiceTable';

const moreClass = 'shrink-0 text-sm font-medium text-accent hover:underline';

function Counts({ counts }: { counts: Dashboard['counts'] }) {
  return (
    <StatGrid
      label="Invoices"
      stats={[
        { label: 'All invoices', value: formatNumber(counts.total), to: '/invoices' },
        { label: 'In review', value: formatNumber(counts.review), to: '/invoices?status=NEEDS_REVIEW' },
        { label: 'Pending approval', value: formatNumber(counts.pending), to: '/invoices?status=PENDING_APPROVAL' },
        { label: 'Approved, not paid', value: formatNumber(counts.approved), to: '/invoices?status=APPROVED' },
        { label: 'Rejected', value: formatNumber(counts.rejected), to: '/invoices?status=REJECTED' },
        { label: 'Duplicates to check', value: formatNumber(counts.duplicates), to: '/duplicates' },
      ]}
    />
  );
}

/** Only for people who may see reports. */
function Finances() {
  const list = useListParams();
  const { from, to } = usePeriod(list);
  const query = useGetOverviewQuery({ from, to });
  if (query.error && !query.isFetching) {
    return (
      <Panel title="Finances">
        <ErrorState error={query.error} onRetry={query.refetch} />
      </Panel>
    );
  }
  return (
    <QueryView query={query}>
      {(overview) => {
        const data = chooseCurrency(list, overview);
        if (!data) return null;
        const { currency, expenses, outstanding, orders } = data;
        return (
          <section aria-label="Finances" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-ink">Last 12 months</h2>
              <div className="flex items-center gap-4">
                <CurrencySelect list={list} overview={overview} />
                <Link to="/analytics" className={moreClass}>
                  All analytics
                </Link>
              </div>
            </div>
            <StatGrid
              label="Amounts"
              stats={[
                { label: 'Expenses', ...moneyStat(expenses.total, currency), note: invoiceCount(expenses.count) },
                {
                  label: 'Outstanding payments today',
                  ...moneyStat(outstanding.total, currency),
                  note: outstanding.overdue.count
                    ? `${formatMoney(outstanding.overdue.total, currency)} of it overdue`
                    : 'Nothing overdue',
                },
                { label: 'Purchase orders', ...moneyStat(orders.total, currency), note: `${formatNumber(orders.count)} approved` },
              ]}
            />
            <MonthlyExpenses data={data} />
            <div className="grid gap-6 lg:grid-cols-2">
              <VendorExpenses data={data} />
              <CategoryExpenses data={data} />
            </div>
          </section>
        );
      }}
    </QueryView>
  );
}

function PendingApprovals({ approvals }: { approvals: NonNullable<Dashboard['pendingApprovals']> }) {
  return (
    <Panel
      title="Pending approvals"
      action={
        <Link to="/approvals" className={moreClass}>
          {approvals.total > approvals.items.length ? `View all ${formatNumber(approvals.total)}` : 'View all'}
        </Link>
      }
    >
      {approvals.items.length ? (
        <ul className="space-y-4 text-sm">
          {approvals.items.map(({ id, invoice, requestedByName }) => (
            <li key={id} className="flex justify-between gap-4">
              <div className="min-w-0">
                <Link to={`/invoices/${invoice.id}`} className="font-medium text-ink hover:underline">
                  {invoice.vendorName ?? 'Unknown vendor'}
                </Link>
                <p className="truncate text-muted">
                  {invoiceName(invoice)}, from {requestedByName}
                </p>
              </div>
              <span className="text-ink tabular-nums">{invoiceMoney(invoice.total, invoice.currency)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Nothing is waiting for a decision.</p>
      )}
    </Panel>
  );
}

function Overview() {
  const query = useGetDashboardQuery();
  const can = useCan();
  const { user } = useSession();
  const upload = can('invoice:upload') && (
    <ButtonLink to="/invoices/upload">
      <Upload size={16} aria-hidden />
      Upload invoices
    </ButtonLink>
  );
  return (
    <>
      <PageHeader title="Dashboard" description={`Welcome back, ${user.name}`} actions={upload} />
      {query.error && !query.isFetching ? (
        <Panel>
          <ErrorState error={query.error} onRetry={query.refetch} />
        </Panel>
      ) : (
        <QueryView query={query}>
          {(data) => (
            <div className="space-y-6">
              <Counts counts={data.counts} />
              {can('report:read') && <Finances />}
              <Panel title="Recent invoices" flush>
                {data.recentInvoices.length ? (
                  <InvoiceTable invoices={data.recentInvoices} caption="Recent invoices" />
                ) : (
                  <EmptyState title="No invoices yet" action={upload} />
                )}
              </Panel>
              <div className="grid items-start gap-6 lg:grid-cols-2">
                {data.pendingApprovals && <PendingApprovals approvals={data.pendingApprovals} />}
                <Panel title="Recent activity">
                  <Timeline
                    entries={data.recentActivity.map(({ description, invoiceId, ...entry }) => ({
                      ...entry,
                      text: description,
                      to: `/invoices/${invoiceId}`,
                    }))}
                  />
                </Panel>
              </div>
            </div>
          )}
        </QueryView>
      )}
    </>
  );
}

export function Component() {
  const { activeOrganization } = useSession();
  if (activeOrganization) return <Overview />;
  return (
    <>
      <PageHeader title="Welcome" />
      <Panel>
        <EmptyState
          title="You are not in an organization yet"
          action={<ButtonLink to="/organizations/new">Create an organization</ButtonLink>}
        >
          Open the link in your invitation email, or create an organization of your own.
        </EmptyState>
      </Panel>
    </>
  );
}
