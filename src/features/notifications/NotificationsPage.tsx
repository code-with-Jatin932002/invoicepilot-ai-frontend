import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, QueryView } from '../../components/ui/States';
import { useListParams } from '../../hooks/useListParams';
import { useToast } from '../../hooks/useToast';
import { toApiError } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { useListNotificationsQuery, useMarkReadMutation } from './api';

export function Component() {
  const list = useListParams();
  const query = useListNotificationsQuery(list.query);
  const [markRead, { isLoading }] = useMarkReadMutation();
  const toast = useToast();

  const mark = (id?: string) =>
    markRead(id)
      .unwrap()
      .catch((err: unknown) => toast(toApiError(err).message, 'error'));

  return (
    <>
      <PageHeader
        title="Notifications"
        actions={
          query.data?.items.some((n) => !n.readAt) && (
            <Button variant="secondary" pending={isLoading} onClick={() => mark()}>
              Mark all as read
            </Button>
          )
        }
      />
      <Panel flush>
        <QueryView query={query}>
          {({ items, total, pageSize }) =>
            items.length === 0 ? (
              <EmptyState title="No notifications">You are told here when an invoice needs you.</EmptyState>
            ) : (
              <>
                <ul className="divide-y divide-line">
                  {items.map((n) => (
                    <li key={n.id} className="flex items-start gap-4 px-5 py-4 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className={n.readAt ? 'text-ink' : 'font-semibold text-ink'}>
                          {!n.readAt && <span className="sr-only">Unread: </span>}
                          {n.invoiceId ? (
                            <Link
                              to={`/invoices/${n.invoiceId}`}
                              className="hover:underline"
                              onClick={() => !n.readAt && void mark(n.id)}
                            >
                              {n.title}
                            </Link>
                          ) : (
                            n.title
                          )}
                        </p>
                        {n.body && <p className="mt-0.5 break-words whitespace-pre-line text-ink">{n.body}</p>}
                        <p className="mt-1 text-muted">{formatDateTime(n.createdAt)}</p>
                      </div>
                      {!n.readAt && (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Mark "${n.title}" as read`}
                          onClick={() => void mark(n.id)}
                        >
                          Mark as read
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
                <Pagination page={list.page} pageSize={pageSize} total={total} onChange={list.setPage} />
              </>
            )
          }
        </QueryView>
      </Panel>
    </>
  );
}
