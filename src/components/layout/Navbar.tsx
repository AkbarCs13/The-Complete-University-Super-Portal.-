import { useState, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useUniversityConfig } from '@/context/UniversityConfigContext';
import { useData } from '@/context/DataContext';
import { Bell, Moon, Sun, Search, Menu, LogOut, User, Settings, ChevronDown, Camera, X } from 'lucide-react';
import { cn } from '@/utils/cn';

interface NavbarProps {
  onMenuClick: () => void;
  onNavigate?: (page: string) => void;
  onCommandPalette?: () => void;
}

export function Navbar({ onMenuClick, onNavigate, onCommandPalette }: NavbarProps) {
  const { user, logout, updateAvatar } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { config } = useUniversityConfig();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { notifications, markNotificationRead, markAllNotificationsRead } = useData();
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        updateAvatar(base64String);
        setShowProfileModal(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleChangePhoto = () => {
    fileInputRef.current?.click();
  };

  const handleRemovePhoto = () => {
    updateAvatar('');
    localStorage.removeItem(`avatar_${user?.role}`);
    setShowProfileModal(false);
  };

  return (
    <>
      <nav className="sticky top-0 z-40 w-full bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-700/50">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onMenuClick}
                className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Menu className="w-5 h-5 text-slate-600 dark:text-slate-300" />
              </button>
              
            <button
              onClick={onCommandPalette}
              className="hidden sm:flex items-center gap-2 w-64 lg:w-80 pl-3 pr-4 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 
                       border border-transparent hover:border-slate-200 dark:hover:border-slate-700
                       text-slate-400 dark:text-slate-500 text-sm transition-all text-left"
            >
              <Search className="w-4 h-4" />
              <span className="flex-1">Search {config.shortName}...</span>
              <kbd className="px-1.5 py-0.5 text-xs font-mono bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700">⌘K</kbd>
            </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {isDark ? (
                  <Sun className="w-5 h-5 text-amber-500" />
                ) : (
                  <Moon className="w-5 h-5 text-slate-600" />
                )}
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative rounded-xl p-2.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                  aria-expanded={showNotifications}
                  aria-haspopup="menu"
                >
                  <Bell className="h-5 w-5 text-slate-600 dark:text-slate-300" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-800"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
                      <h2 className="font-semibold text-slate-900 dark:text-white">Notifications</h2>
                      {unreadCount > 0 && (
                        <button
                          onClick={() => void markAllNotificationsRead()}
                          className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                          You have no notifications.
                        </p>
                      ) : (
                        notifications.slice(0, 10).map((notif) => (
                          <button
                            key={notif.id}
                            onClick={() => void markNotificationRead(notif.id)}
                            className={`w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-700/50 ${
                              !notif.read ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-medium text-slate-900 dark:text-white">{notif.title}</p>
                              {!notif.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-500" aria-label="Unread" />}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{notif.message}</p>
                            <p className="mt-1 text-xs text-blue-500">
                              {notif.timestamp ? new Date(notif.timestamp).toLocaleString() : ''}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="relative ml-2">
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="flex items-center gap-2 p-1.5 pr-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {user?.avatarUrl ? (
                    <img 
                      src={user.avatarUrl} 
                      alt={user.name}
                      className="w-9 h-9 rounded-xl object-cover"
                    />
                  ) : (
                    <div className={cn(
                      "w-9 h-9 rounded-xl flex items-center justify-center text-white font-semibold text-sm",
                      user?.role === 'admin' ? 'bg-gradient-to-br from-purple-500 to-indigo-600' :
                      user?.role === 'teacher' ? 'bg-gradient-to-br from-emerald-500 to-teal-600' :
                      'bg-gradient-to-br from-blue-500 to-cyan-600'
                    )}>
                      {user?.avatar}
                    </div>
                  )}
                  <div className="hidden md:block text-left">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{user?.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{user?.role}</p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400 hidden md:block" />
                </button>

                {showDropdown && (
                  <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50">
                    <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center gap-3">
                      <div className="relative group">
                        {user?.avatarUrl ? (
                          <img 
                            src={user.avatarUrl} 
                            alt={user.name}
                            className="w-14 h-14 rounded-xl object-cover"
                          />
                        ) : (
                          <div className={cn(
                            "w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-lg",
                            user?.role === 'admin' ? 'bg-gradient-to-br from-purple-500 to-indigo-600' :
                            user?.role === 'teacher' ? 'bg-gradient-to-br from-emerald-500 to-teal-600' :
                            'bg-gradient-to-br from-blue-500 to-cyan-600'
                          )}>
                            {user?.avatar}
                          </div>
                        )}
                        <button 
                          onClick={() => setShowProfileModal(true)}
                          className="absolute -bottom-1 -right-1 w-6 h-6 bg-blue-500 hover:bg-blue-600 rounded-full flex items-center justify-center shadow-lg transition-colors"
                        >
                          <Camera className="w-3 h-3 text-white" />
                        </button>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{user?.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
                        <p className="text-xs text-blue-500 capitalize mt-0.5">{user?.role}</p>
                      </div>
                    </div>
                    <div className="py-2">
                      <button 
                        onClick={() => {
                          setShowDropdown(false);
                          onNavigate?.('profile');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50"
                      >
                        <User className="w-4 h-4" />
                        My Profile
                      </button>
                      <button 
                        onClick={() => {
                          setShowDropdown(false);
                          onNavigate?.('settings');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50"
                      >
                        <Settings className="w-4 h-4" />
                        Settings
                      </button>
                      <hr className="my-2 border-slate-200 dark:border-slate-700" />
                      <button
                        onClick={logout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Profile Photo Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Change Profile Photo</h3>
              <button 
                onClick={() => setShowProfileModal(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-6">
              <div className="flex flex-col items-center">
                <div className="relative mb-6">
                  {user?.avatarUrl ? (
                    <img 
                      src={user.avatarUrl} 
                      alt={user.name}
                      className="w-32 h-32 rounded-2xl object-cover shadow-lg"
                    />
                  ) : (
                    <div className={cn(
                      "w-32 h-32 rounded-2xl flex items-center justify-center text-white font-bold text-4xl shadow-lg",
                      user?.role === 'admin' ? 'bg-gradient-to-br from-purple-500 to-indigo-600' :
                      user?.role === 'teacher' ? 'bg-gradient-to-br from-emerald-500 to-teal-600' :
                      'bg-gradient-to-br from-blue-500 to-cyan-600'
                    )}>
                      {user?.avatar}
                    </div>
                  )}
                </div>
                <p className="text-lg font-semibold text-slate-900 dark:text-white mb-1">{user?.name}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{user?.email}</p>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                
                <div className="flex flex-col sm:flex-row gap-3 w-full">
                  <button
                    onClick={handleChangePhoto}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-medium rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all shadow-lg"
                  >
                    <Camera className="w-4 h-4" />
                    Choose from Gallery
                  </button>
                  {user?.avatarUrl && (
                    <button
                      onClick={handleRemovePhoto}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 font-medium rounded-xl hover:bg-red-200 dark:hover:bg-red-900/50 transition-all"
                    >
                      <X className="w-4 h-4" />
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
