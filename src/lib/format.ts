export function formatMoney(amount: string | number, currency: string, compact = false): string {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    ...(compact ? { notation: 'compact', maximumFractionDigits: 1 } : {}),
  }).format(Number(amount));
}

export const formatNumber = (value: string | number) => Number(value).toLocaleString();

/** Accepts timestamps and plain dates. A plain date is never shifted by the time zone. */
export function formatDate(value: string | null): string {
  if (!value) return 'Not set';
  const isPlainDate = value.length === 10;
  return new Date(value).toLocaleDateString(undefined, {
    dateStyle: 'medium',
    ...(isPlainDate ? { timeZone: 'UTC' } : {}),
  });
}

export const formatDateTime = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** "2026-03" becomes "Mar 26". */
export const formatMonth = (month: string) =>
  new Date(`${month}-01`).toLocaleDateString(undefined, { month: 'short', year: '2-digit', timeZone: 'UTC' });

export const formatFileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Local calendar date as YYYY-MM-DD. */
export const toDateInput = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
