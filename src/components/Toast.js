import React, { useState, useEffect } from 'react';
import { X, CheckCircle, AlertTriangle, Info } from 'lucide-react';

let toastCallback = null;

export function toast(message, type = 'info') {
  if (toastCallback) {
    toastCallback(message, type);
  }
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    toastCallback = (message, type) => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts(prev => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, 4000);
    };
    return () => {
      toastCallback = null;
    };
  }, []);

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map(t => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-center justify-between p-4 rounded-xl border border-slate-800/80 bg-slate-900/90 backdrop-blur-md shadow-2xl animate-slide-in"
        >
          <div className="flex items-center gap-3">
            {t.type === 'success' && <CheckCircle className="text-emerald-400 w-5 h-5 flex-shrink-0" />}
            {t.type === 'error' && <AlertTriangle className="text-rose-500 w-5 h-5 flex-shrink-0" />}
            {t.type === 'info' && <Info className="text-cyan-400 w-5 h-5 flex-shrink-0" />}
            <p className="text-sm text-slate-200 font-medium">{t.message}</p>
          </div>
          <button 
            onClick={() => removeToast(t.id)} 
            className="text-slate-400 hover:text-slate-200 transition-colors ml-3"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}