import { Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { useCan } from '../auth/hooks';
import { useGetAiTextQuery, useWriteAiTextMutation, type AiTextPath } from './api';

interface NoteProps {
  createdAt: string | null;
  isOutdated: boolean;
}

/** Says where a text comes from, and whether it still fits. */
export function AiNote({ createdAt, isOutdated }: NoteProps) {
  return (
    <p className="text-sm text-muted">
      Written by AI{createdAt && `, ${formatDateTime(createdAt)}`}.{' '}
      {isOutdated ? (
        <span className="font-medium text-caution">The data has changed since then.</span>
      ) : (
        'Check the record before you act on it.'
      )}
    </p>
  );
}

interface Props {
  title: string;
  path: AiTextPath;
  /** Shown before the first text exists. */
  invitation: string;
  action?: ReactNode;
}

export function AiTextPanel({ title, path, invitation, action }: Props) {
  const { currentData, error } = useGetAiTextQuery(path);
  const [write, { isLoading }] = useWriteAiTextMutation();
  const can = useCan();
  const toast = useToast();
  const canWrite = !!currentData?.isAvailable && can('ai:use');
  const content = currentData?.content;
  // Nothing to read and nothing to ask for.
  if (error || (currentData && !content && !canWrite)) return null;

  const run = () =>
    write(path)
      .unwrap()
      .catch((err: ApiError) => toast(err.message, 'error'));

  return (
    <Panel
      title={title}
      action={
        <div className="flex flex-wrap justify-end gap-2">
          {action}
          {canWrite && (
            <Button variant="secondary" size="sm" pending={isLoading} onClick={() => void run()}>
              <Sparkles size={16} aria-hidden />
              {isLoading ? 'Writing…' : content ? 'Write again' : 'Write with AI'}
            </Button>
          )}
        </div>
      }
    >
      {!currentData ? (
        <Skeleton className="h-10" />
      ) : !content ? (
        <p className="text-sm text-muted">{invitation}</p>
      ) : (
        <div className="space-y-3">
          <p className="max-w-prose text-sm text-ink">{content.summary ?? content.explanation}</p>
          {!!content.nextSteps?.length && (
            <div className="text-sm text-ink">
              <h3 className="font-medium">Next steps</h3>
              <ol className="mt-1 max-w-prose list-decimal space-y-1 pl-5">
                {content.nextSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          )}
          <AiNote {...currentData} />
        </div>
      )}
    </Panel>
  );
}
