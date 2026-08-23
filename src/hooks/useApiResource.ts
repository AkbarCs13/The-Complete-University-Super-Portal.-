import { useState, useEffect, useCallback, useRef } from 'react';
import { ApiError } from '@/services/api';

interface Options {
  /** Skip the fetch entirely (e.g. user lacks permission or is in demo mode). */
  enabled?: boolean;
  /** Value used before the first successful load. */
  initialData?: unknown;
}

/**
 * Fetches an API resource and exposes explicit loading / error / empty states.
 */
export function useApiResource<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = [],
  options: Options = {}
) {
  const { enabled = true, initialData } = options;

  const [data, setData] = useState<T | undefined>(initialData as T | undefined);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const load = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      setData(result);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(
        apiErr?.isNetworkError
          ? 'Cannot reach the server. Check that the API is running.'
          : apiErr?.message || 'Failed to load data.'
      );
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, ...deps]);

  return { data, loading, error, refetch: load, setData };
}

/**
 * Wraps a create/update/delete call with submitting + error state.
 */
export function useMutation<TArgs extends unknown[], TResult>(
  mutation: (...args: TArgs) => Promise<TResult>
) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(
    async (...args: TArgs): Promise<TResult | undefined> => {
      setSubmitting(true);
      setError(null);
      try {
        return await mutation(...args);
      } catch (err) {
        const apiErr = err as ApiError;
        setError(
          apiErr?.isNetworkError
            ? 'Cannot reach the server.'
            : apiErr?.message || 'The operation failed.'
        );
        return undefined;
      } finally {
        setSubmitting(false);
      }
    },
    [mutation]
  );

  return { mutate, submitting, error, clearError: () => setError(null) };
}
