'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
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

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError || !authData.session) {
      setLoading(false);
      setError('Invalid email or password. Please try again.');
      return;
    }

    const userId = authData.session.user.id;
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('first_name, last_name, username')
      .eq('id', userId)
      .single();

    setLoading(false);

    // PGRST116 = no rows found — profile doesn't exist yet, send to details
    if (profileError && profileError.code !== 'PGRST116') {
      setError('Error loading profile. Please try again.');
      return;
    }

    const isProfileComplete = profile?.first_name && profile?.last_name && profile?.username;
    router.push(isProfileComplete ? '/home' : '/auth/details');
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center px-6 py-12"
      style={{ background: '#f0f4f8' }}
    >
      <div className="w-full max-w-sm flex flex-col gap-8">

        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-24 h-24 flex items-center justify-center">
            <Image src="/Skillswap.png" alt="SkillSwap" width={96} height={96} className="rounded-2xl object-contain" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-[#1a1a2e]">Welcome back</h1>
            <p className="text-sm text-[#64748b] mt-1">Log in to your SkillSwap account</p>
          </div>
        </div>

        {/* Form card */}
        <div
          className="rounded-3xl p-6 flex flex-col gap-5"
          style={{
            background: '#f0f4f8',
            boxShadow: '8px 8px 16px #c8d0dc, -8px -8px 16px #ffffff',
          }}
        >
          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wider pl-1">
              Email
            </label>
            <div
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl"
              style={{
                background: '#f0f4f8',
                boxShadow: 'inset 4px 4px 8px #c8d0dc, inset -4px -4px 8px #ffffff',
              }}
            >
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

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wider pl-1">
                Password
              </label>
              <Link href="/auth/forgot-password" className="text-xs text-[#2563eb] font-semibold">
                Forgot password?
              </Link>
            </div>
            <div
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl"
              style={{
                background: '#f0f4f8',
                boxShadow: 'inset 4px 4px 8px #c8d0dc, inset -4px -4px 8px #ffffff',
              }}
            >
              <svg className="w-4 h-4 text-[#94a3b8] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="flex-1 bg-transparent text-[#1a1a2e] text-sm placeholder:text-[#94a3b8] outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="text-[#94a3b8] hover:text-[#64748b] transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <EyeIcon open={showPassword} />
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div
              className="px-4 py-3 rounded-2xl text-sm text-red-500 font-medium"
              style={{
                background: '#f0f4f8',
                boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff',
              }}
            >
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="button"
            onClick={handleLogin}
            disabled={loading}
            className="w-full py-4 rounded-2xl font-bold text-white text-sm tracking-wide transition-all active:scale-[0.97] disabled:opacity-60"
            style={{
              background: '#2563eb',
              boxShadow: '6px 6px 14px rgba(37,99,235,0.35), -3px -3px 8px rgba(255,255,255,0.7)',
            }}
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-[#d1dae6]" />
          <span className="text-xs text-[#94a3b8] font-medium">or</span>
          <div className="flex-1 h-px bg-[#d1dae6]" />
        </div>

        {/* Sign up link */}
        <div
          className="rounded-2xl px-6 py-4 flex items-center justify-between"
          style={{
            background: '#f0f4f8',
            boxShadow: '6px 6px 12px #c8d0dc, -6px -6px 12px #ffffff',
          }}
        >
          <span className="text-sm text-[#64748b]">Don't have an account?</span>
          <Link
            href="/auth/register"
            className="text-sm font-bold text-[#2563eb] active:opacity-70 transition-opacity"
          >
            Sign up →
          </Link>
        </div>

      </div>
    </div>
  );
}
