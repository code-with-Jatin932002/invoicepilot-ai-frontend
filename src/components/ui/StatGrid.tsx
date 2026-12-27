import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface Stat {
  label: string;
  value: ReactNode;
  /** The full value if the shown one is shortened */
  title?: string;
  note?: string;
  to?: string;
}

export function StatGrid({ stats, label }: { stats: Stat[]; label: string }) {
  return (
    <ul aria-label={label} className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-3">
      {stats.map((stat) => (
        <li key={stat.label} className="relative min-w-0 bg-surface p-4 sm:p-5">
          {stat.to ? (
            <Link to={stat.to} className="text-sm text-muted after:absolute after:inset-0 hover:text-ink">
              {stat.label}
            </Link>
          ) : (
            <span className="text-sm text-muted">{stat.label}</span>
          )}
          <div title={stat.title} className="mt-1.5 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {stat.value}
          </div>
          {stat.note && <p className="mt-1 text-sm text-muted">{stat.note}</p>}
        </li>
      ))}
    </ul>
  );
}
