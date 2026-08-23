import { useAuth } from '@/context/AuthContext';
import { useUniversityConfig } from '@/context/UniversityConfigContext';
import { cn } from '@/utils/cn';
import {
  LayoutDashboard, Users, BookOpen, Calendar, MessageSquare,
  FileText, Settings, BarChart3, GraduationCap, UserCog,
  ClipboardList, Bell, FolderOpen, Award, X, CreditCard,
  Library, Building2, FlaskConical, ClipboardCheck, UserCircle,
  HelpCircle, FileStack
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const adminMenu = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'teachers', label: 'Teachers', icon: UserCog },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'departments', label: 'Departments', icon: FolderOpen },
  { id: 'exams', label: 'Examinations', icon: ClipboardCheck },
  { id: 'finance', label: 'Finance & Fees', icon: CreditCard },
  { id: 'admission', label: 'Admissions', icon: GraduationCap },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'hostel', label: 'Hostel', icon: Building2 },
  { id: 'research', label: 'Research', icon: FlaskConical },
  { id: 'announcements', label: 'Announcements', icon: Bell },
  { id: 'tickets', label: 'Support Tickets', icon: HelpCircle },
  { id: 'documents', label: 'Documents', icon: FileStack },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const hodMenu = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Department Students', icon: Users },
  { id: 'teachers', label: 'Faculty', icon: UserCog },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'attendance', label: 'Attendance', icon: Calendar },
  { id: 'exams', label: 'Examinations', icon: ClipboardCheck },
  { id: 'grades', label: 'Results', icon: Award },
  { id: 'announcements', label: 'Announcements', icon: Bell },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const teacherMenu = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'courses', label: 'My Courses', icon: BookOpen },
  { id: 'assignments', label: 'Assignments', icon: ClipboardList },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'grades', label: 'Grades', icon: Award },
  { id: 'attendance', label: 'Attendance', icon: Calendar },
  { id: 'exams', label: 'Examinations', icon: ClipboardCheck },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'materials', label: 'Materials', icon: FileText },
  { id: 'research', label: 'Research', icon: FlaskConical },
  { id: 'announcements', label: 'Announcements', icon: Bell },
  { id: 'profile', label: 'My Profile', icon: UserCircle },
];

const studentMenu = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'courses', label: 'My Courses', icon: BookOpen },
  { id: 'assignments', label: 'Assignments', icon: ClipboardList },
  { id: 'grades', label: 'Grades', icon: Award },
  { id: 'attendance', label: 'Attendance', icon: Calendar },
  { id: 'exams', label: 'Examinations', icon: ClipboardCheck },
  { id: 'schedule', label: 'Schedule', icon: Calendar },
  { id: 'finance', label: 'Finance & Fees', icon: CreditCard },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'hostel', label: 'Hostel', icon: Building2 },
  { id: 'documents', label: 'Documents', icon: FileStack },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'announcements', label: 'Announcements', icon: Bell },
  { id: 'tickets', label: 'Support', icon: HelpCircle },
  { id: 'profile', label: 'My Profile', icon: GraduationCap },
];

const accountsMenu = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'finance', label: 'Fee Management', icon: CreditCard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'scholarships', label: 'Scholarships', icon: Award },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const libraryMenu = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'library', label: 'Book Management', icon: Library },
  { id: 'students', label: 'Members', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const examMenu = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'exams', label: 'Exam Management', icon: ClipboardCheck },
  { id: 'grades', label: 'Results', icon: Award },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'documents', label: 'Roll No. Slips', icon: FileStack },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const admissionMenu = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'admission', label: 'Applications', icon: GraduationCap },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'courses', label: 'Programs', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const hostelMenu = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'hostel', label: 'Hostel Management', icon: Building2 },
  { id: 'students', label: 'Residents', icon: Users },
  { id: 'finance', label: 'Fee Collection', icon: CreditCard },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const researchMenu = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'research', label: 'Research Projects', icon: FlaskConical },
  { id: 'students', label: 'Research Students', icon: Users },
  { id: 'teachers', label: 'Supervisors', icon: UserCog },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ isOpen, onClose, activeTab, setActiveTab }: SidebarProps) {
  const { user } = useAuth();
  const { config } = useUniversityConfig();

  const menu = user?.role === 'admin' ? adminMenu :
               user?.role === 'hod' ? hodMenu :
               user?.role === 'teacher' ? teacherMenu : 
               user?.role === 'student' ? studentMenu :
               user?.role === 'accounts' ? accountsMenu :
               user?.role === 'library_officer' ? libraryMenu :
               user?.role === 'exam_officer' ? examMenu :
               user?.role === 'admission_officer' ? admissionMenu :
               user?.role === 'hostel_officer' ? hostelMenu :
               user?.role === 'research_officer' ? researchMenu :
               studentMenu;

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);
    onClose();
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 z-50 lg:z-30 h-screen w-72 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl',
          'border-r border-slate-200/50 dark:border-slate-700/50 transition-transform duration-300',
          'flex flex-col',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-slate-200/50 dark:border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 dark:text-white text-sm">{config.name}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">{config.tagline.substring(0, 20)}...</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-6 px-4">
          <div className="space-y-1.5">
            {menu.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  )}
                >
                  <Icon className={cn('w-5 h-5', isActive ? 'text-white' : 'text-slate-400')} />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* User Info */}
        <div className="p-4 border-t border-slate-200/50 dark:border-slate-700/50">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/80">
            {user?.avatarUrl ? (
              <img 
                src={user.avatarUrl} 
                alt={user.name}
                className="w-10 h-10 rounded-xl object-cover"
              />
            ) : (
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center text-white font-semibold text-sm",
                user?.role === 'admin' ? 'bg-gradient-to-br from-purple-500 to-indigo-600' :
                user?.role === 'teacher' ? 'bg-gradient-to-br from-emerald-500 to-teal-600' :
                'bg-gradient-to-br from-blue-500 to-cyan-600'
              )}>
                {user?.avatar}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{user?.role}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
