import type { ReactNode } from 'react';

export function Alert({ tone = 'error', children }: { tone?: 'error' | 'success'; children: ReactNode }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-md px-3 py-2.5 text-sm ${
        tone === 'error' ? 'bg-negative-soft text-negative' : 'bg-positive-soft text-positive'
      }`}
    >
      {children}
    </div>
  );
}
