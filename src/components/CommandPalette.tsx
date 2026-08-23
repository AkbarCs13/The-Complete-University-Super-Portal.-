import { useState, useEffect, useRef } from 'react';
import { 
  Search, BookOpen, Users, GraduationCap, FileText, Calendar, 
  Bell, HelpCircle, Building2, Library, Home, Settings, Award,
  CreditCard, User, ClipboardList, ChevronRight
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useUniversityConfig } from '@/context/UniversityConfigContext';
import { cn } from '@/utils/cn';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  navigate: (tab: string) => void;
}

interface CommandItem {
  id: string;
  title: string;
  description?: string;
  icon: React.ComponentType<{ className?: string }>;
  category: string;
  action: () => void;
  keywords?: string[];
  roles?: string[];
}

export function CommandPalette({ isOpen, onClose, navigate }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const { config } = useUniversityConfig();

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const commands: CommandItem[] = [
    // Navigation
    { id: 'nav-dashboard', title: 'Go to Dashboard', icon: Home, category: 'Navigation', action: () => { navigate('/dashboard'); onClose(); }, roles: ['admin', 'hod', 'teacher', 'student'] },
    { id: 'nav-courses', title: 'My Courses', icon: BookOpen, category: 'Navigation', action: () => { navigate('/courses'); onClose(); } },
    { id: 'nav-assignments', title: 'Assignments', icon: ClipboardList, category: 'Navigation', action: () => { navigate('/assignments'); onClose(); }, roles: ['teacher', 'student'] },
    { id: 'nav-grades', title: 'My Grades', icon: Award, category: 'Navigation', action: () => { navigate('/grades'); onClose(); }, roles: ['teacher', 'student'] },
    { id: 'nav-attendance', title: 'Attendance', icon: Calendar, category: 'Navigation', action: () => { navigate('/attendance'); onClose(); } },
    { id: 'nav-messages', title: 'Messages', icon: FileText, category: 'Navigation', action: () => { navigate('/messages'); onClose(); } },
    { id: 'nav-announcements', title: 'Announcements', icon: Bell, category: 'Navigation', action: () => { navigate('/announcements'); onClose(); } },
    { id: 'nav-profile', title: 'My Profile', icon: User, category: 'Navigation', action: () => { navigate('/profile'); onClose(); } },
    { id: 'nav-settings', title: 'Settings', icon: Settings, category: 'Navigation', action: () => { navigate('/settings'); onClose(); } },
    
    // Admin-specific
    { id: 'nav-students', title: 'Manage Students', icon: Users, category: 'Admin', action: () => { navigate('/students'); onClose(); }, roles: ['admin', 'hod', 'teacher'] },
    { id: 'nav-teachers', title: 'Manage Teachers', icon: Users, category: 'Admin', action: () => { navigate('/teachers'); onClose(); }, roles: ['admin', 'hod'] },
    { id: 'nav-departments', title: 'Departments', icon: Building2, category: 'Admin', action: () => { navigate('/departments'); onClose(); }, roles: ['admin'] },
    
    // Portal modules
    { id: 'nav-exams', title: 'Examinations', icon: FileText, category: 'Portals', action: () => { navigate('/exams'); onClose(); } },
    { id: 'nav-finance', title: 'Finance & Fees', icon: CreditCard, category: 'Portals', action: () => { navigate('/finance'); onClose(); } },
    { id: 'nav-library', title: 'Library', icon: Library, category: 'Portals', action: () => { navigate('/library'); onClose(); } },
    { id: 'nav-hostel', title: 'Hostel', icon: Building2, category: 'Portals', action: () => { navigate('/hostel'); onClose(); }, roles: ['student', 'admin', 'hostel_officer'] },
    { id: 'nav-admission', title: 'Admissions', icon: GraduationCap, category: 'Portals', action: () => { navigate('/admission'); onClose(); }, roles: ['admin', 'admission_officer'] },
    { id: 'nav-research', title: 'Research Portal', icon: BookOpen, category: 'Portals', action: () => { navigate('/research'); onClose(); }, roles: ['student', 'teacher', 'research_officer'] },
    { id: 'nav-documents', title: 'Documents', icon: FileText, category: 'Portals', action: () => { navigate('/documents'); onClose(); } },
    { id: 'nav-tickets', title: 'Support Tickets', icon: HelpCircle, category: 'Portals', action: () => { navigate('/tickets'); onClose(); } },
    
    // Quick actions
    { id: 'action-submit-assignment', title: 'Submit Assignment', icon: FileText, category: 'Quick Actions', action: () => { navigate('/assignments'); onClose(); }, roles: ['student'] },
    { id: 'action-pay-fee', title: 'Pay Fee Online', icon: CreditCard, category: 'Quick Actions', action: () => { navigate('/finance'); onClose(); }, roles: ['student'] },
    { id: 'action-borrow-book', title: 'Borrow a Book', icon: Library, category: 'Quick Actions', action: () => { navigate('/library'); onClose(); }, roles: ['student', 'teacher'] },
    { id: 'action-apply-hostel', title: 'Apply for Hostel', icon: Building2, category: 'Quick Actions', action: () => { navigate('/hostel'); onClose(); }, roles: ['student'] },
  ];

  const filteredCommands = commands.filter(cmd => {
    // Filter by user role
    if (cmd.roles && user && !cmd.roles.includes(user.role)) return false;
    
    // Filter by search query
    if (!query) return true;
    const searchLower = query.toLowerCase();
    return (
      cmd.title.toLowerCase().includes(searchLower) ||
      cmd.category.toLowerCase().includes(searchLower) ||
      cmd.description?.toLowerCase().includes(searchLower) ||
      cmd.keywords?.some(kw => kw.toLowerCase().includes(searchLower))
    );
  });

  // Group commands by category
  const groupedCommands = filteredCommands.reduce((acc, cmd) => {
    if (!acc[cmd.category]) acc[cmd.category] = [];
    acc[cmd.category].push(cmd);
    return acc;
  }, {} as Record<string, CommandItem[]>);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, filteredCommands.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && filteredCommands[selectedIndex]) {
      e.preventDefault();
      filteredCommands[selectedIndex].action();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4">
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Search ${config.shortName}...`}
            className="flex-1 bg-transparent outline-none text-slate-900 dark:text-white placeholder:text-slate-400 text-base"
          />
          <kbd className="px-2 py-1 text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {filteredCommands.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No results found</p>
            </div>
          ) : (
            Object.entries(groupedCommands).map(([category, items]) => (
              <div key={category} className="mb-4">
                <div className="px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {category}
                </div>
                {items.map((cmd) => {
                  const Icon = cmd.icon;
                  const globalIndex = filteredCommands.indexOf(cmd);
                  const isSelected = globalIndex === selectedIndex;
                  return (
                    <button
                      key={cmd.id}
                      onClick={cmd.action}
                      onMouseEnter={() => setSelectedIndex(globalIndex)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors",
                        isSelected 
                          ? "bg-blue-50 dark:bg-blue-900/30" 
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      )}
                    >
                      <div className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center",
                        isSelected 
                          ? "bg-blue-500 text-white" 
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                      )}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-slate-900 dark:text-white">{cmd.title}</div>
                        {cmd.description && (
                          <div className="text-xs text-slate-500 dark:text-slate-400">{cmd.description}</div>
                        )}
                      </div>
                      {isSelected && <ChevronRight className="w-4 h-4 text-blue-500" />}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 font-mono bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">↑</kbd>
              <kbd className="px-1.5 py-0.5 font-mono bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">↓</kbd>
              <span className="ml-1">Navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 font-mono bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">↵</kbd>
              <span className="ml-1">Select</span>
            </span>
          </div>
          <div className="text-slate-400">
            {filteredCommands.length} results
          </div>
        </div>
      </div>
    </div>
  );
}

// Hook to handle Cmd+K
export function useCommandPalette() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return { isOpen, setIsOpen };
}
