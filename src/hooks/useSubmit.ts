import { useState, type FormEvent } from 'react';
import { toApiError, type ApiError } from '../lib/api';

/** Runs a form action with the values of its named inputs and tracks progress and errors. */
export function useSubmit(action: (values: Record<string, string>, form: HTMLFormElement) => Promise<void>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    setPending(true);
    setError(null);
    try {
      await action(Object.fromEntries(new FormData(form)) as Record<string, string>, form);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setPending(false);
    }
  };

  return { onSubmit, pending, error, fieldError: (name: string) => error?.fields?.[name]?.[0] };
}
