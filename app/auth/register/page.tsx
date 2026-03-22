'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function deriveRole(email: string): 'student' | 'professional' | null {
  if (!email.includes('@')) return null;
  const domain = email.split('@')[1].toLowerCase();
  const academic = [
    /\.edu$/, /\.edu\./, /\.ac\.[a-z]{2}$/, /\.edu\.[a-z]{2}$/,
    /^school\./, /university/, /college/, /institute/,
  ];
  return academic.some((p) => p.test(domain)) ? 'student' : 'professional';
}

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

function FieldError({ msg }: { msg: string | undefined }) {
  if (!msg) return null;
  return <p className="text-red-400 text-xs mt-1.5 ml-1">{msg}</p>;
}

const neuInset = {
  background: '#f0f4f8',
  boxShadow: 'inset 4px 4px 8px #c8d0dc, inset -4px -4px 8px #ffffff',
};

export default function RegisterPage() {
  const router = useRouter();

  const [email, setEmail]                     = useState('');
  const [password, setPassword]               = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword]       = useState(false);
  const [showConfirm, setShowConfirm]         = useState(false);
  const [touched, setTouched]                 = useState<Record<string, boolean>>({});
  const [submitError, setSubmitError]         = useState<string | null>(null);
  const [loading, setLoading]                 = useState(false);

  const touch = (field: string) => setTouched((t) => ({ ...t, [field]: true }));

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!email)                                e.email = 'Email is required.';
    else if (!isValidEmail(email))             e.email = 'Enter a valid email address.';
    if (!password)                             e.password = 'Password is required.';
    else if (password.length < 8)             e.password = 'Password must be at least 8 characters.';
    if (!confirmPassword)                      e.confirmPassword = 'Please confirm your password.';
    else if (confirmPassword !== password)     e.confirmPassword = 'Passwords do not match.';
    return e;
  }, [email, password, confirmPassword]);

  const isFormValid = Object.keys(errors).length === 0;
  const role = deriveRole(email);

  const strengthLevel = Math.min(4, Math.floor(password.length / 3));
  const strengthColors = ['#ef4444', '#f59e0b', '#3b82f6', '#84cc16'];
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong'];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true, confirmPassword: true });
    if (!isFormValid) return;

    setSubmitError(null);
    setLoading(true);

    const { data, error: signUpError } = await supabase.auth.signUp({ email, password });

    setLoading(false);

    if (signUpError) {
      if (signUpError.message.toLowerCase().includes('rate limit')) {
        setSubmitError('Too many attempts. Please wait a few minutes and try again.');
      } else if (signUpError.message.toLowerCase().includes('already registered')) {
        setSubmitError('This email already exists. Please log in instead.');
      } else {
        setSubmitError(signUpError.message);
      }
      return;
    }

    if (data?.user && data.user.identities && data.user.identities.length === 0) {
      setSubmitError('This email already exists. Please log in instead.');
      return;
    }

    if (data?.user && !data.user.confirmed_at) {
      router.push(`/auth/verify?email=${encodeURIComponent(email)}`);
    } else if (data?.user && data.user.confirmed_at) {
      router.push('/auth/details');
    } else {
      setSubmitError('Registration failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center px-6 py-12 overflow-y-auto" style={{ background: '#f0f4f8' }}>
      <div className="w-full max-w-sm flex flex-col gap-7 py-4">

        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-24 h-24 flex items-center justify-center">
            <Image src="/Skillswap.png" alt="SkillSwap" width={96} height={96} className="rounded-2xl object-contain" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-[#1a1a2e]">Create account</h1>
            <p className="text-sm text-[#64748b] mt-1">Join SkillSwap and start exchanging skills</p>
          </div>
        </div>

        {/* Form card */}
        <form
          onSubmit={handleRegister}
          noValidate
          className="rounded-3xl p-6 flex flex-col gap-5"
          style={{ background: '#f0f4f8', boxShadow: '8px 8px 16px #c8d0dc, -8px -8px 16px #ffffff' }}
        >

          {/* Email */}
          <div>
            <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wider pl-1 mb-1.5 block">
              Email
            </label>
            <div
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl"
              style={touched.email && errors.email
                ? { ...neuInset, boxShadow: `${neuInset.boxShadow}, 0 0 0 2px #ef4444` }
                : neuInset}
            >
              <svg className="w-4 h-4 text-[#94a3b8] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => touch('email')}
                className="flex-1 bg-transparent text-[#1a1a2e] text-sm placeholder:text-[#94a3b8] outline-none"
              />
            </div>
            <FieldError msg={touched.email ? errors.email : undefined} />
            {/* Role badge */}
            {role && !errors.email && (
              <div className="mt-2 flex">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                  style={{
                    background: '#f0f4f8',
                    boxShadow: '3px 3px 6px #c8d0dc, -3px -3px 6px #ffffff',
                    color: role === 'student' ? '#2563eb' : '#65a30d',
                  }}
                >
                  <span>{role === 'student' ? '🎓' : '💼'}</span>
                  {role === 'student' ? 'Student Account' : 'Professional Account'}
                </span>
              </div>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wider pl-1 mb-1.5 block">
              Password
            </label>
            <div
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl"
              style={touched.password && errors.password
                ? { ...neuInset, boxShadow: `${neuInset.boxShadow}, 0 0 0 2px #ef4444` }
                : neuInset}
            >
              <svg className="w-4 h-4 text-[#94a3b8] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Min. 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => touch('password')}
                className="flex-1 bg-transparent text-[#1a1a2e] text-sm placeholder:text-[#94a3b8] outline-none"
              />
              <button type="button" onClick={() => setShowPassword((v) => !v)}
                className="text-[#94a3b8] hover:text-[#64748b] transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}>
                <EyeIcon open={showPassword} />
              </button>
            </div>
            <FieldError msg={touched.password ? errors.password : undefined} />
            {/* Strength bar */}
            {password.length > 0 && (
              <div className="mt-2.5 flex flex-col gap-1.5">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((lvl) => (
                    <div
                      key={lvl}
                      className="h-1.5 flex-1 rounded-full transition-all duration-300"
                      style={{
                        background: lvl <= strengthLevel ? strengthColors[strengthLevel - 1] : '#d1dae6',
                        boxShadow: lvl <= strengthLevel ? `inset 1px 1px 2px rgba(0,0,0,0.1)` : 'none',
                      }}
                    />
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
            <div
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl"
              style={touched.confirmPassword && errors.confirmPassword
                ? { ...neuInset, boxShadow: `${neuInset.boxShadow}, 0 0 0 2px #ef4444` }
                : neuInset}
            >
              <svg className="w-4 h-4 text-[#94a3b8] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <input
                type={showConfirm ? 'text' : 'password'}
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onBlur={() => touch('confirmPassword')}
                className="flex-1 bg-transparent text-[#1a1a2e] text-sm placeholder:text-[#94a3b8] outline-none"
              />
              <button type="button" onClick={() => setShowConfirm((v) => !v)}
                className="text-[#94a3b8] hover:text-[#64748b] transition-colors"
                aria-label={showConfirm ? 'Hide' : 'Show'}>
                <EyeIcon open={showConfirm} />
              </button>
            </div>
            <FieldError msg={touched.confirmPassword ? errors.confirmPassword : undefined} />
          </div>

          {/* Server error */}
          {submitError && (
            <div
              className="px-4 py-3 rounded-2xl text-sm text-red-500 font-medium"
              style={{ background: '#f0f4f8', boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff' }}
            >
              {submitError}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl font-bold text-white text-sm tracking-wide transition-all active:scale-[0.97] disabled:opacity-60 mt-1"
            style={{
              background: '#2563eb',
              boxShadow: '6px 6px 14px rgba(37,99,235,0.35), -3px -3px 8px rgba(255,255,255,0.7)',
            }}
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-[#d1dae6]" />
          <span className="text-xs text-[#94a3b8] font-medium">or</span>
          <div className="flex-1 h-px bg-[#d1dae6]" />
        </div>

        {/* Login link */}
        <div
          className="rounded-2xl px-6 py-4 flex items-center justify-between"
          style={{ background: '#f0f4f8', boxShadow: '6px 6px 12px #c8d0dc, -6px -6px 12px #ffffff' }}
        >
          <span className="text-sm text-[#64748b]">Already have an account?</span>
          <Link href="/auth/login" className="text-sm font-bold text-[#2563eb] active:opacity-70 transition-opacity">
            Log in →
          </Link>
        </div>

      </div>
    </div>
  );
}
