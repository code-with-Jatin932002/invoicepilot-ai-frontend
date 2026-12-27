import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  align?: 'right';
  /** Buttons and controls: no visible header, and placed below the details on small screens. */
  actions?: boolean;
}

interface Props<T extends { id: string }> {
  caption: string;
  rows: T[];
  /** The first column identifies the row and carries its link. */
  columns: Column<T>[];
  rowLink?: (row: T) => string;
}

/** A table on wide screens and a list of records on small ones. */
export function DataTable<T extends { id: string }>({ caption, rows, columns, rowLink }: Props<T>) {
  const [first, ...rest] = columns;
  if (!first) return null;

  const identity = (row: T) =>
    rowLink ? (
      // The stretched ::after makes the whole row clickable while keeping one real link.
      <Link to={rowLink(row)} className="font-medium text-ink after:absolute after:inset-0 hover:underline">
        {first.cell(row)}
      </Link>
    ) : (
      <span className="font-medium text-ink">{first.cell(row)}</span>
    );

  return (
    <>
      <table className="hidden w-full text-sm md:table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-muted">
            {columns.map((c) => (
              <th
                key={c.header}
                scope="col"
                className={`px-3 py-2.5 font-medium whitespace-nowrap first:pl-5 last:pr-5 ${c.align === 'right' ? 'text-right' : ''}`}
              >
                {c.actions ? <span className="sr-only">{c.header}</span> : c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row.id} className={`relative ${rowLink ? 'hover:bg-subtle/60' : ''}`}>
              <th scope="row" className="max-w-72 py-3 pr-3 pl-5 text-left font-normal break-words">
                {identity(row)}
              </th>
              {rest.map((c) => (
                <td
                  key={c.header}
                  className={`px-3 py-3 text-ink last:pr-5 ${c.align === 'right' ? 'text-right tabular-nums' : ''} ${c.actions ? 'relative z-10' : ''}`}
                >
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-line border-t border-line md:hidden" aria-label={caption}>
        {rows.map((row) => (
          <li key={row.id} className="relative px-5 py-4 text-sm">
            <div className="break-words">{identity(row)}</div>
            <dl className="mt-2 space-y-1.5">
              {rest
                .filter((c) => !c.actions)
                .map((c) => (
                  <div key={c.header} className="flex justify-between gap-4">
                    <dt className="text-muted">{c.header}</dt>
                    <dd className="min-w-0 text-right break-words text-ink">{c.cell(row)}</dd>
                  </div>
                ))}
            </dl>
            {rest
              .filter((c) => c.actions)
              .map((c) => (
                <div key={c.header} className="relative z-10 mt-3">
                  {c.cell(row)}
                </div>
              ))}
          </li>
        ))}
      </ul>
    </>
  );
}
