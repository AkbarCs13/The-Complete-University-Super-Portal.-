import { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, X, Bot } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useUniversityConfig } from '@/context/UniversityConfigContext';
import { cn } from '@/utils/cn';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface AIAssistantProps {
  isOpen: boolean;
  onClose: () => void;
}

// Predefined responses based on keywords
const getAIResponse = (query: string, userRole: string, universityName: string): string => {
  const q = query.toLowerCase();
  
  // Greetings
  if (q.match(/^(hi|hello|hey|assalam|salam)/)) {
    return `Assalam-o-Alaikum! I'm the ${universityName} AI Assistant. How can I help you today?`;
  }
  
  // Fee related
  if (q.includes('fee') || q.includes('challan') || q.includes('payment')) {
    return 'You can view and pay your fee challan from the **Finance** section in the portal. Go to Dashboard → Finance to see your pending challans and payment history.';
  }
  
  // Assignment
  if (q.includes('assignment')) {
    return userRole === 'student' 
      ? 'You can view and submit assignments from the **Assignments** section. Click on any assignment to see details and submit your work before the deadline.'
      : 'You can create new assignments from the **Assignments** section. Click "Create Assignment" to set up a new assignment with due date, marks, and description.';
  }
  
  // Course
  if (q.includes('course') || q.includes('subject')) {
    return 'Navigate to the **Courses** section from the sidebar to see all your enrolled/assigned courses. You can view course details, materials, and progress.';
  }
  
  // Grade
  if (q.includes('grade') || q.includes('result') || q.includes('marks')) {
    return 'Check the **Grades** section to view your grades, GPA, and academic performance. You can see detailed breakdown by course and assignment.';
  }
  
  // Attendance
  if (q.includes('attendance')) {
    return userRole === 'student'
      ? 'View your attendance record in the **Attendance** section. You can see attendance percentage by course and recent records.'
      : 'Use the **Attendance** section to mark student attendance for your courses. Select a course and date to mark attendance.';
  }
  
  // Library
  if (q.includes('library') || q.includes('book')) {
    return 'The Library portal allows you to browse the catalogue, check book availability, and manage your borrowed books. Visit **Library** from the sidebar.';
  }
  
  // Hostel
  if (q.includes('hostel') || q.includes('room')) {
    return 'You can apply for hostel accommodation, check room availability, and view your hostel details in the **Hostel** section.';
  }
  
  // Exam
  if (q.includes('exam') || q.includes('test') || q.includes('date sheet')) {
    return 'Check the **Examinations** section for exam schedules, date sheets, and results. You can also view your seat plan and roll number slip.';
  }
  
  // Transcript
  if (q.includes('transcript') || q.includes('certificate') || q.includes('document')) {
    return 'Visit the **Documents** section to download transcripts, certificates, enrollment cards, and other official documents.';
  }
  
  // Admission
  if (q.includes('admission') || q.includes('apply') || q.includes('merit')) {
    return 'The **Admission** portal allows you to apply for programs, track your application status, and view merit lists.';
  }
  
  // Schedule
  if (q.includes('schedule') || q.includes('timetable') || q.includes('class')) {
    return 'Your class schedule is available in the **Schedule** section. It shows your daily timetable with rooms and timings.';
  }
  
  // Message
  if (q.includes('message') || q.includes('teacher') || q.includes('contact')) {
    return 'Use the **Messages** section to communicate with teachers, classmates, and administration. Click "Compose" to send a new message.';
  }
  
  // Password
  if (q.includes('password') || q.includes('login')) {
    return 'To reset your password, visit the login page and click "Forgot Password". You can also contact IT support for assistance.';
  }
  
  // Research
  if (q.includes('research') || q.includes('thesis') || q.includes('supervisor')) {
    return 'The **Research Portal** helps you manage your research work, track milestones, and communicate with your supervisor.';
  }
  
  // Default
  return `I can help you with:\n• **Academic**: Courses, assignments, grades, attendance\n• **Administrative**: Fees, documents, hostel, library\n• **Examinations**: Schedules, results, transcripts\n• **Admissions**: Applications, merit lists\n• **Communication**: Messages, announcements\n\nPlease ask me anything specific!`;
};

export function AIAssistant({ isOpen, onClose }: AIAssistantProps) {
  const { user } = useAuth();
  const { config } = useUniversityConfig();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Assalam-o-Alaikum! 👋 I'm your AI academic assistant at ${config.name}. How can I help you today?`,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);
    
    // Simulate AI response
    setTimeout(() => {
      const response = getAIResponse(input, user?.role || 'student', config.name);
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
      setIsTyping(false);
    }, 1000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickQuestions = [
    'How to pay fee?',
    'View assignments',
    'Check grades',
    'Exam schedule',
    'Library books',
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 w-96 h-[600px] max-h-[calc(100vh-2rem)] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden animate-in slide-in-from-bottom-5 fade-in duration-300">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">AI Academic Assistant</h3>
            <p className="text-xs text-blue-100">{config.shortName} Portal</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-950/50">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "flex gap-3",
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            )}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
            )}
            <div
              className={cn(
                "max-w-[80%] px-4 py-2.5 rounded-2xl text-sm",
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-br-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-bl-sm shadow-sm border border-slate-200 dark:border-slate-700'
              )}
            >
              <div className="whitespace-pre-wrap">{msg.content}</div>
              <div className={cn(
                "text-xs mt-1",
                msg.role === 'user' ? 'text-blue-100' : 'text-slate-400'
              )}>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0 text-white font-semibold text-xs">
                {user?.avatar}
              </div>
            )}
          </div>
        ))}
        
        {isTyping && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="bg-white dark:bg-slate-800 px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Questions */}
      {messages.length <= 1 && (
        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <p className="text-xs text-slate-500 mb-2">Try asking:</p>
          <div className="flex flex-wrap gap-1.5">
            {quickQuestions.map(q => (
              <button
                key={q}
                onClick={() => {
                  setInput(q);
                  setTimeout(handleSend, 100);
                }}
                className="px-3 py-1 text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything..."
            className="flex-1 bg-transparent outline-none text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="p-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:from-blue-700 hover:to-indigo-700 transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-400 text-center mt-2">
          AI Assistant may provide approximate guidance. Verify important info with staff.
        </p>
      </div>
    </div>
  );
}

// Floating AI Button
export function AIAssistantButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center group"
      title="AI Assistant (Ask me anything)"
    >
      <Sparkles className="w-6 h-6 group-hover:rotate-12 transition-transform" />
      <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center font-bold animate-pulse">
        AI
      </span>
    </button>
  );
}
