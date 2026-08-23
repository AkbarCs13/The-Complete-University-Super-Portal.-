import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useUniversityConfig } from '@/context/UniversityConfigContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { UserRole } from '@/types';
import {
  GraduationCap, Users, Award, Shield, ChevronRight,
  Moon, Sun, Github, Linkedin, Mail, Phone, MapPin, Star, CheckCircle,
  Lock, Eye, EyeOff, LogIn, X, Brain, CreditCard, Building2, FlaskConical,
  Library, FileText, HelpCircle, ClipboardCheck, IdCard,
} from 'lucide-react';

const CREDENTIALS: Record<UserRole, { email: string; password: string; role: UserRole; description: string }> = {
  admin: { email: 'admin@usindh.edu.pk', password: 'admin123', role: 'admin', description: 'Full system access' },
  teacher: { email: 'teacher@usindh.edu.pk', password: 'teacher123', role: 'teacher', description: 'Faculty portal' },
  student: { email: 'student@usindh.edu.pk', password: 'student123', role: 'student', description: 'Student dashboard' },
  hod: { email: 'hod.cs@usindh.edu.pk', password: 'hod123', role: 'hod', description: 'Department head' },
  accounts: { email: 'accounts@usindh.edu.pk', password: 'accounts123', role: 'accounts', description: 'Finance officer' },
  library_officer: { email: 'library@usindh.edu.pk', password: 'library123', role: 'library_officer', description: 'Library management' },
  exam_officer: { email: 'exams@usindh.edu.pk', password: 'exam123', role: 'exam_officer', description: 'Examinations' },
  admission_officer: { email: 'admissions@usindh.edu.pk', password: 'admission123', role: 'admission_officer', description: 'Admissions' },
  hostel_officer: { email: 'hostel@usindh.edu.pk', password: 'hostel123', role: 'hostel_officer', description: 'Hostel admin' },
  research_officer: { email: 'research@usindh.edu.pk', password: 'research123', role: 'research_officer', description: 'Research portal' },
};

const QUICK_ROLES: { role: UserRole; label: string; icon: React.ElementType; color: string }[] = [
  { role: 'student', label: 'Student', icon: GraduationCap, color: 'from-blue-500 to-indigo-600' },
  { role: 'teacher', label: 'Teacher', icon: Users, color: 'from-emerald-500 to-teal-600' },
  { role: 'admin', label: 'Admin', icon: Shield, color: 'from-purple-500 to-indigo-600' },
  { role: 'hod', label: 'HOD', icon: Award, color: 'from-amber-500 to-orange-600' },
  { role: 'accounts', label: 'Accounts', icon: CreditCard, color: 'from-green-500 to-emerald-600' },
  { role: 'exam_officer', label: 'Exams', icon: ClipboardCheck, color: 'from-red-500 to-rose-600' },
  { role: 'library_officer', label: 'Library', icon: Library, color: 'from-pink-500 to-rose-600' },
  { role: 'hostel_officer', label: 'Hostel', icon: Building2, color: 'from-cyan-500 to-blue-600' },
  { role: 'admission_officer', label: 'Admission', icon: IdCard, color: 'from-violet-500 to-purple-600' },
  { role: 'research_officer', label: 'Research', icon: FlaskConical, color: 'from-yellow-500 to-amber-600' },
];

