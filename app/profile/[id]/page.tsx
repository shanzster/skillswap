'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import BottomNav from '@/components/BottomNav';
import PostCard, { Post } from '@/components/PostCard';

const neuRaised = { background: '#f0f4f8', boxShadow: '4px 4px 10px #c8d0dc, -4px -4px 10px #ffffff' };
const neuPressed = { background: '#f0f4f8', boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff' };

function normalizePortfolio(raw: unknown[]): { url: string; label: string }[] {
  return (raw ?? []).map(item => {
    if (typeof item === 'string') {
      try {
        const parsed = JSON.parse(item);
        if (parsed && typeof parsed === 'object' && parsed.url) return parsed as { url: string; label: string };
      } catch {}
      return { url: item, label: '' };
    }
    return item as { url: string; label: string };
  });
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function Lightbox({ images, index, onClose }: { images: string[]; index: number; onClose: () => void }) {
  const [current, setCurrent] = useState(index);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" onClick={onClose}>
      <button className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center" onClick={onClose}>
        <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      {current > 0 && (
        <button className="absolute left-4 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center"
          onClick={e => { e.stopPropagation(); setCurrent(c => c - 1); }}>
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}
      <img src={images[current]} alt="" className="max-w-[90vw] max-h-[80vh] object-contain rounded-2xl" onClick={e => e.stopPropagation()} />
      {current < images.length - 1 && (
        <button className="absolute right-4 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center"
          onClick={e => { e.stopPropagation(); setCurrent(c => c + 1); }}>
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}
      <p className="absolute bottom-6 text-white/60 text-sm">{current + 1} / {images.length}</p>
    </div>
  );
}

type ProfileData = {
  id: string; first_name: string | null; last_name: string | null;
  username: string | null; bio: string | null; avatar_url: string | null;
  role: string | null; is_verified: boolean;
  skills_to_teach: string[] | null; portfolio_images: { url: string; label: string }[] | null;
};

export default function UserProfilePage() {
  const router = useRouter();
  const params = useParams();
  const profileId = params.id as string;

  const [me, setMe] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ index: number } | null>(null);
  const [activeTab, setActiveTab] = useState<'portfolio' | 'posts'>('portfolio');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setMe(data.user?.id ?? null));
  }, []);

  useEffect(() => {
    if (!profileId) return;
    (async () => {
      setLoading(true);
      const { data: prof, error: profErr } = await supabase
        .from('profiles')
        .select('id,first_name,last_name,username,bio,avatar_url,role,is_verified,skills_to_teach,portfolio_images')
        .eq('id', profileId).single();

      if (profErr || !prof) { setError('Profile not found'); setLoading(false); return; }
      setProfile(prof);

      const { data: postData } = await supabase
        .from('skill_swap_posts')
        .select('id,user_id,title,description,skill_to_teach,skill_to_learn,created_at,images')
        .eq('user_id', profileId).order('created_at', { ascending: false }).limit(20);

      if (postData?.length) {
        const ids = postData.map(p => p.id);
        const { data: likesRows } = await supabase.from('post_likes').select('post_id').in('post_id', ids);
        const likeMap = new Map<string, number>();
        for (const r of likesRows ?? []) likeMap.set((r as any).post_id, (likeMap.get((r as any).post_id) ?? 0) + 1);

        const first = prof.first_name ?? '';
        const last = prof.last_name ?? '';
        const username = prof.username ?? 'unknown';
        const displayName = `${first} ${last}`.trim() || username;
        const avatar = displayName.split(/\s+/).slice(0, 2).map((w: string) => w[0]?.toUpperCase() ?? '').join('') || 'U';

        setPosts(postData.map(r => ({
          id: r.id, user_id: r.user_id, created_at: r.created_at,
          author: { first_name: first, last_name: last, username, avatar, avatar_url: prof.avatar_url },
          rating: 0, ratings_count: 0,
          title: r.title, description: r.description,
          skill_to_teach: r.skill_to_teach, skill_to_learn: r.skill_to_learn,
          timestamp: timeAgo(r.created_at),
          likes: likeMap.get(r.id) ?? 0, comments: 0,
          images: r.images ?? [],
        })));
      }
      setLoading(false);
    })();
  }, [profileId]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#f0f4f8' }}>
      <span className="w-8 h-8 rounded-full border-4 border-[#2563eb] border-t-transparent animate-spin" />
    </div>
  );

  if (error || !profile) return (
    <div className="min-h-screen pb-24" style={{ background: '#f0f4f8' }}>
      <div className="max-w-lg mx-auto px-5 pt-20 text-center">
        <p className="text-red-500">{error ?? 'Profile not found'}</p>
        <button onClick={() => router.back()} className="mt-4 px-5 py-2 rounded-full text-sm font-semibold text-white" style={{ background: '#2563eb' }}>Go back</button>
      </div>
      <BottomNav />
    </div>
  );

  const fullName = `${profile.first_name ?? ''} ${profile.last_name ?? ''}`.trim() || profile.username || 'Unknown';
  const initials = fullName.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || 'U';
  const portfolio = normalizePortfolio(profile.portfolio_images ?? []);
  const portfolioUrls = portfolio.map(p => p.url);
  const isOwnProfile = me === profileId;

  return (
    <div className="min-h-screen pb-24" style={{ background: '#f0f4f8' }}>
      {lightbox && <Lightbox images={portfolioUrls} index={lightbox.index} onClose={() => setLightbox(null)} />}
      <div className="max-w-lg mx-auto">

        <header className="sticky top-0 z-10 px-4 py-3 flex items-center gap-3"
          style={{ background: '#f0f4f8', boxShadow: '0 4px 12px #c8d0dc' }}>
          <button onClick={() => router.back()} className="w-9 h-9 rounded-2xl flex items-center justify-center" style={neuRaised}>
            <svg className="w-5 h-5 text-[#64748b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <Image src="/Skillswap.png" alt="SkillSwap" width={28} height={28} className="rounded-xl object-contain" />
          <p className="font-bold text-[#1a1a2e] text-base flex-1 truncate">{fullName}</p>
          {isOwnProfile && (
            <button onClick={() => router.push('/edit-profile')} className="w-9 h-9 rounded-2xl flex items-center justify-center" style={neuRaised}>
              <svg className="w-4 h-4 text-[#64748b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
              </svg>
            </button>
          )}
        </header>

        {/* Avatar + info */}
        <div className="px-5 pt-6 pb-4 flex flex-col items-center gap-3">
          <div className="rounded-3xl overflow-hidden flex items-center justify-center font-bold text-white"
            style={{ width: 88, height: 88, background: profile.avatar_url ? undefined : '#2563eb', fontSize: 28, boxShadow: '6px 6px 14px #c8d0dc, -6px -6px 14px #ffffff' }}>
            {profile.avatar_url
              ? <img src={profile.avatar_url} alt={fullName} className="w-full h-full object-cover" />
              : initials}
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-2">
              <h2 className="font-bold text-[#1a1a2e] text-xl">{fullName}</h2>
              {profile.is_verified && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white" style={{ background: '#84cc16' }}>✓ Verified</span>
              )}
            </div>
            {profile.username && <p className="text-sm text-[#94a3b8]">@{profile.username}</p>}
            {profile.bio && <p className="text-sm text-[#64748b] mt-1 leading-relaxed">{profile.bio}</p>}
          </div>

          {(profile.skills_to_teach?.length ?? 0) > 0 && (
            <div className="flex flex-wrap gap-2 justify-center">
              {profile.skills_to_teach!.map(s => (
                <span key={s} className="px-3 py-1 rounded-full text-xs font-semibold text-white" style={{ background: '#2563eb', boxShadow: '2px 2px 6px rgba(37,99,235,0.3)' }}>{s}</span>
              ))}
            </div>
          )}

          <div className="flex gap-6 mt-1">
            <div className="text-center">
              <p className="font-bold text-[#1a1a2e] text-lg">{posts.length}</p>
              <p className="text-[11px] text-[#94a3b8]">Posts</p>
            </div>
            <div className="text-center">
              <p className="font-bold text-[#1a1a2e] text-lg">{portfolio.length}</p>
              <p className="text-[11px] text-[#94a3b8]">Portfolio</p>
            </div>
          </div>

          {!isOwnProfile && (
            <button onClick={() => router.push(`/message?user=${profileId}`)}
              className="w-full py-3 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2"
              style={{ background: '#2563eb', boxShadow: '3px 3px 10px rgba(37,99,235,0.35)' }}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              Message
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="px-5 pb-3 flex gap-3">
          {(['portfolio', 'posts'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className="flex-1 py-2.5 rounded-2xl text-sm font-semibold capitalize transition-all"
              style={activeTab === tab
                ? { background: '#2563eb', color: '#fff', boxShadow: '3px 3px 8px rgba(37,99,235,0.35)' }
                : { ...neuRaised, color: '#64748b' }}>
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'portfolio' && (
          <div className="px-5">
            {portfolio.length === 0 ? (
              <div className="rounded-3xl p-8 flex flex-col items-center gap-2 text-center" style={neuRaised}>
                <p className="font-semibold text-[#1a1a2e]">No portfolio yet</p>
                <p className="text-sm text-[#64748b]">This user hasn't added any portfolio images</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {portfolio.map((item, i) => (
                  <button key={i} onClick={() => setLightbox({ index: i })}
                    className="rounded-2xl overflow-hidden text-left" style={{ boxShadow: '3px 3px 8px #c8d0dc, -3px -3px 8px #ffffff' }}>
                    <div className="aspect-square">
                      <img src={item.url} alt={item.label} className="w-full h-full object-cover" />
                    </div>
                    {item.label ? (
                      <div className="px-2 py-1" style={{ background: '#f0f4f8' }}>
                        <p className="text-[10px] font-semibold text-[#1a1a2e] truncate">{item.label}</p>
                      </div>
                    ) : null}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'posts' && (
          <div className="px-5">
            {posts.length === 0 ? (
              <div className="rounded-3xl p-8 text-center" style={neuRaised}>
                <p className="font-semibold text-[#1a1a2e]">No posts yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {posts.map(p => (
                  <PostCard key={p.id} post={p} flipped={flippedId === p.id} onFlip={setFlippedId} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
