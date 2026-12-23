import React, { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Truck } from 'lucide-react';
import { Order } from '../types';
import { formatBDT } from '../utils/format';

interface OrderSuccessBusModalProps {
  order: Order | null;
  onTrackOrder: (orderNumber: string) => void;
  onContinueShopping: () => void;
}

export const OrderSuccessBusModal: React.FC<OrderSuccessBusModalProps> = ({
  order,
  onTrackOrder,
  onContinueShopping,
}) => {
  const [stage, setStage] = useState<'driving' | 'confirmed'>('driving');

  useEffect(() => {
    if (!order) return;
    setStage('driving');
    const timer = window.setTimeout(() => {
      setStage('confirmed');
    }, 2100);
    return () => window.clearTimeout(timer);
  }, [order]);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Order Confirmation"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden text-center">
        {stage === 'driving' ? (
          <div className="p-8 sm:p-10 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#f85606]">
                Dispatching Order...
              </p>
              <h2 className="font-display text-xl font-extrabold text-slate-900 mt-1">
                Preparing your parcel!
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                আপনার অর্ডারটি নিশ্চিত করা হচ্ছে
              </p>
            </div>

            {/* Animated Delivery Van along Dashed Road */}
            <div className="relative h-24 overflow-hidden bg-slate-50 rounded-xl border border-slate-200 flex items-end pb-5">
              <div className="w-full animate-van-drive flex justify-center">
                <div className="animate-van-bounce inline-flex flex-col items-center">
                  <div className="px-3 py-1.5 rounded-xl bg-[#f85606] text-white shadow-md flex items-center gap-1.5">
                    <Truck className="w-7 h-7" />
                    <span className="text-xs font-extrabold tracking-tight">EXPRESS</span>
                  </div>
                </div>
              </div>
              <div className="absolute bottom-3 inset-x-0 h-1 animate-road-dash" />
              <div className="absolute bottom-2 inset-x-0 h-0.5 bg-slate-300" />
            </div>

            <p className="font-mono-num text-xs font-semibold text-slate-500">
              Order Ref: {order.orderNumber}
            </p>
          </div>
        ) : (
          <div className="p-7 sm:p-8 space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9 text-emerald-600" />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Order Confirmed · অর্ডার সফল হয়েছে
              </p>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                Thank you, {order.customerName}!
              </h2>
              <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-slate-100 border border-slate-200 font-mono-num text-sm font-bold text-slate-900">
                <span>Order #</span>
                <span className="text-[#f85606]">{order.orderNumber}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-left space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Items</span>
                <span className="font-semibold text-slate-900">
                  {order.items.reduce((s, i) => s + i.quantity, 0)} item(s)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment</span>
                <span className="font-semibold text-slate-900">
                  {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'bKash / Nagad'}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-slate-200 text-sm font-bold">
                <span className="text-slate-800">Total Amount</span>
                <span className="font-mono-num text-emerald-700">{formatBDT(order.total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onTrackOrder(order.orderNumber)}
                className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-[#0a192f] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                <MapPin className="w-4 h-4" />
                <span>Track Order</span>
              </button>
              <button
                type="button"
                onClick={onContinueShopping}
                className="py-3 px-4 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-xs font-bold cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
