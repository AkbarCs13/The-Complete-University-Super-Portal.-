import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import api from '@/services/api';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Plus, Clock, FileText, Upload, CheckCircle, AlertCircle, Search, Eye, Edit2 } from 'lucide-react';

export function AssignmentsPage() {
  const { user } = useAuth();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Assignments — Portal', noindex: true });
  const { assignments, courses, addAssignment, submitAssignment, gradeSubmission, showToast } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<typeof assignments[0] | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<typeof assignments[0]['submissions'][0] | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    courseId: '',
    description: '',
    dueDate: '',
    totalMarks: 100,
  });
  const [busy, setBusy] = useState(false);
  const [submitData, setSubmitData] = useState<{
    fileName: string;
    comments: string;
    file: File | null;
  }>({
    fileName: '',
    comments: '',
    file: null,
  });
  const [gradeData, setGradeData] = useState({
    grade: 0,
    feedback: '',
  });

  const isTeacher = user?.role === 'teacher';
  const isStudent = user?.role === 'student';

  const filteredAssignments = assignments.filter(assignment => {
    const matchesSearch = assignment.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         assignment.courseName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || assignment.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getDaysLeft = (dueDate: string) => {
    const due = new Date(dueDate);
    const now = new Date();
    const diff = due.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const handleCreate = () => {
    const course = courses.find(c => c.id === formData.courseId);
    if (!course) {
      showToast('Please select a course', 'error');
      return;
    }
    addAssignment({
      ...formData,
      courseName: course.name,
      status: 'open',
    });
    setShowCreateModal(false);
    resetForm();
  };

  /** Real upload: push the file to the backend, then register the submission. */
  const handleSubmit = async () => {
    if (!selectedAssignment) return;
    setBusy(true);
    try {
      let fileName = submitData.fileName || 'submission.pdf';
      if (submitData.file) {
        const uploaded = await api.uploadFile(submitData.file, 'assignment-submission', selectedAssignment.id);
        fileName = uploaded.originalName;
      }
      const ok = await submitAssignment(selectedAssignment.id, {
        fileName,
        comments: submitData.comments,
      });
      if (ok) {
        setShowSubmitModal(false);
        setSubmitData({ fileName: '', comments: '', file: null });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleGrade = () => {
    if (!selectedAssignment || !selectedSubmission) return;
    gradeSubmission(selectedAssignment.id, selectedSubmission.id, gradeData.grade, gradeData.feedback);
    setShowGradeModal(false);
    setGradeData({ grade: 0, feedback: '' });
  };

  const openSubmitModal = (assignment: typeof assignments[0]) => {
    setSelectedAssignment(assignment);
    setShowSubmitModal(true);
  };

  const openViewModal = (assignment: typeof assignments[0]) => {
    setSelectedAssignment(assignment);
    setShowViewModal(true);
  };

  const openGradeModal = (assignment: typeof assignments[0], submission: typeof assignments[0]['submissions'][0]) => {
    setSelectedAssignment(assignment);
    setSelectedSubmission(submission);
    setGradeData({
      grade: submission.grade || 0,
      feedback: submission.feedback || '',
    });
    setShowGradeModal(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      courseId: '',
      description: '',
      dueDate: '',
      totalMarks: 100,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Assignments
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            {isTeacher ? 'Create and manage assignments' : 'View and submit your assignments'}
          </p>
        </div>
        {isTeacher && (
          <Button size="sm" onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Assignment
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
                placeholder="Search assignments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white"
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{assignments.length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Open</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{assignments.filter(a => a.status === 'open').length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Submissions</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{assignments.reduce((acc, a) => acc + a.submissions.length, 0)}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">Pending</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{assignments.reduce((acc, a) => acc + a.submissions.filter(s => s.status === 'pending').length, 0)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Assignment List */}
      <div className="space-y-4">
        {filteredAssignments.map((assignment) => {
          const daysLeft = getDaysLeft(assignment.dueDate);
          // Only the logged-in student's own submission for this assignment.
          const mySubmission = assignment.submissions.find(s => String(s.studentId) === String(user?.id));
          
          return (
            <Card key={assignment.id} glass>
              <CardContent className="py-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      daysLeft <= 3 ? 'bg-red-100 dark:bg-red-900/30' :
                      daysLeft <= 7 ? 'bg-amber-100 dark:bg-amber-900/30' :
                      'bg-blue-100 dark:bg-blue-900/30'
                    }`}>
                      <FileText className={`w-6 h-6 ${
                        daysLeft <= 3 ? 'text-red-600' :
                        daysLeft <= 7 ? 'text-amber-600' :
                        'text-blue-600'
                      }`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{assignment.title}</h3>
                        <Badge variant={assignment.status === 'open' ? 'success' : 'default'}>{assignment.status}</Badge>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{assignment.courseName}</p>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">{assignment.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="text-sm">
                      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 mb-1">
                        <Clock className="w-4 h-4" />
                        <span>Due: {assignment.dueDate}</span>
                      </div>
                      <div className={`flex items-center gap-1 ${
                        daysLeft <= 3 ? 'text-red-600' : daysLeft <= 7 ? 'text-amber-600' : 'text-emerald-600'
                      }`}>
                        {daysLeft <= 3 && <AlertCircle className="w-4 h-4" />}
                        <span className="font-medium">
                          {daysLeft > 0 ? `${daysLeft} days left` : daysLeft === 0 ? 'Due today' : 'Overdue'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" onClick={() => openViewModal(assignment)}>
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </Button>
                      
                      {isStudent && assignment.status === 'open' && !mySubmission && (
                        <Button size="sm" onClick={() => openSubmitModal(assignment)}>
                          <Upload className="w-4 h-4 mr-1" />
                          Submit
                        </Button>
                      )}
                      
                      {isStudent && mySubmission && (
                        <Badge variant={mySubmission.status === 'graded' ? 'success' : 'warning'}>
                          {mySubmission.status === 'graded' ? `Graded: ${mySubmission.grade}/${assignment.totalMarks}` : 'Submitted'}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Teacher: Submissions */}
                {isTeacher && assignment.submissions.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                      Submissions ({assignment.submissions.length})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {assignment.submissions.map((submission) => (
                        <div key={submission.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">{submission.studentName}</p>
                            <p className="text-xs text-slate-500">{submission.submittedAt}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {submission.status === 'graded' ? (
                              <Badge variant="success">{submission.grade}/{assignment.totalMarks}</Badge>
                            ) : (
                              <Button variant="outline" size="sm" onClick={() => openGradeModal(assignment, submission)}>
                                <Edit2 className="w-3 h-3 mr-1" />
                                Grade
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
        
        {filteredAssignments.length === 0 && (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-400">No assignments found</p>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal isOpen={showCreateModal} onClose={() => { setShowCreateModal(false); resetForm(); }} title="Create Assignment" size="lg">
        <div className="space-y-4">
          <Input
            label="Title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Assignment title"
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Course</label>
            <select
              value={formData.courseId}
              onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">Select course</option>
              {courses.map(course => (
                <option key={course.id} value={course.id}>{course.name} ({course.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
              placeholder="Assignment instructions..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Due Date"
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
            />
            <Input
              label="Total Marks"
              type="number"
              value={formData.totalMarks}
              onChange={(e) => setFormData({ ...formData, totalMarks: parseInt(e.target.value) || 0 })}
            />
          </div>
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={() => { setShowCreateModal(false); resetForm(); }}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleCreate} disabled={!formData.title || !formData.courseId || !formData.dueDate}>
              <CheckCircle className="w-4 h-4 mr-2" />
              Create Assignment
            </Button>
          </div>
        </div>
      </Modal>

      {/* Submit Modal */}
      <Modal isOpen={showSubmitModal} onClose={() => setShowSubmitModal(false)} title="Submit Assignment">
        {selectedAssignment && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
              <h4 className="font-medium text-slate-900 dark:text-white">{selectedAssignment.title}</h4>
              <p className="text-sm text-slate-500 dark:text-slate-400">{selectedAssignment.courseName}</p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Due: {selectedAssignment.dueDate}</p>
            </div>
            <div>
              <label htmlFor="assignment-file" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Upload File
              </label>
              <label
                htmlFor="assignment-file"
                className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 p-6 text-center transition-colors hover:border-blue-500 dark:border-slate-600"
              >
                <Upload className="mx-auto mb-3 h-10 w-10 text-slate-400" aria-hidden="true" />
                {submitData.file ? (
                  <p className="text-sm font-medium text-blue-600 dark:text-blue-400">{submitData.file.name}</p>
                ) : (
                  <>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Click to choose a file
                    </p>
                    <p className="mt-1 text-xs text-slate-400">PDF, DOC, DOCX, ZIP up to 5MB</p>
                  </>
                )}
                <input
                  id="assignment-file"
                  type="file"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setSubmitData((prev) => ({ ...prev, file, fileName: file ? file.name : prev.fileName }));
                  }}
                />
              </label>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Comments (Optional)</label>
              <textarea
                value={submitData.comments}
                onChange={(e) => setSubmitData({ ...submitData, comments: e.target.value })}
                rows={3}
                className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
                placeholder="Add any comments..."
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button variant="secondary" className="flex-1" onClick={() => setShowSubmitModal(false)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={handleSubmit} disabled={busy}>
                <CheckCircle className="w-4 h-4 mr-2" />
                {busy ? 'Submitting…' : 'Submit'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Grade Modal */}
      <Modal isOpen={showGradeModal} onClose={() => setShowGradeModal(false)} title="Grade Submission">
        {selectedAssignment && selectedSubmission && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium text-slate-900 dark:text-white">{selectedSubmission.studentName}</p>
                <Badge variant="info">{selectedSubmission.fileName}</Badge>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Submitted: {selectedSubmission.submittedAt}</p>
            </div>
            <Input
              label={`Grade (out of ${selectedAssignment.totalMarks})`}
              type="number"
              value={gradeData.grade}
              onChange={(e) => setGradeData({ ...gradeData, grade: parseInt(e.target.value) || 0 })}
              min={0}
              max={selectedAssignment.totalMarks}
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Feedback</label>
              <textarea
                value={gradeData.feedback}
                onChange={(e) => setGradeData({ ...gradeData, feedback: e.target.value })}
                rows={4}
                className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
                placeholder="Provide feedback..."
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button variant="secondary" className="flex-1" onClick={() => setShowGradeModal(false)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={handleGrade}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Submit Grade
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* View Modal */}
      <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Assignment Details" size="lg">
        {selectedAssignment && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="info">{selectedAssignment.courseName}</Badge>
                <Badge variant={selectedAssignment.status === 'open' ? 'success' : 'default'}>{selectedAssignment.status}</Badge>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedAssignment.title}</h3>
            </div>
            
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <p className="text-slate-600 dark:text-slate-300">{selectedAssignment.description}</p>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-center">
                <p className="text-2xl font-bold text-blue-600">{selectedAssignment.totalMarks}</p>
                <p className="text-xs text-slate-500">Total Marks</p>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-center">
                <p className="text-2xl font-bold text-emerald-600">{selectedAssignment.submissions.length}</p>
                <p className="text-xs text-slate-500">Submissions</p>
              </div>
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-center">
                <p className="text-2xl font-bold text-amber-600">{getDaysLeft(selectedAssignment.dueDate)}</p>
                <p className="text-xs text-slate-500">Days Left</p>
              </div>
            </div>
            
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <Clock className="w-4 h-4" />
                <span>Due Date: {selectedAssignment.dueDate}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
