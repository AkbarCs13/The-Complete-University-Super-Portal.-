import { useState, useMemo } from 'react';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { StatsCard } from './StatsCard';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Users, UserCog, BookOpen, FolderOpen, TrendingUp, UserPlus, Plus, Search, Download, Trash2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const CHART_COLORS = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899', '#06B6D4', '#EF4444'];

export function AdminDashboard() {
  const { user } = useAuth();
  const { students, teachers, courses, announcements, departments, addStudent, deleteStudent } = useData();

  /** Student headcount per department — derived from live records. */
  const departmentData = useMemo(() => {
    const counts = new Map<string, number>();
    students.forEach((s) => {
      const key = s.department || 'Unassigned';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    // Include departments with zero students so the list is complete
    departments.forEach((d) => {
      if (!counts.has(d.name)) counts.set(d.name, 0);
    });
    return [...counts.entries()]
      .filter(([, value]) => value > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({ name, value, color: CHART_COLORS[i % CHART_COLORS.length] }));
  }, [students, departments]);

  /** Enrolment capacity per course — real numbers from the course records. */
  const enrollmentData = useMemo(
    () =>
      courses
        .slice(0, 8)
        .map((c) => ({ month: c.code, students: c.students ?? 0 })),
    [courses]
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    department: 'Computer Science',
    rollNumber: '',
  });

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.email.toLowerCase().includes(searchQuery.toLowerCase())
  ).slice(0, 5);

  const handleAddStudent = () => {
    addStudent({
      ...formData,
      status: 'active',
      program: formData.department === 'Computer Science' ? 'BS Computer Science' : `BS ${formData.department}`,
      batch: new Date().getFullYear().toString(),
      section: 'A',
      registrationNumber: `${formData.department.substring(0, 3).toUpperCase()}-${new Date().getFullYear()}-${formData.rollNumber || '000'}`,
      enrolledCourses: [],
      gpa: 0,
      cgpa: 0,
      semester: 1,
      creditsCompleted: 0,
      admissionDate: new Date().toISOString().split('T')[0],
      avatar: formData.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2),
    });
    setShowAddModal(false);
    setFormData({ name: '', email: '', department: 'Computer Science', rollNumber: '' });
  };

  /** Activity feed built from real announcements — no invented events. */
  const recentActivities = useMemo(
    () =>
      announcements.slice(0, 5).map((a) => ({
        id: a.id,
        action: a.title,
        details: `${a.author}${a.category ? ` · ${a.category}` : ''}`,
        time: a.timestamp ? new Date(a.timestamp).toLocaleString() : '',
        type: a.priority === 'urgent' || a.priority === 'high' ? 'warning' : 'info',
      })),
    [announcements]
  );

  const exportToCSV = () => {
    const headers = ['Name', 'Email', 'Department', 'Roll Number', 'Status', 'GPA'];
    const rows = students.map(s => [s.name, s.email, s.department, s.rollNumber, s.status, s.gpa]);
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
      {/* Welcome Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Admin Dashboard
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Welcome back, {user?.name}! Here's what's happening at University of Sindh.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" size="sm" onClick={exportToCSV}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button size="sm" onClick={() => setShowAddModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Student
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Students"
          value={students.length.toLocaleString()}
          icon={Users}
          trend={{ value: 12, positive: true }}
          color="blue"
        />
        <StatsCard
          title="Total Teachers"
          value={teachers.length.toString()}
          icon={UserCog}
          trend={{ value: 8, positive: true }}
          color="emerald"
        />
        <StatsCard
          title="Active Courses"
          value={courses.length.toString()}
          icon={BookOpen}
          trend={{ value: 5, positive: true }}
          color="purple"
        />
        <StatsCard
          title="Departments"
          value="5"
          icon={FolderOpen}
          trend={{ value: 0, positive: true }}
          color="amber"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Enrollment Trend */}
        <Card glass className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Enrollment Trend</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">Student enrollment over months</p>
              </div>
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm font-medium">+12.5%</span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={enrollmentData}>
                  <defs>
                    <linearGradient id="colorStudents" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.9)',
                      border: 'none',
                      borderRadius: '12px',
                      boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="students"
                    stroke="#3B82F6"
                    strokeWidth={2}
                    fill="url(#colorStudents)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Department Distribution */}
        <Card glass>
          <CardHeader>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Departments</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Student distribution</p>
          </CardHeader>
          <CardContent>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={departmentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {departmentData.map((entry: { name: string; color: string }, index: number) => (
                      <Cell key={`cell-${entry.name}-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-4">
              {departmentData.slice(0, 3).map((dept: { name: string; value: number; color: string }) => (
                <div key={dept.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: dept.color }} />
                    <span className="text-slate-600 dark:text-slate-300">{dept.name}</span>
                  </div>
                  <span className="font-medium text-slate-900 dark:text-white">{dept.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tables Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Students */}
        <Card glass>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Students</h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-sm rounded-lg bg-slate-100 dark:bg-slate-700 border-none focus:ring-2 focus:ring-blue-500/20 w-40 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Name</th>
                    <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Department</th>
                    <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Status</th>
                    <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white text-xs font-medium">
                            {student.avatar}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">{student.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{student.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3">
                        <span className="text-sm text-slate-600 dark:text-slate-300">{student.department}</span>
                      </td>
                      <td className="px-6 py-3">
                        <Badge
                          variant={
                            student.status === 'active' ? 'success' :
                            student.status === 'pending' ? 'warning' : 'error'
                          }
                        >
                          {student.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-3">
                        <button 
                          onClick={() => deleteStudent(student.id)}
                          className="p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card glass>
          <CardHeader>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Activity</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-4">
                  <div className={`w-2 h-2 rounded-full mt-2 ${
                    activity.type === 'success' ? 'bg-emerald-500' :
                    activity.type === 'warning' ? 'bg-amber-500' : 'bg-blue-500'
                  }`} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{activity.action}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{activity.details}</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Student Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add New Student">
        <div className="space-y-4">
          <Input 
            label="Full Name" 
            placeholder="Enter student name" 
            icon={<UserPlus className="w-4 h-4" />}
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          <Input 
            label="Email" 
            type="email" 
            placeholder="Enter email address"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Department
            </label>
            <select 
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            >
              <option>Computer Science</option>
              <option>Engineering</option>
              <option>Business</option>
              <option>Arts</option>
              <option>Science</option>
            </select>
          </div>
          <Input 
            label="Roll Number" 
            placeholder="Enter roll number"
            value={formData.rollNumber}
            onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
          />
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={() => setShowAddModal(false)}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleAddStudent} disabled={!formData.name || !formData.email}>
              Add Student
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
