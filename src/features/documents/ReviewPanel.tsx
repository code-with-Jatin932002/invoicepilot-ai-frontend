import { CircleCheck, TriangleAlert } from 'lucide-react';
import { Badge, type Tone } from '../../components/ui/Badge';
import { Panel } from '../../components/ui/Panel';
import type { Confidence, ReviewSummary } from './api';

const CONFIDENCE: Record<Confidence, { label: string; tone: Tone }> = {
  HIGH: { label: 'High AI confidence', tone: 'positive' },
  MEDIUM: { label: 'Medium AI confidence', tone: 'caution' },
  LOW: { label: 'Low AI confidence', tone: 'negative' },
};

export const ConfidenceBadge = ({ confidence }: { confidence: Confidence }) => (
  <Badge tone={CONFIDENCE[confidence].tone}>{CONFIDENCE[confidence].label}</Badge>
);

export function ReviewPanel({ review, fieldLabel }: { review: ReviewSummary; fieldLabel: (field: string) => string }) {
  const { issues, confidence, confirmedBy } = review;
  return (
    <Panel
      title={issues.length ? `${issues.length} ${issues.length === 1 ? 'thing' : 'things'} to check` : 'Nothing stands out'}
      description={
        confirmedBy
          ? `Checked and saved by ${confirmedBy}.`
          : 'Compare the details with the document. Correct them if needed, then finish the review.'
      }
      action={confidence && <ConfidenceBadge confidence={confidence} />}
    >
      {issues.length ? (
        <ul className="space-y-3 text-sm">
          {issues.map((issue, index) => (
            <li key={index} className="flex gap-2.5">
              <TriangleAlert size={16} aria-hidden className="mt-0.5 shrink-0 text-caution" />
              <p className="min-w-0 break-words text-ink">
                {issue.field && <span className="font-medium">{fieldLabel(issue.field)}: </span>}
                {issue.message}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex gap-2.5 text-sm text-ink">
          <CircleCheck size={16} aria-hidden className="mt-0.5 shrink-0 text-positive" />
          The key details are present and the amounts add up.
        </p>
      )}
    </Panel>
  );
}
