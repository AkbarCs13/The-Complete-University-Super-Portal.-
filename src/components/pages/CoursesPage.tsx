import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Search, Plus, Edit2, Trash2, BookOpen, Users, Clock, Star, Play, CheckCircle } from 'lucide-react';

export function CoursesPage() {
  const { user } = useAuth();
  const { courses, teachers, addCourse, updateCourse, deleteCourse, enrollInCourse, showToast } = useData();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Courses — Portal', noindex: true });
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<typeof courses[0] | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    department: 'Computer Science',
    instructorId: '',
    description: '',
    schedule: '',
    credits: 3,
    maxStudents: 50,
  });

  const departments = ['Computer Science', 'Engineering', 'Business', 'Arts', 'Science'];

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         course.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         course.instructorName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDepartment = departmentFilter === 'all' || course.department === departmentFilter;
    return matchesSearch && matchesDepartment;
  });

  const handleAdd = () => {
    const instructor = teachers.find(t => t.id === formData.instructorId);
    if (!instructor) {
      showToast('Please select an instructor', 'error');
      return;
    }
    addCourse({
      ...formData,
      instructorName: instructor.name,
      students: 0,
      progress: 0,
      rating: 0,
    });
    setShowAddModal(false);
    resetForm();
  };

  const handleEdit = () => {
    if (selectedCourse) {
      const instructor = teachers.find(t => t.id === formData.instructorId);
      updateCourse(selectedCourse.id, {
        ...formData,
        instructorName: instructor?.name || selectedCourse.instructorName,
      });
      setShowEditModal(false);
      resetForm();
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this course?')) {
      deleteCourse(id);
    }
  };

  const handleEnroll = (courseId: string) => {
    enrollInCourse(courseId);
  };

  const openEditModal = (course: typeof courses[0]) => {
    setSelectedCourse(course);
    setFormData({
      name: course.name,
      code: course.code,
      department: course.department,
      instructorId: course.instructorId,
      description: course.description,
      schedule: course.schedule,
      credits: course.credits,
      maxStudents: course.maxStudents,
    });
    setShowEditModal(true);
  };

  const openDetailsModal = (course: typeof courses[0]) => {
    setSelectedCourse(course);
    setShowDetailsModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      department: 'Computer Science',
      instructorId: '',
      description: '',
      schedule: '',
      credits: 3,
      maxStudents: 50,
    });
    setSelectedCourse(null);
  };

  const isAdmin = user?.role === 'admin';
  const isStudent = user?.role === 'student';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {isStudent ? 'Available Courses' : 'Course Management'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            {isStudent ? 'Browse and enroll in courses' : 'Manage all courses in the system'}
          </p>
        </div>
        {isAdmin && (
          <Button size="sm" onClick={() => setShowAddModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Course
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card glass>
        <CardContent className="py-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
              />
            </div>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
            >
              <option value="all">All Departments</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total Courses</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{courses.length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total Students</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{courses.reduce((acc, c) => acc + c.students, 0)}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Avg Rating</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{(courses.reduce((acc, c) => acc + c.rating, 0) / courses.length).toFixed(1)}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Departments</p>
            <p className="text-2xl font-bold text-purple-600 mt-1">{new Set(courses.map(c => c.department)).size}</p>
          </CardContent>
        </Card>
      </div>

      {/* Course Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.map((course) => (
          <Card key={course.id} glass className="overflow-hidden group">
            <div className="h-2 bg-gradient-to-r from-blue-500 to-indigo-500" />
            <CardContent className="pt-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="info">{course.code}</Badge>
                    <Badge variant="default">{course.credits} Credits</Badge>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                    {course.name}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{course.instructorName}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 line-clamp-2">{course.description}</p>

              <div className="flex items-center gap-4 mt-4 text-sm text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  {course.students}/{course.maxStudents}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {course.schedule}
                </span>
                <span className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-amber-500" />
                  {course.rating.toFixed(1)}
                </span>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-500">Progress</span>
                  <span className="font-medium text-slate-900 dark:text-white">{course.progress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500"
                    style={{ width: `${course.progress}%` }}
                  />
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <Button variant="ghost" size="sm" className="flex-1" onClick={() => openDetailsModal(course)}>
                  <Play className="w-4 h-4 mr-1" />
                  View
                </Button>
                {isStudent && course.students < course.maxStudents && (
                  <Button size="sm" className="flex-1" onClick={() => handleEnroll(course.id)}>
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Enroll
                  </Button>
                )}
                {isAdmin && (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => openEditModal(course)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(course.id)}>
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredCourses.length === 0 && (
        <div className="text-center py-12">
          <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400">No courses found</p>
        </div>
      )}

      {/* Add Modal */}
      <Modal isOpen={showAddModal} onClose={() => { setShowAddModal(false); resetForm(); }} title="Add New Course" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Course Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Web Development"
            />
            <Input
              label="Course Code"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="e.g., CS301"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Department</label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {departments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Instructor</label>
              <select
                value={formData.instructorId}
                onChange={(e) => setFormData({ ...formData, instructorId: e.target.value })}
                className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Select Instructor</option>
                {teachers.map(teacher => (
                  <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
              placeholder="Course description..."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Schedule"
              value={formData.schedule}
              onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
              placeholder="e.g., Mon, Wed 10:00 AM"
            />
            <Input
              label="Credits"
              type="number"
              value={formData.credits}
              onChange={(e) => setFormData({ ...formData, credits: parseInt(e.target.value) || 0 })}
              min={1}
              max={6}
            />
            <Input
              label="Max Students"
              type="number"
              value={formData.maxStudents}
              onChange={(e) => setFormData({ ...formData, maxStudents: parseInt(e.target.value) || 0 })}
              min={1}
            />
          </div>
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={() => { setShowAddModal(false); resetForm(); }}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleAdd} disabled={!formData.name || !formData.code || !formData.instructorId}>
              Add Course
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={showEditModal} onClose={() => { setShowEditModal(false); resetForm(); }} title="Edit Course" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Course Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Web Development"
            />
            <Input
              label="Course Code"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="e.g., CS301"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Department</label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {departments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Instructor</label>
              <select
                value={formData.instructorId}
                onChange={(e) => setFormData({ ...formData, instructorId: e.target.value })}
                className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Select Instructor</option>
                {teachers.map(teacher => (
                  <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
              placeholder="Course description..."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Schedule"
              value={formData.schedule}
              onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
              placeholder="e.g., Mon, Wed 10:00 AM"
            />
            <Input
              label="Credits"
              type="number"
              value={formData.credits}
              onChange={(e) => setFormData({ ...formData, credits: parseInt(e.target.value) || 0 })}
              min={1}
              max={6}
            />
            <Input
              label="Max Students"
              type="number"
              value={formData.maxStudents}
              onChange={(e) => setFormData({ ...formData, maxStudents: parseInt(e.target.value) || 0 })}
              min={1}
            />
          </div>
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={() => { setShowEditModal(false); resetForm(); }}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleEdit}>
              Save Changes
            </Button>
          </div>
        </div>
      </Modal>

      {/* Details Modal */}
      <Modal isOpen={showDetailsModal} onClose={() => setShowDetailsModal(false)} title="Course Details" size="lg">
        {selectedCourse && (
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-white" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="info">{selectedCourse.code}</Badge>
                  <Badge variant="default">{selectedCourse.credits} Credits</Badge>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedCourse.name}</h3>
                <p className="text-slate-500 dark:text-slate-400">by {selectedCourse.instructorName}</p>
              </div>
            </div>

            <p className="text-slate-600 dark:text-slate-300">{selectedCourse.description}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center">
                <Users className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                <p className="text-lg font-bold text-slate-900 dark:text-white">{selectedCourse.students}</p>
                <p className="text-xs text-slate-500">Enrolled</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center">
                <BookOpen className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                <p className="text-lg font-bold text-slate-900 dark:text-white">{selectedCourse.maxStudents}</p>
                <p className="text-xs text-slate-500">Max Capacity</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center">
                <Star className="w-6 h-6 text-amber-500 mx-auto mb-2" />
                <p className="text-lg font-bold text-slate-900 dark:text-white">{selectedCourse.rating.toFixed(1)}</p>
                <p className="text-xs text-slate-500">Rating</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center">
                <Clock className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                <p className="text-lg font-bold text-slate-900 dark:text-white">{selectedCourse.progress}%</p>
                <p className="text-xs text-slate-500">Progress</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-2">
                <Clock className="w-4 h-4" />
                <span className="font-medium">Schedule</span>
              </div>
              <p className="text-slate-900 dark:text-white">{selectedCourse.schedule}</p>
            </div>

            {isStudent && selectedCourse.students < selectedCourse.maxStudents && (
              <Button className="w-full" onClick={() => { handleEnroll(selectedCourse.id); setShowDetailsModal(false); }}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Enroll in this Course
              </Button>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
