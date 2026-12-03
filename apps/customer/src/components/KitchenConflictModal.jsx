import React from 'react';
import { AlertCircle, Store, ArrowRight, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function KitchenConflictModal() {
  const { conflictModal, confirmReplaceCart, cancelReplaceCart } = useCart();

  if (!conflictModal) return null;

  const { newFood, existingKitchen, newKitchen } = conflictModal;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 space-y-5">
        <div className="flex items-start justify-between">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Store size={24} />
          </div>
          <button
            type="button"
            onClick={cancelReplaceCart}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-2">
          <h3 className="font-display font-black text-lg text-slate-900">
            Switch Food Kitchen?
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Your cart currently contains dishes from <strong className="text-slate-900">{existingKitchen}</strong>.
            Train catering regulations require items in one delivery to be prepared by a single verified kitchen.
          </p>
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 font-medium">
            Would you like to discard the previous items and start a fresh order with <strong className="font-bold">{newKitchen}</strong> for <strong>"{newFood.name}"</strong>?
          </div>
        </div>

        <div className="flex items-center space-x-3 pt-2">
          <button
            type="button"
            onClick={cancelReplaceCart}
            className="flex-1 py-2.5 px-4 bg-[#FCE8E8] hover:bg-[#F8D7DA] text-[#8F2638] text-xs font-bold rounded-xl transition"
          >
            Keep Previous Cart
          </button>
          <button
            type="button"
            onClick={confirmReplaceCart}
            className="flex-1 py-2.5 px-4 bg-[#C94C5A] hover:bg-[#A93647] text-white text-xs font-bold rounded-xl shadow-xs transition"
          >
            Replace & Add Dish
          </button>
        </div>
      </div>
    </div>
  );
}
