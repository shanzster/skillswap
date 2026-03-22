'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import BottomNav from '@/components/BottomNav';
import PostCard, { Post } from '@/components/PostCard';
import { supabase } from '@/lib/supabase';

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

// ── Lightbox ──────────────────────────────────────────────────────────────────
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

export default function ProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<{
    id: string; first_name: string | null; last_name: string | null;
    username: string | null; bio: string | null; avatar_url: string | null;
    role: string | null; is_verified: boolean;
    skills_to_teach: string[] | null; portfolio_images: { url: string; label: string }[] | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ index: number } | null>(null);
  const [activeTab, setActiveTab] = useState<'portfolio' | 'posts'>('posts');

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/auth/login'); return; }
      setUserId(user.id);

      // Try with portfolio_images first; fall back if column doesn't exist yet
      let prof: any = null;
      const { data: d1, error: e1 } = await supabase
        .from('profiles')
        .select('id,first_name,last_name,username,bio,avatar_url,role,is_verified,skills_to_teach,portfolio_images')
        .eq('id', user.id)
        .maybeSingle();

      if (e1) {
        // Column likely missing — retry without it
        const { data: d2 } = await supabase
          .from('profiles')
          .select('id,first_name,last_name,username,bio,avatar_url,role,is_verified,skills_to_teach')
          .eq('id', user.id)
          .maybeSingle();
        prof = d2 ? { ...d2, portfolio_images: [] } : null;
      } else {
        prof = d1;
      }

      setProfile(prof as any);
      setLoading(false);
    })();
  }, [supabase, router]);

  const loadPosts = useCallback(async (uid: string, prof: { first_name: string | null; last_name: string | null; username: string | null; avatar_url: string | null }) => {
    const { data: postData } = await supabase
      .from('skill_swap_posts')
      .select('id,user_id,title,description,skill_to_teach,skill_to_learn,created_at,images')
      .eq('user_id', uid).order('created_at', { ascending: false }).limit(20);

    if (!postData?.length) { setPosts([]); setPostsLoading(false); return; }

    const ids = postData.map(p => p.id);
    const [likesRes] = await Promise.all([
      supabase.from('post_likes').select('post_id').in('post_id', ids),
    ]);
    const likeMap = new Map<string, number>();
    for (const r of likesRes.data ?? []) likeMap.set((r as any).post_id, (likeMap.get((r as any).post_id) ?? 0) + 1);

    const first = prof.first_name ?? '';
    const last = prof.last_name ?? '';
    const username = prof.username ?? 'unknown';
    const displayName = `${first} ${last}`.trim() || username;
    const avatar = displayName.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || 'U';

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
    setPostsLoading(false);
  }, [supabase]);

  useEffect(() => {
    if (userId && profile) loadPosts(userId, profile);
  }, [userId, profile, loadPosts]);

  const deletePost = useCallback(async (id: string) => {
    await supabase.from('skill_swap_posts').delete().eq('id', id);
    setPosts(prev => prev.filter(p => p.id !== id));
  }, [supabase]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#f0f4f8' }}>
        <span className="w-8 h-8 rounded-full border-4 border-[#2563eb] border-t-transparent animate-spin" />
      </div>
    );
  }

  const fullName = `${profile?.first_name ?? ''} ${profile?.last_name ?? ''}`.trim() || profile?.username || 'Your Name';
  const initials = fullName.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || 'U';
  const portfolio = normalizePortfolio(profile?.portfolio_images ?? []);
  const portfolioUrls = portfolio.map(p => p.url);

  return (
    <div className="min-h-screen pb-24" style={{ background: '#f0f4f8' }}>
      {lightbox && <Lightbox images={portfolioUrls} index={lightbox.index} onClose={() => setLightbox(null)} />}
      <div className="max-w-lg mx-auto">

        {/* Header */}
        <header className="sticky top-0 z-10 px-5 py-4 flex items-center justify-between"
          style={{ background: '#f0f4f8', boxShadow: '0 4px 12px #c8d0dc' }}>
          <div className="flex items-center gap-2.5">
            <Image src="/Skillswap.png" alt="SkillSwap" width={28} height={28} className="rounded-xl object-contain" />
            <span className="font-bold text-[#1a1a2e] text-lg">Profile</span>
          </div>
          <button onClick={() => router.push('/edit-profile')}
            className="w-9 h-9 rounded-2xl flex items-center justify-center" style={neuRaised}>
            <svg className="w-4.5 h-4.5 text-[#64748b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
            </svg>
          </button>
        </header>

        {/* Avatar + info */}
        <div className="px-5 pt-6 pb-4 flex flex-col items-center gap-3">
          <div className="rounded-3xl overflow-hidden flex items-center justify-center font-bold text-white"
            style={{ width: 88, height: 88, background: profile?.avatar_url ? undefined : '#2563eb', fontSize: 28, boxShadow: '6px 6px 14px #c8d0dc, -6px -6px 14px #ffffff' }}>
            {profile?.avatar_url
              ? <img src={profile.avatar_url} alt={fullName} className="w-full h-full object-cover" />
              : initials}
          </div>
          <div className="text-center">
            <h2 className="font-bold text-[#1a1a2e] text-xl">{fullName}</h2>
            {profile?.username && <p className="text-sm text-[#94a3b8]">@{profile.username}</p>}
            {profile?.bio && <p className="text-sm text-[#64748b] mt-1 leading-relaxed">{profile.bio}</p>}
          </div>

          {/* Skills */}
          {(profile?.skills_to_teach?.length ?? 0) > 0 && (
            <div className="flex flex-wrap gap-2 justify-center">
              {(profile?.skills_to_teach ?? []).map(s => (
                <span key={s} className="px-3 py-1 rounded-full text-xs font-semibold text-white" style={{ background: '#2563eb', boxShadow: '2px 2px 6px rgba(37,99,235,0.3)' }}>{s}</span>
              ))}
            </div>
          )}

          {/* Stats */}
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

        {/* Portfolio tab */}
        {activeTab === 'portfolio' && (
          <div className="px-5">
            {portfolio.length === 0 ? (
              <div className="rounded-3xl p-8 flex flex-col items-center gap-3 text-center" style={neuRaised}>
                <div className="w-14 h-14 rounded-full flex items-center justify-center" style={neuPressed}>
                  <svg className="w-7 h-7 text-[#94a3b8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                  </svg>
                </div>
                <p className="font-semibold text-[#1a1a2e]">No portfolio yet</p>
                <p className="text-sm text-[#64748b]">Add images in Edit Profile to showcase your skills</p>
                <button onClick={() => router.push('/edit-profile')}
                  className="mt-1 px-5 py-2 rounded-full text-sm font-semibold text-white"
                  style={{ background: '#2563eb', boxShadow: '2px 2px 8px rgba(37,99,235,0.35)' }}>
                  Add Portfolio
                </button>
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

        {/* Posts tab */}
        {activeTab === 'posts' && (
          <div className="px-5">
            {postsLoading ? (
              <div className="grid grid-cols-2 gap-4">
                {[1, 2].map(i => (
                  <div key={i} className="rounded-3xl p-4 animate-pulse" style={neuRaised}>
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-14 h-14 rounded-2xl bg-[#d1dae6]" />
                      <div className="h-3 bg-[#d1dae6] rounded-full w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="rounded-3xl p-8 flex flex-col items-center gap-3 text-center" style={neuRaised}>
                <p className="font-semibold text-[#1a1a2e]">No posts yet</p>
                <button onClick={() => router.push('/create')}
                  className="px-5 py-2 rounded-full text-sm font-semibold text-white"
                  style={{ background: '#2563eb', boxShadow: '2px 2px 8px rgba(37,99,235,0.35)' }}>
                  Create Post
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {posts.map(p => (
                  <PostCard key={p.id} post={p} onDeletePost={deletePost} flipped={flippedId === p.id} onFlip={setFlippedId} />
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
