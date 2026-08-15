import { useEffect, useState } from 'react';
import { subscribeToast, dismissToast } from '../utils/toast';

const STYLES = {
  error: 'bg-error-container text-on-error-container border-error',
  success: 'bg-secondary-container text-on-secondary-container border-secondary',
  info: 'bg-tertiary-container text-on-tertiary-container border-tertiary',
  warning: 'bg-warning-container text-on-warning-container border-warning',
};

const ICONS = {
  error: 'error',
  success: 'check_circle',
  info: 'info',
  warning: 'warning',
};

export default function Toast() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    return subscribeToast((t) => {
      if (t.dismiss) {
        setToasts((p) => p.filter((x) => x.id !== t.id));
        return;
      }
      setToasts((p) => [...p, t]);
      // auto-remove handled by showToast timeout, but also guard here
      setTimeout(() => dismissToast(t.id), 4000);
    });
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] space-y-2 w-[min(92vw,360px)]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-2 border rounded-lg px-4 py-3 shadow-level-2 animate-fade-in ${STYLES[t.type] || STYLES.error}`}
          role="alert"
        >
          <span className="material-symbols-outlined text-base leading-5">{ICONS[t.type] || ICONS.error}</span>
          <p className="text-sm font-medium flex-grow">{t.message}</p>
          <button
            onClick={() => dismissToast(t.id)}
            className="material-symbols-outlined text-base leading-5 opacity-60 hover:opacity-100"
          >
            close
          </button>
        </div>
      ))}
    </div>
  );
}
