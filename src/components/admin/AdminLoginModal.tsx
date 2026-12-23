import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

interface AdminLoginModalProps {
  onExitToStore: () => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({ onExitToStore }) => {
  const {
    settings,
    hasAdminPasswordConfigured,
    setupAdminPassword,
    unlockAdminWithPassword,
    signInWithGoogle,
    isCloudAdmin,
  } = useStore();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleaned = password.trim();

    if (cleaned.length < 4) {
      setError('Password must be at least 4 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      if (!hasAdminPasswordConfigured) {
        if (cleaned !== confirmPassword.trim()) {
          setError('Passwords do not match.');
          setSubmitting(false);
          return;
        }
        const ok = await setupAdminPassword(cleaned);
        if (!ok) {
          setError('Could not save admin password. Please try again.');
        }
      } else {
        const ok = await unlockAdminWithPassword(cleaned);
        if (!ok) {
          setError('Incorrect password. Please check and try again.');
        }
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
                <p className="text-xs text-slate-400">
                  {hasAdminPasswordConfigured
                    ? 'Protected Admin Workspace'
                    : 'First-Run Admin Setup'}
                </p>
              </div>
            </div>
            <Lock className="w-5 h-5 text-slate-400" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!hasAdminPasswordConfigured && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              No admin password has been claimed yet. Create a strong password (minimum 4
              characters) to protect this workspace. You can update it anytime in Store Controls.
            </div>
          )}

          <div>
            <label
              htmlFor="admin-gate-password"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              {hasAdminPasswordConfigured ? 'Admin Password' : 'Create Admin Password'}
            </label>
            <div className="relative">
              <input
                id="admin-gate-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  hasAdminPasswordConfigured ? 'Enter password' : 'Minimum 4 characters'
                }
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

          {!hasAdminPasswordConfigured && (
            <div>
              <label
                htmlFor="admin-gate-confirm"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Confirm Password
              </label>
              <input
                id="admin-gate-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none focus:ring-4 focus:ring-[#f85606]/10"
              />
            </div>
          )}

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
            {submitting
              ? 'Verifying...'
              : hasAdminPasswordConfigured
              ? 'Unlock Admin Panel'
              : 'Save Password & Unlock'}
          </button>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[11px] text-slate-400 font-medium">
                Optional Cloud Admin Elevation
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              void signInWithGoogle();
            }}
            className="w-full py-2.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-white text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>
              {isCloudAdmin ? 'Cloud Admin Verified (Google)' : 'Connect Google Store Owner Account'}
            </span>
          </button>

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
