import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Search, Plus, Mail, Send, Inbox, Clock, CheckCircle, Circle } from 'lucide-react';

export function MessagesPage() {
  const { user } = useAuth();
  // Private authenticated screen — never indexable.
  useDocumentHead({ title: 'Messages — Portal', noindex: true });
  const { messages, students, teachers, sendMessage, markMessageRead } = useData();
  // The logged-in user's real account id — never a hard-coded role id.
  const myId = String(user?.id ?? '');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'inbox' | 'sent'>('inbox');
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<typeof messages[0] | null>(null);
  const [formData, setFormData] = useState({
    toId: '',
    toName: '',
    toRole: '',
    subject: '',
    content: '',
  });

  // Get recipients based on user role
  const getRecipients = () => {
    if (user?.role === 'student') {
      return teachers.map(t => ({ id: t.id, name: t.name, role: 'teacher' }));
    } else if (user?.role === 'teacher') {
      return [
        ...students.map(s => ({ id: s.id, name: s.name, role: 'student' })),
        ...teachers.filter(t => t.id !== '2').map(t => ({ id: t.id, name: t.name, role: 'teacher' })),
      ];
    } else {
      return [
        ...students.map(s => ({ id: s.id, name: s.name, role: 'student' })),
        ...teachers.map(t => ({ id: t.id, name: t.name, role: 'teacher' })),
      ];
    }
  };

  const recipients = getRecipients();

  // Filter messages
  const myMessages = messages.filter(m => {
    const isInbox = activeTab === 'inbox' ? String(m.toId) === myId : String(m.fromId) === myId;
    const matchesSearch = m.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         m.fromName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         m.content.toLowerCase().includes(searchQuery.toLowerCase());
    return isInbox && matchesSearch;
  });

  const unreadCount = messages.filter(m => 
    String(m.toId) === myId && !m.read
  ).length;

  const handleSend = () => {
    const recipient = recipients.find(r => r.id === formData.toId);
    if (!recipient) return;

    sendMessage({
      toId: formData.toId,
      toName: recipient.name,
      subject: formData.subject,
      content: formData.content,
    });
    setShowComposeModal(false);
    resetForm();
  };

  const openMessage = (message: typeof messages[0]) => {
    setSelectedMessage(message);
    if (!message.read && String(message.toId) === myId) {
      markMessageRead(message.id);
    }
    setShowMessageModal(true);
  };

  const resetForm = () => {
    setFormData({
      toId: '',
      toName: '',
      toRole: '',
      subject: '',
      content: '',
    });
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Messages
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Communicate with {user?.role === 'student' ? 'teachers' : 'students and colleagues'}
          </p>
        </div>
        <Button size="sm" onClick={() => setShowComposeModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Compose
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <Inbox className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Inbox</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {messages.filter(m => String(m.toId) === myId).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <Circle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Unread</p>
                <p className="text-xl font-bold text-amber-600">{unreadCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                <Send className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Sent</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {messages.filter(m => String(m.fromId) === myId).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <CheckCircle className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Read</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {messages.filter(m => String(m.toId) === myId && m.read).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Messages List */}
      <Card glass>
        <CardContent className="p-0">
          {/* Tabs & Search */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 border-b border-slate-200 dark:border-slate-700">
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('inbox')}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === 'inbox'
                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Inbox className="w-4 h-4 inline-block mr-2" />
                Inbox
                {unreadCount > 0 && (
                  <Badge variant="error" className="ml-2">{unreadCount}</Badge>
                )}
              </button>
              <button
                onClick={() => setActiveTab('sent')}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === 'sent'
                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Send className="w-4 h-4 inline-block mr-2" />
                Sent
              </button>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-white text-sm"
              />
            </div>
          </div>

          {/* Messages */}
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {myMessages.length > 0 ? (
              myMessages.map((message) => (
                <div
                  key={message.id}
                  onClick={() => openMessage(message)}
                  className={`flex items-start gap-4 p-4 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                    !message.read && activeTab === 'inbox' ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-medium ${
                    message.fromRole === 'teacher' ? 'bg-gradient-to-br from-emerald-500 to-teal-600' :
                    message.fromRole === 'student' ? 'bg-gradient-to-br from-blue-500 to-indigo-600' :
                    'bg-gradient-to-br from-purple-500 to-pink-600'
                  }`}>
                    {activeTab === 'inbox' 
                      ? message.fromName.split(' ').map(n => n[0]).join('').substring(0, 2)
                      : message.toName.split(' ').map(n => n[0]).join('').substring(0, 2)
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className={`text-sm ${!message.read && activeTab === 'inbox' ? 'font-semibold' : 'font-medium'} text-slate-900 dark:text-white`}>
                        {activeTab === 'inbox' ? message.fromName : `To: ${message.toName}`}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">{formatTime(message.timestamp)}</span>
                        {!message.read && activeTab === 'inbox' && (
                          <div className="w-2 h-2 rounded-full bg-blue-500" />
                        )}
                      </div>
                    </div>
                    <p className={`text-sm ${!message.read && activeTab === 'inbox' ? 'font-medium text-slate-800 dark:text-slate-200' : 'text-slate-600 dark:text-slate-300'} mt-0.5`}>
                      {message.subject}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                      {message.content}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <Mail className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-500 dark:text-slate-400">No messages found</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Compose Modal */}
      <Modal isOpen={showComposeModal} onClose={() => { setShowComposeModal(false); resetForm(); }} title="Compose Message" size="lg">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">To</label>
            <select
              value={formData.toId}
              onChange={(e) => setFormData({ ...formData, toId: e.target.value })}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">Select recipient</option>
              {recipients.map(r => (
                <option key={r.id} value={r.id}>{r.name} ({r.role})</option>
              ))}
            </select>
          </div>
          <Input
            label="Subject"
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            placeholder="Enter subject"
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Message</label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={6}
              className="w-full rounded-xl border bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
              placeholder="Write your message..."
            />
          </div>
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={() => { setShowComposeModal(false); resetForm(); }}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleSend} disabled={!formData.toId || !formData.subject || !formData.content}>
              <Send className="w-4 h-4 mr-2" />
              Send Message
            </Button>
          </div>
        </div>
      </Modal>

      {/* View Message Modal */}
      <Modal isOpen={showMessageModal} onClose={() => setShowMessageModal(false)} title="Message" size="lg">
        {selectedMessage && (
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white font-medium ${
                selectedMessage.fromRole === 'teacher' ? 'bg-gradient-to-br from-emerald-500 to-teal-600' :
                selectedMessage.fromRole === 'student' ? 'bg-gradient-to-br from-blue-500 to-indigo-600' :
                'bg-gradient-to-br from-purple-500 to-pink-600'
              }`}>
                {selectedMessage.fromName.split(' ').map(n => n[0]).join('').substring(0, 2)}
              </div>
              <div className="flex-1">
                <p className="font-medium text-slate-900 dark:text-white">{selectedMessage.fromName}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">To: {selectedMessage.toName}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span className="text-xs text-slate-500">{new Date(selectedMessage.timestamp).toLocaleString()}</span>
                </div>
              </div>
            </div>
            
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <h4 className="font-semibold text-slate-900 dark:text-white mb-2">{selectedMessage.subject}</h4>
              <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap">{selectedMessage.content}</p>
            </div>

            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setShowMessageModal(false)}>
                Close
              </Button>
              <Button className="flex-1" onClick={() => {
                setShowMessageModal(false);
                setFormData({
                  toId: selectedMessage.fromId,
                  toName: selectedMessage.fromName,
                  toRole: selectedMessage.fromRole,
                  subject: `Re: ${selectedMessage.subject}`,
                  content: '',
                });
                setShowComposeModal(true);
              }}>
                <Send className="w-4 h-4 mr-2" />
                Reply
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
