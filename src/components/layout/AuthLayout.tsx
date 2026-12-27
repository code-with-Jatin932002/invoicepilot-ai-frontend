import type { ReactNode } from 'react';
import { Brand } from './Brand';
import { ProductPreview } from './ProductPreview';
import { ThemeButton } from './ThemeButton';

interface Props {
  title: string;
  description?: string;
  /** For signing in and up. Error pages stay plain. */
  hasPreview?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({ title, description, hasPreview, children, footer }: Props) {
  return (
    <div className={`min-h-dvh ${hasPreview ? 'bg-surface lg:grid lg:grid-cols-2' : ''}`}>
      <title>{`${title} · AI Invoice & PO Agent`}</title>
      <div className="flex min-h-dvh flex-col px-5 py-5 sm:px-8">
        <header className="flex items-center justify-between">
          <Brand />
          <ThemeButton />
        </header>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-2xl font-semibold tracking-tight text-balance text-ink">{title}</h1>
          {description && <p className="mt-2 text-sm text-pretty text-muted">{description}</p>}
          {/* Larger controls than in the app: there is only one task here. */}
          <div className="mt-7 [&_button[type=submit]]:h-11 [&_input]:h-11 [&_input]:text-base sm:[&_input]:text-sm">
            {children}
          </div>
          {footer && <div className="mt-7 border-t border-line pt-5 text-sm text-muted">{footer}</div>}
        </main>
      </div>
      {hasPreview && <ProductPreview />}
    </div>
  );
}

export const linkClass = 'font-medium text-accent underline underline-offset-2 hover:text-accent-hover';
