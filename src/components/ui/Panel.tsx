import type { ReactNode } from 'react';

interface Props {
  title?: string;
  description?: string;
  action?: ReactNode;
  /** Lets tables and lists run to the panel edge. */
  flush?: boolean;
  className?: string;
  children: ReactNode;
}

export function Panel({ title, description, action, flush, className = '', children }: Props) {
  return (
    <section className={`min-w-0 rounded-lg border border-line bg-surface ${className}`}>
      {title && (
        <div className="flex min-h-9 items-start justify-between gap-4 px-5 pt-4">
          <div>
            <h2 className="text-base font-semibold text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={flush ? 'pt-3' : 'p-5'}>{children}</div>
    </section>
  );
}
