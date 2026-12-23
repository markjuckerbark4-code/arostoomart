import React, { useState } from 'react';
import { FileText, Package, Printer, Tag, X } from 'lucide-react';
import { Order, StoreSettings } from '../../types';
import { formatBDT, formatFullDateTime } from '../../utils/format';

interface InvoiceModalProps {
  order: Order | null;
  settings: StoreSettings;
  onClose: () => void;
}

type PrintMode = 'invoice' | 'label' | 'challan';

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ order, settings, onClose }) => {
  const [mode, setMode] = useState<PrintMode>('invoice');

  if (!order) return null;

  const modes: Array<{ id: PrintMode; label: string; icon: React.ReactNode }> = [
    { id: 'invoice', label: 'Cash Memo / Invoice', icon: <FileText className="w-4 h-4" /> },
    { id: 'label', label: 'Courier Sticker Label', icon: <Tag className="w-4 h-4" /> },
    { id: 'challan', label: 'Delivery Challan', icon: <Package className="w-4 h-4" /> },
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Printable Order Document"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toolbar (hidden when printing) */}
        <div className="no-print px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === m.id
                    ? 'bg-[#f85606] text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice modal"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Canvas */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-100">
          <div className="print-area bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mx-auto max-w-2xl shadow-xs text-slate-900">
            {mode === 'invoice' && (
              <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                  <div>
                    <h2 className="font-display text-2xl font-extrabold text-slate-900">
                      {settings.storeName}
                    </h2>
                    <p className="text-xs text-emerald-700 font-semibold">{settings.storeNameBn}</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs">{settings.address}</p>
                    <p className="text-xs text-slate-600 font-mono-num mt-0.5">
                      Hotline: {settings.hotline} · {settings.email}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Retail Cash Memo
                    </p>
                    <p className="font-mono-num text-xl font-bold text-slate-900 mt-0.5">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {formatFullDateTime(order.createdAt)}
                    </p>
                    <p className="text-xs font-semibold text-slate-700 mt-1">
                      Status: {order.status}
                    </p>
                  </div>
                </div>

                {/* Bill To */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Customer Details
                    </p>
                    <p className="font-bold text-sm text-slate-900">{order.customerName}</p>
                    <p className="font-mono-num text-slate-700 mt-0.5">{order.phone}</p>
                    <p className="text-slate-600 mt-1">{order.address}</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Dispatch & Payment
                    </p>
                    <p className="text-slate-700">
                      Zone:{' '}
                      <span className="font-semibold">
                        {order.deliveryZone === 'inside_dhaka'
                          ? 'Inside Dhaka'
                          : 'Outside Dhaka'}
                      </span>
                    </p>
                    <p className="text-slate-700 mt-0.5">
                      Payment:{' '}
                      <span className="font-semibold">
                        {order.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'bKash / Nagad'}
                      </span>
                    </p>
                    {order.courier && (
                      <p className="text-slate-700 mt-0.5">
                        Courier: <span className="font-semibold">{order.courier}</span>{' '}
                        {order.trackingId && (
                          <span className="font-mono-num">({order.trackingId})</span>
                        )}
                      </p>
                    )}
                  </div>
                </div>

                {/* Items Table */}
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-y border-slate-300 bg-slate-50 text-slate-600 uppercase tracking-wider">
                      <th className="py-2.5 px-2">Item</th>
                      <th className="py-2.5 px-2 text-center">Qty</th>
                      <th className="py-2.5 px-2 text-right">Unit Price</th>
                      <th className="py-2.5 px-2 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {order.items.map((item, idx) => (
                      <tr key={`${item.productId}-${idx}`}>
                        <td className="py-2.5 px-2">
                          <p className="font-semibold text-slate-900">{item.title}</p>
                          {(item.variant || item.sku) && (
                            <p className="text-[11px] text-slate-500">
                              {item.sku ? `SKU: ${item.sku}` : ''}
                              {item.sku && item.variant ? ' · ' : ''}
                              {item.variant ? `Variant: ${item.variant}` : ''}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono-num font-semibold">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-num">
                          {formatBDT(item.price)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-num font-semibold">
                          {formatBDT(item.price * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Totals */}
                <div className="flex justify-end">
                  <div className="w-full max-w-xs space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-mono-num">{formatBDT(order.subtotal)}</span>
                    </div>
                    {order.discountAmount ? (
                      <div className="flex justify-between text-emerald-700">
                        <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                        <span className="font-mono-num">-{formatBDT(order.discountAmount)}</span>
                      </div>
                    ) : null}
                    <div className="flex justify-between text-slate-600">
                      <span>Delivery Charge</span>
                      <span className="font-mono-num">
                        {order.deliveryCharge === 0 ? 'Free' : formatBDT(order.deliveryCharge)}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-300 pt-2 mt-2">
                      <span>Grand Total</span>
                      <span className="font-mono-num">{formatBDT(order.total)}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-dashed border-slate-300 text-center text-xs text-slate-500">
                  Thank you for shopping with {settings.storeName}. Keep this memo for returns & warranty.
                </div>
              </div>
            )}

            {mode === 'label' && (
              /* Courier Parcel Sticker Label */
              <div className="max-w-sm mx-auto border-2 border-slate-900 rounded-lg overflow-hidden">
                <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="font-display text-base font-extrabold">{settings.storeName}</p>
                    <p className="text-[11px] text-slate-300 font-mono-num">{settings.hotline}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-amber-400 font-bold">
                      Courier
                    </p>
                    <p className="text-sm font-extrabold">
                      {order.courier || 'STANDARD'}
                    </p>
                  </div>
                </div>

                <div className="p-4 space-y-3 bg-white">
                  <div className="flex items-center justify-between border-b border-dashed border-slate-400 pb-2.5">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">Order #</p>
                      <p className="font-mono-num text-lg font-extrabold">{order.orderNumber}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Tracking ID</p>
                      <p className="font-mono-num text-sm font-bold text-slate-900">
                        {order.trackingId || 'PENDING'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Deliver To</p>
                    <p className="text-base font-extrabold text-slate-900">{order.customerName}</p>
                    <p className="font-mono-num text-sm font-bold text-slate-800">{order.phone}</p>
                    <p className="text-xs text-slate-700 leading-snug">{order.address}</p>
                    {order.note && (
                      <p className="text-[11px] italic text-slate-600 pt-1">Note: {order.note}</p>
                    )}
                  </div>

                  <div className="border-t-2 border-slate-900 pt-3 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        {order.paymentMethod === 'cod' ? 'COD AMOUNT' : 'PREPAID (VERIFY)'}
                      </p>
                      <p className="font-mono-num text-xl font-extrabold text-slate-900">
                        {order.paymentMethod === 'cod' ? formatBDT(order.total) : '৳0 (PAID)'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Zone / Items</p>
                      <p className="text-xs font-bold">
                        {order.deliveryZone === 'inside_dhaka' ? 'DHAKA METRO' : 'OUTSIDE DHAKA'}
                      </p>
                      <p className="text-xs text-slate-600">
                        {order.items.reduce((s, i) => s + i.quantity, 0)} Item(s)
                      </p>
                    </div>
                  </div>

                  {/* Stylized Tracking Barcode Strip */}
                  <div className="pt-2 border-t border-slate-200 text-center">
                    <div className="h-9 w-full bg-[repeating-linear-gradient(90deg,#0f172a_0px,#0f172a_2px,transparent_2px,transparent_5px,#0f172a_5px,#0f172a_8px,transparent_8px,transparent_11px)]" />
                    <p className="font-mono-num text-[11px] tracking-widest mt-1 text-slate-700">
                      {order.trackingId || order.orderNumber}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {mode === 'challan' && (
              /* Warehouse Packing Delivery Challan */
              <div className="space-y-5">
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
                  <div>
                    <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
                      Warehouse Delivery Challan
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {settings.storeName} · Packing Checklist
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-mono-num font-bold text-base">{order.orderNumber}</p>
                    <p className="text-slate-500">{formatFullDateTime(order.createdAt)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-bold uppercase text-slate-500">Recipient</p>
                    <p className="font-bold text-slate-900 mt-0.5">{order.customerName}</p>
                    <p className="font-mono-num">{order.phone}</p>
                    <p className="text-slate-600">{order.address}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold uppercase text-slate-500">Courier Partner</p>
                    <p className="font-bold text-slate-900 mt-0.5">
                      {order.courier || 'Unassigned'}
                    </p>
                    <p className="font-mono-num text-slate-600">
                      {order.trackingId || 'No Tracking ID'}
                    </p>
                  </div>
                </div>

                <table className="w-full text-left border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300">
                      <th className="py-2 px-3 w-10 text-center">Check</th>
                      <th className="py-2 px-3">SKU</th>
                      <th className="py-2 px-3">Product Description</th>
                      <th className="py-2 px-3 text-center">Variant</th>
                      <th className="py-2 px-3 text-center">Qty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {order.items.map((item, idx) => (
                      <tr key={`${item.productId}-${idx}`}>
                        <td className="py-3 px-3 text-center">
                          <span className="inline-block w-4 h-4 border-2 border-slate-400 rounded-xs" />
                        </td>
                        <td className="py-3 px-3 font-mono-num text-slate-600">
                          {item.sku || '—'}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900">
                          {item.title}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-600">
                          {item.variant || 'Default'}
                        </td>
                        <td className="py-3 px-3 text-center font-mono-num font-bold text-base">
                          {item.quantity}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="pt-8 grid grid-cols-3 gap-6 text-center text-[11px] text-slate-500">
                  <div className="border-t border-slate-400 pt-1.5">Packed By</div>
                  <div className="border-t border-slate-400 pt-1.5">Dispatched By</div>
                  <div className="border-t border-slate-400 pt-1.5">Receiver Signature</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
