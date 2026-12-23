import React, { useState } from 'react';
import { LogOut, MapPin, Package, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT, formatDateTime } from '../utils/format';

interface AccountPageProps {
  onNavigate: (path: string) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({ onNavigate }) => {
  const {
    customerProfile,
    orders,
    signInWithGoogle,
    signInCustomerLocal,
    signOutAccount,
  } = useStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  if (!customerProfile) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-2">
              <User className="w-6 h-6 text-slate-700" />
            </div>
            <h1 className="font-display text-xl font-extrabold text-slate-900">
              Customer Sign In
            </h1>
            <p className="text-xs text-slate-500">
              Sign in to view your order history and save your delivery details.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold cursor-pointer transition-colors"
          >
            Continue with Google
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[11px] text-slate-400">Or create quick profile</span>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim() || !email.trim()) return;
              signInCustomerLocal(name, email, phone);
            }}
            className="space-y-3"
          >
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone Number (Optional)"
              className="w-full px-3.5 py-2.5 text-sm font-mono-num rounded-xl border border-slate-200 bg-slate-50"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-sm font-bold cursor-pointer"
            >
              Sign In / Register
            </button>
          </form>
        </div>
      </div>
    );
  }

  const myOrders = orders.filter(
    (o) =>
      (customerProfile.uid && o.userId === customerProfile.uid) ||
      (customerProfile.phone && o.phone === customerProfile.phone)
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#0a192f] text-white font-display font-bold flex items-center justify-center text-lg">
            {customerProfile.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-slate-900">
              {customerProfile.name}
            </h1>
            <p className="text-xs text-slate-500">{customerProfile.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void signOutAccount()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <Package className="w-4 h-4 text-[#f85606]" />
          <h2 className="font-display text-base font-bold text-slate-900">My Orders</h2>
        </div>

        {myOrders.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-3">
            <p>You have not placed any orders on this account yet.</p>
            <button
              type="button"
              onClick={() => onNavigate('/track-order')}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Track Order by Order #</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {myOrders.map((o) => (
              <div key={o.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-mono-num font-bold text-slate-900">{o.orderNumber}</p>
                  <p className="text-slate-500">{formatDateTime(o.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num font-bold">{formatBDT(o.total)}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">{o.status}</span>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/track-order/${o.orderNumber}`)}
                    className="text-[#f85606] font-bold hover:underline cursor-pointer"
                  >
                    Track
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
