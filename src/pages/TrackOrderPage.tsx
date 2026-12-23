import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Package, Search, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OrderStatus, OrderTrackingRecord } from '../types';
import { formatBDT, formatFullDateTime } from '../utils/format';

interface TrackOrderPageProps {
  initialOrderNumber?: string;
}

const STEPS: Array<{ status: OrderStatus; label: string; icon: React.ReactNode }> = [
  { status: 'Pending', label: 'Order Placed', icon: <Clock className="w-4 h-4" /> },
  { status: 'Confirmed', label: 'Confirmed', icon: <CheckCircle2 className="w-4 h-4" /> },
  { status: 'Processing', label: 'Packing', icon: <Package className="w-4 h-4" /> },
  { status: 'Shipped', label: 'Dispatched', icon: <Truck className="w-4 h-4" /> },
  { status: 'Delivered', label: 'Delivered', icon: <CheckCircle2 className="w-4 h-4" /> },
];

export const TrackOrderPage: React.FC<TrackOrderPageProps> = ({ initialOrderNumber = '' }) => {
  const { lookupOrderTracking } = useStore();
  const [queryInput, setQueryInput] = useState(initialOrderNumber);
  const [record, setRecord] = useState<OrderTrackingRecord | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const runSearch = async (target: string) => {
    const clean = target.trim();
    if (!clean) return;
    setLoading(true);
    setSearched(true);
    const result = await lookupOrderTracking(clean);
    setRecord(result);
    setLoading(false);
  };

  useEffect(() => {
    if (initialOrderNumber) {
      setQueryInput(initialOrderNumber);
      void runSearch(initialOrderNumber);
    }
  }, [initialOrderNumber]);

  const currentStepIdx = record
    ? STEPS.findIndex((s) => s.status === record.status)
    : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
          Live Order Tracking
        </h1>
        <p className="text-sm text-slate-500">
          Enter your Order Number (e.g. <span className="font-mono font-semibold">ARM-1042</span>)
          or Courier Tracking ID.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch(queryInput);
        }}
        className="flex gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs"
      >
        <div className="relative flex-1 flex items-center">
          <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value.toUpperCase())}
            placeholder="Enter Order Number (e.g. ARM-1042)"
            className="w-full px-3 py-2.5 text-sm font-mono font-bold uppercase focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-sm font-bold cursor-pointer"
        >
          {loading ? 'Checking...' : 'Track'}
        </button>
      </form>

      {searched && !loading && !record && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p className="font-display text-base font-bold text-slate-900">Order not found</p>
          <p className="text-xs text-slate-500 mt-1">
            Double check your order number and try again. Try sample IDs: ARM-1041, ARM-1042, ARM-1043.
          </p>
        </div>
      )}

      {record && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs text-slate-500">Order Number</p>
              <p className="font-mono-num text-xl font-extrabold text-slate-900">
                {record.orderNumber}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Current Status</p>
              <span
                className={`inline-flex px-3 py-1 rounded-lg text-xs font-bold mt-0.5 ${
                  record.status === 'Cancelled'
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : record.status === 'Delivered'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-orange-50 text-[#f85606] border border-orange-200'
                }`}
              >
                {record.status}
              </span>
            </div>
          </div>

          {record.status !== 'Cancelled' && (
            <div className="grid grid-cols-5 gap-2 text-center">
              {STEPS.map((step, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <div key={step.status} className="flex flex-col items-center gap-1.5">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-colors ${
                        done
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      {step.icon}
                    </div>
                    <span
                      className={`text-[10px] sm:text-xs font-semibold ${
                        done ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-100">
            <div>
              <p className="text-slate-500">Courier</p>
              <p className="font-bold text-slate-900 mt-0.5">{record.courier || 'Assigning'}</p>
            </div>
            <div>
              <p className="text-slate-500">Tracking ID</p>
              <p className="font-mono-num font-bold text-slate-900 mt-0.5">
                {record.trackingId || 'Pending'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Total Amount</p>
              <p className="font-mono-num font-bold text-slate-900 mt-0.5">
                {formatBDT(record.total)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Updated</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {formatFullDateTime(record.updatedAt)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
