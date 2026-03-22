'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import BottomNav from '@/components/BottomNav';

const neuRaised = { background: '#f0f4f8', boxShadow: '4px 4px 10px #c8d0dc, -4px -4px 10px #ffffff' };
const neuPressed = { background: '#f0f4f8', boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff' };

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

interface PostDetail {
  id: string;
  user_id: string;
  title: string;
  description: string;
  skill_to_teach: string;
  skill_to_learn: string;
  created_at: string;
  images: string[];
  author: {
    first_name: string | null;
    last_name: string | null;
    username: string | null;
    avatar_url: string | null;
  };
  likes: number;
  liked: boolean;
}

export default function PostDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [activeImg, setActiveImg] = useState(0);
  const [compatScore, setCompatScore] = useState<{ score: number; reason: string } | null>(null);
  const [compatLoading, setCompatLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setMe(data.user?.id ?? null));
  }, []);

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      const { data: postData } = await supabase
        .from('skill_swap_posts')
        .select('id,user_id,title,description,skill_to_teach,skill_to_learn,created_at,images')
        .eq('id', id)
        .maybeSingle();

      if (!postData) { setLoading(false); return; }

      const [profRes, likesRes] = await Promise.all([
        supabase.from('profiles').select('first_name,last_name,username,avatar_url').eq('id', postData.user_id).maybeSingle(),
        supabase.from('post_likes').select('user_id').eq('post_id', id),
      ]);

      setLikesCount(likesRes.data?.length ?? 0);
      setPost({
        ...postData,
        images: postData.images ?? [],
        author: profRes.data ?? { first_name: null, last_name: null, username: null, avatar_url: null },
        likes: likesRes.data?.length ?? 0,
        liked: false,
      });
      setLoading(false);
    })();
  }, [id]);

  useEffect(() => {
    if (!me || !id) return;
    supabase.from('post_likes').select('post_id').eq('post_id', id).eq('user_id', me).maybeSingle()
      .then(({ data }) => setLiked(!!data));
  }, [me, id]);

  useEffect(() => {
    if (!post || !me || post.user_id === me) return;
    setCompatLoading(true);
    Promise.all([
      supabase.from('profiles').select('skills_to_teach,bio').eq('id', me).maybeSingle(),
      supabase.from('profiles').select('skills_to_teach,bio').eq('id', post.user_id).maybeSingle(),
    ]).then(([myRes, theirRes]) =>
      fetch('/api/compatibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          myProfile: myRes.data ?? {},
          theirProfile: theirRes.data ?? {},
          post: { title: post.title, skill_to_teach: post.skill_to_teach, skill_to_learn: post.skill_to_learn },
        }),
      })
    ).then(r => r.json()).then(json => {
      setCompatScore(json);
      setCompatLoading(false);
    }).catch(() => setCompatLoading(false));
  }, [post, me]);

  const toggleLike = async () => {
    if (!me || !id) return;
    if (liked) {
      await supabase.from('post_likes').delete().eq('post_id', id).eq('user_id', me);
      setLiked(false); setLikesCount(n => Math.max(0, n - 1));
    } else {
      await supabase.from('post_likes').insert({ post_id: id, user_id: me });
      setLiked(true); setLikesCount(n => n + 1);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pb-24 flex items-center justify-center" style={{ background: '#f0f4f8' }}>
        <span className="w-8 h-8 rounded-full border-4 border-[#2563eb] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen pb-24 flex flex-col items-center justify-center gap-3" style={{ background: '#f0f4f8' }}>
        <p className="font-bold text-[#1a1a2e]">Post not found</p>
        <button onClick={() => router.back()} className="text-sm text-[#2563eb] font-semibold">Go back</button>
      </div>
    );
  }

  const displayName = `${post.author.first_name ?? ''} ${post.author.last_name ?? ''}`.trim() || post.author.username || 'Unknown';
  const avatarInitials = displayName.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || 'U';
  const isOwner = me === post.user_id;

  return (
    <div className="min-h-screen pb-24" style={{ background: '#f0f4f8' }}>
      <div className="max-w-lg mx-auto">

        {/* Header */}
        <header className="sticky top-0 z-10 px-4 py-3 flex items-center gap-3"
          style={{ background: '#f0f4f8', boxShadow: '0 4px 12px #c8d0dc' }}>
          <button onClick={() => router.back()} className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0" style={neuRaised}>
            <svg className="w-5 h-5 text-[#64748b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <Image src="/Skillswap.png" alt="SkillSwap" width={28} height={28} className="rounded-xl object-contain" />
          <p className="font-bold text-[#1a1a2e] flex-1 truncate">{post.title}</p>
        </header>

        <div className="px-4 pt-5 space-y-4">

          {/* Image gallery */}
          {post.images.length > 0 && (
            <div className="rounded-3xl overflow-hidden" style={neuRaised}>
              <div className="relative w-full" style={{ aspectRatio: '16/9' }}>
                <img
                  src={post.images[activeImg]}
                  alt={`Post image ${activeImg + 1}`}
                  className="w-full h-full object-cover"
                />
                {post.images.length > 1 && (
                  <>
                    <button
                      onClick={() => setActiveImg(i => (i - 1 + post.images.length) % post.images.length)}
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ background: 'rgba(240,244,248,0.85)', boxShadow: '2px 2px 6px #c8d0dc' }}>
                      <svg className="w-4 h-4 text-[#1a1a2e]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setActiveImg(i => (i + 1) % post.images.length)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ background: 'rgba(240,244,248,0.85)', boxShadow: '2px 2px 6px #c8d0dc' }}>
                      <svg className="w-4 h-4 text-[#1a1a2e]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                    {/* Dots */}
                    <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">
                      {post.images.map((_, i) => (
                        <button key={i} onClick={() => setActiveImg(i)}
                          className="rounded-full transition-all"
                          style={{ width: i === activeImg ? 16 : 6, height: 6, background: i === activeImg ? '#2563eb' : 'rgba(255,255,255,0.7)' }} />
                      ))}
                    </div>
                  </>
                )}
              </div>
              {/* Thumbnail strip */}
              {post.images.length > 1 && (
                <div className="flex gap-2 p-3 overflow-x-auto">
                  {post.images.map((img, i) => (
                    <button key={i} onClick={() => setActiveImg(i)}
                      className="shrink-0 rounded-xl overflow-hidden transition-all"
                      style={{ width: 56, height: 56, outline: i === activeImg ? '2px solid #2563eb' : '2px solid transparent', outlineOffset: 2 }}>
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Author */}
          <button onClick={() => router.push(`/profile/${post.user_id}`)}
            className="w-full flex items-center gap-3 p-4 rounded-3xl transition-all active:scale-[0.98]" style={neuRaised}>
            <div className="w-12 h-12 rounded-2xl overflow-hidden flex items-center justify-center font-bold text-white shrink-0"
              style={{ background: post.author.avatar_url ? undefined : '#2563eb', boxShadow: '3px 3px 8px #c8d0dc, -3px -3px 8px #ffffff', fontSize: 16 }}>
              {post.author.avatar_url
                ? <img src={post.author.avatar_url} alt={displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                : avatarInitials}
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="font-bold text-sm text-[#1a1a2e] truncate">{displayName}</p>
              <p className="text-xs text-[#94a3b8]">@{post.author.username ?? 'unknown'} · {timeAgo(post.created_at)}</p>
            </div>
            <svg className="w-4 h-4 text-[#94a3b8] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Title + description */}
          <div className="rounded-3xl p-5 space-y-2" style={neuRaised}>
            <p className="font-bold text-[#1a1a2e] text-base leading-snug">{post.title}</p>
            <p className="text-sm text-[#64748b] leading-relaxed">{post.description}</p>
          </div>

          {/* Skill badges */}
          <div className="flex gap-3 flex-wrap">
            {post.skill_to_teach && (
              <div className="flex-1 rounded-2xl p-4 flex flex-col gap-1" style={neuPressed}>
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wide">Offers</p>
                <span className="px-3 py-1.5 rounded-full text-sm font-bold text-white self-start" style={{ background: '#2563eb', boxShadow: '2px 2px 8px rgba(37,99,235,0.35)' }}>
                  {post.skill_to_teach}
                </span>
              </div>
            )}
            {post.skill_to_learn && (
              <div className="flex-1 rounded-2xl p-4 flex flex-col gap-1" style={neuPressed}>
                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wide">Wants</p>
                <span className="px-3 py-1.5 rounded-full text-sm font-bold text-[#3a5a00] self-start" style={{ background: '#d9f99d', boxShadow: '2px 2px 8px rgba(132,204,22,0.25)' }}>
                  {post.skill_to_learn}
                </span>
              </div>
            )}
          </div>

          {/* AI Compat score */}
          {!isOwner && (
            <div className="rounded-3xl p-4 flex items-center gap-3" style={neuRaised}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: '#f0f4f8', boxShadow: 'inset 2px 2px 5px #c8d0dc, inset -2px -2px 5px #ffffff' }}>
                <svg className="w-5 h-5 text-[#84cc16]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                </svg>
              </div>
              {compatLoading ? (
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full border-2 border-[#84cc16] border-t-transparent animate-spin" />
                  <span className="text-sm text-[#94a3b8]">Calculating match...</span>
                </div>
              ) : compatScore ? (
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold" style={{
                      background: compatScore.score >= 70 ? '#d9f99d' : compatScore.score >= 40 ? '#fef9c3' : '#fee2e2',
                      color: compatScore.score >= 70 ? '#3a5a00' : compatScore.score >= 40 ? '#713f12' : '#991b1b',
                    }}>{compatScore.score}% match</span>
                    <p className="text-xs font-bold text-[#1a1a2e]">AI Compatibility</p>
                  </div>
                  <p className="text-xs text-[#64748b] leading-relaxed">{compatScore.reason}</p>
                </div>
              ) : (
                <p className="text-sm text-[#94a3b8]">AI match score</p>
              )}
            </div>
          )}

          {/* Like + Message actions */}
          <div className="flex gap-3">
            <button onClick={toggleLike}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-semibold text-sm transition-all active:scale-[0.97]"
              style={liked ? { background: '#f0f4f8', boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff', color: '#84cc16' } : { ...neuRaised, color: '#94a3b8' }}>
              <svg className="w-4 h-4" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              {likesCount} {likesCount === 1 ? 'Like' : 'Likes'}
            </button>
            {!isOwner && (
              <button onClick={() => router.push(`/message?user=${post.user_id}&post=${post.id}`)}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm text-white transition-all active:scale-[0.97]"
                style={{ background: '#2563eb', boxShadow: '4px 4px 12px rgba(37,99,235,0.4), -2px -2px 8px #ffffff' }}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                Message
              </button>
            )}
          </div>

        </div>
      </div>
      <BottomNav />
    </div>
  );
}
