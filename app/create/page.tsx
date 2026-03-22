'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import BottomNav from '@/components/BottomNav';

const neuRaised = { background: '#f0f4f8', boxShadow: '4px 4px 10px #c8d0dc, -4px -4px 10px #ffffff' };
const neuPressed = { background: '#f0f4f8', boxShadow: 'inset 3px 3px 7px #c8d0dc, inset -3px -3px 7px #ffffff' };

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-[#64748b] uppercase tracking-wide pl-1">{label}</label>
      {children}
    </div>
  );
}

function CreatePostForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');
  const isEdit = !!editId;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skillToTeach, setSkillToTeach] = useState('');
  const [skillToLearn, setSkillToLearn] = useState('');
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) { router.push('/auth/login'); return; }
      setUserId(data.user.id);
    });
  }, [router]);

  // Pre-fill when editing
  useEffect(() => {
    if (!editId) return;
    supabase.from('skill_swap_posts').select('title,description,skill_to_teach,skill_to_learn').eq('id', editId).maybeSingle().then(({ data }) => {
      if (!data) return;
      setTitle(data.title ?? '');
      setDescription(data.description ?? '');
      setSkillToTeach(data.skill_to_teach ?? '');
      setSkillToLearn(data.skill_to_learn ?? '');
    });
  }, [editId]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    const remaining = 5 - images.length;
    const toAdd = files.slice(0, remaining);

    toAdd.forEach(file => {
      if (!file.type.startsWith('image/')) return;
      if (file.size > 5 * 1024 * 1024) { setErr('Each image must be under 5MB'); return; }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages(prev => [...prev, { file, preview: reader.result as string }]);
      };
      reader.readAsDataURL(file);
    });

    // reset input so same file can be re-picked
    e.target.value = '';
  };

  const removeImage = (idx: number) => {
    setImages(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setErr(null);
    setSubmitting(true);
    setUploadProgress(0);

    // Upload images
    const uploadedUrls: string[] = [];
    for (let i = 0; i < images.length; i++) {
      const { file } = images[i];
      const ext = file.name.split('.').pop();
      const path = `${userId}/${Date.now()}-${i}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('post-images')
        .upload(path, file, { upsert: false });

      if (upErr) { setErr(`Image upload failed: ${upErr.message}`); setSubmitting(false); return; }

      const { data: urlData } = supabase.storage.from('post-images').getPublicUrl(path);
      uploadedUrls.push(urlData.publicUrl);
      setUploadProgress(Math.round(((i + 1) / images.length) * 100));
    }

    // Upsert profile row
    await supabase.from('profiles').upsert({ id: userId }, { onConflict: 'id' });

    if (isEdit) {
      // Update existing post (text fields only, keep existing images)
      const { error: updErr } = await supabase.from('skill_swap_posts').update({
        title: title.trim(),
        description: description.trim(),
        skill_to_teach: skillToTeach.trim(),
        skill_to_learn: skillToLearn.trim(),
        ...(uploadedUrls.length > 0 && { images: uploadedUrls }),
      }).eq('id', editId);
      if (updErr) { setErr(updErr.message); setSubmitting(false); return; }
    } else {
      // Insert new post
      const { error: insErr } = await supabase.from('skill_swap_posts').insert({
        user_id: userId,
        title: title.trim(),
        description: description.trim(),
        skill_to_teach: skillToTeach.trim(),
        skill_to_learn: skillToLearn.trim(),
        images: uploadedUrls,
      });
      if (insErr) { setErr(insErr.message); setSubmitting(false); return; }
    }

    router.push('/home');
  };

  const canSubmit = title.trim() && description.trim() && skillToTeach.trim() && skillToLearn.trim() && !submitting;

  return (
    <div className="min-h-screen pb-28" style={{ background: '#f0f4f8' }}>
      <div className="max-w-lg mx-auto">

        {/* Header */}
        <header
          className="sticky top-0 z-10 px-5 py-4 flex items-center gap-3"
          style={{ background: '#f0f4f8', boxShadow: '0 4px 12px #c8d0dc' }}
        >
          <button
            onClick={() => router.back()}
            className="w-9 h-9 rounded-2xl flex items-center justify-center"
            style={neuRaised}
          >
            <svg className="w-5 h-5 text-[#64748b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <Image src="/Skillswap.png" alt="SkillSwap" width={28} height={28} className="rounded-xl object-contain" />
          <div>
            <h1 className="font-bold text-[#1a1a2e] text-lg leading-tight">{isEdit ? 'Edit Post' : 'Create Post'}</h1>
            <p className="text-xs text-[#94a3b8]">{isEdit ? 'Update your post details' : 'Share what you can teach & want to learn'}</p>
          </div>
        </header>

        <form onSubmit={handleSubmit} className="px-4 pt-5 space-y-5">

          {/* Error */}
          {err && (
            <div className="px-4 py-3 rounded-2xl text-sm text-red-500 font-medium" style={neuPressed}>
              {err}
            </div>
          )}

          {/* Image upload */}
          <Field label="Photos (optional, up to 5)">
            <div className="flex gap-3 flex-wrap">
              {images.map((img, idx) => (
                <div key={idx} className="relative w-20 h-20 rounded-2xl overflow-hidden shrink-0" style={neuRaised}>
                  <img src={img.preview} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 flex items-center justify-center"
                  >
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}

              {images.length < 5 && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-20 h-20 rounded-2xl flex flex-col items-center justify-center gap-1 shrink-0 transition-all active:scale-95"
                  style={neuRaised}
                >
                  <svg className="w-6 h-6 text-[#94a3b8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  <span className="text-[10px] text-[#94a3b8] font-medium">Add photo</span>
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleImagePick}
            />
          </Field>

          {/* Title */}
          <Field label="Title">
            <input
              type="text"
              placeholder="e.g. Let's swap React for Spanish"
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={80}
              required
              className="w-full px-4 py-3 rounded-2xl text-sm text-[#1a1a2e] placeholder-[#94a3b8] outline-none"
              style={neuPressed}
            />
            <p className="text-[10px] text-[#94a3b8] text-right pr-1">{title.length}/80</p>
          </Field>

          {/* Description */}
          <Field label="Description">
            <textarea
              placeholder="Describe what you're offering and what you're looking for in a swap partner..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={4}
              maxLength={500}
              required
              className="w-full px-4 py-3 rounded-2xl text-sm text-[#1a1a2e] placeholder-[#94a3b8] outline-none resize-none"
              style={neuPressed}
            />
            <p className="text-[10px] text-[#94a3b8] text-right pr-1">{description.length}/500</p>
          </Field>

          {/* Skills row */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="I can teach">
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. React"
                  value={skillToTeach}
                  onChange={e => setSkillToTeach(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-2xl text-sm text-[#1a1a2e] placeholder-[#94a3b8] outline-none pr-8"
                  style={neuPressed}
                />
                {skillToTeach && (
                  <span
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full"
                    style={{ background: '#2563eb' }}
                  />
                )}
              </div>
            </Field>

            <Field label="I want to learn">
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Spanish"
                  value={skillToLearn}
                  onChange={e => setSkillToLearn(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-2xl text-sm text-[#1a1a2e] placeholder-[#94a3b8] outline-none pr-8"
                  style={neuPressed}
                />
                {skillToLearn && (
                  <span
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full"
                    style={{ background: '#84cc16' }}
                  />
                )}
              </div>
            </Field>
          </div>

          {/* Preview badges */}
          {(skillToTeach || skillToLearn) && (
            <div className="px-4 py-3 rounded-2xl flex gap-2 flex-wrap items-center" style={neuRaised}>
              <span className="text-[11px] text-[#94a3b8] font-medium">Preview:</span>
              {skillToTeach && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold text-white" style={{ background: '#2563eb' }}>
                  {skillToTeach}
                </span>
              )}
              {skillToLearn && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold text-[#3a5a00]" style={{ background: '#d9f99d' }}>
                  wants: {skillToLearn}
                </span>
              )}
            </div>
          )}

          {/* Upload progress */}
          {submitting && images.length > 0 && uploadProgress < 100 && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[#64748b]">
                <span>Uploading photos...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={neuPressed}>
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%`, background: '#84cc16' }}
                />
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full py-4 rounded-2xl font-bold text-white text-sm transition-all active:scale-[0.98] disabled:opacity-40"
            style={{
              background: '#2563eb',
              boxShadow: canSubmit
                ? '4px 4px 12px rgba(37,99,235,0.4), -3px -3px 8px #ffffff'
                : 'none',
            }}
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                {images.length > 0 ? 'Uploading & saving...' : 'Saving...'}
              </span>
            ) : isEdit ? 'Save Changes' : 'Post Swap'}
          </button>

        </form>
      </div>

      <BottomNav />
    </div>
  );
}

export default function CreatePostPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#f0f4f8' }}>
        <span className="w-8 h-8 rounded-full border-4 border-[#2563eb] border-t-transparent animate-spin" />
      </div>
    }>
      <CreatePostForm />
    </Suspense>
  );
}