export function LandingPage() {
  const { isDark, toggleTheme } = useTheme();
  const { config } = useUniversityConfig();

  // Public marketing page — explicitly indexable.
  useDocumentHead({
    title: `${config.name} — Student Portal, Admissions & Academic Services`,
    description: `Official digital portal for ${config.name}. Access admissions, programmes, academic calendar, library services, examinations and the student & faculty portal.`,
    noindex: false,
    canonical: 'https://university-super-portal.example.edu/',
  });
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { login, backendOnline } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    // Guard against double-submission: a second click while a request is
    // already in flight is ignored so ONE click = ONE auth request.
    if (isLoading) return;
    setError('');
    setIsLoading(true);
    try {
      // Trim email so a trailing space cannot cause a false "user not found".
      await login(email.trim(), password);
      // On success the app swaps to the dashboard, so no state reset is needed.
    } catch (err) {
      setError((err as Error).message || 'Invalid email or password. Please try again.');
      setIsLoading(false);
    }
  };

  const openLoginModal = (role: UserRole) => {
    setSelectedRole(role);
    setEmail(CREDENTIALS[role].email);
    setPassword('');
    setError('');
    setShowLoginModal(true);
  };

  const features = [
    { icon: GraduationCap, title: 'Student Portal', description: 'Complete dashboard with courses, grades, attendance, fees, and more', color: 'from-blue-500 to-indigo-500' },
    { icon: Users, title: 'Faculty Portal', description: 'Course management, grading, attendance, and student analytics', color: 'from-emerald-500 to-teal-500' },
    { icon: Shield, title: 'Admin Dashboard', description: 'Full university management with role-based access control', color: 'from-purple-500 to-pink-500' },
    { icon: ClipboardCheck, title: 'Examination System', description: 'Complete exam scheduling, date sheets, and results processing', color: 'from-red-500 to-rose-500' },
    { icon: CreditCard, title: 'Finance Portal', description: 'Fee management, online payments, challans, and receipts', color: 'from-green-500 to-emerald-500' },
    { icon: IdCard, title: 'Admission Portal', description: 'Online applications, merit lists, and enrollment workflow', color: 'from-amber-500 to-orange-500' },
    { icon: Library, title: 'Digital Library', description: 'Book catalogue, borrow/return, and e-resources', color: 'from-pink-500 to-rose-500' },
    { icon: Building2, title: 'Hostel Management', description: 'Room allocation, applications, and hostel services', color: 'from-cyan-500 to-blue-500' },
    { icon: FlaskConical, title: 'Research Portal', description: 'Research tracking, publications, and supervisor management', color: 'from-yellow-500 to-amber-500' },
    { icon: Brain, title: 'AI Assistant', description: 'Intelligent academic assistant for students and staff', color: 'from-indigo-500 to-purple-500' },
    { icon: HelpCircle, title: 'Support Center', description: 'Ticket system, FAQs, and direct communication', color: 'from-violet-500 to-indigo-500' },
    { icon: FileText, title: 'Document Center', description: 'Transcripts, certificates, IDs, and official documents', color: 'from-slate-500 to-slate-700' },
  ];

  const techStack = [
    { name: 'React 19', category: 'Frontend' },
    { name: 'TypeScript', category: 'Language' },
    { name: 'Tailwind CSS', category: 'Styling' },
    { name: 'Vite', category: 'Build Tool' },
    { name: 'Recharts', category: 'Analytics' },
    { name: 'PWA Ready', category: 'Mobile' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowLoginModal(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <X className="w-5 h-5 text-slate-500" />
            </button>
            
            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center mb-4">
                <GraduationCap className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome Back</h2>
              <p className="text-slate-500 dark:text-slate-400 mt-1">
                Sign in as <span className="font-semibold capitalize text-blue-600">{selectedRole.replace('_', ' ')}</span>
              </p>
            </div>

            {/* Connection status so the user always knows which mode they are in */}
            {backendOnline === false && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-900/20"
              >
                <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-amber-900 dark:text-amber-200">
                    API offline — demo mode
                  </p>
                  <p className="text-amber-800/80 dark:text-amber-300/80">
                    Sign in with the demo credentials below to explore the UI. Data is illustrative and
                    changes are not saved.
                  </p>
                </div>
              </div>
            )}
            {backendOnline === true && (
              <div
                role="status"
                className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm dark:border-emerald-800 dark:bg-emerald-900/20"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                <p className="text-emerald-800 dark:text-emerald-300">
                  Connected to the live API — your session and data are real.
                </p>
              </div>
            )}

            {error && (
              <div role="alert" className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-xl text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="Enter your email"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5 text-slate-400" /> : <Eye className="w-5 h-5 text-slate-400" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <LogIn className="w-5 h-5" />
                )}
                {isLoading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center mb-2">Demo Credentials</p>
              <div className="text-sm text-slate-700 dark:text-slate-300 space-y-1">
                <p><span className="font-medium">Email:</span> {CREDENTIALS[selectedRole].email}</p>
                <p><span className="font-medium">Password:</span> {CREDENTIALS[selectedRole].password}</p>
              </div>
            </div>

            {/* Role switcher */}
            <div className="mt-4">
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center mb-2">Try another role:</p>
              <div className="flex flex-wrap gap-1 justify-center">
                {QUICK_ROLES.map(({ role, label, icon: Icon, color }) => (
                  <button
                    key={role}
                    onClick={() => {
                      setSelectedRole(role);
                      setEmail(CREDENTIALS[role].email);
                      setPassword('');
                      setError('');
                    }}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs transition-all ${
                      selectedRole === role 
                        ? `bg-gradient-to-r ${color} text-white` 
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navbar */}
      <nav className="sticky top-0 z-40 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-slate-900 dark:text-white text-sm">{config.name}</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">Super Portal</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {isDark ? <Sun className="w-5 h-5 text-amber-500" /> : <Moon className="w-5 h-5 text-slate-600" />}
              </button>
              <Button onClick={() => openLoginModal('student')}>
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl" />
          <div className="absolute top-40 -left-40 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-60 h-60 bg-emerald-500/20 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-sm font-medium mb-6">
              <Star className="w-4 h-4" />
              Next-Generation University Digital Ecosystem
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 dark:text-white leading-tight">
              The Complete
              <span className="block bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                University Super Portal
              </span>
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto">
              An all-in-one digital platform combining LMS, Student Information System, 
              Finance, Admissions, Library, Hostel, Research, and an AI Assistant — 
              everything modern universities need in one beautiful interface.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              {QUICK_ROLES.slice(0, 5).map(({ role, label, icon: Icon }) => (
                <Button key={role} size="md" variant="secondary" onClick={() => openLoginModal(role)}>
                  <Icon className="w-4 h-4 mr-2" />
                  {label}
                </Button>
              ))}
              <Button size="md" variant="ghost" onClick={() => openLoginModal('hod')}>
                <Users className="w-4 h-4 mr-2" />
                + 5 More
              </Button>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {[
              { value: '10+', label: 'Portal Modules' },
              { value: '10', label: 'User Roles' },
              { value: '50+', label: 'Features' },
              { value: '100%', label: 'Responsive' },
            ].map((stat, i) => (
              <div key={i} className="bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-6 text-center">
                <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">{stat.value}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white/50 dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              Complete University Ecosystem
            </h2>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">
              Every module you need to run a modern university — all in one platform.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {features.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <div
                  key={i}
                  className="group p-6 bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{feature.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Roles Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              Role-Based Access
            </h2>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">
              10 specialized roles with granular permissions
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {QUICK_ROLES.map(({ role, label, icon: Icon, color }) => (
              <button
                key={role}
                onClick={() => openLoginModal(role)}
                className="group p-4 bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform mx-auto`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white text-center">{label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center mt-1">{CREDENTIALS[role].description}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack Section */}
      <section className="py-20 bg-white/50 dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              Modern Technology Stack
            </h2>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">
              Built with cutting-edge technologies for performance and scalability
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4">
            {techStack.map((tech, i) => (
              <div
                key={i}
                className="flex items-center gap-3 px-5 py-3 bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-xl border border-white/20 dark:border-slate-700/50"
              >
                <CheckCircle className="w-5 h-5 text-emerald-500" />
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{tech.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{tech.category}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white">
            Ready to Transform Your University?
          </h2>
          <p className="mt-4 text-lg text-blue-100">
            Experience the future of university management. Try our demo accounts.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {QUICK_ROLES.slice(0, 4).map(({ role, label, icon: Icon }) => (
              <Button
                key={role}
                size="lg"
                variant="secondary"
                onClick={() => openLoginModal(role)}
                className="bg-white/20 text-white border-white/30 hover:bg-white/30 backdrop-blur-sm"
              >
                <Icon className="w-5 h-5 mr-2" />
                {label} Login
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* Developer Section */}
      <section className="py-20 bg-white/50 dark:bg-slate-900/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              Developed By
            </h2>
          </div>

          <div className="bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-4xl font-bold shadow-xl">
                AA
              </div>
              <div className="flex-1 text-center md:text-left">
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Akbar Ali 💎</h3>
                <p className="text-lg text-blue-600 dark:text-blue-400 font-medium">Front-End & Full-Stack JavaScript Developer</p>
                <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-4 text-sm text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    Hyderabad, Sindh
                  </span>
                  <span className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-slate-400" />
                    03100477555
                  </span>
                  <span className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-400" />
                    akberr44@gmail.com
                  </span>
                </div>
                <div className="mt-6 flex flex-wrap justify-center md:justify-start gap-3">
                  <a
                    href="https://www.linkedin.com/in/akbar-ali-632705338/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
                  >
                    <Linkedin className="w-4 h-4" />
                    LinkedIn
                  </a>
                  <a
                    href="https://github.com/AkbarCs13"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 dark:bg-slate-700 text-white rounded-xl hover:bg-slate-900 dark:hover:bg-slate-600 transition-colors"
                  >
                    <Github className="w-4 h-4" />
                    GitHub
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-8 border-t border-slate-200 dark:border-slate-700">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">What This Project Demonstrates</h4>
              <div className="flex flex-wrap gap-2">
                {[
                  'Full-Stack Development',
                  'RBAC Architecture',
                  '10 User Roles',
                  '10+ Portal Modules',
                  'AI Integration',
                  'PWA Ready',
                  'Modern UI/UX',
                  'SEO Optimized',
                  'University Agnostic',
                  'Scalable Design'
                ].map((skill, i) => (
                  <span key={i} className="px-3 py-1 bg-slate-100 dark:bg-slate-700 rounded-full text-sm text-slate-700 dark:text-slate-300">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
                <GraduationCap className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm text-slate-600 dark:text-slate-400">
                University Super Portal © 2026
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-500 flex items-center gap-1">
              Developed with <span className="text-red-500">❤</span> by <span className="font-semibold text-slate-700 dark:text-slate-300">Akbar Ali 💎</span>
            </p>
            <p className="text-xs text-slate-400">
              This is a demonstration project. Not officially affiliated with any university.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
