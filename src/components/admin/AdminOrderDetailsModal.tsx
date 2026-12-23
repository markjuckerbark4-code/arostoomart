import React from 'react';
import {
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Printer,
  Truck,
  User,
  X,
} from 'lucide-react';
import { Order, StoreSettings } from '../../types';
import { formatBDT, formatFullDateTime } from '../../utils/format';
import { buildWhatsAppUrl, sanitizePhone } from '../../utils/security';
import { ProductImage } from '../ProductImage';

interface AdminOrderDetailsModalProps {
  order: Order | null;
  settings: StoreSettings;
  onClose: () => void;
  onPrintInvoice: (order: Order) => void;
  onSendSms: (order: Order) => void;
  onAssignCourier: (order: Order) => void;
}

export const AdminOrderDetailsModal: React.FC<AdminOrderDetailsModalProps> = ({
  order,
  settings,
  onClose,
  onPrintInvoice,
  onSendSms,
  onAssignCourier,
}) => {
  if (!order) return null;

  const waMessage = `Hello ${order.customerName}, regarding your ${settings.storeName} order ${order.orderNumber} (Total: ${formatBDT(order.total)}). Status: ${order.status}.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Order Details"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Order Details</p>
            <h2 className="font-mono-num text-lg font-bold">{order.orderNumber}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Customer & Shipping */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-sm">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <User className="w-3.5 h-3.5" />
                <span>Customer</span>
              </div>
              <p className="font-bold text-slate-900">{order.customerName}</p>
              <p className="font-mono-num text-slate-700">{order.phone}</p>
              <div className="flex items-start gap-1.5 text-xs text-slate-600 pt-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>{order.address}</span>
              </div>
              {order.note && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-2">
                  Note: {order.note}
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-sm">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Truck className="w-3.5 h-3.5" />
                <span>Fulfillment</span>
              </div>
              <p className="text-xs text-slate-600">
                Status: <span className="font-bold text-slate-900">{order.status}</span>
              </p>
              <p className="text-xs text-slate-600">
                Payment:{' '}
                <span className="font-bold text-slate-900">
                  {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'bKash / Nagad'}
                </span>
              </p>
              <p className="text-xs text-slate-600">
                Courier:{' '}
                <span className="font-bold text-slate-900">
                  {order.courier || 'Not Assigned'}
                </span>
              </p>
              <p className="text-xs text-slate-600">
                Tracking:{' '}
                <span className="font-mono-num font-bold text-slate-900">
                  {order.trackingId || '—'}
                </span>
              </p>
              <p className="text-xs text-slate-500 pt-1">
                Placed: {formatFullDateTime(order.createdAt)}
              </p>
            </div>
          </div>

          {/* Items */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
              Ordered Items ({order.items.reduce((s, i) => s + i.quantity, 0)})
            </div>
            <div className="divide-y divide-slate-100">
              {order.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="p-3.5 flex items-center gap-3">
                  <div className="w-14 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                    <ProductImage src={item.image} alt={item.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                    <p className="text-xs text-slate-500">
                      {item.variant ? `${item.variant} · ` : ''}
                      {formatBDT(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-slate-900">
                    {formatBDT(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono-num">{formatBDT(order.subtotal)}</span>
              </div>
              {order.discountAmount ? (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({order.couponCode})</span>
                  <span className="font-mono-num">-{formatBDT(order.discountAmount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-slate-600">
                <span>Delivery ({order.deliveryZone === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})</span>
                <span className="font-mono-num">
                  {order.deliveryCharge === 0 ? 'Free' : formatBDT(order.deliveryCharge)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
                <span>Total</span>
                <span className="font-mono-num text-emerald-700">{formatBDT(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => onPrintInvoice(order)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Invoice</span>
            </button>
            <button
              type="button"
              onClick={() => onAssignCourier(order)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-xs font-semibold cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Courier</span>
            </button>
            <a
              href={buildWhatsAppUrl(order.phone, waMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
            <a
              href={`tel:${sanitizePhone(order.phone)}`}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call</span>
            </a>
          </div>

          <button
            type="button"
            onClick={() => onSendSms(order)}
            className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            <span>Send SMS Confirmation to {order.phone}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
