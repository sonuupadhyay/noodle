import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function CartToast() {
  const { toast } = useCart();

  if (!toast) return null;

  const isError = toast.type === 'error';
  const isInfo = toast.type === 'info';

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-200">
      <div
        className={`px-4 py-3 rounded-2xl shadow-xl border flex items-center space-x-3 text-xs font-semibold ${
          isError
            ? 'bg-red-50 text-red-900 border-red-200'
            : isInfo
            ? 'bg-blue-50 text-blue-900 border-blue-200'
            : 'bg-emerald-50 text-emerald-950 border-emerald-200'
        }`}
      >
        {isError ? (
          <AlertCircle size={18} className="text-red-600 shrink-0" />
        ) : isInfo ? (
          <Info size={18} className="text-blue-600 shrink-0" />
        ) : (
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
        )}
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
