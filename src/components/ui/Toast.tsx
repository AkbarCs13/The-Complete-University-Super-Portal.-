import { cn } from '@/utils/cn';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  onClose: () => void;
}

const icons = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertCircle,
  info: Info,
};

export function Toast({ message, type = 'info', onClose }: ToastProps) {
  const Icon = icons[type];

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg backdrop-blur-sm',
        'animate-in slide-in-from-top-5 fade-in-0 duration-300',
        {
          'bg-emerald-500/90 text-white': type === 'success',
          'bg-red-500/90 text-white': type === 'error',
          'bg-amber-500/90 text-white': type === 'warning',
          'bg-blue-500/90 text-white': type === 'info',
        }
      )}
    >
      <Icon className="w-5 h-5 flex-shrink-0" />
      <p className="text-sm font-medium flex-1">{message}</p>
      <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
