import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Lock, 
  ShieldCheck, 
  Mail, 
  Loader2, 
  CheckCircle2, 
  AlertCircle, 
  KeyRound, 
  Home, 
  LogOut, 
  UserCheck,
  AlertTriangle
} from 'lucide-react';
import { supabase } from "../supabaseClient";

interface ChangePasswordProps {
  onBack: () => void;
  chairmanEmail: string;
  userRole?: string | null;
  onLogout?: () => void;
}

export default function ChangePassword({ onBack, chairmanEmail, userRole, onLogout }: ChangePasswordProps) {
  const [step, setStep] = useState<1 | 2>(1); // 1: Verify Old & Send OTP, 2: Verify OTP & Update
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const getRoleDisplayName = () => {
    if (userRole === 'chairman') return 'Chairman Portal';
    if (userRole === 'super_incharge') return 'Super Incharge Portal';
    if (userRole === 'branch_incharge') return 'Branch Incharge Portal';
    return 'Admin Account';
  };

  // Step 1: handleVerifyOldPassword - send real OTP via API
  const handleVerifyOldPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) { setError('New password must be at least 6 characters long'); return; }
    if (newPassword !== confirmPassword) { setError('New passwords do not match'); return; }
    setLoading(true);
    try {
      // Verify old password by attempting sign in
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: chairmanEmail,
        password: oldPassword,
      });
      if (signInError) throw new Error('Old password is incorrect.');

      // Send OTP via API
      const response = await fetch('/api/send-login-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: chairmanEmail }),
      });
      const data = await response.json();
      if (!data.success) throw new Error('Failed to send OTP.');

      setStep(2);
      setSuccess('OTP sent to your email. Please check your inbox.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: handleUpdatePassword - verify OTP then actually update password
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      // Verify OTP
      const verifyResponse = await fetch('/api/verify-login-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: chairmanEmail, otp }),
      });
      const verifyData = await verifyResponse.json();
      if (!verifyData.success) throw new Error(verifyData.error || 'Invalid OTP.');

      // Actually update the password in Supabase
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;

      setSuccess('Password updated successfully!');
      setTimeout(onBack, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutAction = async () => {
    setShowLogoutConfirm(false);
    if (onLogout) {
      onLogout();
    } else {
      await supabase.auth.signOut();
      window.location.href = '/';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 lg:px-8 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center border border-indigo-100">
            <ShieldCheck className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 leading-tight">Settings & Security</h1>
            <p className="text-xs font-medium text-slate-500">{getRoleDisplayName()}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link 
            to="/"
            className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-bold text-xs sm:text-sm transition-all shadow-sm"
            title="Back to Home"
          >
            <Home className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Home</span>
          </Link>

          <button 
            onClick={onBack}
            className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-bold text-xs sm:text-sm transition-all shadow-sm"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Dashboard</span>
          </button>

          <button 
            onClick={() => setShowLogoutConfirm(true)}
            className="flex items-center gap-2 p-2 sm:px-3.5 sm:py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-sm"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 py-8">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden"
        >
          {/* Top Banner */}
          <div className="bg-indigo-600 p-6 text-white text-center">
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3 backdrop-blur-sm shadow-inner">
              <KeyRound className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-xl font-bold">Change Password</h2>
            <p className="text-indigo-100 text-xs mt-1">Secure your administrative credentials</p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Account Info Pill */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-4 h-4 text-slate-500" />
                <span className="text-xs font-semibold text-slate-700 truncate max-w-[200px] sm:max-w-[240px]">
                  {chairmanEmail}
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full">
                {userRole?.replace('_', ' ') || 'Active'}
              </span>
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm"
              >
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p className="font-medium">{error}</p>
              </motion.div>
            )}

            {success && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center gap-3 text-emerald-600 text-sm"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <p className="font-medium">{success}</p>
              </motion.div>
            )}

            {step === 1 ? (
              <form onSubmit={handleVerifyOldPassword} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Old Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="password" 
                      required
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="password" 
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Confirm New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="password" 
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2 disabled:opacity-50 text-sm mt-2 cursor-pointer"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'SEND OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleUpdatePassword} className="space-y-5">
                <div className="text-center mb-4">
                  <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Mail className="w-6 h-6 text-indigo-600" />
                  </div>
                  <p className="text-xs text-slate-600">We've sent a 6-digit code to</p>
                  <p className="text-sm font-bold text-slate-900">{chairmanEmail}</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider text-center block">Enter 6-Digit OTP</label>
                  <input 
                    type="text" 
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-full text-center text-2xl sm:text-3xl tracking-[0.4em] font-mono py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <button 
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2 disabled:opacity-50 text-sm cursor-pointer"
                  >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'VERIFY & UPDATE PASSWORD'}
                  </button>
                  <button 
                    type="button"
                    onClick={() => setStep(1)}
                    className="w-full py-2 text-slate-500 font-bold text-xs hover:text-slate-900 transition-colors"
                  >
                    Resend OTP
                  </button>
                </div>
              </form>
            )}

            {/* Session Actions */}
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Need to end your session?</span>
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(true)}
                  className="font-bold text-red-600 hover:text-red-700 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl p-6 lg:p-8 max-w-md w-full shadow-2xl border border-slate-100 text-center"
            >
              <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-red-600 border border-red-100">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Confirm Logout</h3>
              <p className="text-sm text-slate-500 mb-6">
                Are you sure you want to log out of your administrative account? You will need to sign in again to access the dashboard.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLogoutAction}
                  className="flex-1 py-3 px-4 rounded-xl bg-red-600 text-white font-bold text-sm hover:bg-red-700 transition-all shadow-lg shadow-red-200 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
