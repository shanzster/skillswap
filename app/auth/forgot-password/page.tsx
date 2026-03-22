'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });

    setLoading(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setSent(true);
  };

  const neuInset = {
    background: '#f0f4f8',
    boxShadow: 'inset 4px 4px 8px #c8d0dc, inset -4px -4px 8px #ffffff',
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
            <h1 className="text-2xl font-bold text-[#1a1a2e]">Forgot password?</h1>
            <p className="text-sm text-[#64748b] mt-1">
              {sent ? 'Check your inbox for the reset link.' : "No worries, we'll send you a reset link."}
            </p>
          </div>
        </div>

        {sent ? (
          /* ── Success state ── */
          <div
            className="rounded-3xl p-6 flex flex-col items-center gap-4 text-center"
            style={{ background: '#f0f4f8', boxShadow: '8px 8px 16px #c8d0dc, -8px -8px 16px #ffffff' }}
          >
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: '#f0f4f8', boxShadow: '6px 6px 12px #c8d0dc, -6px -6px 12px #ffffff' }}
            >
              <svg className="w-8 h-8 text-[#84cc16]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1a1a2e]">Email sent to</p>
              <p className="text-sm text-[#2563eb] font-bold mt-0.5">{email}</p>
            </div>
            <p className="text-xs text-[#64748b] leading-relaxed">
              Click the link in the email to reset your password. If you don't see it, check your spam folder.
            </p>
            <button
              onClick={() => { setSent(false); setEmail(''); }}
              className="text-sm text-[#64748b] underline underline-offset-2"
            >
              Try a different email
            </button>
          </div>
        ) : (
          /* ── Form ── */
          <div
            className="rounded-3xl p-6 flex flex-col gap-5"
            style={{ background: '#f0f4f8', boxShadow: '8px 8px 16px #c8d0dc, -8px -8px 16px #ffffff' }}
          >
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wider pl-1">
                Email
              </label>
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl" style={neuInset}>
                <svg className="w-4 h-4 text-[#94a3b8] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="flex-1 bg-transparent text-[#1a1a2e] text-sm placeholder:text-[#94a3b8] outline-none"
                />
              </div>
            </div>

            {error && (
              <div
                className="px-4 py-3 rounded-2xl text-sm text-red-500 font-medium"
                style={neuInset}
              >
                {error}
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={loading || !email}
              className="w-full py-4 rounded-2xl font-bold text-white text-sm tracking-wide transition-all active:scale-[0.97] disabled:opacity-60"
              style={{
                background: '#2563eb',
                boxShadow: '6px 6px 14px rgba(37,99,235,0.35), -3px -3px 8px rgba(255,255,255,0.7)',
              }}
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </div>
        )}

        {/* Back to login */}
        <div
          className="rounded-2xl px-6 py-4 flex items-center justify-between"
          style={{ background: '#f0f4f8', boxShadow: '6px 6px 12px #c8d0dc, -6px -6px 12px #ffffff' }}
        >
          <span className="text-sm text-[#64748b]">Remember your password?</span>
          <Link href="/auth/login" className="text-sm font-bold text-[#2563eb] active:opacity-70 transition-opacity">
            Log in →
          </Link>
        </div>

      </div>
    </div>
  );
}
