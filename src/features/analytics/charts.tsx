import { BarList } from '../../components/charts/BarList';
import { SeriesChart } from '../../components/charts/SeriesChart';
import { SelectField } from '../../components/ui/Field';
import { Panel } from '../../components/ui/Panel';
import type { ListParams } from '../../hooks/useListParams';
import { formatMoney, formatMonth, formatNumber } from '../../lib/format';
import { CATEGORY_NAMES } from '../ai/api';
import type { CurrencyOverview, Overview, Totals } from './api';

const EXPENSES = [
  { key: 'approved', label: 'Approved' },
  { key: 'pending', label: 'Not approved yet' },
];
const formatIn = (currency: string) => (value: string | number, isShort?: boolean) => formatMoney(value, currency, isShort);

export function MonthlyExpenses({ data }: { data: CurrencyOverview }) {
  return (
    <SeriesChart
      title="Monthly expenses"
      description="By invoice date, without rejected invoices"
      categoryLabel="Month"
      data={data.monthly.map((m) => ({ ...m, label: formatMonth(m.month) }))}
      series={EXPENSES}
      isStacked
      format={formatIn(data.currency)}
      empty="No expenses in this period."
    />
  );
}

export function YearlyExpenses({ data }: { data: CurrencyOverview }) {
  return (
    <SeriesChart
      title="Yearly expenses"
      description="All years, whatever period is chosen"
      categoryLabel="Year"
      data={data.yearly.map(({ year, approved, pending }) => ({ label: String(year), approved, pending }))}
      series={EXPENSES}
      isStacked
      format={formatIn(data.currency)}
      empty="No expenses yet."
    />
  );
}

export function OrdersAndExpenses({ data }: { data: CurrencyOverview }) {
  return (
    <SeriesChart
      title="Ordered and billed"
      description="Approved orders by order date, invoices by invoice date"
      categoryLabel="Month"
      data={data.monthly.map(({ month, ordered, total }) => ({ label: formatMonth(month), ordered, total }))}
      series={[
        { key: 'ordered', label: 'Ordered' },
        { key: 'total', label: 'Billed' },
      ]}
      format={formatIn(data.currency)}
      empty="No orders or invoices in this period."
    />
  );
}

function RankingPanel({ title, items, others, currency }: {
  title: string;
  items: (Totals & { key: string; label: string })[];
  others: (Totals & { groups: number }) | null;
  currency: string;
}) {
  const rows = [
    ...items,
    ...(others ? [{ ...others, key: '\0', label: `${formatNumber(others.groups)} others` }] : []),
  ];
  return (
    <Panel title={title}>
      {rows.length ? (
        <BarList
          items={rows.map((row) => ({
            key: row.key,
            label: row.label,
            value: Number(row.total),
            display: formatMoney(row.total, currency),
          }))}
        />
      ) : (
        <p className="text-sm text-muted">No expenses in this period.</p>
      )}
    </Panel>
  );
}

export const VendorExpenses = ({ data }: { data: CurrencyOverview }) => (
  <RankingPanel
    title="Expenses by vendor"
    items={data.vendors.items.map((v) => ({ ...v, label: v.name ?? 'Unknown vendor' }))}
    others={data.vendors.others}
    currency={data.currency}
  />
);
export const CategoryExpenses = ({ data }: { data: CurrencyOverview }) => (
  <RankingPanel
    title="Expenses by category"
    items={data.categories.items.map((c) => ({ ...c, label: c.name ? CATEGORY_NAMES[c.name] : 'No category' }))}
    others={data.categories.others}
    currency={data.currency}
  />
);

/** Large amounts are shortened in tiles. The full one is in the title. */
export const moneyStat = (amount: string, currency: string) => ({
  value: formatMoney(amount, currency, Math.abs(Number(amount)) >= 100_000),
  title: formatMoney(amount, currency),
});
export const invoiceCount = (count: number) => `${formatNumber(count)} ${count === 1 ? 'invoice' : 'invoices'}`;

/** Amounts in different currencies are never added up, so one is shown at a time. */
export function CurrencySelect({ list, overview }: { list: ListParams; overview: Overview | undefined }) {
  const currencies = overview?.currencies.map((c) => c.currency) ?? [];
  if (currencies.length < 2) return null;
  return (
    <div className="w-28">
      <SelectField
        label="Currency"
        hideLabel
        value={chooseCurrency(list, overview)?.currency}
        onChange={(e) => list.set('currency', e.target.value)}
        options={currencies.map((value) => ({ value, label: value }))}
      />
    </div>
  );
}
export const chooseCurrency = (list: ListParams, overview: Overview | undefined) =>
  overview?.currencies.find((c) => c.currency === list.get('currency')) ?? overview?.currencies[0];

export function OverviewNotes({ overview }: { overview: Overview }) {
  const { currencies, incomplete } = overview;
  const notes = [
    currencies.length > 1 && `You have amounts in ${currencies.length} currencies. They are shown one at a time and never added up.`,
    incomplete > 0 && `${invoiceCount(incomplete)} without a date, amount or currency ${incomplete === 1 ? 'is' : 'are'} not included.`,
  ].filter(Boolean);
  return notes.length ? <p className="text-sm text-muted">{notes.join(' ')}</p> : null;
}
