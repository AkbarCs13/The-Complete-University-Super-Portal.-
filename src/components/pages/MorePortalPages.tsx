import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Building2, FileText, Download, Send, MessageSquare, Clock, CheckCircle } from 'lucide-react';
import api from '@/services/api';
import { useApiResource } from '@/hooks/useApiResource';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { AsyncBoundary, CardGridSkeleton, EmptyState } from '@/components/ui/AsyncStates';

interface DocumentRecord {
  id: string;
  name: string;
  type: string;
  status: string;
  endpoint?: string;
  date?: string;
  challanId?: string;
}

// =========================================
// HOSTEL PAGE
// =========================================
export function HostelPage() {
  const { user } = useAuth();
  const { hostels, hostelApplications, applyHostel } = useData();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Hostel — Portal', noindex: true });
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [formData, setFormData] = useState({
    hostelId: '',
    roomType: 'double' as 'single' | 'double' | 'triple',
  });

  const isStudent = user?.role === 'student';
  const myApplication = isStudent ? hostelApplications.find(a => String(a.studentId) === String(user?.id)) : null;

  const handleApply = async () => {
    const ok = await applyHostel(formData.hostelId, formData.roomType);
    if (ok) setShowApplyModal(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Hostel Portal</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Hostel information, applications, and room allocation</p>
      </div>

      {/* My Application */}
      {isStudent && myApplication && (
        <Card glass>
          <CardHeader>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">My Hostel Application</h3>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Status</p>
                <Badge variant={
                  myApplication.status === 'allocated' ? 'success' :
                  myApplication.status === 'pending' ? 'warning' :
                  myApplication.status === 'rejected' ? 'error' : 'info'
                } className="mt-1">{myApplication.status}</Badge>
              </div>
              {myApplication.allocatedRoom && (
                <div className="text-right">
                  <p className="text-sm text-slate-500 dark:text-slate-400">Allocated Room</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{myApplication.allocatedRoom}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Hostel Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {hostels.map(hostel => (
          <Card key={hostel.id} glass>
            <CardContent className="py-4">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  hostel.type === 'boys' ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-pink-100 dark:bg-pink-900/30'
                }`}>
                  <Building2 className={hostel.type === 'boys' ? 'text-blue-600' : 'text-pink-600'} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{hostel.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{hostel.type} Hostel</p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Total Rooms</span>
                  <span className="font-medium text-slate-900 dark:text-white">{hostel.totalRooms}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Available</span>
                  <span className="font-medium text-emerald-600">{hostel.availableRooms}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Monthly Fee</span>
                  <span className="font-medium text-slate-900 dark:text-white">Rs. {hostel.monthlyFee.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Warden</span>
                  <span className="font-medium text-slate-900 dark:text-white">{hostel.warden}</span>
                </div>
                {isStudent && !myApplication && (
                  <Button size="sm" className="w-full mt-2" onClick={() => { setFormData({ ...formData, hostelId: hostel.id }); setShowApplyModal(true); }}>
                    Apply Now
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Apply Modal */}
      <Modal isOpen={showApplyModal} onClose={() => setShowApplyModal(false)} title="Apply for Hostel">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Room Type</label>
            <select
              value={formData.roomType}
              onChange={(e) => setFormData({ ...formData, roomType: e.target.value as 'single' | 'double' | 'triple' })}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5"
            >
              <option value="single">Single Sharing</option>
              <option value="double">Double Sharing</option>
              <option value="triple">Triple Sharing</option>
            </select>
          </div>
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={() => setShowApplyModal(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleApply}>
              <Send className="w-4 h-4 mr-2" />
              Submit Application
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// =========================================
// ADMISSION PAGE
// =========================================
export function AdmissionPage() {
  const { user } = useAuth();
  const { admissionApplications, updateAdmissionApplication } = useData();
  // Private staff screen — never indexable.
  useDocumentHead({ title: 'Admissions — Portal', noindex: true });
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState<typeof admissionApplications[0] | null>(null);

  const isOfficer = user?.role === 'admission_officer' || user?.role === 'admin';

  const stats = {
    total: admissionApplications.length,
    submitted: admissionApplications.filter(a => a.status === 'submitted').length,
    under_review: admissionApplications.filter(a => a.status === 'under_review').length,
    offered: admissionApplications.filter(a => a.status === 'offered').length,
    confirmed: admissionApplications.filter(a => a.status === 'confirmed').length,
  };

  const handleUpdateStatus = (id: string, status: typeof admissionApplications[0]['status']) => {
    updateAdmissionApplication(id, { status });
    setShowReviewModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Admissions Portal</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage admission applications and merit lists</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.total}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Submitted</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{stats.submitted}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Under Review</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{stats.under_review}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Offered</p>
            <p className="text-2xl font-bold text-purple-600 mt-1">{stats.offered}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Confirmed</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.confirmed}</p>
          </CardContent>
        </Card>
      </div>

      {/* Applications */}
      <Card glass>
        <CardHeader>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Applications</h3>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Applicant</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Program</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Previous Qualification</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Marks %</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 px-6 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {admissionApplications.map(app => (
                  <tr key={app.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-6 py-3">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{app.applicantName}</p>
                      <p className="text-xs text-slate-500">{app.email}</p>
                    </td>
                    <td className="px-6 py-3 text-sm text-slate-600 dark:text-slate-300">{app.program}</td>
                    <td className="px-6 py-3 text-sm text-slate-600 dark:text-slate-300">
                      {app.previousQualification}
                      <p className="text-xs text-slate-500">{app.previousInstitution}</p>
                    </td>
                    <td className="px-6 py-3 text-sm font-semibold text-slate-900 dark:text-white">{app.marksPercentage}%</td>
                    <td className="px-6 py-3">
                      <Badge variant={
                        app.status === 'confirmed' ? 'success' :
                        app.status === 'offered' ? 'info' :
                        app.status === 'rejected' ? 'error' :
                        app.status === 'under_review' ? 'warning' : 'default'
                      }>{app.status.replace('_', ' ')}</Badge>
                    </td>
                    <td className="px-6 py-3">
                      {isOfficer && (
                        <Button size="sm" variant="outline" onClick={() => { setSelectedApp(app); setShowReviewModal(true); }}>
                          Review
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

      {/* Review Modal */}
      <Modal isOpen={showReviewModal} onClose={() => setShowReviewModal(false)} title="Review Application" size="lg">
        {selectedApp && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <h4 className="font-semibold text-slate-900 dark:text-white">{selectedApp.applicantName}</h4>
              <p className="text-sm text-slate-500 dark:text-slate-400">{selectedApp.email} • {selectedApp.phone}</p>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <p className="text-xs text-slate-500">Program</p>
                  <p className="font-medium text-slate-900 dark:text-white">{selectedApp.program}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Marks %</p>
                  <p className="font-medium text-slate-900 dark:text-white">{selectedApp.marksPercentage}%</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Previous Qualification</p>
                  <p className="font-medium text-slate-900 dark:text-white">{selectedApp.previousQualification}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Merit Position</p>
                  <p className="font-medium text-slate-900 dark:text-white">#{selectedApp.meritPosition || 'N/A'}</p>
                </div>
              </div>
            </div>
            {isOfficer && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Update Status</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['under_review', 'shortlisted', 'merit_list', 'offered', 'confirmed', 'rejected'] as const).map(status => (
                    <Button
                      key={status}
                      size="sm"
                      variant={selectedApp.status === status ? 'primary' : 'secondary'}
                      onClick={() => handleUpdateStatus(selectedApp.id, status)}
                    >
                      {status.replace('_', ' ')}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

// =========================================
// DOCUMENTS PAGE
// =========================================
const DOC_ICONS: Record<string, string> = {
  ID: '🎓',
  Certificate: '📜',
  Transcript: '📋',
  Receipt: '💳',
};

export function DocumentsPage() {
  const { showToast } = useData();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Documents — Portal', noindex: true });

  const { data: documents, loading, error, refetch } = useApiResource<DocumentRecord[]>(
    () => api.getMyDocuments(),
    [],
    { initialData: [] }
  );

  /** Routes each document type to the real server-generated PDF endpoint. */
  const handleDownload = async (doc: DocumentRecord) => {
    setDownloadingId(doc.id);
    try {
      if (doc.type === 'Transcript') {
        await api.downloadTranscript();
      } else if (doc.type === 'Receipt' && doc.challanId) {
        await api.downloadFeeReceipt(doc.challanId);
      } else if (doc.type === 'Certificate') {
        await api.downloadEnrollmentCertificate();
      } else {
        showToast('This document has no PDF export yet.', 'warning');
        setDownloadingId(null);
        return;
      }
      showToast(`${doc.name} downloaded`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Download failed', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">My Documents</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Download and manage your official documents</p>
      </div>

      <AsyncBoundary
        loading={loading}
        error={error}
        isEmpty={!documents?.length}
        onRetry={refetch}
        skeleton={<CardGridSkeleton count={4} />}
        emptyState={
          <EmptyState
            icon={FileText}
            title="No documents available"
            description="Official documents appear here once your enrolment and results are processed."
          />
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(documents ?? []).map((doc) => (
            <Card key={doc.id} glass>
              <CardContent className="pt-4">
                <div className="mb-3 flex items-start justify-between">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-2xl"
                    aria-hidden="true"
                  >
                    {DOC_ICONS[doc.type] ?? '📄'}
                  </div>
                  <Badge variant={doc.status === 'ready' ? 'success' : 'warning'}>{doc.status}</Badge>
                </div>
                <h2 className="font-semibold text-slate-900 dark:text-white">{doc.name}</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {doc.type}
                  {doc.date ? ` · ${new Date(doc.date).toLocaleDateString()}` : ''}
                </p>
                <div className="mt-4 flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="flex-1"
                    disabled={doc.status !== 'ready' || downloadingId === doc.id}
                    onClick={() => void handleDownload(doc)}
                  >
                    <Download className="mr-1 h-4 w-4" aria-hidden="true" />
                    {downloadingId === doc.id ? 'Preparing…' : 'Download'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </AsyncBoundary>
    </div>
  );
}

// =========================================
// SUPPORT TICKETS PAGE
// =========================================
export function TicketsPage() {
  const { user } = useAuth();
  const { supportTickets, addTicket, addTicketReply, updateTicketStatus } = useData();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Support Tickets — Portal', noindex: true });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<typeof supportTickets[0] | null>(null);
  const [replyText, setReplyText] = useState('');
  const [formData, setFormData] = useState({
    subject: '',
    description: '',
    category: 'technical' as 'academic' | 'technical' | 'financial' | 'administrative' | 'other',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
  });

  const isStaff = user?.role === 'admin' || user?.role === 'hod';
  const myTickets = user?.role === 'student'
    ? supportTickets.filter(t => String(t.userId) === String(user?.id))
    : supportTickets;

  const handleCreate = () => {
    addTicket({
      // userId is derived from the authenticated token on the backend.
      userName: user?.name || 'User',
      subject: formData.subject,
      description: formData.description,
      category: formData.category,
      priority: formData.priority,
      status: 'open',
    });
    setShowCreateModal(false);
    setFormData({ subject: '', description: '', category: 'technical', priority: 'medium' });
  };

  const handleReply = async () => {
    if (!selectedTicket || !replyText.trim()) return;
    const ok = await addTicketReply(selectedTicket.id, replyText.trim());
    if (ok) setReplyText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Support Center</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Get help with your queries and track ticket status</p>
        </div>
        <Button size="sm" onClick={() => setShowCreateModal(true)}>
          <MessageSquare className="w-4 h-4 mr-2" />
          New Ticket
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Open</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{myTickets.filter(t => t.status === 'open').length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">In Progress</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{myTickets.filter(t => t.status === 'in_progress').length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Resolved</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{myTickets.filter(t => t.status === 'resolved').length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{myTickets.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tickets List */}
      <div className="space-y-3">
        {myTickets.map(ticket => (
          <Card key={ticket.id} glass>
            <CardContent className="py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white">{ticket.subject}</h3>
                    <Badge variant={
                      ticket.priority === 'urgent' ? 'error' :
                      ticket.priority === 'high' ? 'warning' :
                      ticket.priority === 'medium' ? 'info' : 'default'
                    }>{ticket.priority}</Badge>
                    <Badge variant={
                      ticket.status === 'resolved' ? 'success' :
                      ticket.status === 'closed' ? 'default' :
                      ticket.status === 'in_progress' ? 'warning' : 'info'
                    }>{ticket.status.replace('_', ' ')}</Badge>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{ticket.description}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                    <span>#{ticket.id.slice(-6).toUpperCase()}</span>
                    <span>Category: {ticket.category}</span>
                    <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                    <span>{ticket.replies.length} replies</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => { setSelectedTicket(ticket); setShowDetailModal(true); }}>
                    View
                  </Button>
                  {isStaff && ticket.status === 'open' && (
                    <Button size="sm" onClick={() => updateTicketStatus(ticket.id, 'in_progress')}>
                      Take
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {myTickets.length === 0 && (
          <div className="text-center py-12">
            <MessageSquare className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-400">No tickets found</p>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create Support Ticket" size="lg">
        <div className="space-y-4">
          <Input
            label="Subject"
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            placeholder="Brief description of your issue"
          />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as typeof formData.category })}
                className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5"
              >
                <option value="technical">Technical</option>
                <option value="academic">Academic</option>
                <option value="financial">Financial</option>
                <option value="administrative">Administrative</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as typeof formData.priority })}
                className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={5}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5"
              placeholder="Describe your issue in detail..."
            />
          </div>
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={() => setShowCreateModal(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleCreate} disabled={!formData.subject || !formData.description}>
              <Send className="w-4 h-4 mr-2" />
              Submit Ticket
            </Button>
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title={`Ticket #${selectedTicket?.id.slice(-6).toUpperCase()}`} size="lg">
        {selectedTicket && (
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">{selectedTicket.subject}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">{selectedTicket.description}</p>
            </div>
            <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
              <h4 className="font-medium text-slate-900 dark:text-white mb-3">Conversation</h4>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {selectedTicket.replies.length === 0 ? (
                  <p className="text-sm text-slate-500 italic">No replies yet</p>
                ) : (
                  selectedTicket.replies.map(reply => (
                    <div key={reply.id} className={`p-3 rounded-xl ${reply.isStaff ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800' : 'bg-slate-50 dark:bg-slate-800/50'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-900 dark:text-white">{reply.authorName}</span>
                        <span className="text-xs text-slate-500">{new Date(reply.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300">{reply.content}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your reply..."
                  className="flex-1 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                />
                <Button size="sm" onClick={handleReply} disabled={!replyText}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// =========================================
// RESEARCH PORTAL PAGE
// =========================================
export function ResearchPage() {
  const { user } = useAuth();
  const { researchProfiles } = useData();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Research — Portal', noindex: true });

  const myResearch = user?.role === 'student'
    ? researchProfiles.find(r => String(r.studentId) === String(user?.id))
    : researchProfiles[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Research Portal</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Manage research work, publications, and milestones</p>
      </div>

      {myResearch ? (
        <>
          {/* Research Overview */}
          <Card glass>
            <CardContent className="pt-4">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">{myResearch.topic}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Supervisor: {myResearch.supervisorName}</p>
                  <p className="text-xs text-slate-400 mt-1">Started: {myResearch.startDate} • Expected: {myResearch.expectedCompletion}</p>
                </div>
                <Badge variant={
                  myResearch.proposalStatus === 'in_progress' ? 'info' :
                  myResearch.proposalStatus === 'approved' ? 'success' : 'warning'
                }>{myResearch.proposalStatus}</Badge>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-center">
                  <p className="text-2xl font-bold text-blue-600">{myResearch.milestones.filter(m => m.status === 'completed').length}</p>
                  <p className="text-xs text-slate-500">Completed</p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-center">
                  <p className="text-2xl font-bold text-amber-600">{myResearch.milestones.filter(m => m.status === 'in_progress').length}</p>
                  <p className="text-xs text-slate-500">In Progress</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-center">
                  <p className="text-2xl font-bold text-emerald-600">{myResearch.publications.length}</p>
                  <p className="text-xs text-slate-500">Publications</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Milestones */}
          <Card glass>
            <CardHeader>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Research Milestones</h3>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {myResearch.milestones.map((milestone, idx) => (
                  <div key={milestone.id} className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      milestone.status === 'completed' ? 'bg-emerald-500 text-white' :
                      milestone.status === 'in_progress' ? 'bg-amber-500 text-white' : 'bg-slate-300 text-slate-500'
                    }`}>
                      {milestone.status === 'completed' ? <CheckCircle className="w-4 h-4" /> : idx + 1}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-slate-900 dark:text-white">{milestone.title}</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Due: {milestone.dueDate}
                        {milestone.completedDate && ` • Completed: ${milestone.completedDate}`}
                      </p>
                    </div>
                    <Badge variant={
                      milestone.status === 'completed' ? 'success' :
                      milestone.status === 'in_progress' ? 'warning' : 'default'
                    }>{milestone.status}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Publications */}
          <Card glass>
            <CardHeader>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Publications</h3>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {myResearch.publications.map(pub => (
                  <div key={pub.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-medium text-slate-900 dark:text-white">{pub.title}</h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{pub.venue} • {pub.year}</p>
                      </div>
                      <Badge variant={pub.status === 'published' ? 'success' : 'info'}>{pub.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card glass>
          <CardContent className="py-12 text-center">
            <p className="text-slate-500 dark:text-slate-400">No research profile found</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// =========================================
// CALENDAR PAGE
// =========================================
export function CalendarPage() {
  const { calendarEvents } = useData();
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const monthName = new Date(currentYear, currentMonth).toLocaleString('default', { month: 'long' });

  const calendarDays = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);

  const getEventsForDay = (day: number) => {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return calendarEvents.filter(e => e.date === dateStr);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Academic Calendar</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Important dates, events, and academic schedule</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card glass className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{monthName} {currentYear}</h3>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => {
                  if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(currentYear - 1); }
                  else setCurrentMonth(currentMonth - 1);
                }}>←</Button>
                <Button size="sm" variant="ghost" onClick={() => { setCurrentMonth(today.getMonth()); setCurrentYear(today.getFullYear()); }}>Today</Button>
                <Button size="sm" variant="ghost" onClick={() => {
                  if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(currentYear + 1); }
                  else setCurrentMonth(currentMonth + 1);
                }}>→</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                <div key={d} className="text-center text-xs font-medium text-slate-500 py-2">{d}</div>
              ))}
              {calendarDays.map((day, idx) => {
                if (!day) return <div key={idx} />;
                const events = getEventsForDay(day);
                const isToday = day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
                return (
                  <div key={idx} className={`aspect-square p-1 rounded-lg border ${
                    isToday ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-200 dark:border-slate-700'
                  } hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer`}>
                    <div className={`text-xs font-medium ${isToday ? 'text-blue-600' : 'text-slate-700 dark:text-slate-300'}`}>{day}</div>
                    {events.length > 0 && (
                      <div className="mt-1 space-y-0.5">
                        {events.slice(0, 2).map(ev => (
                          <div key={ev.id} className={`text-[9px] px-1 py-0.5 rounded truncate ${
                            ev.type === 'exam' ? 'bg-red-100 dark:bg-red-900/30 text-red-600' :
                            ev.type === 'holiday' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' :
                            'bg-blue-100 dark:bg-blue-900/30 text-blue-600'
                          }`}>{ev.title}</div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card glass>
          <CardHeader>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Upcoming Events</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {calendarEvents.slice(0, 8).map(event => (
                <div key={event.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border-l-4 border-blue-500">
                  <h4 className="font-medium text-slate-900 dark:text-white text-sm">{event.title}</h4>
                  <div className="flex items-center gap-2 mt-1 text-xs">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span className="text-slate-500">{event.date}</span>
                    <Badge variant={
                      event.type === 'exam' ? 'error' :
                      event.type === 'holiday' ? 'success' : 'info'
                    }>{event.type}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
