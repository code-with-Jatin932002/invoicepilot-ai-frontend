import { Check, CircleHelp, Equal, TriangleAlert, type LucideIcon } from 'lucide-react';
import { showValue, type Comparison } from './api';

const LABELS: Record<Comparison['field'], string> = {
  vendor: 'Vendor',
  poNumber: 'PO number',
  currency: 'Currency',
  quantity: 'Quantity',
  unitPrice: 'Unit price',
  taxRate: 'Tax rate',
  subtotal: 'Subtotal',
  taxAmount: 'Tax',
  total: 'Total',
};

const RESULTS: Record<Comparison['result'], { label: string; icon: LucideIcon; color: string }> = {
  MATCH: { label: 'Same', icon: Check, color: 'text-positive' },
  WITHIN_TOLERANCE: { label: 'Within limit', icon: Equal, color: 'text-positive' },
  DIFFERENT: { label: 'Different', icon: TriangleAlert, color: 'text-negative' },
  UNKNOWN: { label: 'Not comparable', icon: CircleHelp, color: 'text-caution' },
};

interface Props {
  caption: string;
  rows: Comparison[];
  /** Currency of the order */
  currency: string | null;
  invoiceCurrency: string | null;
  /** The subtotal of a single item is its amount. */
  isItem?: boolean;
}

/** A table on wide screens and a list on small ones, where three amounts do not fit side by side. */
export function ComparisonTable({ caption, rows, currency, invoiceCurrency, isItem }: Props) {
  const label = (row: Comparison) => (isItem && row.field === 'subtotal' ? 'Amount' : LABELS[row.field]);
  const expected = (row: Comparison) => (
    <>
      {showValue(row.expected, row.kind, currency) ?? <span className="text-muted">None</span>}
      {row.ordered && (
        <span className="block text-xs text-muted">
          of {showValue(row.ordered, row.kind, currency)} ordered
          {Number(row.invoicedBefore) !== 0 &&
            `, ${showValue(row.invoicedBefore ?? null, row.kind, currency)} already invoiced`}
        </span>
      )}
    </>
  );
  const actual = (row: Comparison) =>
    showValue(row.actual, row.kind, invoiceCurrency ?? currency) ?? <span className="text-muted">None</span>;
  const result = (row: Comparison) => {
    const { label: text, icon: Icon, color } = RESULTS[row.result];
    const isPlain = row.result === 'MATCH';
    return (
      <span className={`inline-flex items-start gap-1.5 ${color}`}>
        <Icon size={16} aria-hidden className="mt-0.5 shrink-0" />
        <span className={isPlain ? '' : 'font-medium'}>
          {!isPlain && row.difference !== null ? showValue(row.difference, row.kind, currency, true) : text}
          {row.result === 'WITHIN_TOLERANCE' && <span className="block text-xs font-normal">{text}</span>}
        </span>
      </span>
    );
  };
  const tint = (row: Comparison) => (row.result === 'DIFFERENT' ? 'bg-negative-soft/50' : '');
  // The table of the whole invoice mixes text and amounts, so only item tables align to the right.
  const cell = `px-3 py-2.5 align-top break-words tabular-nums last:pr-5 ${isItem ? 'text-right' : 'text-left'}`;

  return (
    <>
      <table className="hidden w-full table-fixed text-sm sm:table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-muted">
            <th scope="col" className="w-[20%] py-2.5 pr-3 pl-5">
              <span className="sr-only">Value</span>
            </th>
            {['Order', 'Invoice', 'Difference'].map((header) => (
              <th key={header} scope="col" className={`font-medium ${cell}`}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row.field} className={tint(row)}>
              <th scope="row" className="py-2.5 pr-3 pl-5 text-left align-top font-normal text-muted">
                {label(row)}
              </th>
              <td className={`text-ink ${cell}`}>{expected(row)}</td>
              <td className={`text-ink ${cell}`}>{actual(row)}</td>
              <td className={cell}>{result(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul aria-label={caption} className="divide-y divide-line border-t border-line text-sm sm:hidden">
        {rows.map((row) => (
          <li key={row.field} className={`px-5 py-3 ${tint(row)}`}>
            <div className="flex justify-between gap-4">
              <span className="font-medium text-ink">{label(row)}</span>
              {result(row)}
            </div>
            <dl className="mt-1.5 grid grid-cols-2 gap-4 tabular-nums">
              {(
                [
                  ['Order', expected(row)],
                  ['Invoice', actual(row)],
                ] as const
              ).map(([title, value]) => (
                <div key={title} className="min-w-0">
                  <dt className="text-xs text-muted">{title}</dt>
                  <dd className="break-words text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
