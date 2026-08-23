import { useState, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';
import { User, Mail, Phone, MapPin, Calendar, BookOpen, Award, Edit2, Save, Camera, X } from 'lucide-react';

export function ProfilePage() {
  const { user, updateAvatar } = useAuth();
  const { courses, assignments, attendance, results, showToast } = useData();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'My Profile — Portal', noindex: true });
  const [isEditing, setIsEditing] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '03100477555',
    address: user?.address || 'Hyderabad, Sindh, Pakistan',
    bio: 'A passionate learner committed to academic excellence.',
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        updateAvatar(base64String);
        setShowPhotoModal(false);
        showToast('Profile photo updated successfully!', 'success');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    updateAvatar('');
    localStorage.removeItem(`avatar_${user?.role}`);
    setShowPhotoModal(false);
    showToast('Profile photo removed', 'success');
  };

  const handleSave = () => {
    setIsEditing(false);
    showToast('Profile updated successfully!', 'success');
  };

  // Stats — computed from the logged-in user's own records only.
  const isStudentUser = user?.role === 'student';
  const myId = String(user?.id ?? '');
  const myCourseIds = new Set<string>();
  results.forEach((r) => { if (String(r.studentId) === myId && r.courseId) myCourseIds.add(String(r.courseId)); });
  attendance.forEach((a) => { if (String(a.studentId) === myId && a.courseId) myCourseIds.add(String(a.courseId)); });
  assignments.forEach((as) =>
    (as.submissions ?? []).forEach((s) => {
      if (String(s.studentId) === myId && as.courseId) myCourseIds.add(String(as.courseId));
    })
  );
  const enrolledCourses = isStudentUser ? myCourseIds.size : courses.filter(c => String(c.instructorId) === myId).length;
  const totalAssignments = isStudentUser
    ? assignments.flatMap(a => a.submissions ?? []).filter(s => String(s.studentId) === myId).length
    : assignments.length;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            My Profile
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Manage your personal information
          </p>
        </div>
        <Button 
          variant={isEditing ? 'primary' : 'secondary'} 
          onClick={isEditing ? handleSave : () => setIsEditing(true)}
        >
          {isEditing ? (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save
            </>
          ) : (
            <>
              <Edit2 className="w-4 h-4 mr-2" />
              Edit
            </>
          )}
        </Button>
      </div>

      {/* Profile Header */}
      <Card glass>
        <CardContent className="py-8">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative group">
              {user?.avatarUrl ? (
                <img 
                  src={user.avatarUrl} 
                  alt={user.name}
                  className="w-28 h-28 rounded-2xl object-cover shadow-xl"
                />
              ) : (
                <div className={cn(
                  "w-28 h-28 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shadow-xl",
                  user?.role === 'admin' ? 'bg-gradient-to-br from-purple-500 to-indigo-600' :
                  user?.role === 'teacher' ? 'bg-gradient-to-br from-emerald-500 to-teal-600' :
                  'bg-gradient-to-br from-blue-500 to-cyan-600'
                )}>
                  {user?.avatar}
                </div>
              )}
              <button 
                onClick={() => setShowPhotoModal(true)}
                className="absolute -bottom-2 -right-2 p-2.5 bg-blue-500 text-white rounded-xl shadow-lg hover:bg-blue-600 transition-colors"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>
            <div className="text-center sm:text-left">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{user?.name}</h2>
              <p className="text-slate-500 dark:text-slate-400">{user?.email}</p>
              <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
                <Badge variant={user?.role === 'admin' ? 'info' : user?.role === 'teacher' ? 'success' : 'default'} className="capitalize">
                  {user?.role}
                </Badge>
                <Badge variant="default">{user?.department}</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Change Photo Modal */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Change Profile Photo</h3>
              <button 
                onClick={() => setShowPhotoModal(false)}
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
                    onClick={() => fileInputRef.current?.click()}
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

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card glass>
          <CardContent className="py-4 text-center">
            <BookOpen className="w-8 h-8 text-blue-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{enrolledCourses}</p>
            <p className="text-sm text-slate-500">Courses</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <Award className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalAssignments}</p>
            <p className="text-sm text-slate-500">Assignments</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <Calendar className="w-8 h-8 text-purple-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-slate-900 dark:text-white">92%</p>
            <p className="text-sm text-slate-500">Attendance</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <Award className="w-8 h-8 text-amber-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-slate-900 dark:text-white">3.65</p>
            <p className="text-sm text-slate-500">GPA</p>
          </CardContent>
        </Card>
      </div>

      {/* Personal Information */}
      <Card glass>
        <CardHeader>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Personal Information</h3>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              {isEditing ? (
                <Input
                  label="Full Name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  icon={<User className="w-4 h-4" />}
                />
              ) : (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <User className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Full Name</p>
                    <p className="font-medium text-slate-900 dark:text-white">{formData.name}</p>
                  </div>
                </div>
              )}
            </div>
            <div>
              {isEditing ? (
                <Input
                  label="Email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  icon={<Mail className="w-4 h-4" />}
                />
              ) : (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <Mail className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Email</p>
                    <p className="font-medium text-slate-900 dark:text-white">{formData.email}</p>
                  </div>
                </div>
              )}
            </div>
            <div>
              {isEditing ? (
                <Input
                  label="Phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  icon={<Phone className="w-4 h-4" />}
                />
              ) : (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <Phone className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Phone</p>
                    <p className="font-medium text-slate-900 dark:text-white">{formData.phone}</p>
                  </div>
                </div>
              )}
            </div>
            <div>
              {isEditing ? (
                <Input
                  label="Address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  icon={<MapPin className="w-4 h-4" />}
                />
              ) : (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <MapPin className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Address</p>
                    <p className="font-medium text-slate-900 dark:text-white">{formData.address}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bio */}
      <Card glass>
        <CardHeader>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">About Me</h3>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <textarea
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              rows={4}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
            />
          ) : (
            <p className="text-slate-600 dark:text-slate-300">{formData.bio}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
