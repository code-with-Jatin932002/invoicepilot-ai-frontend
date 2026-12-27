import type { ReactNode } from 'react';
import { toApiError } from '../../lib/api';
import { Button } from './Button';
import { SkeletonRows } from './Skeleton';

interface StateProps {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, children, action }: StateProps) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <p className="font-medium text-ink">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-pretty text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** True when the backend does not have this endpoint yet, as opposed to a missing record. */
export const isNotConnected = (error: unknown) => !!error && toApiError(error).code === 'ROUTE_NOT_FOUND';

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (isNotConnected(error)) {
    return (
      <EmptyState title="Not connected yet">
        This part of the backend has not been built. Data appears here as soon as it is.
      </EmptyState>
    );
  }
  return (
    <div role="alert">
      <EmptyState
        title="This could not be loaded"
        action={
          onRetry && (
            <Button variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          )
        }
      >
        {toApiError(error).message}
      </EmptyState>
    </div>
  );
}

interface QueryProps<T> {
  query: { data?: T; error?: unknown; isFetching: boolean; refetch: () => unknown };
  skeleton?: ReactNode;
  children: (data: T) => ReactNode;
}

/** One place for loading, error and refetch behaviour. Old data stays visible, dimmed, during a refetch. */
export function QueryView<T>({ query, skeleton = <SkeletonRows />, children }: QueryProps<T>) {
  const { data, error, isFetching, refetch } = query;
  if (error && !isFetching) return <ErrorState error={error} onRetry={refetch} />;
  if (data === undefined) return skeleton;
  return (
    <div aria-busy={isFetching} className={isFetching ? 'opacity-60 transition-opacity delay-150' : undefined}>
      {children(data)}
    </div>
  );
}
