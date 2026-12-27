import { FileSpreadsheet, FileText } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { SelectField, type Option } from '../../components/ui/Field';
import { FilterBar } from '../../components/ui/FilterBar';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { PeriodFilter } from '../../components/ui/PeriodFilter';
import { EmptyState, QueryView } from '../../components/ui/States';
import { useListParams } from '../../hooks/useListParams';
import { usePeriod } from '../../hooks/usePeriod';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../lib/api';
import { downloadFile } from '../../lib/download';
import { formatDate, formatDateTime, formatNumber } from '../../lib/format';
import { useGetOverviewQuery } from '../analytics/api';
import { APPROVAL_STATUS } from '../approvals/api';
import { INVOICE_STATUS } from '../invoices/api';
import { PO_STATUS } from '../purchase-orders/api';
import { REPORTS, useGetReportQuery, type ReportColumn, type ReportTable, type ReportType } from './api';

const toOptions = (statuses: Record<string, { label: string }>): Option[] =>
  Object.entries(statuses).map(([value, { label }]) => ({ value, label }));
const STATUSES: Partial<Record<ReportType, Option[]>> = {
  // Invoices without details have no invoice date, so they are in no report.
  invoices: toOptions(INVOICE_STATUS).filter(({ value }) => !['UPLOADED', 'PROCESSING', 'FAILED'].includes(value)),
  'purchase-orders': toOptions(PO_STATUS),
  approvals: toOptions(APPROVAL_STATUS),
};

const isRight = ({ type }: ReportColumn) => type === 'money' || type === 'number';

function formatCell(value: string | null, { type }: ReportColumn): string {
  if (value === null) return '';
  if (type === 'money') return Number(value).toLocaleString(undefined, { minimumFractionDigits: 2 });
  if (type === 'number') return formatNumber(value);
  if (type === 'date') return formatDate(value);
  return type === 'dateTime' ? formatDateTime(value) : value;
}

/** Scrolls sideways inside its panel, because some reports are wider than the page. */
function ReportGrid({ caption, table: { columns, rows } }: { caption: string; table: ReportTable }) {
  return (
    <div className="overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-muted">
            {columns.map((column) => (
              <th
                key={column.title}
                scope="col"
                className={`px-3 py-2.5 font-medium whitespace-nowrap first:pl-5 last:pr-5 ${isRight(column) ? 'text-right' : ''}`}
              >
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((value, at) => {
                const column = columns[at]!;
                return (
                  <td
                    key={at}
                    className={`px-3 py-2.5 align-top text-ink first:pl-5 last:pr-5 ${
                      column.type === 'text' ? 'max-w-72 min-w-28 break-words' : 'whitespace-nowrap'
                    } ${isRight(column) ? 'text-right tabular-nums' : ''}`}
                  >
                    {formatCell(value, column)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Component() {
  const list = useListParams();
  const { from, to } = usePeriod(list);
  const requested = list.get('type');
  const type = (requested in REPORTS ? requested : 'invoices') as ReportType;
  const statuses = STATUSES[type];
  const status = statuses?.some(({ value }) => value === list.get('status')) ? list.get('status') : '';
  const params = Object.fromEntries(
    Object.entries({ from, to, currency: list.get('currency'), vendor: list.get('search'), status }).filter(([, v]) => v),
  );
  const query = useGetReportQuery({ type, params });
  // Offers the currencies that are really used.
  const { data: overview } = useGetOverviewQuery({ from, to });
  const currencies = [...new Set([...(overview?.currencies.map((c) => c.currency) ?? []), list.get('currency')])].filter(Boolean);
  const [exporting, setExporting] = useState<'csv' | 'pdf' | null>(null);
  const toast = useToast();

  const download = (format: 'csv' | 'pdf') => {
    setExporting(format);
    downloadFile(`/reports/${type}/export`, { ...params, format }, `${type}-report-${from}-to-${to}.${format}`)
      .catch((err: ApiError) => toast(err.message, 'error'))
      .finally(() => setExporting(null));
  };
  const canExport = !query.error && !!query.currentData;

  return (
    <>
      <PageHeader
        title="Reports"
        actions={
          <>
            <Button variant="secondary" disabled={!canExport || !!exporting} pending={exporting === 'csv'} onClick={() => download('csv')}>
              <FileSpreadsheet size={16} aria-hidden />
              Export CSV
            </Button>
            <Button variant="secondary" disabled={!canExport || !!exporting} pending={exporting === 'pdf'} onClick={() => download('pdf')}>
              <FileText size={16} aria-hidden />
              Export PDF
            </Button>
          </>
        }
      />
      <FilterBar list={list} searchLabel="Search vendor">
        <div className="w-44">
          <SelectField
            label="Report"
            hideLabel
            value={type}
            onChange={(e) => list.set('type', e.target.value)}
            options={Object.entries(REPORTS).map(([value, label]) => ({ value, label }))}
          />
        </div>
        <PeriodFilter list={list} error={query.error} />
        {currencies.length > 0 && (
          <div className="w-40">
            <SelectField
              label="Currency"
              hideLabel
              value={list.get('currency')}
              onChange={(e) => list.set('currency', e.target.value)}
              options={[{ value: '', label: 'All currencies' }, ...currencies.map((value) => ({ value, label: value }))]}
            />
          </div>
        )}
        {statuses && (
          <div className="w-44">
            <SelectField
              label="Status"
              hideLabel
              value={status}
              onChange={(e) => list.set('status', e.target.value)}
              options={[{ value: '', label: 'All statuses' }, ...statuses]}
            />
          </div>
        )}
      </FilterBar>
      <QueryView query={query}>
        {(report) => (
          <div className="space-y-6">
            <div className="max-w-3xl space-y-1 text-sm text-muted">
              {report.notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </div>
            {report.rowCount === 0 ? (
              <Panel>
                <EmptyState title="Nothing was found for this selection">Try a longer period or remove a filter.</EmptyState>
              </Panel>
            ) : (
              <>
                <Panel title="Summary" flush>
                  <ReportGrid caption="Summary" table={report.summary} />
                </Panel>
                <Panel
                  title={report.title}
                  description={
                    report.rowCount > report.details.rows.length
                      ? `The first ${report.details.rows.length} of ${formatNumber(report.rowCount)} rows. The export has all of them.`
                      : `${formatNumber(report.rowCount)} ${report.rowCount === 1 ? 'row' : 'rows'}`
                  }
                  flush
                >
                  <ReportGrid caption={report.title} table={report.details} />
                </Panel>
              </>
            )}
          </div>
        )}
      </QueryView>
    </>
  );
}
