import { ReceiptText } from 'lucide-react';

/** Compact: only the symbol on phones, where the header has little room. */
export function Brand({ isCompact }: { isCompact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-ink">
      <span className="grid size-8 place-items-center rounded-md bg-accent text-on-accent">
        <ReceiptText size={18} aria-hidden />
      </span>
      <span className={isCompact ? 'max-sm:sr-only' : ''}>Invoice &amp; PO Agent</span>
    </span>
  );
}
