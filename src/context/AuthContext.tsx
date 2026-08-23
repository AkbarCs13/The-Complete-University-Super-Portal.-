import { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import { User, UserRole } from '../types';
import api, { ApiError } from '../services/api';

/**
 * Authentication strategy
 * ───────────────────────
 * Production authentication is handled EXCLUSIVELY by the Express + MongoDB +
 * JWT backend. There is no silent fallback: if the API is unreachable the user
 * sees a server-unavailable error and cannot sign in.
 *
 * The read-only demo session is a development affordance and is OFF unless a
 * developer explicitly opts in with `VITE_ENABLE_DEMO_FALLBACK=true` in a
 * non-production build. It can never activate in a production bundle.
 */
const DEMO_FALLBACK_ENABLED =
  import.meta.env.VITE_ENABLE_DEMO_FALLBACK === 'true' && import.meta.env.DEV;

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  isSubmitting: boolean;
  authError: string | null;
  backendOnline: boolean | null;
  demoMode: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  updateAvatar: (avatarUrl: string) => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Development-only identities. Never used when demo fallback is disabled. */
const DEMO_ACCOUNTS: Record<string, { password: string; user: User }> = {
  'admin@usindh.edu.pk': {
    password: 'admin123',
    user: { id: 'demo-admin', name: 'Akbar Ali', email: 'admin@usindh.edu.pk', role: 'admin', avatar: 'AA', department: 'Administration', designation: 'System Administrator' },
  },
  'hod.cs@usindh.edu.pk': {
    password: 'hod123',
    user: { id: 'demo-hod', name: 'Dr. Imran Siddiqui', email: 'hod.cs@usindh.edu.pk', role: 'hod', avatar: 'IS', department: 'Computer Science', designation: 'Head of Department' },
  },
  'teacher@usindh.edu.pk': {
    password: 'teacher123',
    user: { id: 'demo-teacher', name: 'Prof. Fatima Shah', email: 'teacher@usindh.edu.pk', role: 'teacher', avatar: 'FS', department: 'Computer Science', designation: 'Associate Professor' },
  },
  'student@usindh.edu.pk': {
    password: 'student123',
    user: { id: 'demo-student', name: 'Ahmed Khan', email: 'student@usindh.edu.pk', role: 'student', avatar: 'AK', department: 'Computer Science' },
  },
  'accounts@usindh.edu.pk': {
    password: 'accounts123',
    user: { id: 'demo-accounts', name: 'Muhammad Rashid', email: 'accounts@usindh.edu.pk', role: 'accounts', avatar: 'MR', department: 'Finance', designation: 'Accounts Officer' },
  },
  'library@usindh.edu.pk': {
    password: 'library123',
    user: { id: 'demo-library', name: 'Saima Baloch', email: 'library@usindh.edu.pk', role: 'library_officer', avatar: 'SB', department: 'Library', designation: 'Chief Librarian' },
  },
  'exams@usindh.edu.pk': {
    password: 'exam123',
    user: { id: 'demo-exam', name: 'Dr. Naveed Ahmed', email: 'exams@usindh.edu.pk', role: 'exam_officer', avatar: 'NA', department: 'Examination', designation: 'Controller of Examinations' },
  },
  'admissions@usindh.edu.pk': {
    password: 'admission123',
    user: { id: 'demo-admission', name: 'Dr. Zahid Hussain', email: 'admissions@usindh.edu.pk', role: 'admission_officer', avatar: 'ZH', department: 'Admissions', designation: 'Director Admissions' },
  },
  'hostel@usindh.edu.pk': {
    password: 'hostel123',
    user: { id: 'demo-hostel', name: 'Mr. Kamran Ali', email: 'hostel@usindh.edu.pk', role: 'hostel_officer', avatar: 'KA', department: 'Hostel Administration', designation: 'Hostel Warden' },
  },
  'research@usindh.edu.pk': {
    password: 'research123',
    user: { id: 'demo-research', name: 'Dr. Ayesha Memon', email: 'research@usindh.edu.pk', role: 'research_officer', avatar: 'AM', department: 'Research & Development', designation: 'Director Research' },
  },
};

const normaliseUser = (raw: Record<string, unknown>): User => ({
  id: String(raw._id ?? raw.id ?? ''),
  name: String(raw.name ?? ''),
  email: String(raw.email ?? ''),
  role: raw.role as UserRole,
  avatar: String(raw.avatar ?? String(raw.name ?? '').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()),
  avatarUrl: raw.avatarUrl ? String(raw.avatarUrl) : '',
  department: raw.department ? String(raw.department) : undefined,
  designation: raw.designation ? String(raw.designation) : undefined,
  phone: raw.phone ? String(raw.phone) : undefined,
  address: raw.address ? String(raw.address) : undefined,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [demoMode, setDemoMode] = useState(false);

  // Force sign-out when the API reports the session is no longer valid.
  useEffect(() => {
    api.setSessionExpiredHandler(() => {
      setUser(null);
      setAuthError('Your session has expired. Please sign in again.');
    });
  }, []);

  // Restore an existing JWT session on load.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const online = await api.ping();
      if (cancelled) return;
      setBackendOnline(online);

      if (online && api.hasToken()) {
        try {
          const me = await api.getMe();
          if (!cancelled) setUser(normaliseUser(me));
        } catch {
          api.clearSession();
        }
      } else if (!online && DEMO_FALLBACK_ENABLED) {
        const cached = sessionStorage.getItem('demoUser');
        if (cached && !cancelled) {
          setUser(JSON.parse(cached));
          setDemoMode(true);
        }
      }

      if (!cancelled) setIsBootstrapping(false);
    })();

    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      const { user: raw } = await api.login(email, password);
      setUser(normaliseUser(raw));
      setDemoMode(false);
      setBackendOnline(true);
    } catch (err) {
      const apiErr = err as ApiError;

      // Only fall back when the backend is genuinely unreachable AND demo mode was opted into.
      if (DEMO_FALLBACK_ENABLED && apiErr.isNetworkError) {
        const account = DEMO_ACCOUNTS[email.toLowerCase()];
        if (account && account.password === password) {
          setUser(account.user);
          sessionStorage.setItem('demoUser', JSON.stringify(account.user));
          setDemoMode(true);
          setBackendOnline(false);
          setIsSubmitting(false);
          return;
        }
      }

      const friendly = apiErr.isNetworkError
        ? 'The authentication server is unavailable. Please try again shortly or contact IT support if the problem persists.'
        : apiErr.status === 423
        ? apiErr.message
        : apiErr.message || 'Invalid email or password.';

      setAuthError(friendly);
      setIsSubmitting(false);
      throw new Error(friendly);
    }
    setIsSubmitting(false);
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    sessionStorage.removeItem('demoUser');
    setUser(null);
    setDemoMode(false);
  }, []);

  const updateProfile = useCallback(async (data: Partial<User>) => {
    if (!user) return;
    if (demoMode) {
      const next = { ...user, ...data };
      setUser(next);
      sessionStorage.setItem('demoUser', JSON.stringify(next));
      return;
    }
    const updated = await api.updateProfile(data);
    setUser(normaliseUser(updated));
  }, [user, demoMode]);

  const updateAvatar = useCallback(async (avatarUrl: string) => {
    if (!user) return;
    if (demoMode) {
      const next = { ...user, avatarUrl };
      setUser(next);
      sessionStorage.setItem('demoUser', JSON.stringify(next));
      return;
    }
    const updated = await api.updateProfile({ avatarUrl });
    setUser(normaliseUser(updated));
  }, [user, demoMode]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isBootstrapping,
        isSubmitting,
        authError,
        backendOnline,
        demoMode,
        login,
        logout,
        updateProfile,
        updateAvatar,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export { DEMO_FALLBACK_ENABLED };
