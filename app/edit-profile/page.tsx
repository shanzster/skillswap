'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import BottomNav from '@/components/BottomNav';
import SkillsSelector from '@/components/SkillsSelector';
import { updateProfile, fetchProfile } from '@/lib/profile';
import { supabase } from '@/lib/supabase';

const neuRaised = { background: '#f0f4f8', boxShadow: '4px 4px 10px #c8d0dc, -4px -4px 10px #ffffff' };
const neuPressed = { background: '#f0f4f8', boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff' };

// Handles both legacy string[] and new {url,label}[] stored in DB
function normalizePortfolio(raw: unknown[]): { url: string; label: string }[] {
  return (raw ?? []).map(item => {
    if (typeof item === 'string') {
      // Could be a plain URL or a JSON-stringified object
      try {
        const parsed = JSON.parse(item);
        if (parsed && typeof parsed === 'object' && parsed.url) return parsed as { url: string; label: string };
      } catch {}
      return { url: item, label: '' };
    }
    return item as { url: string; label: string };
  });
}

export default function EditProfilePage() {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const portfolioInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({ firstName: '', lastName: '', username: '', bio: '' });
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState<string | null>(null);
  const [portfolioImages, setPortfolioImages] = useState<{ url: string; label: string }[]>([]);
  const [portfolioUploading, setPortfolioUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetchProfile().then(({ profile, error: fetchError }) => {
      if (fetchError && fetchError !== 'Profile not found. Please complete your profile setup.') {
        // Try direct query as fallback
        supabase.auth.getSession().then(async ({ data: { session } }) => {
          if (!session) return;
          const { data } = await supabase
            .from('profiles')
            .select('first_name,last_name,username,bio,avatar_url,skills_to_teach,portfolio_images')
            .eq('id', session.user.id)
            .maybeSingle();
          if (data) {
            setFormData({
              firstName: data.first_name || '',
              lastName: data.last_name || '',
              username: data.username || '',
              bio: data.bio || '',
            });
            setSelectedSkills(data.skills_to_teach || []);
            setCurrentAvatarUrl(data.avatar_url);
            setPortfolioImages(normalizePortfolio(data.portfolio_images || []));
          }
          setFetching(false);
        });
        return;
      }
      if (profile) {
        setFormData({
          firstName: profile.first_name || '',
          lastName: profile.last_name || '',
          username: profile.username || '',
          bio: profile.bio || '',
        });
        setSelectedSkills(profile.skills_to_teach || []);
        setCurrentAvatarUrl(profile.avatar_url);
        setPortfolioImages(normalizePortfolio(profile.portfolio_images || []));
      }
      setFetching(false);
    });
  }, []);

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please select an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Image must be under 5MB'); return; }
    setAvatarFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
    e.target.value = '';
  };

  const handlePortfolioPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    if (portfolioImages.length + files.length > 12) {
      setError('Max 12 portfolio images'); return;
    }
    setPortfolioUploading(true);
    setError(null);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setPortfolioUploading(false); return; }

    const uploaded: { url: string; label: string }[] = [];
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) { setError('Each image must be under 5MB'); continue; }
      const ext = file.name.split('.').pop();
      const path = `${session.user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('portfolio').upload(path, file, { upsert: false });
      if (upErr) { setError(`Upload failed: ${upErr.message}`); continue; }
      const { data: urlData } = supabase.storage.from('portfolio').getPublicUrl(path);
      uploaded.push({ url: urlData.publicUrl, label: '' });
    }
    setPortfolioImages(prev => [...prev, ...uploaded]);
    setPortfolioUploading(false);
    e.target.value = '';
  };

  const removePortfolioImage = (idx: number) => {
    setPortfolioImages(prev => prev.filter((_, i) => i !== idx));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    let avatarUrl = currentAvatarUrl;
    if (avatarFile) {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setError('Not authenticated'); setLoading(false); return; }
      const ext = avatarFile.name.split('.').pop();
      const fileName = `${session.user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('avatars').upload(fileName, avatarFile, { upsert: false });
      if (upErr) { setError(`Upload failed: ${upErr.message}`); setLoading(false); return; }
      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(fileName);
      avatarUrl = urlData.publicUrl;
    }

    const { error: updateError } = await updateProfile({
      first_name: formData.firstName,
      last_name: formData.lastName,
      username: formData.username,
      bio: formData.bio,
      skills_to_teach: selectedSkills,
      avatar_url: avatarUrl,
      portfolio_images: portfolioImages,
    });

    setLoading(false);
    if (updateError) { setError(updateError); return; }
    router.push('/profile');
  };

  const displayName = `${formData.firstName} ${formData.lastName}`.trim() || formData.username || 'U';
  const initials = displayName.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || 'U';
  const avatarSrc = previewUrl || currentAvatarUrl;

  if (fetching) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#f0f4f8' }}>
        <span className="w-8 h-8 rounded-full border-4 border-[#2563eb] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: '#f0f4f8' }}>
      <div className="max-w-lg mx-auto">

        {/* Header */}
        <header className="sticky top-0 z-10 px-5 py-4 flex items-center gap-3"
          style={{ background: '#f0f4f8', boxShadow: '0 4px 12px #c8d0dc' }}>
          <button onClick={() => router.back()}
            className="w-9 h-9 rounded-2xl flex items-center justify-center" style={neuRaised}>
            <svg className="w-5 h-5 text-[#64748b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <Image src="/Skillswap.png" alt="SkillSwap" width={28} height={28} className="rounded-xl object-contain" />
          <h1 className="font-bold text-[#1a1a2e] text-lg flex-1">Edit Profile</h1>
        </header>

        <form onSubmit={handleSubmit} className="px-5 pt-6 space-y-5">

          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <button type="button" onClick={() => avatarInputRef.current?.click()}
              className="relative rounded-3xl overflow-hidden flex items-center justify-center font-bold text-white"
              style={{ width: 88, height: 88, background: avatarSrc ? undefined : '#2563eb', fontSize: 28, boxShadow: '6px 6px 14px #c8d0dc, -6px -6px 14px #ffffff' }}>
              {avatarSrc
                ? <img src={avatarSrc} alt="avatar" className="w-full h-full object-cover" />
                : initials}
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
            </button>
            <button type="button" onClick={() => avatarInputRef.current?.click()}
              className="text-sm font-semibold text-[#2563eb]">Change Photo</button>
            <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarSelect} />
          </div>

          {/* Name fields */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl px-4 py-3" style={neuPressed}>
              <label className="text-[10px] font-semibold text-[#94a3b8] uppercase tracking-wide">First Name</label>
              <input name="firstName" value={formData.firstName} onChange={handleChange} required
                placeholder="First" className="w-full bg-transparent text-sm font-semibold text-[#1a1a2e] outline-none mt-0.5 placeholder-[#94a3b8]" />
            </div>
            <div className="rounded-2xl px-4 py-3" style={neuPressed}>
              <label className="text-[10px] font-semibold text-[#94a3b8] uppercase tracking-wide">Last Name</label>
              <input name="lastName" value={formData.lastName} onChange={handleChange} required
                placeholder="Last" className="w-full bg-transparent text-sm font-semibold text-[#1a1a2e] outline-none mt-0.5 placeholder-[#94a3b8]" />
            </div>
          </div>

          <div className="rounded-2xl px-4 py-3" style={neuPressed}>
            <label className="text-[10px] font-semibold text-[#94a3b8] uppercase tracking-wide">Username</label>
            <input name="username" value={formData.username} onChange={handleChange} required
              placeholder="your_username" className="w-full bg-transparent text-sm font-semibold text-[#1a1a2e] outline-none mt-0.5 placeholder-[#94a3b8]" />
          </div>

          <div className="rounded-2xl px-4 py-3" style={neuPressed}>
            <label className="text-[10px] font-semibold text-[#94a3b8] uppercase tracking-wide">Bio</label>
            <textarea name="bio" value={formData.bio} onChange={handleChange} rows={3}
              placeholder="Tell others about yourself..."
              className="w-full bg-transparent text-sm text-[#1a1a2e] outline-none mt-0.5 resize-none placeholder-[#94a3b8]" />
          </div>

          {/* Skills */}
          <div className="rounded-2xl px-4 py-3" style={neuPressed}>
            <label className="text-[10px] font-semibold text-[#94a3b8] uppercase tracking-wide block mb-2">Skills I Can Teach</label>
            <SkillsSelector selectedSkills={selectedSkills} onChange={setSelectedSkills} placeholder="Select or add skills" />
          </div>

          {/* Portfolio Gallery */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="font-bold text-[#1a1a2e] text-sm">Portfolio Gallery</p>
                <p className="text-xs text-[#94a3b8]">{portfolioImages.length}/12 images</p>
              </div>
              {portfolioImages.length < 12 && (
                <button type="button" onClick={() => portfolioInputRef.current?.click()}
                  disabled={portfolioUploading}
                  className="px-4 py-2 rounded-2xl text-xs font-bold text-white disabled:opacity-50"
                  style={{ background: '#84cc16', boxShadow: '2px 2px 8px rgba(132,204,22,0.35)' }}>
                  {portfolioUploading ? 'Uploading...' : '+ Add'}
                </button>
              )}
              <input ref={portfolioInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handlePortfolioPick} />
            </div>

            {portfolioImages.length === 0 ? (
              <button type="button" onClick={() => portfolioInputRef.current?.click()}
                className="w-full rounded-3xl p-8 flex flex-col items-center gap-2 text-center" style={neuRaised}>
                <div className="w-12 h-12 rounded-full flex items-center justify-center" style={neuPressed}>
                  <svg className="w-6 h-6 text-[#94a3b8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-[#1a1a2e]">Add portfolio images</p>
                <p className="text-xs text-[#94a3b8]">Showcase your work — up to 12 images</p>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {portfolioImages.map((item, i) => (
                  <div key={i} className="rounded-2xl overflow-hidden" style={{ boxShadow: '3px 3px 8px #c8d0dc, -3px -3px 8px #ffffff' }}>
                    <div className="relative aspect-square">
                      <img src={item.url} alt={item.label} className="w-full h-full object-cover" />
                      <button type="button" onClick={() => removePortfolioImage(i)}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center">
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                    <div className="px-2 py-1.5" style={{ background: '#f0f4f8' }}>
                      <input
                        type="text"
                        placeholder="Skill label (e.g. Mural Painting)"
                        value={item.label}
                        onChange={e => setPortfolioImages(prev => prev.map((p, idx) => idx === i ? { ...p, label: e.target.value } : p))}
                        maxLength={40}
                        className="w-full bg-transparent text-[11px] font-semibold text-[#1a1a2e] outline-none placeholder-[#94a3b8]"
                      />
                    </div>
                  </div>
                ))}
                {portfolioImages.length < 12 && (
                  <button type="button" onClick={() => portfolioInputRef.current?.click()}
                    className="aspect-square rounded-2xl flex items-center justify-center" style={neuRaised}>
                    <svg className="w-7 h-7 text-[#94a3b8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                  </button>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-2xl px-4 py-3 text-sm text-red-500 font-medium" style={neuPressed}>{error}</div>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-4 rounded-2xl font-bold text-white text-sm transition-all active:scale-95 disabled:opacity-50"
            style={{ background: '#2563eb', boxShadow: '4px 4px 12px rgba(37,99,235,0.4), -2px -2px 6px #ffffff' }}>
            {loading ? 'Saving...' : 'Save Changes'}
          </button>

        </form>
      </div>
      <BottomNav />
    </div>
  );
}
