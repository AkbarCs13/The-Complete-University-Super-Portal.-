import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import api from '@/services/api';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Calendar, Clock, FileText, MapPin, CheckCircle, Download, Printer, Eye } from 'lucide-react';

// =========================================
// EXAM PORTAL PAGE
// =========================================
export function ExamsPage() {
  const { user } = useAuth();
  const { exams, courses, addExam, showToast } = useData();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Examinations — Portal', noindex: true });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSeatPlanModal, setShowSeatPlanModal] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [selectedExam, setSelectedExam] = useState<typeof exams[0] | null>(null);

  const downloadSlip = async (examId: string) => {
    setDownloading(examId);
    try {
      await api.downloadRollSlip(examId);
      showToast('Roll number slip downloaded', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Download failed', 'error');
    } finally {
      setDownloading(null);
    }
  };
  const [formData, setFormData] = useState({
    title: '',
    courseId: '',
    courseName: '',
    type: 'midterm' as 'midterm' | 'final' | 'quiz' | 'assignment',
    date: '',
    time: '',
    duration: 120,
    totalMarks: 100,
    room: '',
  });

  const isExamOfficer = user?.role === 'exam_officer' || user?.role === 'admin';
  const isStudent = user?.role === 'student';

  const handleCreate = () => {
    const course = courses.find(c => c.id === formData.courseId);
    if (!course) return;
    addExam({ ...formData, courseName: course.name, status: 'scheduled' });
    setShowCreateModal(false);
    setFormData({ title: '', courseId: '', courseName: '', type: 'midterm', date: '', time: '', duration: 120, totalMarks: 100, room: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {isStudent ? 'Examination Schedule' : 'Examination Management'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            {isStudent ? 'View your upcoming exams and date sheet' : 'Manage examinations, schedules, and results'}
          </p>
        </div>
        {isExamOfficer && (
          <Button size="sm" onClick={() => setShowCreateModal(true)}>
            <FileText className="w-4 h-4 mr-2" />
            Schedule Exam
          </Button>
        )}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total Exams</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{exams.length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Upcoming</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{exams.filter(e => e.status === 'scheduled').length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Ongoing</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{exams.filter(e => e.status === 'ongoing').length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Completed</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{exams.filter(e => e.status === 'completed' || e.status === 'graded').length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Student specific */}
      {isStudent && (
        <Card glass className="bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border-blue-200 dark:border-blue-800">
          <CardContent className="py-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500 flex items-center justify-center">
                <Download className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900 dark:text-white">Roll Number Slip</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Download a PDF roll number slip for your upcoming examinations
                </p>
              </div>
              <select
                aria-label="Select exam for roll slip"
                value={selectedExam?.id ?? ''}
                onChange={(e) => setSelectedExam(exams.find((x) => x.id === e.target.value) ?? null)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">Choose exam…</option>
                {exams.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.courseName} · {new Date(e.date).toLocaleDateString()}
                  </option>
                ))}
              </select>
              <Button
                variant="secondary"
                size="sm"
                disabled={!selectedExam || downloading === selectedExam.id}
                onClick={() => { if (selectedExam) void downloadSlip(selectedExam.id); }}
              >
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                {selectedExam && downloading === selectedExam.id ? 'Generating…' : 'Download PDF'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Exam List */}
      <div className="space-y-3">
        {exams.map((exam) => {
          const daysUntil = Math.ceil((new Date(exam.date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
          return (
            <Card key={exam.id} glass>
              <CardContent className="py-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={`w-14 h-14 rounded-xl flex flex-col items-center justify-center ${
                      exam.type === 'final' ? 'bg-red-100 dark:bg-red-900/30' :
                      exam.type === 'midterm' ? 'bg-blue-100 dark:bg-blue-900/30' :
                      'bg-purple-100 dark:bg-purple-900/30'
                    }`}>
                      <Calendar className={`w-5 h-5 ${
                        exam.type === 'final' ? 'text-red-600' :
                        exam.type === 'midterm' ? 'text-blue-600' :
                        'text-purple-600'
                      }`} />
                      <span className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                        {new Date(exam.date).toLocaleDateString('en-US', { day: '2-digit', month: 'short' }).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{exam.title}</h3>
                        <Badge variant={
                          exam.status === 'scheduled' ? 'info' :
                          exam.status === 'ongoing' ? 'warning' :
                          exam.status === 'graded' ? 'success' : 'default'
                        }>{exam.status}</Badge>
                        <Badge variant={exam.type === 'final' ? 'error' : exam.type === 'midterm' ? 'info' : 'default'}>
                          {exam.type}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{exam.courseName}</p>
                      <div className="flex flex-wrap items-center gap-4 mt-2 text-sm">
                        <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                          <Clock className="w-4 h-4" />
                          {exam.time} • {exam.duration} min
                        </span>
                        {exam.room && (
                          <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                            <MapPin className="w-4 h-4" />
                            {exam.room}
                          </span>
                        )}
                        <span className="text-slate-600 dark:text-slate-300">Total Marks: {exam.totalMarks}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className={`text-sm font-medium ${
                      daysUntil <= 3 ? 'text-red-600' :
                      daysUntil <= 7 ? 'text-amber-600' : 'text-emerald-600'
                    }`}>
                      {daysUntil > 0 ? `In ${daysUntil} days` : daysUntil === 0 ? 'Today!' : 'Past'}
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => { setSelectedExam(exam); setShowSeatPlanModal(true); }}>
                        <Eye className="w-4 h-4 mr-1" />
                        Details
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {exams.length === 0 && (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-400">No exams scheduled</p>
          </div>
        )}
      </div>

      {/* Create Exam Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Schedule Examination" size="lg">
        <div className="space-y-4">
          <Input
            label="Exam Title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g., Midterm Examination"
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Course</label>
            <select
              value={formData.courseId}
              onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">Select course</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Exam Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as 'midterm' | 'final' | 'quiz' | 'assignment' })}
                className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="midterm">Midterm</option>
                <option value="final">Final</option>
                <option value="quiz">Quiz</option>
                <option value="assignment">Assignment</option>
              </select>
            </div>
            <Input
              label="Room"
              value={formData.room}
              onChange={(e) => setFormData({ ...formData, room: e.target.value })}
              placeholder="e.g., Room 204"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            />
            <Input
              label="Time"
              type="time"
              value={formData.time}
              onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Duration (minutes)"
              type="number"
              value={formData.duration}
              onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) || 0 })}
            />
            <Input
              label="Total Marks"
              type="number"
              value={formData.totalMarks}
              onChange={(e) => setFormData({ ...formData, totalMarks: parseInt(e.target.value) || 0 })}
            />
          </div>
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={() => setShowCreateModal(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleCreate} disabled={!formData.title || !formData.courseId || !formData.date}>
              <CheckCircle className="w-4 h-4 mr-2" />
              Schedule Exam
            </Button>
          </div>
        </div>
      </Modal>

      {/* Details Modal */}
      <Modal isOpen={showSeatPlanModal} onClose={() => setShowSeatPlanModal(false)} title="Exam Details">
        {selectedExam && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <h3 className="font-semibold text-slate-900 dark:text-white">{selectedExam.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{selectedExam.courseName}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20">
                <p className="text-xs text-slate-500">Date</p>
                <p className="font-semibold text-slate-900 dark:text-white">{selectedExam.date}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20">
                <p className="text-xs text-slate-500">Time</p>
                <p className="font-semibold text-slate-900 dark:text-white">{selectedExam.time}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20">
                <p className="text-xs text-slate-500">Duration</p>
                <p className="font-semibold text-slate-900 dark:text-white">{selectedExam.duration} minutes</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20">
                <p className="text-xs text-slate-500">Total Marks</p>
                <p className="font-semibold text-slate-900 dark:text-white">{selectedExam.totalMarks}</p>
              </div>
            </div>
            {selectedExam.room && (
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <MapPin className="w-4 h-4" />
                <span>Room: {selectedExam.room}</span>
              </div>
            )}
            <div className="flex gap-3 pt-4">
              <Button variant="secondary" className="flex-1" onClick={() => setShowSeatPlanModal(false)}>Close</Button>
              <Button variant="outline" className="flex-1">
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// =========================================
// FINANCE / FEES PORTAL PAGE
// =========================================
export function FinancePage() {
  const { user } = useAuth();
  const { feeChallans, feeStructures, initiatePayment, declarePayment, verifyPayment } = useData();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Finance & Fees — Portal', noindex: true });
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedChallan, setSelectedChallan] = useState<typeof feeChallans[0] | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('bank');
  const [paymentReference, setPaymentReference] = useState('');
  const [busy, setBusy] = useState(false);

  const isStudent = user?.role === 'student';
  const isAccounts = user?.role === 'accounts' || user?.role === 'admin';
  const studentChallans = isStudent ? feeChallans.filter((c) => String(c.studentId) === String(user?.id)) : feeChallans;

  const SETTLED = ['paid'];
  const pendingTotal = studentChallans
    .filter((c) => !SETTLED.includes(c.status))
    .reduce((sum, c) => sum + c.amount, 0);
  const paidTotal = studentChallans
    .filter((c) => c.status === 'paid')
    .reduce((sum, c) => sum + (c.paidAmount || 0), 0);

  /** Step 1 — declare intent. This does NOT settle the challan. */
  const handleInitiate = async () => {
    if (!selectedChallan) return;
    setBusy(true);
    await initiatePayment(selectedChallan.id, paymentMethod);
    setBusy(false);
  };

  /** Step 2 — submit the bank reference for staff verification. */
  const handleDeclare = async () => {
    if (!selectedChallan || paymentReference.trim().length < 4) return;
    setBusy(true);
    const ok = await declarePayment(selectedChallan.id, paymentReference.trim());
    setBusy(false);
    if (ok) {
      setShowPayModal(false);
      setPaymentReference('');
    }
  };

  /** Step 3 — accounts/admin only. */
  const handleVerify = async (id: string, approved: boolean) => {
    setBusy(true);
    await verifyPayment(id, approved, undefined, approved ? undefined : 'Reference could not be matched');
    setBusy(false);
  };

  const statusVariant = (s: string) =>
    s === 'paid' ? 'success'
    : s === 'pending_verification' ? 'info'
    : s === 'failed' || s === 'overdue' ? 'error'
    : 'warning';

  const statusLabel = (s: string) => s.replace(/_/g, ' ');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {isStudent ? 'My Finance' : 'Finance Management'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            {isStudent ? 'View fee status, challans, and payment history' : 'Manage student fees and payments'}
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Pending</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">Rs. {pendingTotal.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Paid</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">Rs. {paidTotal.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total Challans</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{studentChallans.length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Overdue</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{studentChallans.filter(c => c.status === 'overdue').length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Fee Structure */}
      {isStudent && (
        <Card glass>
          <CardHeader>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Current Semester Fee Breakdown</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {feeStructures.slice(0, 1).map(fs => (
                <div key={fs.id} className="space-y-2">
                  {[
                    { label: 'Tuition Fee', amount: fs.tuitionFee },
                    { label: 'Exam Fee', amount: fs.examFee },
                    { label: 'Library Fee', amount: fs.libraryFee },
                    { label: 'Lab Fee', amount: fs.labFee },
                    { label: 'Other Fees', amount: fs.otherFees },
                  ].map(item => (
                    <div key={item.label} className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
                      <span className="text-slate-900 dark:text-white font-medium">Rs. {item.amount.toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">Total</span>
                    <span className="font-bold text-blue-600">Rs. {fs.totalFee.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Challans */}
      <Card glass>
        <CardHeader>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {isStudent ? 'My Fee Challans' : 'All Fee Challans'}
          </h3>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Challan</th>
                  {user?.role !== 'student' && <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Student</th>}
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Semester</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Amount</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Due Date</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {studentChallans.map(challan => (
                  <tr key={challan.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-6 py-3 text-sm font-medium text-slate-900 dark:text-white">#{challan.id.slice(-6).toUpperCase()}</td>
                    {user?.role !== 'student' && <td className="px-6 py-3 text-sm text-slate-600 dark:text-slate-300">{challan.studentName}</td>}
                    <td className="px-6 py-3 text-sm text-slate-600 dark:text-slate-300">Semester {challan.semester}</td>
                    <td className="px-6 py-3 text-sm font-semibold text-slate-900 dark:text-white">Rs. {challan.amount.toLocaleString()}</td>
                    <td className="px-6 py-3 text-sm text-slate-600 dark:text-slate-300">{challan.dueDate}</td>
                    <td className="px-6 py-3">
                      <Badge variant={statusVariant(challan.status)}>{statusLabel(challan.status)}</Badge>
                    </td>
                    <td className="px-6 py-3">
                      {challan.status === 'paid' ? (
                        <Button variant="ghost" size="sm">
                          <Download className="mr-1 h-4 w-4" aria-hidden="true" />
                          Receipt
                        </Button>
                      ) : challan.status === 'pending_verification' && isAccounts ? (
                        <div className="flex gap-2">
                          <Button size="sm" disabled={busy} onClick={() => void handleVerify(challan.id, true)}>
                            Approve
                          </Button>
                          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void handleVerify(challan.id, false)}>
                            Reject
                          </Button>
                        </div>
                      ) : challan.status === 'pending_verification' ? (
                        <span className="text-xs text-slate-500">Awaiting verification</span>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedChallan(challan);
                            setPaymentReference('');
                            setShowPayModal(true);
                          }}
                        >
                          Pay
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Pay Modal */}
      <Modal isOpen={showPayModal} onClose={() => setShowPayModal(false)} title="Pay Fee Challan">
        {selectedChallan && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
              <p className="text-sm text-slate-500 dark:text-slate-400">Challan #{selectedChallan.id.slice(-6).toUpperCase()}</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">Rs. {selectedChallan.amount.toLocaleString()}</p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Due: {selectedChallan.dueDate}</p>
            </div>
            {/* No payment gateway is integrated — be explicit rather than misleading. */}
            <div
              role="note"
              className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-900/20"
            >
              <p className="font-semibold text-amber-900 dark:text-amber-200">Offline payment</p>
              <p className="text-amber-800/80 dark:text-amber-300/80">
                Online card payment is not available. Deposit the amount at the designated bank, then
                enter your slip reference below. The accounts office will verify it — the challan is
                not settled until they do.
              </p>
            </div>

            <fieldset>
              <legend className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Payment method
              </legend>
              <div className="space-y-2">
                {['bank', 'cheque', 'mobile_wallet'].map((method) => (
                  <label
                    key={method}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50"
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      checked={paymentMethod === method}
                      onChange={() => setPaymentMethod(method)}
                      className="h-4 w-4 text-blue-600"
                    />
                    <span className="text-sm capitalize text-slate-900 dark:text-white">
                      {method.replace('_', ' ')}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {selectedChallan.status === 'unpaid' || selectedChallan.status === 'overdue' ? (
              <div className="flex gap-3 pt-2">
                <Button variant="secondary" className="flex-1" onClick={() => setShowPayModal(false)}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleInitiate} disabled={busy}>
                  {busy ? 'Working…' : 'Mark as paying'}
                </Button>
              </div>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="pay-ref"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Bank slip / transaction reference
                  </label>
                  <input
                    id="pay-ref"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="e.g. HBL-2026-889201"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <p className="mt-1 text-xs text-slate-500">Minimum 4 characters.</p>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button variant="secondary" className="flex-1" onClick={() => setShowPayModal(false)}>
                    Cancel
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={handleDeclare}
                    disabled={busy || paymentReference.trim().length < 4}
                  >
                    <CheckCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                    {busy ? 'Submitting…' : 'Submit for verification'}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

// =========================================
// LIBRARY PORTAL PAGE
// =========================================
export function LibraryPage() {
  const { user } = useAuth();
  const { books, borrowedBooks, borrowBook, returnBook } = useData();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Library — Portal', noindex: true });
  const [searchQuery, setSearchQuery] = useState('');
  const [showBorrowModal, setShowBorrowModal] = useState(false);
  const [selectedBook, setSelectedBook] = useState<typeof books[0] | null>(null);

  const studentBorrowed = user?.role === 'student' ? borrowedBooks.filter(b => String(b.studentId) === String(user?.id)) : borrowedBooks;
  
  const filteredBooks = books.filter(b => 
    b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            University Library
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Browse books, borrow, and manage your library account</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total Books</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{books.length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Available</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{books.reduce((acc, b) => acc + b.availableCopies, 0)}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">My Borrowed</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{studentBorrowed.filter(b => b.status === 'borrowed').length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Overdue</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{studentBorrowed.filter(b => b.status === 'overdue').length}</p>
          </CardContent>
        </Card>
      </div>

      {/* My Borrowed Books */}
      {user?.role === 'student' && studentBorrowed.length > 0 && (
        <Card glass>
          <CardHeader>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">My Borrowed Books</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {studentBorrowed.map(book => (
                <div key={book.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <div>
                    <h4 className="font-medium text-slate-900 dark:text-white">{book.bookTitle}</h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Issued: {book.issueDate} • Due: {book.dueDate}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={book.status === 'borrowed' ? 'success' : book.status === 'overdue' ? 'error' : 'default'}>
                      {book.status}
                    </Badge>
                    {book.status !== 'returned' && (
                      <Button size="sm" variant="outline" onClick={() => returnBook(book.id)}>
                        Return
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search */}
      <Card glass>
        <CardHeader>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Book Catalogue</h3>
        </CardHeader>
        <CardContent>
          <input
            type="text"
            placeholder="Search by title, author, or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/20 outline-none"
          />
        </CardContent>
      </Card>

      {/* Books Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredBooks.map(book => (
          <Card key={book.id} glass>
            <CardContent className="pt-4">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-red-500 to-pink-600 flex items-center justify-center text-white font-bold">
                  📚
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-slate-900 dark:text-white truncate">{book.title}</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{book.author}</p>
                  <p className="text-xs text-slate-400 mt-1">{book.category}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs">
                    <span className="text-emerald-600">{book.availableCopies} available</span>
                    <span className="text-slate-400">• {book.totalCopies} total</span>
                  </div>
                  <div className="mt-3">
                    <Button 
                      size="sm" 
                      onClick={() => { setSelectedBook(book); setShowBorrowModal(true); }}
                      disabled={book.availableCopies === 0}
                      className="w-full"
                    >
                      {book.availableCopies > 0 ? 'Borrow Book' : 'Not Available'}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredBooks.length === 0 && (
        <div className="text-center py-12">
          <p className="text-slate-500 dark:text-slate-400">No books found</p>
        </div>
      )}

      {/* Borrow Modal */}
      <Modal isOpen={showBorrowModal} onClose={() => setShowBorrowModal(false)} title="Borrow Book">
        {selectedBook && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
              <h4 className="font-medium text-slate-900 dark:text-white">{selectedBook.title}</h4>
              <p className="text-sm text-slate-500 dark:text-slate-400">by {selectedBook.author}</p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">Available copies: {selectedBook.availableCopies}</p>
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-300">
              <p>• Loan period: 14 days</p>
              <p>• Late fee: Rs. 10 per day</p>
              <p>• Max 3 books at a time</p>
            </div>
            <div className="flex gap-3 pt-4">
              <Button variant="secondary" className="flex-1" onClick={() => setShowBorrowModal(false)}>Cancel</Button>
              <Button
                className="flex-1"
                onClick={async () => {
                  const ok = await borrowBook(selectedBook.id);
                  if (ok) setShowBorrowModal(false);
                }}
              >
                Confirm Borrow
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
