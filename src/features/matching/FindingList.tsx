import { Badge } from '../../components/ui/Badge';
import { FINDING_TITLES, SEVERITY, showValue, type Finding, type Matching } from './api';

export function FindingList({ matching }: { matching: Matching }) {
  const { findings, currency, invoiceCurrency } = matching;
  const value = (label: string, text: string | null, className = 'text-ink') =>
    text !== null && (
      <div>
        <dt className="text-xs text-muted">{label}</dt>
        <dd className={`break-words tabular-nums ${className}`}>{text}</dd>
      </div>
    );
  const show = (finding: Finding) => (
    <li key={`${finding.code} ${finding.item} ${finding.kind}`} className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <h3 className="text-sm font-semibold text-ink">{FINDING_TITLES[finding.code]}</h3>
        <Badge tone={SEVERITY[finding.severity].tone}>{`${SEVERITY[finding.severity].label} severity`}</Badge>
        {!finding.isCertain && <Badge tone="caution">To be checked</Badge>}
      </div>
      {finding.item && <p className="mt-0.5 text-sm break-words text-muted">{finding.item}</p>}
      <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        {value('Order', showValue(finding.expected, finding.kind, currency))}
        {value('Invoice', showValue(finding.actual, finding.kind, invoiceCurrency ?? currency))}
        {value('Difference', showValue(finding.difference, finding.kind, currency, true), 'font-semibold text-ink')}
      </dl>
      <p className="mt-2 max-w-prose text-sm text-ink">{finding.reason}</p>
      <p className="mt-1 max-w-prose text-sm text-muted">
        <span className="font-medium">What to do: </span>
        {finding.action}
      </p>
    </li>
  );
  return <ul className="divide-y divide-line border-t border-line">{findings.map(show)}</ul>;
}
