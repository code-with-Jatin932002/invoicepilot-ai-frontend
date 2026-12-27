import { Link } from 'react-router-dom';

interface Props {
  items: { key: string; label: string; value: number; display: string; to?: string }[];
}

/** Ranked horizontal bars. Every value is printed, so it needs neither an axis nor a tooltip. */
export function BarList({ items }: Props) {
  const max = Math.max(...items.map((i) => i.value), 0);
  return (
    <ul className="space-y-3.5 text-sm">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex justify-between gap-4">
            <span className="min-w-0 truncate text-ink" title={item.label}>
              {item.to ? (
                <Link to={item.to} className="hover:underline">
                  {item.label}
                </Link>
              ) : (
                item.label
              )}
            </span>
            <span className="text-ink tabular-nums">{item.display}</span>
          </div>
          <div
            aria-hidden
            className={`mt-1.5 h-2 rounded-r bg-chart ${item.value > 0 ? 'min-w-px' : ''}`}
            style={{ width: max > 0 ? `${(Math.max(item.value, 0) / max) * 100}%` : 0 }}
          />
        </li>
      ))}
    </ul>
  );
}
