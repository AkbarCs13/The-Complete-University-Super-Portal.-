import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { ErrorState } from '@/components/ui/AsyncStates';
import { Loader2, FlaskConical } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { lazy, Suspense } from 'react';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { CommandPalette, useCommandPalette } from '@/components/CommandPalette';
import { AIAssistant, AIAssistantButton } from '@/components/AIAssistant';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { RouteFallback } from '@/components/RouteFallback';
import { UserRole } from '@/types';

/**
 * ROUTE-LEVEL CODE SPLITTING
 * ──────────────────────────
 * Every portal module is a separate dynamic import, so signing in as a student
 * never downloads the admissions, hostel or research modules.
 *
 * NOTE: the current Vite config uses `vite-plugin-singlefile`, which inlines
 * all chunks into one HTML file for single-file distribution. These boundaries
 * are correct and take effect immediately once that plugin is removed for a
 * normal multi-asset deployment.
 */
const AdminDashboard   = lazy(() => import('@/components/dashboard/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const TeacherDashboard = lazy(() => import('@/components/dashboard/TeacherDashboard').then(m => ({ default: m.TeacherDashboard })));
const StudentDashboard = lazy(() => import('@/components/dashboard/StudentDashboard').then(m => ({ default: m.StudentDashboard })));

const StudentsPage      = lazy(() => import('@/components/pages/StudentsPage').then(m => ({ default: m.StudentsPage })));
const TeachersPage      = lazy(() => import('@/components/pages/TeachersPage').then(m => ({ default: m.TeachersPage })));
const CoursesPage       = lazy(() => import('@/components/pages/CoursesPage').then(m => ({ default: m.CoursesPage })));
const MessagesPage      = lazy(() => import('@/components/pages/MessagesPage').then(m => ({ default: m.MessagesPage })));
const AssignmentsPage   = lazy(() => import('@/components/pages/AssignmentsPage').then(m => ({ default: m.AssignmentsPage })));
const AttendancePage    = lazy(() => import('@/components/pages/AttendancePage').then(m => ({ default: m.AttendancePage })));
const GradesPage        = lazy(() => import('@/components/pages/GradesPage').then(m => ({ default: m.GradesPage })));
const AnnouncementsPage = lazy(() => import('@/components/pages/AnnouncementsPage').then(m => ({ default: m.AnnouncementsPage })));
const ProfilePage       = lazy(() => import('@/components/pages/ProfilePage').then(m => ({ default: m.ProfilePage })));

const ExamsPage   = lazy(() => import('@/components/pages/PortalPages').then(m => ({ default: m.ExamsPage })));
const FinancePage = lazy(() => import('@/components/pages/PortalPages').then(m => ({ default: m.FinancePage })));
const LibraryPage = lazy(() => import('@/components/pages/PortalPages').then(m => ({ default: m.LibraryPage })));

const HostelPage    = lazy(() => import('@/components/pages/MorePortalPages').then(m => ({ default: m.HostelPage })));
const AdmissionPage = lazy(() => import('@/components/pages/MorePortalPages').then(m => ({ default: m.AdmissionPage })));
const DocumentsPage = lazy(() => import('@/components/pages/MorePortalPages').then(m => ({ default: m.DocumentsPage })));
const TicketsPage   = lazy(() => import('@/components/pages/MorePortalPages').then(m => ({ default: m.TicketsPage })));
const ResearchPage  = lazy(() => import('@/components/pages/MorePortalPages').then(m => ({ default: m.ResearchPage })));
const CalendarPage  = lazy(() => import('@/components/pages/MorePortalPages').then(m => ({ default: m.CalendarPage })));

// Define access permissions for each page
const pagePermissions: Record<string, UserRole[]> = {
  dashboard: ['admin', 'hod', 'teacher', 'student', 'accounts', 'library_officer', 'exam_officer', 'admission_officer', 'hostel_officer', 'research_officer'],
  students: ['admin', 'hod', 'teacher', 'accounts', 'library_officer', 'exam_officer', 'admission_officer', 'hostel_officer', 'research_officer'],
  teachers: ['admin', 'hod', 'research_officer'],
  courses: ['admin', 'hod', 'teacher', 'student', 'admission_officer'],
  messages: ['admin', 'hod', 'teacher', 'student'],
  assignments: ['teacher', 'student'],
  attendance: ['admin', 'hod', 'teacher', 'student'],
  grades: ['admin', 'hod', 'teacher', 'student', 'exam_officer'],
  announcements: ['admin', 'hod', 'teacher', 'student'],
  profile: ['admin', 'hod', 'teacher', 'student', 'accounts', 'library_officer', 'exam_officer', 'admission_officer', 'hostel_officer', 'research_officer'],
  schedule: ['teacher', 'student'],
  materials: ['teacher', 'student'],
  departments: ['admin', 'hod'],
  analytics: ['admin', 'hod', 'teacher'],
  settings: ['admin', 'hod', 'teacher', 'student', 'accounts', 'library_officer', 'exam_officer', 'admission_officer', 'hostel_officer', 'research_officer'],
  exams: ['admin', 'hod', 'teacher', 'student', 'exam_officer'],
  finance: ['admin', 'student', 'accounts', 'hostel_officer'],
  library: ['admin', 'teacher', 'student', 'library_officer'],
  hostel: ['admin', 'student', 'hostel_officer'],
  admission: ['admin', 'admission_officer'],
  research: ['admin', 'teacher', 'student', 'research_officer'],
  tickets: ['admin', 'hod', 'teacher', 'student'],
  documents: ['admin', 'hod', 'teacher', 'student'],
  calendar: ['admin', 'hod', 'teacher', 'student'],
};

export function DashboardPage() {
  const { user, demoMode } = useAuth();
  const { loading: dataLoading, error: dataError, refresh } = useData();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const commandPalette = useCommandPalette();
  const [aiOpen, setAiOpen] = useState(false);

  // Every authenticated screen must be excluded from search indexes.
  useDocumentHead({
    title: `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} — Portal`,
    noindex: true,
  });

  const renderContent = () => {
    // Check permissions
    const allowedRoles = pagePermissions[activeTab] || ['admin', 'hod', 'teacher', 'student', 'accounts', 'library_officer', 'exam_officer', 'admission_officer', 'hostel_officer', 'research_officer'];
    const hasPermission = user && allowedRoles.includes(user.role);

    if (!hasPermission) {
      return (
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center max-w-md mx-auto p-8 bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50">
            <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Access Denied</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-4">
              You don't have permission to access this page. This area is restricted to:
            </p>
            <div className="flex flex-wrap justify-center gap-2 mb-4">
              {allowedRoles.slice(0, 5).map(role => (
                <span key={role} className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm font-medium capitalize">
                  {role.replace('_', ' ')}
                </span>
              ))}
            </div>
            <button
              onClick={() => setActiveTab('dashboard')}
              className="px-6 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        switch (user?.role) {
          case 'admin': case 'hod': case 'accounts': case 'library_officer': case 'exam_officer': case 'admission_officer': case 'hostel_officer': case 'research_officer':
            return <AdminDashboard />;
          case 'teacher':
            return <TeacherDashboard />;
          case 'student':
            return <StudentDashboard />;
          default:
            return null;
        }
      case 'students': return <StudentsPage />;
      case 'teachers': return <TeachersPage />;
      case 'courses': return <CoursesPage />;
      case 'messages': return <MessagesPage />;
      case 'assignments': return <AssignmentsPage />;
      case 'attendance': return <AttendancePage />;
      case 'grades': return <GradesPage />;
      case 'announcements': return <AnnouncementsPage />;
      case 'profile': return <ProfilePage />;
      case 'schedule': return <CalendarPage />;
      case 'materials': return <LibraryPage />;
      case 'departments': return <DepartmentsPage />;
      case 'analytics': return <AnalyticsPage />;
      case 'settings': return <SettingsPage />;
      case 'exams': return <ExamsPage />;
      case 'finance': return <FinancePage />;
      case 'library': return <LibraryPage />;
      case 'hostel': return <HostelPage />;
      case 'admission': return <AdmissionPage />;
      case 'research': return <ResearchPage />;
      case 'documents': return <DocumentsPage />;
      case 'tickets': return <TicketsPage />;
      case 'calendar': return <CalendarPage />;
      default:
        // Unreachable for every mapped sidebar tab; a safe 404-style state
        // is preferable to a misleading "Coming soon".
        return (
          <div className="flex min-h-[50vh] flex-col items-center justify-center text-center" role="status">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
              <span className="text-2xl" aria-hidden="true">404</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Section not found</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              This area does not exist. Return to your dashboard to continue.
            </p>
            <button
              onClick={() => setActiveTab('dashboard')}
              className="mt-5 rounded-xl bg-blue-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              Go to Dashboard
            </button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <ToastContainer />
      <CommandPalette 
        isOpen={commandPalette.isOpen} 
        onClose={() => commandPalette.setIsOpen(false)}
        navigate={setActiveTab}
      />
      <AIAssistant isOpen={aiOpen} onClose={() => setAiOpen(false)} />
      
      <div className="flex">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
        <div className="flex-1 min-h-screen flex flex-col">
          <Navbar 
            onMenuClick={() => setSidebarOpen(true)} 
            onNavigate={setActiveTab}
            onCommandPalette={() => commandPalette.setIsOpen(true)}
          />
          <main className="flex-1 p-4 sm:p-6 lg:p-8" id="main-content">
            {demoMode && (
              <div
                role="status"
                className="mb-6 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20"
              >
                <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-semibold text-amber-900 dark:text-amber-200">Demo mode — read only</p>
                  <p className="text-amber-800/80 dark:text-amber-300/80">
                    The API server is not reachable, so data is illustrative and changes will not be saved.
                    Start the backend on port 5000 to use live data.
                  </p>
                </div>
              </div>
            )}

            {dataError && !demoMode ? (
              <ErrorState message={dataError} onRetry={refresh} isOffline={/reach the server/i.test(dataError)} />
            ) : dataLoading && activeTab === 'dashboard' ? (
              <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-live="polite">
                <div className="text-center">
                  <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" aria-hidden="true" />
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Loading your portal…</p>
                </div>
              </div>
            ) : (
              // A failure inside one module must not take down the shell.
              <ErrorBoundary area={activeTab}>
                <Suspense fallback={<RouteFallback />}>{renderContent()}</Suspense>
              </ErrorBoundary>
            )}
          </main>
        </div>
      </div>
      
      <AIAssistantButton onClick={() => setAiOpen(true)} />
    </div>
  );
}

function DepartmentsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Departments</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {['Computer Science', 'Engineering', 'Business', 'Arts', 'Science', 'Mathematics'].map(dept => (
          <div key={dept} className="bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6 hover:shadow-lg transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold mb-4">
              {dept.charAt(0)}
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{dept}</h3>
          </div>
        ))}
      </div>
    </div>
  );
}

function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Analytics Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Users', value: '3,003', change: '+12%', color: 'blue' },
          { label: 'Active Courses', value: '89', change: '+5%', color: 'emerald' },
          { label: 'Assignments', value: '234', change: '+18%', color: 'purple' },
          { label: 'Pass Rate', value: '92%', change: '+3%', color: 'amber' },
        ].map(stat => (
          <div key={stat.label} className="bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6">
            <p className="text-sm text-slate-500 dark:text-slate-400">{stat.label}</p>
            <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">{stat.value}</p>
            <p className={`text-sm font-medium mt-1 text-${stat.color}-600`}>{stat.change} vs last month</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingsPage() {
  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Settings</h1>
      <div className="bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Notifications</h3>
        {['Email Notifications', 'Assignment Reminders', 'Grade Updates', 'Announcements'].map((setting, i) => (
          <div key={i} className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-700 last:border-0">
            <p className="font-medium text-slate-900 dark:text-white">{setting}</p>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" defaultChecked className="sr-only peer" />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
        ))}
      </div>
    </div>
  );
}
