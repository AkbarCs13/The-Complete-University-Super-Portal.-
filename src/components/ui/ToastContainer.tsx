import { useData } from '@/context/DataContext';
import { Toast } from '@/components/ui/Toast';

export function ToastContainer() {
  const { toasts, removeToast } = useData();

  return (
    <div className="fixed top-4 right-4 z-[100] space-y-2 max-w-sm w-full">
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
        />
      ))}
    </div>
  );
}
