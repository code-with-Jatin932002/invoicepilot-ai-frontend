import { useSearchParams } from 'react-router-dom';

const PAGE_SIZE = 20;

/** Keeps filters and page in the URL, so lists can be shared, reloaded and navigated back to. */
export function useListParams() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);

  /** All changes in one call: the router keeps only the last of several calls in a row. */
  const setAll = (changes: Record<string, string>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (!('page' in changes)) next.delete('page');
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: !('page' in changes) },
    );
  const set = (key: string, value: string) => setAll({ [key]: value });

  return {
    /** Sent to the API as they are. */
    query: { ...Object.fromEntries(params), page, pageSize: PAGE_SIZE },
    page,
    get: (key: string) => params.get(key) ?? '',
    set,
    setAll,
    setPage: (value: number) => set('page', value > 1 ? String(value) : ''),
    isFiltered: [...params.keys()].some((key) => key !== 'page'),
    clear: () => setParams({}),
  };
}

export type ListParams = ReturnType<typeof useListParams>;
