import { Link } from 'react-router-dom';
import { formatDateTime } from '../../lib/format';

interface Entry {
  id: string;
  text: string;
  /** Reason, comment or reference */
  note?: string | null;
  /** Null when the system did it. */
  actorName: string | null;
  createdAt: string;
  to?: string;
}

export function Timeline({ entries }: { entries: Entry[] }) {
  if (entries.length === 0) return <p className="text-sm text-muted">Nothing has happened yet.</p>;
  return (
    <ol className="space-y-4 text-sm">
      {entries.map((entry) => (
        <li key={entry.id}>
          <p className="text-ink">
            {entry.to ? (
              <Link to={entry.to} className="hover:underline">
                {entry.text}
              </Link>
            ) : (
              entry.text
            )}
          </p>
          {entry.note && <p className="mt-0.5 break-words whitespace-pre-line text-ink">“{entry.note}”</p>}
          <p className="mt-0.5 text-muted">
            {entry.actorName ?? 'System'}, <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
          </p>
        </li>
      ))}
    </ol>
  );
}
