import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

interface AdminLoginModalProps {
  onExitToStore: () => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({ onExitToStore }) => {
  const { settings, unlockAdminWithPassword, signInWithGoogle, isCloudAdmin } = useStore();

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleaned = password.trim();

    if (!cleaned) {
      setError('Please enter your admin password.');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await unlockAdminWithPassword(cleaned);
      if (!ok) {
        setError('ভুল পাসওয়ার্ড! অনুগ্রহ করে সঠিক পাসওয়ার্ড দিয়ে চেষ্টা করুন।');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        {/* Header Bar */}
        <div className="bg-slate-900 px-6 py-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#f85606] text-white font-display font-extrabold text-sm flex items-center justify-center tracking-tight">
                AP
              </div>
              <div>
                <h1 className="font-display text-lg font-bold leading-tight">
                  {settings.storeName}
                </h1>
                <p className="text-xs text-slate-400">Protected Admin Workspace</p>
              </div>
            </div>
            <Lock className="w-5 h-5 text-slate-400" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="admin-gate-password"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              Admin Password
            </label>
            <div className="relative">
              <input
                id="admin-gate-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full pl-3.5 pr-11 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none focus:ring-4 focus:ring-[#f85606]/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting ? 'Verifying...' : 'Unlock Admin Panel'}
          </button>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[11px] text-slate-400 font-medium">
                Live Cloud Sync (Orders &amp; Catalog)
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              void signInWithGoogle();
            }}
            className={`w-full py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              isCloudAdmin
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-white text-slate-700'
            }`}
          >
            <ShieldCheck
              className={`w-4 h-4 ${isCloudAdmin ? 'text-emerald-600' : 'text-slate-500'}`}
            />
            <span>
              {isCloudAdmin
                ? 'Cloud Admin Connected (Live Sync On)'
                : 'Connect Google Store Owner Account'}
            </span>
          </button>

          {!isCloudAdmin && (
            <p className="text-[11px] text-slate-500 text-center leading-relaxed">
              সকল ডিভাইসে লাইভ অর্ডার ও প্রোডাক্ট আপডেট পেতে আপনার Google অ্যাকাউন্ট কানেক্ট করুন।
            </p>
          )}

          <div className="pt-3 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={onExitToStore}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Visit Live Store</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
