import { Loader2 } from 'lucide-react';

/** Suspense fallback shown while a lazily-loaded portal module is fetched. */
export function RouteFallback({ label = 'Loading module' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-live="polite">
      <div className="text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" aria-hidden="true" />
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{label}…</p>
      </div>
    </div>
  );
}

export default RouteFallback;
