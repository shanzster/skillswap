'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.477 0-8.268-2.943-9.542-7a9.97 9.97 0 012.121-3.364M6.343 6.343A9.965 9.965 0 0112 5c4.477 0 8.268 2.943 9.542 7a9.97 9.97 0 01-1.284 2.516M6.343 6.343L3 3m3.343 3.343l11.314 11.314M15 12a3 3 0 00-3-3m0 0L9 6m3 3l3 3" />
    </svg>
  );
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  // Supabase sends the token in the URL hash — we need to wait for the session
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setSessionReady(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const strengthLevel = Math.min(4, Math.floor(password.length / 3));
  const strengthColors = ['#ef4444', '#f59e0b', '#3b82f6', '#84cc16'];
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong'];

  const neuInset = {
    background: '#f0f4f8',
    boxShadow: 'inset 4px 4px 8px #c8d0dc, inset -4px -4px 8px #ffffff',
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }

    setError(null);
    setLoading(true);

    const { error: updateError } = await supabase.auth.updateUser({ password });

    setLoading(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setDone(true);
    setTimeout(() => router.push('/auth/login'), 2500);
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center px-6 py-12" style={{ background: '#f0f4f8' }}>
      <div className="w-full max-w-sm flex flex-col gap-8">

        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-24 h-24 flex items-center justify-center">
            <Image src="/Skillswap.png" alt="SkillSwap" width={96} height={96} className="rounded-2xl object-contain" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-[#1a1a2e]">
              {done ? 'Password updated' : 'Set new password'}
            </h1>
            <p className="text-sm text-[#64748b] mt-1">
              {done ? 'Redirecting you to login...' : 'Choose a strong password for your account.'}
            </p>
          </div>
        </div>

        {done ? (
          /* ── Success ── */
          <div
            className="rounded-3xl p-6 flex flex-col items-center gap-4 text-center"
            style={{ background: '#f0f4f8', boxShadow: '8px 8px 16px #c8d0dc, -8px -8px 16px #ffffff' }}
          >
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: '#f0f4f8', boxShadow: '6px 6px 12px #c8d0dc, -6px -6px 12px #ffffff' }}
            >
              <svg className="w-8 h-8 text-[#84cc16]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-sm text-[#64748b]">Your password has been reset successfully.</p>
          </div>
        ) : !sessionReady ? (
          /* ── Waiting for token ── */
          <div
            className="rounded-3xl p-6 flex flex-col items-center gap-3 text-center"
            style={{ background: '#f0f4f8', boxShadow: '8px 8px 16px #c8d0dc, -8px -8px 16px #ffffff' }}
          >
            <div className="w-8 h-8 rounded-full border-2 border-[#2563eb] border-t-transparent animate-spin" />
            <p className="text-sm text-[#64748b]">Verifying your reset link...</p>
            <p className="text-xs text-[#94a3b8]">Make sure you opened this page from the email link.</p>
          </div>
        ) : (
          /* ── Form ── */
          <form
            onSubmit={handleReset}
            className="rounded-3xl p-6 flex flex-col gap-5"
            style={{ background: '#f0f4f8', boxShadow: '8px 8px 16px #c8d0dc, -8px -8px 16px #ffffff' }}
          >
            {/* New password */}
            <div>
              <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wider pl-1 mb-1.5 block">
                New Password
              </label>
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl" style={neuInset}>
                <svg className="w-4 h-4 text-[#94a3b8] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min. 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="flex-1 bg-transparent text-[#1a1a2e] text-sm placeholder:text-[#94a3b8] outline-none"
                />
                <button type="button" onClick={() => setShowPassword(v => !v)}
                  className="text-[#94a3b8] hover:text-[#64748b] transition-colors">
                  <EyeIcon open={showPassword} />
                </button>
              </div>
              {/* Strength bar */}
              {password.length > 0 && (
                <div className="mt-2.5 flex flex-col gap-1.5">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((lvl) => (
                      <div key={lvl} className="h-1.5 flex-1 rounded-full transition-all duration-300"
                        style={{ background: lvl <= strengthLevel ? strengthColors[strengthLevel - 1] : '#d1dae6' }} />
                    ))}
                  </div>
                  {strengthLevel > 0 && (
                    <span className="text-xs font-medium pl-1" style={{ color: strengthColors[strengthLevel - 1] }}>
                      {strengthLabels[strengthLevel - 1]}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Confirm password */}
            <div>
              <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wider pl-1 mb-1.5 block">
                Confirm Password
              </label>
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl" style={neuInset}>
                <svg className="w-4 h-4 text-[#94a3b8] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="flex-1 bg-transparent text-[#1a1a2e] text-sm placeholder:text-[#94a3b8] outline-none"
                />
                <button type="button" onClick={() => setShowConfirm(v => !v)}
                  className="text-[#94a3b8] hover:text-[#64748b] transition-colors">
                  <EyeIcon open={showConfirm} />
                </button>
              </div>
            </div>

            {error && (
              <div className="px-4 py-3 rounded-2xl text-sm text-red-500 font-medium" style={neuInset}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl font-bold text-white text-sm tracking-wide transition-all active:scale-[0.97] disabled:opacity-60"
              style={{
                background: '#2563eb',
                boxShadow: '6px 6px 14px rgba(37,99,235,0.35), -3px -3px 8px rgba(255,255,255,0.7)',
              }}
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}

      </div>
    </div>
  );
}
