import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  /** Optional label so nested boundaries identify which area failed. */
  area?: string;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Global React error boundary.
 *
 * Catches render/lifecycle exceptions so a single broken component cannot
 * blank the entire portal. Errors are surfaced, never silently swallowed.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Always log — in production this is where a Sentry/LogRocket hook belongs.
    console.error(`[ErrorBoundary${this.props.area ? `:${this.props.area}` : ''}]`, error, info.componentStack);
  }

  private reset = () => this.setState({ hasError: false, error: null });

  render() {
    if (!this.state.hasError) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    const isChunkError = /Loading chunk|dynamically imported module|Failed to fetch/i.test(
      this.state.error?.message || ''
    );

    return (
      <div className="flex min-h-[60vh] items-center justify-center p-4">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xl dark:border-red-900/50 dark:bg-slate-800"
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <AlertTriangle className="h-8 w-8 text-red-500" aria-hidden="true" />
          </div>

          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {isChunkError ? 'Update available' : 'Something went wrong'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {isChunkError
              ? 'This part of the portal was updated while your tab was open. Reload to get the latest version.'
              : 'An unexpected error occurred in this section. The rest of the portal is unaffected.'}
          </p>

          {import.meta.env.DEV && this.state.error && (
            <pre className="mt-4 max-h-40 overflow-auto rounded-lg bg-slate-100 p-3 text-left text-xs text-red-600 dark:bg-slate-900 dark:text-red-400">
              {this.state.error.message}
            </pre>
          )}

          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={isChunkError ? () => window.location.reload() : this.reset}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {isChunkError ? 'Reload' : 'Try again'}
            </button>
            <button
              onClick={() => { window.location.href = '/'; }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
