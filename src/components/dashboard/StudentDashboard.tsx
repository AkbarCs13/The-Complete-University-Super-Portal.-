import { useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { StatsCard } from './StatsCard';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, StatsSkeleton, CardGridSkeleton } from '@/components/ui/AsyncStates';
import { BookOpen, Award, Calendar, Clock, FileText, Upload, CheckCircle, AlertCircle, Star } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadialBarChart, RadialBar } from 'recharts';

const COURSE_GRADIENTS = [
  'from-blue-500 to-indigo-500',
  'from-emerald-500 to-teal-500',
  'from-purple-500 to-pink-500',
  'from-amber-500 to-orange-500',
  'from-cyan-500 to-blue-500',
  'from-rose-500 to-red-500',
];

const gradeFor = (pct: number) => {
  if (pct >= 90) return 'A+';
  if (pct >= 85) return 'A';
  if (pct >= 80) return 'A-';
  if (pct >= 75) return 'B+';
  if (pct >= 70) return 'B';
  if (pct >= 65) return 'B-';
  if (pct >= 60) return 'C+';
  if (pct >= 50) return 'C';
  return 'F';
};

export function StudentDashboard() {
  const { user } = useAuth();
  const { courses, assignments, results, attendance, loading, submitAssignment } = useData();

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [selected, setSelected] = useState<{ id: string; title: string; courseName: string; dueDate: string } | null>(null);
  const [fileName, setFileName] = useState('');
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // ── Derived from live API data ────────────────────────────
  const myAttendance = useMemo(
    () => attendance.filter((a) => String(a.studentId) === String(user?.id)),
    [attendance, user?.id]
  );

  const attendanceRate = useMemo(() => {
    if (!myAttendance.length) return 0;
    const attended = myAttendance.filter((a) => a.status === 'present' || a.status === 'late').length;
    return Math.round((attended / myAttendance.length) * 100);
  }, [myAttendance]);

  const cgpa = useMemo(() => {
    const credits = results.reduce((s, r) => s + (r.credits || 0), 0);
    if (!credits) return 0;
    const pts = results.reduce((s, r) => s + (r.gpaPoints || 0) * (r.credits || 0), 0);
    return Number((pts / credits).toFixed(2));
  }, [results]);

  const pendingAssignments = useMemo(
    () =>
      assignments
        .filter(
          (a) =>
            a.status === 'open' &&
            !a.submissions?.some((s) => String(s.studentId) === String(user?.id))
        )
        .map((a) => ({
          id: a.id,
          title: a.title,
          courseName: a.courseName,
          dueDate: a.dueDate,
          daysLeft: Math.ceil((new Date(a.dueDate).getTime() - Date.now()) / 86_400_000),
        }))
        .sort((x, y) => x.daysLeft - y.daysLeft),
    [assignments, user?.id]
  );

  const recentGrades = useMemo(
    () =>
      [...results]
        .sort((a, b) => (b.semester || 0) - (a.semester || 0))
        .slice(0, 5)
        .map((r) => ({
          id: r.id,
          courseName: r.courseName,
          grade: r.grade,
          totalMarks: r.totalMarks,
          semester: r.semester,
        })),
    [results]
  );

  /** GPA trend grouped by semester — computed, not invented. */
  const gpaTrend = useMemo(() => {
    const bySemester = new Map<number, { pts: number; credits: number }>();
    results.forEach((r) => {
      const cur = bySemester.get(r.semester) ?? { pts: 0, credits: 0 };
      cur.pts += (r.gpaPoints || 0) * (r.credits || 0);
      cur.credits += r.credits || 0;
      bySemester.set(r.semester, cur);
    });
    return [...bySemester.entries()]
      .sort(([a], [b]) => a - b)
      .map(([semester, v]) => ({
        label: `Sem ${semester}`,
        gpa: v.credits ? Number((v.pts / v.credits).toFixed(2)) : 0,
      }));
  }, [results]);

  const courseProgress = useMemo(
    () =>
      courses.slice(0, 8).map((c, i) => {
        const courseResult = results.find((r) => String(r.courseId) === String(c.id));
        const pct = courseResult ? (courseResult.totalMarks / 100) * 100 : null;
        return {
          id: c.id,
          name: c.name,
          code: c.code,
          instructor: c.instructorName,
          progress: c.progress ?? 0,
          grade: pct !== null ? gradeFor(pct) : '—',
          color: COURSE_GRADIENTS[i % COURSE_GRADIENTS.length],
        };
      }),
    [courses, results]
  );

  const handleSubmit = async () => {
    if (!selected) return;
    setSubmitting(true);
    const ok = await submitAssignment(selected.id, {
      fileName: fileName.trim() || 'submission.pdf',
      comments: comments.trim(),
    });
    setSubmitting(false);
    if (ok) {
      setShowSubmitModal(false);
      setFileName('');
      setComments('');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <StatsSkeleton />
        <CardGridSkeleton count={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Student Dashboard</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Welcome back, {user?.name?.split(' ')[0] ?? 'student'}.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/20 bg-gradient-to-r from-amber-500/10 to-orange-500/10 px-4 py-2">
          <Star className="h-5 w-5 text-amber-500" aria-hidden="true" />
          <span className="text-sm font-medium text-amber-600 dark:text-amber-400">
            CGPA: {cgpa > 0 ? cgpa.toFixed(2) : '—'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard title="Enrolled Courses" value={courses.length} icon={BookOpen} color="blue" />
        <StatsCard title="Pending Assignments" value={pendingAssignments.length} icon={FileText} color="amber" />
        <StatsCard title="Graded Courses" value={results.length} icon={Award} color="emerald" />
        <StatsCard
          title="Attendance"
          value={myAttendance.length ? `${attendanceRate}%` : '—'}
          icon={Calendar}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card glass className="lg:col-span-2">
          <CardHeader>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">GPA Trend</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Calculated from your published results</p>
          </CardHeader>
          <CardContent>
            {gpaTrend.length === 0 ? (
              <EmptyState
                icon={Award}
                title="No results published yet"
                description="Your GPA trend will appear here once your first semester results are released."
              />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={gpaTrend}>
                    <defs>
                      <linearGradient id="gpaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} />
                    <YAxis stroke="#94A3B8" fontSize={12} domain={[0, 4]} />
                    <Tooltip />
                    <Area type="monotone" dataKey="gpa" stroke="#10B981" strokeWidth={2} fill="url(#gpaFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card glass>
          <CardHeader>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Attendance</h2>
          </CardHeader>
          <CardContent>
            {myAttendance.length === 0 ? (
              <EmptyState icon={Calendar} title="No attendance recorded" />
            ) : (
              <>
                <div className="relative mx-auto h-36 w-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart
                      cx="50%"
                      cy="50%"
                      innerRadius="70%"
                      outerRadius="100%"
                      data={[{ name: 'Attendance', value: attendanceRate, fill: attendanceRate >= 75 ? '#10B981' : '#F59E0B' }]}
                      startAngle={90}
                      endAngle={-270}
                    >
                      <RadialBar dataKey="value" cornerRadius={10} background={{ fill: '#E2E8F0' }} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">{attendanceRate}%</span>
                    <span className="text-xs text-slate-500">of {myAttendance.length} classes</span>
                  </div>
                </div>
                {attendanceRate < 75 && (
                  <p className="mt-3 text-center text-xs font-medium text-amber-600">
                    Below the 75% requirement
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card glass>
        <CardHeader>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">My Courses</h2>
        </CardHeader>
        <CardContent>
          {courseProgress.length === 0 ? (
            <EmptyState icon={BookOpen} title="Not enrolled in any course" description="Browse the course catalogue to enrol." />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {courseProgress.map((c) => (
                <div key={c.id} className="rounded-xl bg-slate-50 p-4 transition-shadow hover:shadow-lg dark:bg-slate-800/50">
                  <div className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${c.color}`}>
                    <BookOpen className="h-6 w-6 text-white" aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{c.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{c.code} · {c.instructor}</p>
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Progress</span>
                      <span className="font-medium text-slate-900 dark:text-white">{c.progress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div className={`h-full rounded-full bg-gradient-to-r ${c.color}`} style={{ width: `${c.progress}%` }} />
                    </div>
                  </div>
                  <Badge variant={c.grade === '—' ? 'default' : 'success'} className="mt-3">{c.grade}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card glass>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Upcoming Assignments</h2>
              {pendingAssignments.length > 0 && <Badge variant="warning">{pendingAssignments.length} pending</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            {pendingAssignments.length === 0 ? (
              <EmptyState icon={CheckCircle} title="All caught up" description="You have no outstanding assignments." />
            ) : (
              <ul className="space-y-3">
                {pendingAssignments.slice(0, 5).map((a) => (
                  <li key={a.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate font-medium text-slate-900 dark:text-white">{a.title}</h3>
                          {a.daysLeft <= 3 && <AlertCircle className="h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />}
                        </div>
                        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{a.courseName}</p>
                        <p className={`mt-2 text-xs ${a.daysLeft <= 3 ? 'font-medium text-red-500' : 'text-slate-500'}`}>
                          <Clock className="mr-1 inline h-3 w-3" aria-hidden="true" />
                          {a.daysLeft > 0 ? `${a.daysLeft} days left` : a.daysLeft === 0 ? 'Due today' : 'Overdue'}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelected(a);
                          setShowSubmitModal(true);
                        }}
                      >
                        <Upload className="mr-1 h-4 w-4" aria-hidden="true" />
                        Submit
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card glass>
          <CardHeader>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Results</h2>
          </CardHeader>
          <CardContent>
            {recentGrades.length === 0 ? (
              <EmptyState icon={Award} title="No results yet" />
            ) : (
              <ul className="space-y-3">
                {recentGrades.map((g) => (
                  <li key={g.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
                    <div className="flex items-center gap-4">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl text-lg font-bold ${
                          g.grade?.startsWith('A')
                            ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30'
                            : g.grade?.startsWith('B')
                            ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30'
                            : 'bg-amber-100 text-amber-600 dark:bg-amber-900/30'
                        }`}
                      >
                        {g.grade}
                      </div>
                      <div>
                        <h3 className="font-medium text-slate-900 dark:text-white">{g.courseName}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Semester {g.semester}</p>
                      </div>
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-white">{g.totalMarks}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal isOpen={showSubmitModal} onClose={() => setShowSubmitModal(false)} title="Submit Assignment">
        {selected && (
          <div className="space-y-4">
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
              <h3 className="font-medium text-slate-900 dark:text-white">{selected.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{selected.courseName}</p>
              <p className="mt-1 text-xs text-blue-600 dark:text-blue-400">
                Due: {new Date(selected.dueDate).toLocaleDateString()}
              </p>
            </div>
            <div>
              <label htmlFor="sd-file" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                File name
              </label>
              <input
                id="sd-file"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="e.g. project-phase-2.zip"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="sd-comments" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Comments (optional)
              </label>
              <textarea
                id="sd-comments"
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="secondary" className="flex-1" onClick={() => setShowSubmitModal(false)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={handleSubmit} disabled={submitting}>
                <CheckCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                {submitting ? 'Submitting…' : 'Submit'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
