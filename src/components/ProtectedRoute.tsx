import { ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { UserRole } from '@/types';
import { ShieldAlert, Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  fallback?: ReactNode;
}

/**
 * Gate for the authenticated portal.
 * Also forces `noindex` so no private screen can be indexed by search engines.
 */
export function ProtectedRoute({ children, allowedRoles, fallback }: ProtectedRouteProps) {
  const { user, isAuthenticated, isBootstrapping } = useAuth();

  // Applies to every render path below, including the loading and denied states.
  useDocumentHead({
    title: isAuthenticated ? 'Portal — University Super Portal' : 'University Super Portal',
    noindex: isAuthenticated,
  });

  if (isBootstrapping) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950"
        role="status"
        aria-live="polite"
      >
        <div className="text-center">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-blue-600" aria-hidden="true" />
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Restoring your session…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return <>{fallback ?? null}</>;

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 dark:bg-slate-950">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl dark:border-slate-700 dark:bg-slate-800"
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <ShieldAlert className="h-8 w-8 text-red-500" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Access denied</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            This area is restricted to {allowedRoles.join(', ').replace(/_/g, ' ')}.
          </p>
          <p className="mt-4 text-xs text-slate-400">
            Signed in as <span className="font-semibold capitalize">{user.role.replace('_', ' ')}</span>
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
