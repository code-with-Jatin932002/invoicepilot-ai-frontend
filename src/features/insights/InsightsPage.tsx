import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BarList } from '../../components/charts/BarList';
import { Badge, type Tone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, QueryView } from '../../components/ui/States';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../lib/api';
import { formatDate, formatMoney } from '../../lib/format';
import { AiNote } from '../ai/AiTextPanel';
import {
  CATEGORY_NAMES,
  useCategorizeNextMutation,
  useGetInsightsQuery,
  useWriteInsightsMutation,
  type ExpenseCategory,
  type Insights,
  type Signal,
  type Spending,
} from '../ai/api';
import { useCan } from '../auth/hooks';

const SEVERITY: Record<Signal['severity'], { label: string; tone: Tone }> = {
  CRITICAL: { label: 'Urgent', tone: 'negative' },
  WARNING: { label: 'Check', tone: 'caution' },
  INFO: { label: 'For information', tone: 'neutral' },
};

function SignalItem({ signal }: { signal: Signal }) {
  return (
    <li className="px-5 py-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-medium text-ink">{signal.title}</h3>
        <Badge tone={SEVERITY[signal.severity].tone}>{SEVERITY[signal.severity].label}</Badge>
      </div>
      <p className="mt-1 max-w-prose text-ink">{signal.detail}</p>
      {signal.recommendation && (
        <p className="mt-1 max-w-prose text-muted">
          <span className="font-medium">AI recommendation: </span>
          {signal.recommendation}
        </p>
      )}
      {signal.invoices.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {signal.invoices.map(({ id, label }) => (
            <li key={id} className="min-w-0">
              <Link to={`/invoices/${id}`} className="break-words text-accent underline">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function SpendingBars({ spending, nameOf }: { spending: Spending[]; nameOf: (name: string | null) => string }) {
  if (!spending.length) return <p className="text-sm text-muted">No spending in this period.</p>;
  return (
    <div className="space-y-6">
      {spending.map(({ currency, total, groups, groupCount }) => (
        <div key={currency}>
          <p className="mb-3 text-sm text-muted">
            {formatMoney(total, currency)} in total
            {groupCount > groups.length && `, the ${groups.length} highest of ${groupCount}`}
          </p>
          <BarList
            items={groups.map((group) => ({
              key: group.key,
              label: nameOf(group.name),
              value: Number(group.total),
              display: `${formatMoney(group.total, currency)} (${group.share}%)`,
            }))}
          />
        </div>
      ))}
    </div>
  );
}

function View({ insights }: { insights: Insights }) {
  const { commentary, signals, vendors, categories, uncategorized } = insights;
  const can = useCan();
  const toast = useToast();
  const [categorize, categorizing] = useCategorizeNextMutation();
  const isEmpty = !signals.length && !vendors.length;

  const runCategories = () =>
    categorize()
      .unwrap()
      .then(({ categorized, remaining }) =>
        toast(`${categorized} ${categorized === 1 ? 'invoice' : 'invoices'} categorized${remaining ? `, ${remaining} left` : ''}`),
      )
      .catch((err: ApiError) => toast(err.message, 'error'));

  if (isEmpty) {
    return (
      <Panel>
        <EmptyState title="Nothing to show yet">Insights appear here once there are invoices with an amount.</EmptyState>
      </Panel>
    );
  }
  return (
    <div className="space-y-6">
      {commentary.overview && (
        <Panel title="Overview">
          <div className="space-y-3">
            <p className="max-w-prose text-ink">{commentary.overview}</p>
            <AiNote {...commentary} />
          </div>
        </Panel>
      )}
      <Panel title="Needs attention" description="Found by fixed rules in your invoices and orders." flush>
        {signals.length ? (
          <ul className="divide-y divide-line border-t border-line">
            {signals.map((signal) => (
              <SignalItem key={signal.key} signal={signal} />
            ))}
          </ul>
        ) : (
          <p className="px-5 pb-5 text-sm text-muted">Nothing needs your attention right now.</p>
        )}
      </Panel>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Spending by vendor">
          {commentary.vendorInsight && (
            <p className="mb-4 text-sm text-ink">
              {commentary.vendorInsight}{' '}
              <span className="text-muted">
                {commentary.isOutdated ? 'Written by AI before the data changed.' : 'Written by AI.'}
              </span>
            </p>
          )}
          <SpendingBars spending={vendors} nameOf={(name) => name ?? 'Unknown vendor'} />
        </Panel>
        <Panel
          title="Spending by category"
          action={
            uncategorized > 0 &&
            commentary.isAvailable &&
            can('ai:use') &&
            can('invoice:review') && (
              <Button variant="secondary" size="sm" pending={categorizing.isLoading} onClick={() => void runCategories()}>
                <Sparkles size={16} aria-hidden />
                Categorize {uncategorized}
              </Button>
            )
          }
        >
          <SpendingBars
            spending={categories}
            nameOf={(name) => (name ? CATEGORY_NAMES[name as ExpenseCategory] : 'No category')}
          />
        </Panel>
      </div>
      <p className="text-sm text-muted">
        Invoices dated {formatDate(insights.period.from)} to {formatDate(insights.period.to)}. Includes invoices that are
        not approved yet, but no rejected ones.
      </p>
    </div>
  );
}

export function Component() {
  const query = useGetInsightsQuery();
  const [write, { isLoading }] = useWriteInsightsMutation();
  const can = useCan();
  const toast = useToast();
  const { data } = query;
  const canWrite = data?.commentary.isAvailable && can('ai:use') && (data.signals.length > 0 || data.vendors.length > 0);
  return (
    <>
      <PageHeader
        title="AI insights"
        description="The figures come straight from your records. The AI adds explanations and recommendations."
        actions={
          canWrite && (
            <Button
              pending={isLoading}
              onClick={() =>
                void write()
                  .unwrap()
                  .catch((err: ApiError) => toast(err.message, 'error'))
              }
            >
              <Sparkles size={16} aria-hidden />
              {isLoading ? 'Writing…' : data.commentary.overview ? 'Write again' : 'Get AI recommendations'}
            </Button>
          )
        }
      />
      <QueryView query={query}>{(insights) => <View insights={insights} />}</QueryView>
    </>
  );
}
