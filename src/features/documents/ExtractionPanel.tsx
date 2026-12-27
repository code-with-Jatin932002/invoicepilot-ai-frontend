import { useState } from 'react';
import { Badge, type Tone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { DetailList } from '../../components/ui/DetailList';
import { Dialog } from '../../components/ui/Dialog';
import { Panel } from '../../components/ui/Panel';
import { QueryView } from '../../components/ui/States';
import { formatDateTime, formatNumber } from '../../lib/format';
import { useGetExtractionQuery, type Extraction } from './api';

/** Fields to show from a reading, in this order. */
type Fields = { name: string; label: string }[];

const STATUS: Record<Extraction['status'], { label: string; tone: Tone }> = {
  QUEUED: { label: 'Waiting', tone: 'neutral' },
  RUNNING: { label: 'Reading', tone: 'info' },
  SUCCEEDED: { label: 'Done', tone: 'positive' },
  FAILED: { label: 'Failed', tone: 'negative' },
};

interface ResultProps {
  recordUrl: string;
  id: string;
  fields: Fields;
  onClose: () => void;
}

function ResultDialog({ recordUrl, id, fields, onClose }: ResultProps) {
  const query = useGetExtractionQuery({ recordUrl, id });
  return (
    <Dialog title="Values read by the AI" onClose={onClose}>
      <QueryView query={query}>
        {(result) => (
          <div className="max-h-[60vh] space-y-5 overflow-y-auto">
            <DetailList
              items={fields
                .filter(({ name }) => typeof result[name] === 'string')
                .map(({ name, label }) => [label, result[name] as string])}
            />
            <div className="text-sm">
              <h3 className="text-muted">Line items</h3>
              <ol className="mt-1 list-decimal space-y-1 pl-5">
                {result.items.map((item, index) => (
                  <li key={index}>
                    {[item.name ?? item.description, [item.quantity, item.unit].filter(Boolean).join(' '), item.unitPrice, item.total]
                      .filter(Boolean)
                      .join(', ')}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </QueryView>
    </Dialog>
  );
}

function summary(run: Extraction): string {
  const seconds =
    run.startedAt && run.finishedAt
      ? (new Date(run.finishedAt).getTime() - new Date(run.startedAt).getTime()) / 1000
      : null;
  const tokens = (run.inputTokens ?? 0) + (run.outputTokens ?? 0);
  return [
    run.model,
    seconds !== null && `${seconds.toFixed(1)} s`,
    run.attempts > 1 && `${run.attempts} attempts`,
    tokens > 0 && `${formatNumber(tokens)} tokens`,
  ]
    .filter(Boolean)
    .join(', ');
}

/** Processing log and history of everything the AI read for this record. */
export function ExtractionPanel({ recordUrl, runs, fields }: { recordUrl: string; runs: Extraction[]; fields: Fields }) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (runs.length === 0) return null;
  return (
    <Panel title="AI readings">
      <ul className="space-y-4 text-sm">
        {runs.map((run) => (
          <li key={run.id} className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-ink">
                <time dateTime={run.createdAt}>{formatDateTime(run.createdAt)}</time>
                <Badge tone={STATUS[run.status].tone}>{STATUS[run.status].label}</Badge>
              </p>
              <p className="mt-0.5 break-words text-muted">{summary(run)}</p>
              {run.error && <p className="mt-0.5 text-negative">{run.error}</p>}
            </div>
            {run.status === 'SUCCEEDED' && (
              <Button variant="ghost" size="sm" onClick={() => setOpenId(run.id)}>
                View values
              </Button>
            )}
          </li>
        ))}
      </ul>
      {openId && <ResultDialog recordUrl={recordUrl} id={openId} fields={fields} onClose={() => setOpenId(null)} />}
    </Panel>
  );
}
