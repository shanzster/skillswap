'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export interface Post {
  id: string;
  user_id: string;
  created_at: string;
  author: {
    first_name: string;
    last_name: string;
    username: string;
    avatar: string;
    avatar_url?: string | null;
  };
  rating: number;
  ratings_count: number;
  title: string;
  description: string;
  skill_to_teach: string;
  skill_to_learn: string;
  timestamp: string;
  likes: number;
  comments: number;
  images?: string[];
}

function Avatar({ url, initials, size = 56 }: { url?: string | null; initials: string; size?: number }) {
  return (
    <div className="rounded-2xl overflow-hidden flex items-center justify-center font-bold text-white shrink-0"
      style={{ width: size, height: size, background: url ? undefined : '#2563eb', boxShadow: '4px 4px 10px #c8d0dc, -4px -4px 10px #ffffff', fontSize: size * 0.3 }}>
      {url ? <img src={url} alt={initials} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : initials}
    </div>
  );
}

const neuRaised = { background: '#f0f4f8', boxShadow: '3px 3px 6px #c8d0dc, -3px -3px 6px #ffffff' };

export default function PostCard({ post, onDeletePost, flipped = false, onFlip }: {
  post: Post; onDeletePost?: (id: string) => void; flipped?: boolean; onFlip?: (id: string | null) => void;
}) {
  const router = useRouter();
  const displayName = `${post.author.first_name} ${post.author.last_name}`.trim() || post.author.username;

  const [menuOpen, setMenuOpen] = useState(false);
  const [me, setMe] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);
  const [likesLocal, setLikesLocal] = useState(post.likes);
  const [compatScore, setCompatScore] = useState<{ score: number; reason: string } | null>(null);
  const [compatLoading, setCompatLoading] = useState(false);

  useEffect(() => setLikesLocal(post.likes), [post.likes]);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => { if (active) setMe(data.user?.id ?? null); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!me) return;
    supabase.from('post_likes').select('post_id').eq('post_id', post.id).eq('user_id', me).maybeSingle().then(({ data }) => setLiked(!!data));
  }, [me, post.id]);

  useEffect(() => {
    if (!menuOpen) return;
    const fn = () => setMenuOpen(false);
    document.addEventListener('click', fn);
    return () => document.removeEventListener('click', fn);
  }, [menuOpen]);

  useEffect(() => {
    if (!flipped || !me || compatScore !== null || compatLoading) return;
    setCompatLoading(true);
    Promise.all([
      supabase.from('profiles').select('skills_to_teach,bio').eq('id', me).maybeSingle(),
      supabase.from('profiles').select('skills_to_teach,bio').eq('id', post.user_id).maybeSingle(),
    ]).then(([myRes, theirRes]) => {
      return fetch('/api/compatibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          myProfile: myRes.data ?? {},
          theirProfile: theirRes.data ?? {},
          post: { title: post.title, skill_to_teach: post.skill_to_teach, skill_to_learn: post.skill_to_learn },
        }),
      });
    }).then(r => r.json()).then(json => {
      setCompatScore(json);
      setCompatLoading(false);
    }).catch(() => {
      setCompatScore({ score: 0, reason: 'Could not load score' });
      setCompatLoading(false);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flipped, me, post.user_id]);

  const toggleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!me) return;
    if (liked) {
      await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', me);
      setLiked(false); setLikesLocal(n => Math.max(0, n - 1));
    } else {
      await supabase.from('post_likes').insert({ post_id: post.id, user_id: me });
      setLiked(true); setLikesLocal(n => n + 1);
    }
  };

  const isOwner = !!me && me === post.user_id;
  const isEditable = isOwner && (Date.now() - new Date(post.created_at).getTime()) < 10 * 60 * 1000;

  return (
    <div className={`flip-card${flipped ? ' flipped' : ''}`} style={{ height: '280px' }}>
      <div className="flip-card-inner" style={{ boxShadow: '6px 6px 14px #c8d0dc, -6px -6px 14px #ffffff', borderRadius: '1.5rem' }}>

        {/* FRONT */}
        <div className="flip-card-front flex flex-col items-center justify-center gap-3 p-4 cursor-pointer select-none relative"
          style={{ background: '#f0f4f8' }} onClick={() => onFlip?.(post.id)}>
          <div className="absolute top-2.5 right-2.5 z-10" onClick={e => e.stopPropagation()}>
            <button onClick={() => setMenuOpen(v => !v)} className="w-7 h-7 rounded-xl flex items-center justify-center text-[#94a3b8]" style={neuRaised}>
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="12" cy="19" r="1.5" /></svg>
            </button>
            {menuOpen && isOwner && onDeletePost && (
              <div className="absolute right-0 mt-1 w-32 rounded-2xl overflow-hidden z-20" style={neuRaised}>
                {isEditable && (
                  <button className="w-full text-left px-4 py-3 text-sm text-[#2563eb] font-medium border-b border-[#e2e8f0]"
                    onClick={() => { setMenuOpen(false); router.push(`/create?edit=${post.id}`); }}>Edit</button>
                )}
                {isEditable && (
                  <button className="w-full text-left px-4 py-3 text-sm text-red-500 font-medium"
                    onClick={() => { setMenuOpen(false); if (confirm('Delete this post?')) onDeletePost(post.id); }}>Delete</button>
                )}
                {!isEditable && (
                  <div className="px-4 py-3 text-[11px] text-[#94a3b8]">Edit window expired</div>
                )}
              </div>
            )}
          </div>
          <button onClick={e => { e.stopPropagation(); router.push(`/profile/${post.user_id}`); }}>
            <Avatar url={post.author.avatar_url} initials={post.author.avatar} size={64} />
          </button>
          <div className="text-center">
            <p className="font-bold text-[#1a1a2e] text-sm leading-tight">{displayName}</p>
            <p className="text-xs text-[#94a3b8] mt-0.5">@{post.author.username}</p>
          </div>
          {post.skill_to_teach && (
            <span className="px-3 py-1 rounded-full text-xs font-semibold text-white" style={{ background: '#2563eb', boxShadow: '2px 2px 6px rgba(37,99,235,0.3)' }}>{post.skill_to_teach}</span>
          )}
        </div>

        {/* BACK */}
        <div className="flip-card-back flex flex-col p-4 relative" style={{ background: '#f0f4f8' }}>
          <button onClick={() => onFlip?.(null)} className="absolute top-2.5 left-2.5 z-10 w-7 h-7 rounded-xl flex items-center justify-center text-[#94a3b8]" style={neuRaised}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </button>

          <div className="flex items-center gap-2 mt-1 mb-1.5 pl-8">
            <Avatar url={post.author.avatar_url} initials={post.author.avatar} size={24} />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#1a1a2e] truncate">{displayName}</p>
              <p className="text-[10px] text-[#94a3b8]">{post.timestamp}</p>
            </div>
          </div>

          <p className="font-bold text-[#1a1a2e] text-xs leading-snug mb-1 line-clamp-1">{post.title}</p>
          <p className="text-[11px] text-[#64748b] leading-relaxed line-clamp-2">{post.description}</p>

          <div className="flex gap-1.5 flex-wrap mt-1.5">
            {post.skill_to_teach && <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold text-white" style={{ background: '#2563eb' }}>{post.skill_to_teach}</span>}
            {post.skill_to_learn && <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold text-[#3a5a00]" style={{ background: '#d9f99d' }}>wants: {post.skill_to_learn}</span>}
          </div>

          {/* Compatibility score */}
          <div className="mt-1.5" style={{ minHeight: '22px' }}>
            {(compatLoading ? (
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full border-2 border-[#84cc16] border-t-transparent animate-spin" />
                <span className="text-[10px] text-[#94a3b8]">Scoring match...</span>
              </div>
            ) : compatScore ? (
              <div className="flex items-start gap-1.5">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0" style={{
                  background: compatScore.score >= 70 ? '#d9f99d' : compatScore.score >= 40 ? '#fef9c3' : '#fee2e2',
                  color: compatScore.score >= 70 ? '#3a5a00' : compatScore.score >= 40 ? '#713f12' : '#991b1b',
                }}>{compatScore.score}% match</span>
                <span className="text-[10px] text-[#64748b] leading-tight line-clamp-2">{compatScore.reason}</span>
              </div>
            ) : null)}
          </div>

          <div className="flex items-center gap-2 mt-auto pt-2" style={{ borderTop: '1px solid #d1dae6' }}>
            <button onClick={toggleLike} className="flex items-center gap-1 text-[11px] font-semibold transition-colors" style={{ color: liked ? '#84cc16' : '#94a3b8' }}>
              <svg className="w-3.5 h-3.5" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              {likesLocal}
            </button>
            {/* Eye — view detail page */}
            <button onClick={e => { e.stopPropagation(); router.push(`/post/${post.id}`); }}
              className="w-7 h-7 rounded-xl flex items-center justify-center text-[#94a3b8]" style={neuRaised}>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            {!isOwner && (
              <button onClick={e => { e.stopPropagation(); router.push(`/message?user=${post.user_id}&post=${post.id}`); }}
                className="ml-auto w-7 h-7 rounded-xl flex items-center justify-center"
                style={{ background: '#2563eb', boxShadow: '2px 2px 6px rgba(37,99,235,0.35)' }}>
                <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
