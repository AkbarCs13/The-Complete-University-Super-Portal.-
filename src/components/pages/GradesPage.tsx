import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import api from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Award, TrendingUp, BookOpen, Star, Download } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';

export function GradesPage() {
  const { user } = useAuth();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Grades — Portal', noindex: true });
  const { assignments, courses, results } = useData();
  const [selectedCourse, setSelectedCourse] = useState('all');

  /** CGPA computed from the logged-in student's own published results. */
  const cgpa = (() => {
    const mine = results.filter((r) => String(r.studentId) === String(user?.id));
    const credits = mine.reduce((s, r) => s + (r.credits || 0), 0);
    if (!credits) return null;
    const points = mine.reduce((s, r) => s + (r.gpaPoints || 0) * (r.credits || 0), 0);
    return Number((points / credits).toFixed(2));
  })();

  // Only the logged-in student's own graded submissions.
  // `user.id` is the real account id (a Mongo ObjectId with the live backend),
  // so no other student's data can leak in here.
  const mySubmissions = assignments.flatMap(a =>
    a.submissions
      .filter(s => String(s.studentId) === String(user?.id) && s.status === 'graded')
      .map(s => ({
        ...s,
        assignmentTitle: a.title,
        courseName: a.courseName,
        courseId: a.courseId,
        totalMarks: a.totalMarks,
      }))
  );

  const filteredSubmissions = selectedCourse === 'all' 
    ? mySubmissions 
    : mySubmissions.filter(s => s.courseId === selectedCourse);

  // Calculate overall GPA
  const totalGrade = filteredSubmissions.reduce((acc, s) => acc + (s.grade || 0), 0);
  const totalMarks = filteredSubmissions.reduce((acc, s) => acc + s.totalMarks, 0);
  const percentage = totalMarks > 0 ? (totalGrade / totalMarks) * 100 : 0;
  
  const getGrade = (pct: number) => {
    if (pct >= 90) return 'A+';
    if (pct >= 85) return 'A';
    if (pct >= 80) return 'A-';
    if (pct >= 75) return 'B+';
    if (pct >= 70) return 'B';
    if (pct >= 65) return 'B-';
    if (pct >= 60) return 'C+';
    if (pct >= 55) return 'C';
    if (pct >= 50) return 'C-';
    return 'F';
  };

  /** Trend built from actual graded submissions, ordered by submission date. */
  const trendData = (() => {
    const byMonth = new Map<string, { earned: number; possible: number }>();
    mySubmissions
      .slice()
      .sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime())
      .forEach((s) => {
        const key = new Date(s.submittedAt).toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
        const cur = byMonth.get(key) ?? { earned: 0, possible: 0 };
        cur.earned += s.grade || 0;
        cur.possible += s.totalMarks || 0;
        byMonth.set(key, cur);
      });
    return [...byMonth.entries()].map(([month, v]) => ({
      month,
      grade: v.possible ? Number(((v.earned / v.possible) * 100).toFixed(1)) : 0,
    }));
  })();

  // Course performance radar data
  const radarData = courses.slice(0, 5).map(course => {
    const courseSubmissions = mySubmissions.filter(s => s.courseId === course.id);
    const avgGrade = courseSubmissions.length > 0
      ? courseSubmissions.reduce((acc, s) => acc + ((s.grade || 0) / s.totalMarks) * 100, 0) / courseSubmissions.length
      : 75;
    return {
      subject: course.code,
      grade: Math.round(avgGrade),
    };
  });

  // Course grades summary
  const courseGrades = courses.map(course => {
    const courseSubmissions = mySubmissions.filter(s => s.courseId === course.id);
    const totalGradeForCourse = courseSubmissions.reduce((acc, s) => acc + (s.grade || 0), 0);
    const totalMarksForCourse = courseSubmissions.reduce((acc, s) => acc + s.totalMarks, 0);
    const pct = totalMarksForCourse > 0 ? (totalGradeForCourse / totalMarksForCourse) * 100 : 0;
    return {
      ...course,
      submissions: courseSubmissions.length,
      totalGrade: totalGradeForCourse,
      totalMarks: totalMarksForCourse,
      percentage: pct,
      grade: getGrade(pct),
    };
  }).filter(c => c.submissions > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            My Grades
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Track your academic performance
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
          >
            <option value="all">All Courses</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>{course.name}</option>
            ))}
          </select>
          <Button size="sm" variant="secondary" onClick={() => void api.downloadTranscript()}>
            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            Transcript PDF
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <Award className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Current Grade</p>
                <p className="text-xl font-bold text-blue-600">{getGrade(percentage)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Percentage</p>
                <p className="text-xl font-bold text-emerald-600">{percentage.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <BookOpen className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Assignments</p>
                <p className="text-xl font-bold text-purple-600">{filteredSubmissions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <Star className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">CGPA</p>
                <p className="text-xl font-bold text-amber-600">{cgpa === null ? '—' : cgpa.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card glass>
          <CardHeader>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Grade Trend</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Your performance over time</p>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={12} domain={[60, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.9)',
                      border: 'none',
                      borderRadius: '12px',
                      boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="grade" 
                    stroke="#3B82F6" 
                    strokeWidth={3} 
                    dot={{ fill: '#3B82F6', strokeWidth: 2, r: 6 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card glass>
          <CardHeader>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Course Performance</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Comparison across subjects</p>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#E2E8F0" />
                  <PolarAngleAxis dataKey="subject" stroke="#94A3B8" fontSize={12} />
                  <Radar
                    dataKey="grade"
                    stroke="#8B5CF6"
                    fill="#8B5CF6"
                    fillOpacity={0.3}
                    strokeWidth={2}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Course Grades */}
      <Card glass>
        <CardHeader>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Course Summary</h3>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {courseGrades.length > 0 ? courseGrades.map((course) => (
              <div key={course.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-medium text-slate-900 dark:text-white">{course.name}</h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{course.code} • {course.submissions} graded</p>
                  </div>
                  <div className="text-right">
                    <div className={`text-2xl font-bold ${
                      course.grade.startsWith('A') ? 'text-emerald-600' :
                      course.grade.startsWith('B') ? 'text-blue-600' :
                      course.grade.startsWith('C') ? 'text-amber-600' : 'text-red-600'
                    }`}>
                      {course.grade}
                    </div>
                    <p className="text-sm text-slate-500">{course.percentage.toFixed(1)}%</p>
                  </div>
                </div>
                <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      course.percentage >= 80 ? 'bg-emerald-500' :
                      course.percentage >= 60 ? 'bg-blue-500' :
                      course.percentage >= 40 ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${course.percentage}%` }}
                  />
                </div>
                <div className="flex justify-between mt-2 text-xs text-slate-500">
                  <span>Score: {course.totalGrade}/{course.totalMarks}</span>
                  <span>Credits: {course.credits}</span>
                </div>
              </div>
            )) : (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                No graded assignments yet
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Grades */}
      <Card glass>
        <CardHeader>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Grades</h3>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredSubmissions.length > 0 ? filteredSubmissions.map((submission) => (
              <div key={submission.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold ${
                    getGrade((submission.grade || 0) / submission.totalMarks * 100).startsWith('A') 
                      ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' :
                    getGrade((submission.grade || 0) / submission.totalMarks * 100).startsWith('B')
                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' :
                      'bg-amber-100 dark:bg-amber-900/30 text-amber-600'
                  }`}>
                    {getGrade((submission.grade || 0) / submission.totalMarks * 100)}
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-900 dark:text-white">{submission.assignmentTitle}</h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{submission.courseName}</p>
                    {submission.feedback && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 italic">"{submission.feedback}"</p>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900 dark:text-white">{submission.grade}/{submission.totalMarks}</p>
                  <p className="text-xs text-slate-500">{((submission.grade || 0) / submission.totalMarks * 100).toFixed(1)}%</p>
                </div>
              </div>
            )) : (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                <Award className="w-12 h-12 mx-auto mb-4 opacity-50" />
                No grades to display yet
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
