import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Calendar, CheckCircle, XCircle, Clock, BarChart3 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export function AttendancePage() {
  const { user } = useAuth();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Attendance — Portal', noindex: true });
  const { attendance, courses, students, markAttendance } = useData();
  const [selectedCourse, setSelectedCourse] = useState(courses[0]?.id || '');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const isTeacher = user?.role === 'teacher';

  // Get attendance for selected course and date
  const courseAttendance = attendance.filter(a => a.courseId === selectedCourse);
  const dateAttendance = courseAttendance.filter(a => a.date === selectedDate);

  // Calculate stats
  const totalRecords = courseAttendance.length;
  const presentCount = courseAttendance.filter(a => a.status === 'present').length;
  const absentCount = courseAttendance.filter(a => a.status === 'absent').length;
  const lateCount = courseAttendance.filter(a => a.status === 'late').length;
  const attendanceRate = totalRecords > 0 ? ((presentCount + lateCount) / totalRecords * 100).toFixed(1) : 0;

  const pieData = [
    { name: 'Present', value: presentCount, color: '#10B981' },
    { name: 'Late', value: lateCount, color: '#F59E0B' },
    { name: 'Absent', value: absentCount, color: '#EF4444' },
  ].filter(d => d.value > 0);

  /** Weekday breakdown computed from the real attendance records of this course. */
  const weeklyData = (() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const buckets = new Map<string, { present: number; absent: number }>();
    courseAttendance.forEach((r) => {
      const day = days[new Date(r.date).getDay()];
      const cur = buckets.get(day) ?? { present: 0, absent: 0 };
      if (r.status === 'present' || r.status === 'late') cur.present += 1;
      else cur.absent += 1;
      buckets.set(day, cur);
    });
    return days
      .filter((d) => buckets.has(d))
      .map((day) => ({ day, ...(buckets.get(day) as { present: number; absent: number }) }));
  })();

  const handleMarkAttendance = (studentId: string, status: 'present' | 'absent' | 'late') => {
    markAttendance({
      courseId: selectedCourse,
      studentId,
      date: selectedDate,
      status,
    });
  };

  // For student view — only the logged-in student's own records.
  const myAttendance = attendance.filter(a => String(a.studentId) === String(user?.id));
  const myPresent = myAttendance.filter(a => a.status === 'present').length;
  const myTotal = myAttendance.length;
  const myRate = myTotal > 0 ? ((myPresent / myTotal) * 100).toFixed(1) : 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Attendance {isTeacher ? 'Management' : 'Record'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            {isTeacher ? 'Track and manage student attendance' : 'View your attendance history'}
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Present</p>
                <p className="text-xl font-bold text-emerald-600">{isTeacher ? presentCount : myPresent}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Late</p>
                <p className="text-xl font-bold text-amber-600">{lateCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30">
                <XCircle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Absent</p>
                <p className="text-xl font-bold text-red-600">{absentCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <BarChart3 className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Rate</p>
                <p className="text-xl font-bold text-blue-600">{isTeacher ? attendanceRate : myRate}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {isTeacher ? (
        <>
          {/* Teacher View - Mark Attendance */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card glass className="lg:col-span-2">
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Mark Attendance</h3>
                  <div className="flex gap-3">
                    <select
                      value={selectedCourse}
                      onChange={(e) => setSelectedCourse(e.target.value)}
                      className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white text-sm"
                    >
                      {courses.map(course => (
                        <option key={course.id} value={course.id}>{course.name}</option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white text-sm"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {students.slice(0, 6).map((student) => {
                    const record = dateAttendance.find(a => a.studentId === student.id);
                    return (
                      <div key={student.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white text-sm font-medium">
                            {student.avatar}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900 dark:text-white">{student.name}</p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">{student.rollNumber}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {record && (
                            <Badge variant={record.status === 'present' ? 'success' : record.status === 'late' ? 'warning' : 'error'}>
                              {record.status}
                            </Badge>
                          )}
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleMarkAttendance(student.id, 'present')}
                              className={`p-2 rounded-lg transition-colors ${
                                record?.status === 'present' 
                                  ? 'bg-emerald-100 dark:bg-emerald-900/30' 
                                  : 'hover:bg-emerald-50 dark:hover:bg-emerald-900/20'
                              }`}
                            >
                              <CheckCircle className={`w-5 h-5 ${record?.status === 'present' ? 'text-emerald-600' : 'text-slate-400'}`} />
                            </button>
                            <button
                              onClick={() => handleMarkAttendance(student.id, 'late')}
                              className={`p-2 rounded-lg transition-colors ${
                                record?.status === 'late' 
                                  ? 'bg-amber-100 dark:bg-amber-900/30' 
                                  : 'hover:bg-amber-50 dark:hover:bg-amber-900/20'
                              }`}
                            >
                              <Clock className={`w-5 h-5 ${record?.status === 'late' ? 'text-amber-600' : 'text-slate-400'}`} />
                            </button>
                            <button
                              onClick={() => handleMarkAttendance(student.id, 'absent')}
                              className={`p-2 rounded-lg transition-colors ${
                                record?.status === 'absent' 
                                  ? 'bg-red-100 dark:bg-red-900/30' 
                                  : 'hover:bg-red-50 dark:hover:bg-red-900/20'
                              }`}
                            >
                              <XCircle className={`w-5 h-5 ${record?.status === 'absent' ? 'text-red-600' : 'text-slate-400'}`} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Chart */}
            <Card glass>
              <CardHeader>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Distribution</h3>
              </CardHeader>
              <CardContent>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 mt-4">
                  {pieData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-slate-600 dark:text-slate-300">{item.name}</span>
                      </div>
                      <span className="font-medium text-slate-900 dark:text-white">{item.value}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Weekly Chart */}
          <Card glass>
            <CardHeader>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Weekly Attendance</h3>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} />
                    <YAxis stroke="#94A3B8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(255, 255, 255, 0.9)',
                        border: 'none',
                        borderRadius: '12px',
                        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)',
                      }}
                    />
                    <Bar dataKey="present" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="absent" fill="#EF4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        /* Student View */
        <>
          <Card glass>
            <CardHeader>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">My Attendance History</h3>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {courses.slice(0, 4).map((course) => {
                  const courseRecords = myAttendance.filter(a => a.courseId === course.id);
                  const coursePresent = courseRecords.filter(a => a.status === 'present').length;
                  const courseRate = courseRecords.length > 0 ? (coursePresent / courseRecords.length * 100) : 100;
                  
                  return (
                    <div key={course.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h4 className="font-medium text-slate-900 dark:text-white">{course.name}</h4>
                          <p className="text-sm text-slate-500 dark:text-slate-400">{course.code}</p>
                        </div>
                        <Badge variant={courseRate >= 75 ? 'success' : courseRate >= 50 ? 'warning' : 'error'}>
                          {courseRate.toFixed(0)}%
                        </Badge>
                      </div>
                      <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            courseRate >= 75 ? 'bg-emerald-500' : courseRate >= 50 ? 'bg-amber-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${courseRate}%` }}
                        />
                      </div>
                      <div className="flex justify-between mt-2 text-xs text-slate-500">
                        <span>Classes Attended: {coursePresent}/{courseRecords.length || 0}</span>
                        <span>Required: 75%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Recent Attendance */}
          <Card glass>
            <CardHeader>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Records</h3>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {myAttendance.slice(-10).reverse().map((record) => {
                  const course = courses.find(c => c.id === record.courseId);
                  return (
                    <div key={record.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <div className="flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-slate-400" />
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">{course?.name || 'Unknown'}</p>
                          <p className="text-xs text-slate-500">{record.date}</p>
                        </div>
                      </div>
                      <Badge variant={record.status === 'present' ? 'success' : record.status === 'late' ? 'warning' : 'error'}>
                        {record.status}
                      </Badge>
                    </div>
                  );
                })}
                {myAttendance.length === 0 && (
                  <p className="text-center text-slate-500 py-4">No attendance records</p>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
