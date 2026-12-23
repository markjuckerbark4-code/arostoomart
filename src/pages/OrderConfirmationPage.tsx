import React from 'react';
import { CheckCircle2, MapPin, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../utils/format';

interface OrderConfirmationPageProps {
  orderNumber: string;
  onNavigate: (path: string) => void;
}

export const OrderConfirmationPage: React.FC<OrderConfirmationPageProps> = ({
  orderNumber,
  onNavigate,
}) => {
  const { orders } = useStore();
  const order = orders.find((o) => o.orderNumber === orderNumber);

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-xs">
        <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9 text-emerald-600" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Order Placed Successfully
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Thank you for ordering!
          </h1>
          <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-slate-100 border border-slate-200 font-mono-num text-sm font-bold">
            <span>Order #</span>
            <span className="text-[#f85606]">{orderNumber}</span>
          </div>
        </div>

        {order && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2">
            <p>
              <span className="text-slate-500">Customer:</span>{' '}
              <strong className="text-slate-900">{order.customerName}</strong> ({order.phone})
            </p>
            <p>
              <span className="text-slate-500">Address:</span> {order.address}
            </p>
            <div className="border-t border-slate-200 pt-2 space-y-1">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {item.title} × {item.quantity}
                  </span>
                  <span className="font-mono-num font-semibold">
                    {formatBDT(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-bold">
              <span>Total Payable</span>
              <span className="font-mono-num text-emerald-700">{formatBDT(order.total)}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate(`/track-order/${orderNumber}`)}
            className="py-3 rounded-xl bg-[#0a192f] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MapPin className="w-4 h-4" />
            <span>Track Live Order</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/shop')}
            className="py-3 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Continue Shopping</span>
          </button>
        </div>
      </div>
    </div>
  );
};
