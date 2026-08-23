import { useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { StatsCard } from './StatsCard';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { EmptyState, StatsSkeleton, CardGridSkeleton } from '@/components/ui/AsyncStates';
import { BookOpen, Users, ClipboardList, Award, Plus, Calendar, Clock, CheckCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export function TeacherDashboard() {
  const { user } = useAuth();
  const { courses, assignments, loading, addAssignment, gradeSubmission } = useData();

  const [showCreate, setShowCreate] = useState(false);
  const [showGrade, setShowGrade] = useState(false);
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<{ assignmentId: string; submissionId: string; studentName: string; totalMarks: number } | null>(null);
  const [gradeValue, setGradeValue] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [form, setForm] = useState({ title: '', courseId: '', description: '', dueDate: '', totalMarks: 100 });

  // ── Derived from live API data ────────────────────────────
  const myCourses = useMemo(
    () => courses.filter((c) => String(c.instructorId) === String(user?.id)),
    [courses, user?.id]
  );

  const myCourseIds = useMemo(() => new Set(myCourses.map((c) => String(c.id))), [myCourses]);

  const myAssignments = useMemo(
    () => assignments.filter((a) => myCourseIds.has(String(a.courseId))),
    [assignments, myCourseIds]
  );

  const pendingSubmissions = useMemo(
    () =>
      myAssignments.flatMap((a) =>
        (a.submissions ?? [])
          .filter((s) => s.status === 'pending')
          .map((s) => ({
            assignmentId: a.id,
            assignmentTitle: a.title,
            totalMarks: a.totalMarks,
            submissionId: s.id,
            studentName: s.studentName,
            submittedAt: s.submittedAt,
          }))
      ),
    [myAssignments]
  );

  /** Average score per course, computed from graded submissions only. */
  const coursePerformance = useMemo(
    () =>
      myCourses
        .map((c) => {
          const graded = assignments
            .filter((a) => String(a.courseId) === String(c.id))
            .flatMap((a) =>
              (a.submissions ?? [])
                .filter((s) => s.status === 'graded' && typeof s.grade === 'number')
                .map((s) => ((s.grade as number) / a.totalMarks) * 100)
            );
          return {
            course: c.code,
            avg: graded.length ? Math.round(graded.reduce((x, y) => x + y, 0) / graded.length) : 0,
            hasData: graded.length > 0,
          };
        })
        .filter((c) => c.hasData),
    [myCourses, assignments]
  );

  const totalStudents = useMemo(() => myCourses.reduce((s, c) => s + (c.students || 0), 0), [myCourses]);

  const handleCreate = async () => {
    const course = myCourses.find((c) => String(c.id) === form.courseId);
    if (!course) return;
    setBusy(true);
    const ok = await addAssignment({ ...form, courseName: course.name, status: 'open' });
    setBusy(false);
    if (ok) {
      setShowCreate(false);
      setForm({ title: '', courseId: '', description: '', dueDate: '', totalMarks: 100 });
    }
  };

  const handleGrade = async () => {
    if (!target) return;
    setBusy(true);
    const ok = await gradeSubmission(target.assignmentId, target.submissionId, gradeValue, feedback);
    setBusy(false);
    if (ok) {
      setShowGrade(false);
      setGradeValue(0);
      setFeedback('');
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Faculty Dashboard</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Welcome back, {user?.name?.split(' ').slice(-1)[0] ?? 'Professor'}.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)} disabled={myCourses.length === 0}>
          <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
          New Assignment
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard title="My Courses" value={myCourses.length} icon={BookOpen} color="blue" />
        <StatsCard title="Total Students" value={totalStudents} icon={Users} color="emerald" />
        <StatsCard title="Assignments" value={myAssignments.length} icon={ClipboardList} color="purple" />
        <StatsCard title="Pending Reviews" value={pendingSubmissions.length} icon={Award} color="amber" />
      </div>

      <Card glass>
        <CardHeader>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Course Performance</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Average score across graded submissions</p>
        </CardHeader>
        <CardContent>
          {coursePerformance.length === 0 ? (
            <EmptyState
              icon={Award}
              title="No graded work yet"
              description="Performance analytics appear once you grade the first submissions."
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={coursePerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="course" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={12} domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="avg" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card glass>
          <CardHeader>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">My Courses</h2>
          </CardHeader>
          <CardContent>
            {myCourses.length === 0 ? (
              <EmptyState icon={BookOpen} title="No courses assigned" description="Contact your HOD to be assigned courses." />
            ) : (
              <ul className="space-y-4">
                {myCourses.map((c) => (
                  <li key={c.id} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate font-medium text-slate-900 dark:text-white">{c.name}</h3>
                          <Badge variant="info">{c.code}</Badge>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                          <span className="flex items-center gap-1">
                            <Users className="h-4 w-4" aria-hidden="true" />
                            {c.students} students
                          </span>
                          {c.schedule && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" aria-hidden="true" />
                              {c.schedule}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="text-sm font-medium text-slate-900 dark:text-white">{c.progress}%</span>
                        <div className="mt-1 h-2 w-16 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500" style={{ width: `${c.progress}%` }} />
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card glass>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Awaiting Grading</h2>
              {pendingSubmissions.length > 0 && <Badge variant="warning">{pendingSubmissions.length}</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            {pendingSubmissions.length === 0 ? (
              <EmptyState icon={CheckCircle} title="Nothing to grade" description="All submissions have been marked." />
            ) : (
              <ul className="space-y-3">
                {pendingSubmissions.slice(0, 6).map((s) => (
                  <li
                    key={s.submissionId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-white">{s.studentName}</p>
                      <p className="truncate text-sm text-slate-500 dark:text-slate-400">{s.assignmentTitle}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        <Clock className="mr-1 inline h-3 w-3" aria-hidden="true" />
                        {new Date(s.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setTarget(s);
                        setGradeValue(0);
                        setFeedback('');
                        setShowGrade(true);
                      }}
                    >
                      Grade
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create assignment */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Assignment" size="lg">
        <div className="space-y-4">
          <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div>
            <label htmlFor="td-course" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Course
            </label>
            <select
              id="td-course"
              value={form.courseId}
              onChange={(e) => setForm({ ...form, courseId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">Select a course</option>
              {myCourses.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.name} ({c.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="td-desc" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Description
            </label>
            <textarea
              id="td-desc"
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Due date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            <Input
              label="Total marks"
              type="number"
              value={form.totalMarks}
              onChange={(e) => setForm({ ...form, totalMarks: parseInt(e.target.value, 10) || 0 })}
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button
              className="flex-1"
              onClick={handleCreate}
              disabled={busy || !form.title || !form.courseId || !form.dueDate}
            >
              {busy ? 'Creating…' : 'Create'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Grade submission */}
      <Modal isOpen={showGrade} onClose={() => setShowGrade(false)} title="Grade Submission">
        {target && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
              <p className="font-medium text-slate-900 dark:text-white">{target.studentName}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Out of {target.totalMarks} marks</p>
            </div>
            <Input
              label={`Marks (0–${target.totalMarks})`}
              type="number"
              min={0}
              max={target.totalMarks}
              value={gradeValue}
              onChange={(e) => setGradeValue(parseInt(e.target.value, 10) || 0)}
            />
            <div>
              <label htmlFor="td-feedback" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Feedback
              </label>
              <textarea
                id="td-feedback"
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="secondary" className="flex-1" onClick={() => setShowGrade(false)}>Cancel</Button>
              <Button className="flex-1" onClick={handleGrade} disabled={busy}>
                {busy ? 'Saving…' : 'Submit Grade'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
