import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Search, Plus, Edit2, Trash2, UserPlus, Download, Eye } from 'lucide-react';

export function StudentsPage() {
  const { students, courses, addStudent, updateStudent, deleteStudent } = useData();
  // Private admin/staff screen — never indexable.
  useDocumentHead({ title: 'Students — Portal', noindex: true });
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<typeof students[0] | null>(null);
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    department: string;
    rollNumber: string;
    status: 'active' | 'inactive' | 'pending' | 'graduated' | 'suspended';
    gpa: number;
  }>({
    name: '',
    email: '',
    department: 'Computer Science',
    rollNumber: '',
    status: 'active',
    gpa: 0,
  });

  const departments = ['Computer Science', 'Engineering', 'Business', 'Arts', 'Science'];

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         student.rollNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDepartment = departmentFilter === 'all' || student.department === departmentFilter;
    const matchesStatus = statusFilter === 'all' || student.status === statusFilter;
    return matchesSearch && matchesDepartment && matchesStatus;
  });

  const handleAdd = () => {
    addStudent({
      ...formData,
      program: formData.department === 'Computer Science' ? 'BS Computer Science' : `BS ${formData.department}`,
      batch: new Date().getFullYear().toString(),
      section: 'A',
      registrationNumber: `${formData.department.substring(0, 3).toUpperCase()}-${new Date().getFullYear()}-${formData.rollNumber || '000'}`,
      cgpa: formData.gpa,
      semester: 1,
      creditsCompleted: 0,
      admissionDate: new Date().toISOString().split('T')[0],
      enrolledCourses: [],
      avatar: formData.name.split(' ').map(n => n[0]).join('').toUpperCase(),
    });
    setShowAddModal(false);
    resetForm();
  };

  const handleEdit = () => {
    if (selectedStudent) {
      updateStudent(selectedStudent.id, formData);
      setShowEditModal(false);
      resetForm();
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this student?')) {
      deleteStudent(id);
    }
  };

  const openEditModal = (student: typeof students[0]) => {
    setSelectedStudent(student);
    setFormData({
      name: student.name,
      email: student.email,
      department: student.department,
      rollNumber: student.rollNumber,
      status: student.status,
      gpa: student.gpa,
    });
    setShowEditModal(true);
  };

  const openViewModal = (student: typeof students[0]) => {
    setSelectedStudent(student);
    setShowViewModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      department: 'Computer Science',
      rollNumber: '',
      status: 'active',
      gpa: 0,
    });
    setSelectedStudent(null);
  };

  const exportToCSV = () => {
    const headers = ['Name', 'Email', 'Department', 'Roll Number', 'Status', 'GPA'];
    const rows = filteredStudents.map(s => [s.name, s.email, s.department, s.rollNumber, s.status, s.gpa]);
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students.csv';
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Students Management
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Manage all students in the system
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" size="sm" onClick={exportToCSV}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button size="sm" onClick={() => setShowAddModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Student
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card glass>
        <CardContent className="py-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search students..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex gap-3">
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
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total Students</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{students.length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Active</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{students.filter(s => s.status === 'active').length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Pending</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{students.filter(s => s.status === 'pending').length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Avg GPA</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{(students.reduce((acc, s) => acc + s.gpa, 0) / students.length).toFixed(2)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card glass>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-4">Student</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-4">Roll Number</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-4">Department</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-4">GPA</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-4">Courses</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-4">Status</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white text-sm font-medium">
                          {student.avatar}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">{student.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">{student.rollNumber}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">{student.department}</td>
                    <td className="px-6 py-4">
                      <span className={`text-sm font-medium ${student.gpa >= 3.5 ? 'text-emerald-600' : student.gpa >= 3.0 ? 'text-blue-600' : 'text-amber-600'}`}>
                        {student.gpa.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">{student.enrolledCourses.length}</td>
                    <td className="px-6 py-4">
                      <Badge variant={student.status === 'active' ? 'success' : student.status === 'pending' ? 'warning' : 'error'}>
                        {student.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openViewModal(student)}
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                          title="View"
                        >
                          <Eye className="w-4 h-4 text-slate-500" />
                        </button>
                        <button
                          onClick={() => openEditModal(student)}
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4 text-blue-500" />
                        </button>
                        <button
                          onClick={() => handleDelete(student.id)}
                          className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredStudents.length === 0 && (
              <div className="text-center py-12">
                <p className="text-slate-500 dark:text-slate-400">No students found</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Add Modal */}
      <Modal isOpen={showAddModal} onClose={() => { setShowAddModal(false); resetForm(); }} title="Add New Student">
        <div className="space-y-4">
          <Input
            label="Full Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Enter student name"
            icon={<UserPlus className="w-4 h-4" />}
          />
          <Input
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="Enter email address"
          />
          <Input
            label="Roll Number"
            value={formData.rollNumber}
            onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
            placeholder="e.g., CS-2024-007"
          />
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
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' | 'pending' })}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <Input
            label="GPA"
            type="number"
            step="0.01"
            min="0"
            max="4"
            value={formData.gpa}
            onChange={(e) => setFormData({ ...formData, gpa: parseFloat(e.target.value) || 0 })}
            placeholder="0.00 - 4.00"
          />
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={() => { setShowAddModal(false); resetForm(); }}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleAdd} disabled={!formData.name || !formData.email}>
              Add Student
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={showEditModal} onClose={() => { setShowEditModal(false); resetForm(); }} title="Edit Student">
        <div className="space-y-4">
          <Input
            label="Full Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Enter student name"
          />
          <Input
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="Enter email address"
          />
          <Input
            label="Roll Number"
            value={formData.rollNumber}
            onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
            placeholder="e.g., CS-2024-007"
          />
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
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' | 'pending' })}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <Input
            label="GPA"
            type="number"
            step="0.01"
            min="0"
            max="4"
            value={formData.gpa}
            onChange={(e) => setFormData({ ...formData, gpa: parseFloat(e.target.value) || 0 })}
            placeholder="0.00 - 4.00"
          />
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

      {/* View Modal */}
      <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Student Details" size="lg">
        {selectedStudent && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white text-2xl font-bold">
                {selectedStudent.avatar}
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedStudent.name}</h3>
                <p className="text-slate-500 dark:text-slate-400">{selectedStudent.email}</p>
                <Badge variant={selectedStudent.status === 'active' ? 'success' : selectedStudent.status === 'pending' ? 'warning' : 'error'} className="mt-2">
                  {selectedStudent.status}
                </Badge>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <p className="text-sm text-slate-500 dark:text-slate-400">Roll Number</p>
                <p className="text-lg font-semibold text-slate-900 dark:text-white">{selectedStudent.rollNumber}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <p className="text-sm text-slate-500 dark:text-slate-400">Department</p>
                <p className="text-lg font-semibold text-slate-900 dark:text-white">{selectedStudent.department}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <p className="text-sm text-slate-500 dark:text-slate-400">GPA</p>
                <p className="text-lg font-semibold text-slate-900 dark:text-white">{selectedStudent.gpa.toFixed(2)}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <p className="text-sm text-slate-500 dark:text-slate-400">Enrolled Courses</p>
                <p className="text-lg font-semibold text-slate-900 dark:text-white">{selectedStudent.enrolledCourses.length}</p>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Enrolled Courses</h4>
              <div className="space-y-2">
                {selectedStudent.enrolledCourses.map(courseId => {
                  const course = courses.find(c => c.id === courseId);
                  return course ? (
                    <div key={courseId} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{course.name}</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">{course.code} • {course.instructorName}</p>
                      </div>
                      <Badge variant="info">{course.credits} Credits</Badge>
                    </div>
                  ) : null;
                })}
                {selectedStudent.enrolledCourses.length === 0 && (
                  <p className="text-slate-500 dark:text-slate-400 text-sm">No courses enrolled</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
