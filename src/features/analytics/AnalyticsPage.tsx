import { ButtonLink } from '../../components/ui/Button';
import { BarList } from '../../components/charts/BarList';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { PeriodFilter } from '../../components/ui/PeriodFilter';
import { StatGrid } from '../../components/ui/StatGrid';
import { EmptyState, QueryView } from '../../components/ui/States';
import { useListParams } from '../../hooks/useListParams';
import { usePeriod } from '../../hooks/usePeriod';
import { formatMoney, formatNumber } from '../../lib/format';
import { FINDING_TITLES, MATCH_STATUS, type MatchStatus } from '../matching/api';
import { useGetDiscrepanciesQuery, useGetOverviewQuery, type CurrencyOverview, type Discrepancies, type Period } from './api';
import {
  CategoryExpenses,
  chooseCurrency,
  CurrencySelect,
  invoiceCount,
  moneyStat,
  MonthlyExpenses,
  OrdersAndExpenses,
  OverviewNotes,
  VendorExpenses,
  YearlyExpenses,
} from './charts';

function CurrencyStats({ data }: { data: CurrencyOverview }) {
  const { currency, expenses, approved, pending, rejected, outstanding, orders } = data;
  const { overdue } = outstanding;
  return (
    <StatGrid
      label="Totals"
      stats={[
        { label: 'Expenses', ...moneyStat(expenses.total, currency), note: invoiceCount(expenses.count) },
        { label: 'Approved', ...moneyStat(approved.total, currency), note: `${invoiceCount(approved.count)}, paid ones included` },
        { label: 'Not approved yet', ...moneyStat(pending.total, currency), note: `${invoiceCount(pending.count)} in review or waiting` },
        { label: 'Rejected', ...moneyStat(rejected.total, currency), note: `${invoiceCount(rejected.count)}, not in the expenses` },
        {
          label: 'Outstanding payments today',
          ...moneyStat(outstanding.total, currency),
          note: overdue.count ? `${formatMoney(overdue.total, currency)} of it overdue` : 'Nothing overdue',
        },
        { label: 'Purchase orders', ...moneyStat(orders.total, currency), note: `${formatNumber(orders.count)} approved in this period` },
      ]}
    />
  );
}

function DiscrepancyPanels({ data }: { data: Discrepancies }) {
  const { compared, total, statuses, kinds, amounts } = data;
  if (!compared) return <p className="text-sm text-muted">There are no invoices to compare in this period.</p>;
  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
      <div>
        <h3 className="mb-4 text-sm font-medium text-ink">Result of {invoiceCount(compared)}</h3>
        <BarList
          items={(Object.keys(MATCH_STATUS) as MatchStatus[]).map((status) => ({
            key: status,
            label: MATCH_STATUS[status].label,
            value: statuses[status],
            display: formatNumber(statuses[status]),
          }))}
        />
        {compared < total && (
          <p className="mt-4 text-sm text-muted">
            Only the newest {formatNumber(compared)} of {formatNumber(total)} invoices were compared. Choose a shorter period.
          </p>
        )}
      </div>
      <div className="space-y-8">
        <div>
          <h3 className="mb-4 text-sm font-medium text-ink">Invoices by kind of difference</h3>
          {kinds.length ? (
            <BarList
              items={kinds.map(({ code, count }) => ({
                key: code,
                label: FINDING_TITLES[code],
                value: count,
                display: formatNumber(count),
              }))}
            />
          ) : (
            <p className="text-sm text-muted">No differences were found.</p>
          )}
        </div>
        {amounts.length > 0 && (
          <div>
            <h3 className="mb-3 text-sm font-medium text-ink">Billed differently than ordered</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-2 text-left font-medium">Currency</th>
                  <th className="py-2 text-right font-medium">Too much</th>
                  <th className="py-2 text-right font-medium">Too little</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {amounts.map(({ currency, above, below }) => (
                  <tr key={currency}>
                    <th scope="row" className="py-2 text-left font-normal">
                      {currency}
                    </th>
                    <td className="py-2 text-right tabular-nums">{formatMoney(above, currency)}</td>
                    <td className="py-2 text-right tabular-nums">{formatMoney(below, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function DiscrepancySection({ period }: { period: Period }) {
  const query = useGetDiscrepanciesQuery(period);
  return (
    <Panel
      title="Invoices compared with purchase orders"
      description="All currencies, without rejected invoices"
      action={
        <ButtonLink to={`/reports?type=discrepancies&from=${period.from}&to=${period.to}`} variant="ghost" size="sm" className="shrink-0">
          See the report
        </ButtonLink>
      }
    >
      <QueryView query={query}>{(data) => <DiscrepancyPanels data={data} />}</QueryView>
    </Panel>
  );
}

export function Component() {
  const list = useListParams();
  const { from, to } = usePeriod(list);
  const query = useGetOverviewQuery({ from, to });
  return (
    <>
      <PageHeader title="Analytics" description="Expenses, payments and purchase orders" />
      <div role="search" className="flex flex-wrap items-start gap-3">
        <PeriodFilter list={list} error={query.error} />
        <CurrencySelect list={list} overview={query.data} />
      </div>
      <QueryView query={query}>
        {(overview) => {
          const data = chooseCurrency(list, overview);
          return (
            <div className="space-y-6">
              <OverviewNotes overview={overview} />
              {data ? (
                <>
                  <CurrencyStats data={data} />
                  <MonthlyExpenses data={data} />
                  <div className="grid gap-6 lg:grid-cols-2">
                    <YearlyExpenses data={data} />
                    <OrdersAndExpenses data={data} />
                    <VendorExpenses data={data} />
                    <CategoryExpenses data={data} />
                  </div>
                  <DiscrepancySection period={{ from, to }} />
                </>
              ) : (
                <Panel>
                  <EmptyState title="Nothing to analyse yet">
                    Totals appear once there are invoices or purchase orders with an amount.
                  </EmptyState>
                </Panel>
              )}
            </div>
          );
        }}
      </QueryView>
    </>
  );
}
