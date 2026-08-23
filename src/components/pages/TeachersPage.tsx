import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { EmptyState, TableSkeleton, AsyncBoundary } from '@/components/ui/AsyncStates';
import { Search, Plus, Edit2, Trash2, Download } from 'lucide-react';
import type { Teacher } from '@/types';

const ROLE_OPTIONS = [
  'teacher',
  'hod',
  'accounts',
  'library_officer',
  'exam_officer',
  'admission_officer',
  'hostel_officer',
  'research_officer',
] as const;

interface FormState {
  name: string;
  email: string;
  department: string;
  designation: string;
  role: (typeof ROLE_OPTIONS)[number];
  password: string;
}

const EMPTY_FORM: FormState = {
  name: '',
  email: '',
  department: '',
  designation: '',
  role: 'teacher',
  password: '',
};

export function TeachersPage() {
  const { user } = useAuth();
  // Private admin/staff screen — never indexable.
  useDocumentHead({ title: 'Teachers — Portal', noindex: true });
  const {
    teachers, loading, error, refresh,
    addTeacher, updateTeacher, deleteTeacher,
  } = useData();

  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<Teacher | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const canManage = user?.role === 'admin' || user?.role === 'hod';

  const filtered = teachers.filter((t) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      t.name?.toLowerCase().includes(q) ||
      t.email?.toLowerCase().includes(q) ||
      t.department?.toLowerCase().includes(q) ||
      t.designation?.toLowerCase().includes(q)
    );
  });

  const resetForm = () => setForm(EMPTY_FORM);

  const handleCreate = async () => {
    if (!form.name || !form.email || form.password.length < 6) return;
    setBusy(true);
    const ok = await addTeacher({
      name: form.name,
      email: form.email,
      department: form.department,
      designation: form.designation,
      role: form.role,
      password: form.password,
    } as Partial<Teacher> & { role: string; password: string });
    setBusy(false);
    if (ok) {
      setShowAdd(false);
      resetForm();
    }
  };

  const handleEdit = async () => {
    if (!selected || !form.name || !form.email) return;
    setBusy(true);
    const ok = await updateTeacher(selected.id, {
      name: form.name,
      email: form.email,
      department: form.department,
      designation: form.designation,
    } as Partial<Teacher>);
    setBusy(false);
    if (ok) {
      setShowEdit(false);
      setSelected(null);
      resetForm();
    }
  };

  const handleDelete = async (t: Teacher) => {
    if (!window.confirm(`Delete ${t.name}? This cannot be undone.`)) return;
    await deleteTeacher(t.id);
  };

  const openEdit = (t: Teacher) => {
    setSelected(t);
    setForm({
      name: t.name ?? '',
      email: t.email ?? '',
      department: t.department ?? '',
      designation: t.designation ?? '',
      role: 'teacher',
      password: '',
    });
    setShowEdit(true);
  };

  const exportCsv = () => {
    const rows = filtered.map((t) =>
      [t.name, t.email, t.department, t.designation, t.role].join(',')
    );
    const blob = new Blob([['Name,Email,Department,Designation,Role', ...rows].join('\n')], {
      type: 'text/csv',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'teachers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const roleBadge = (role?: string) => {
    if (role === 'hod') return <Badge variant="warning">HOD</Badge>;
    if (role === 'teacher') return <Badge variant="success">Teacher</Badge>;
    if (role) return <Badge variant="info">{role.replace(/_/g, ' ')}</Badge>;
    return <Badge variant="default">Faculty</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Teachers & Faculty</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Manage faculty accounts, designations and roles.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" size="sm" onClick={exportCsv} disabled={!filtered.length}>
            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            Export CSV
          </Button>
          {canManage && (
            <Button size="sm" onClick={() => { setShowAdd(true); resetForm(); }}>
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              Add Teacher
            </Button>
          )}
        </div>
      </div>

      {/* Search */}
      <Card glass>
        <CardContent className="py-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by name, email, department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border-none bg-slate-100 py-2 pl-10 pr-4 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/20 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </CardContent>
      </Card>

      <AsyncBoundary
        loading={loading}
        error={error}
        onRetry={refresh}
        skeleton={<TableSkeleton rows={5} cols={4} />}
        isEmpty={!filtered.length}
        emptyState={
          <EmptyState
            icon={Search}
            title={search ? 'No teachers match your search' : 'No teachers yet'}
            description={canManage ? 'Use "Add Teacher" to create the first faculty account.' : undefined}
          />
        }
      >
        <Card glass>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Department</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Designation</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Role</th>
                    {canManage && <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-400">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {filtered.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-medium text-white">
                            {t.avatar || t.name?.slice(0, 2).toUpperCase() || '?'}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900 dark:text-white">{t.name}</p>
                            <p className="truncate text-xs text-slate-500">{t.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-sm text-slate-600 dark:text-slate-300">{t.department || '—'}</td>
                      <td className="px-6 py-3 text-sm text-slate-600 dark:text-slate-300">{t.designation || '—'}</td>
                      <td className="px-6 py-3">{roleBadge(t.role)}</td>
                      {canManage && (
                        <td className="px-6 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openEdit(t)}
                              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-700"
                              aria-label={`Edit ${t.name}`}
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => void handleDelete(t)}
                              className="rounded-lg p-2 text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
                              aria-label={`Delete ${t.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </AsyncBoundary>

      {/* Add */}
      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Add Teacher" size="lg">
        <div className="space-y-4">
          <Input label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input
            label="Department"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            placeholder="e.g. Computer Science"
          />
          <Input
            label="Designation"
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
            placeholder="e.g. Assistant Professor"
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Role</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as FormState['role'] })}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          <Input
            label="Temporary password"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Min 6 characters"
          />
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button
              className="flex-1"
              onClick={handleCreate}
              disabled={busy || !form.name || !form.email || form.password.length < 6}
            >
              {busy ? 'Creating…' : 'Create Account'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit */}
      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Teacher">
        <div className="space-y-4">
          <Input label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          <Input label="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowEdit(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleEdit} disabled={busy || !form.name || !form.email}>
              {busy ? 'Saving…' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default TeachersPage;
