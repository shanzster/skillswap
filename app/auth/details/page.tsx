'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import SkillsSelector from '@/components/SkillsSelector';

const steps = ['Personal', 'Username', 'Skills'];

const neuInset = {
  background: '#f0f4f8',
  boxShadow: 'inset 4px 4px 8px #c8d0dc, inset -4px -4px 8px #ffffff',
};

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-2">
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={i} className="flex items-center gap-2">
            <div className="flex flex-col items-center gap-1">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300"
                style={
                  done
                    ? { background: '#84cc16', color: '#fff', boxShadow: '3px 3px 6px rgba(132,204,22,0.3), -2px -2px 4px #fff' }
                    : active
                    ? { background: '#2563eb', color: '#fff', boxShadow: '3px 3px 8px rgba(37,99,235,0.35), -2px -2px 4px #fff' }
                    : { background: '#f0f4f8', color: '#94a3b8', boxShadow: '3px 3px 6px #c8d0dc, -3px -3px 6px #fff' }
                }
              >
                {done ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  i + 1
                )}
              </div>
              <span
                className="text-[10px] font-semibold"
                style={{ color: active ? '#2563eb' : done ? '#84cc16' : '#94a3b8' }}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className="w-8 h-0.5 mb-4 rounded-full transition-all duration-300"
                style={{ background: done ? '#84cc16' : '#d1dae6' }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function DetailsPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({ firstName: '', lastName: '', username: '' });
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const nextStep = () => {
    setError(null);
    if (step === 0) {
      if (!formData.firstName.trim() || !formData.lastName.trim()) {
        setError('Please enter your first and last name.');
        return;
      }
    }
    if (step === 1) {
      if (!formData.username.trim()) {
        setError('Please choose a username.');
        return;
      }
      if (!/^[a-zA-Z0-9_]+$/.test(formData.username.trim())) {
        setError('Username can only contain letters, numbers, and underscores.');
        return;
      }
    }
    setStep((s) => s + 1);
  };

  const handleSubmit = async () => {
    setError(null);
    setLoading(true);

    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      setError('Session expired. Please log in again.');
      setLoading(false);
      return;
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .upsert({
        id: session.user.id,
        first_name: formData.firstName.trim(),
        last_name: formData.lastName.trim(),
        username: formData.username.trim().toLowerCase(),
        skills_to_teach: selectedSkills,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });

    setLoading(false);

    if (updateError) {
      setError(updateError.code === '23505'
        ? 'That username is already taken. Please choose another.'
        : updateError.message);
      if (updateError.code === '23505') setStep(1);
      return;
    }

    router.push('/home');
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center px-6 py-12" style={{ background: '#f0f4f8' }}>
      <div className="w-full max-w-sm flex flex-col gap-7">

        {/* Logo + heading */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-24 h-24 flex items-center justify-center">
            <Image src="/Skillswap.png" alt="SkillSwap" width={96} height={96} className="rounded-2xl object-contain" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-[#1a1a2e]">Complete your profile</h1>
            <p className="text-sm text-[#64748b] mt-1">Just a few details to get you started</p>
          </div>
        </div>

        {/* Step indicator */}
        <StepIndicator current={step} />

        {/* Card */}
        <div
          className="rounded-3xl p-6 flex flex-col gap-5"
          style={{ background: '#f0f4f8', boxShadow: '8px 8px 16px #c8d0dc, -8px -8px 16px #ffffff' }}
        >

          {/* Step 0 — Personal */}
          {step === 0 && (
            <>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wider pl-1">First Name</label>
                <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl" style={neuInset}>
                  <svg className="w-4 h-4 text-[#94a3b8] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <input
                    type="text"
                    name="firstName"
                    placeholder="e.g. Juan"
                    value={formData.firstName}
                    onChange={handleChange}
                    className="flex-1 bg-transparent text-[#1a1a2e] text-sm placeholder:text-[#94a3b8] outline-none"
                    autoFocus
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wider pl-1">Last Name</label>
                <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl" style={neuInset}>
                  <svg className="w-4 h-4 text-[#94a3b8] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <input
                    type="text"
                    name="lastName"
                    placeholder="e.g. dela Cruz"
                    value={formData.lastName}
                    onChange={handleChange}
                    className="flex-1 bg-transparent text-[#1a1a2e] text-sm placeholder:text-[#94a3b8] outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {/* Step 1 — Username */}
          {step === 1 && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wider pl-1">Username</label>
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl" style={neuInset}>
                <span className="text-[#94a3b8] text-sm font-semibold shrink-0">@</span>
                <input
                  type="text"
                  name="username"
                  placeholder="your_username"
                  value={formData.username}
                  onChange={handleChange}
                  className="flex-1 bg-transparent text-[#1a1a2e] text-sm placeholder:text-[#94a3b8] outline-none"
                  autoFocus
                  autoCapitalize="none"
                />
              </div>
              <p className="text-xs text-[#94a3b8] pl-1 mt-0.5">Letters, numbers, and underscores only.</p>
            </div>
          )}

          {/* Step 2 — Skills */}
          {step === 2 && (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wider pl-1">Skills you can teach</label>
              <p className="text-xs text-[#94a3b8] pl-1">Pick at least one — you can always update this later.</p>
              <SkillsSelector
                selectedSkills={selectedSkills}
                onChange={setSelectedSkills}
                placeholder="Select or add skills"
              />
            </div>
          )}

          {/* Error */}
          {error && (
            <div
              className="px-4 py-3 rounded-2xl text-sm text-red-500 font-medium"
              style={neuInset}
            >
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 mt-1">
            {step > 0 && (
              <button
                type="button"
                onClick={() => { setStep(s => s - 1); setError(null); }}
                className="flex-1 py-3.5 rounded-2xl font-semibold text-sm text-[#64748b] transition-all active:scale-[0.97]"
                style={{ background: '#f0f4f8', boxShadow: '4px 4px 8px #c8d0dc, -4px -4px 8px #ffffff' }}
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={step < 2 ? nextStep : handleSubmit}
              disabled={loading}
              className="flex-1 py-3.5 rounded-2xl font-bold text-white text-sm tracking-wide transition-all active:scale-[0.97] disabled:opacity-60"
              style={{
                background: '#2563eb',
                boxShadow: '6px 6px 14px rgba(37,99,235,0.35), -3px -3px 8px rgba(255,255,255,0.7)',
              }}
            >
              {loading ? 'Saving...' : step < 2 ? 'Continue' : 'Finish'}
            </button>
          </div>
        </div>

        {/* Step hint */}
        <p className="text-center text-xs text-[#94a3b8]">
          Step {step + 1} of {steps.length}
        </p>

      </div>
    </div>
  );
}
