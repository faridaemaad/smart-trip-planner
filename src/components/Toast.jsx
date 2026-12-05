import { useEffect } from 'react';

const STYLES = {
  success: 'border-good bg-good-soft text-good',
  error: 'border-danger bg-danger-soft text-danger',
  info: 'border-brand bg-brand-soft text-brand',
};

function ToastItem({ toast, onDismiss }) {
  // Remove the toast after 5 seconds. The cleanup stops the timer if it is closed earlier.
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 5000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-md border px-4 py-3 shadow-lg ${STYLES[toast.type]}`}
    >
      <p className="flex-1 font-medium">{toast.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="font-bold"
      >
        ×
      </button>
    </div>
  );
}

export default function ToastContainer({ toasts, onDismiss }) {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
