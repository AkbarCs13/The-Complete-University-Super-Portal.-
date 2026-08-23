import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Bell, Plus, Clock, AlertCircle, Info, CheckCircle } from 'lucide-react';

export function AnnouncementsPage() {
  const { user } = useAuth();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Announcements — Portal', noindex: true });
  const { announcements, addAnnouncement } = useData();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
  });

  const isAdmin = user?.role === 'admin';

  const sortedAnnouncements = [...announcements].sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const handleCreate = () => {
    addAnnouncement({
      ...formData,
      author: user?.name || 'Admin',
    });
    setShowCreateModal(false);
    setFormData({ title: '', content: '', priority: 'medium' });
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours} hours ago`;
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'medium': return <Info className="w-5 h-5 text-amber-500" />;
      default: return <CheckCircle className="w-5 h-5 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Announcements
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Stay updated with the latest news and information
          </p>
        </div>
        {isAdmin && (
          <Button size="sm" onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Announcement
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{announcements.length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">High Priority</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{announcements.filter(a => a.priority === 'high').length}</p>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">This Week</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">
              {announcements.filter(a => {
                const diff = new Date().getTime() - new Date(a.timestamp).getTime();
                return diff < 7 * 24 * 60 * 60 * 1000;
              }).length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Announcements List */}
      <div className="space-y-4">
        {sortedAnnouncements.map((announcement) => (
          <Card key={announcement.id} glass className={`border-l-4 ${
            announcement.priority === 'high' ? 'border-l-red-500' :
            announcement.priority === 'medium' ? 'border-l-amber-500' : 'border-l-blue-500'
          }`}>
            <CardContent className="py-4">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-xl ${
                  announcement.priority === 'high' ? 'bg-red-100 dark:bg-red-900/30' :
                  announcement.priority === 'medium' ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-blue-100 dark:bg-blue-900/30'
                }`}>
                  {getPriorityIcon(announcement.priority)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{announcement.title}</h3>
                    <Badge variant={
                      announcement.priority === 'high' ? 'error' :
                      announcement.priority === 'medium' ? 'warning' : 'info'
                    }>
                      {announcement.priority}
                    </Badge>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 mt-2">{announcement.content}</p>
                  <div className="flex items-center gap-4 mt-4 text-sm text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Bell className="w-4 h-4" />
                      {announcement.author}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {formatTime(announcement.timestamp)}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {announcements.length === 0 && (
          <div className="text-center py-12">
            <Bell className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-400">No announcements yet</p>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create Announcement" size="lg">
        <div className="space-y-4">
          <Input
            label="Title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Announcement title"
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Priority</label>
            <select
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value as 'low' | 'medium' | 'high' })}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Content</label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={5}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
              placeholder="Write your announcement..."
            />
          </div>
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleCreate} disabled={!formData.title || !formData.content}>
              <Bell className="w-4 h-4 mr-2" />
              Post Announcement
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
