'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';

import BottomNav from '@/components/BottomNav';
import PostCard, { Post } from '@/components/PostCard';
import { supabase } from '@/lib/supabase';

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

type PostRow = {
  id: string; user_id: string; title: string;
  description: string; skill_to_teach: string;
  skill_to_learn: string; created_at: string;
  images?: string[];
};

type ProfileRow = {
  id: string; username: string | null;
  first_name: string | null; last_name: string | null; avatar_url: string | null;
};

const neuRaised = { background: '#f0f4f8', boxShadow: '3px 3px 6px #c8d0dc, -3px -3px 6px #ffffff' };
const neuPressed = { background: '#f0f4f8', boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff' };

export default function HomePage() {

  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [flippedId, setFlippedId] = useState<string | null>(null);

  // Current user's skills
  const [mySkills, setMySkills] = useState<string[]>([]);
  const [myUserId, setMyUserId] = useState<string | null>(null);
  const [sealedPostIds, setSealedPostIds] = useState<Set<string>>(new Set());

  // Filter state
  // matchMySkill: only show posts where skill_to_learn matches one of mySkills
  const [matchMySkill, setMatchMySkill] = useState(true);
  // selectedSkill: filter by a specific skill_to_teach on the post
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);

  // Derived: all unique skills across posts (for filter chips)
  const allSkills = useMemo(() => {
    const set = new Set<string>();
    allPosts.forEach(p => { if (p.skill_to_teach) set.add(p.skill_to_teach); });
    return Array.from(set).sort();
  }, [allPosts]);

  // Filtered posts
  const posts = useMemo(() => {
    let result = allPosts.filter(p => p.user_id !== myUserId && !sealedPostIds.has(p.id));
    if (matchMySkill && mySkills.length > 0) {
      const lower = mySkills.map(s => s.toLowerCase());
      result = result.filter(p => lower.includes((p.skill_to_learn ?? '').toLowerCase()));
    }
    if (selectedSkill) {
      result = result.filter(p => p.skill_to_teach.toLowerCase() === selectedSkill.toLowerCase());
    }
    return result;
  }, [allPosts, matchMySkill, mySkills, selectedSkill, myUserId, sealedPostIds]);

  const deletePost = useCallback(async (postId: string) => {
    const { error } = await supabase.from('skill_swap_posts').delete().eq('id', postId);
    if (!error) setAllPosts(prev => prev.filter(p => p.id !== postId));
  }, [supabase]);

  const loadFeed = useCallback(async () => {
    setErr(null);

    // Load current user's skills in parallel with posts
    const [userRes, postRes] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('skill_swap_posts')
        .select('id,user_id,title,description,skill_to_teach,skill_to_learn,created_at,images')
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    if (userRes.data.user) {
      setMyUserId(userRes.data.user.id);
      const [profRes, sealedRes] = await Promise.all([
        supabase.from('profiles').select('skills_to_teach').eq('id', userRes.data.user.id).maybeSingle(),
        supabase.from('inquiries').select('post_id').or(`post_owner_id.eq.${userRes.data.user.id},inquirer_id.eq.${userRes.data.user.id}`).eq('status', 'accepted'),
      ]);
      setMySkills((profRes.data as any)?.skills_to_teach ?? []);
      setSealedPostIds(new Set((sealedRes.data ?? []).map((r: any) => r.post_id)));
    }

    if (postRes.error) { setErr(postRes.error.message); return; }

    const postsRows = (postRes.data ?? []) as PostRow[];
    if (postsRows.length === 0) { setAllPosts([]); return; }

    const userIds = Array.from(new Set(postsRows.map(p => p.user_id)));
    const { data: profData, error: profErr } = await supabase
      .from('profiles').select('id,username,first_name,last_name,avatar_url').in('id', userIds);
    if (profErr) { setErr(profErr.message); return; }

    const profileMap = new Map<string, ProfileRow>();
    for (const pr of (profData ?? []) as ProfileRow[]) profileMap.set(pr.id, pr);

    const postIds = postsRows.map(p => p.id);
    const [likesRes, commentsRes, ratingsRes] = await Promise.all([
      supabase.from('post_likes').select('post_id').in('post_id', postIds),
      supabase.from('post_comments').select('post_id').in('post_id', postIds),
      supabase.from('post_ratings').select('post_id,rating').in('post_id', postIds),
    ]);

    if (likesRes.error) { setErr(likesRes.error.message); return; }
    if (commentsRes.error) { setErr(commentsRes.error.message); return; }
    if (ratingsRes.error) { setErr(ratingsRes.error.message); return; }

    const likeCountMap = new Map<string, number>();
    for (const r of likesRes.data ?? []) likeCountMap.set((r as any).post_id, (likeCountMap.get((r as any).post_id) ?? 0) + 1);

    const commentCountMap = new Map<string, number>();
    for (const r of commentsRes.data ?? []) commentCountMap.set((r as any).post_id, (commentCountMap.get((r as any).post_id) ?? 0) + 1);

    const ratingAgg = new Map<string, { sum: number; count: number }>();
    for (const r of ratingsRes.data ?? []) {
      const prev = ratingAgg.get((r as any).post_id) ?? { sum: 0, count: 0 };
      ratingAgg.set((r as any).post_id, { sum: prev.sum + Number((r as any).rating ?? 0), count: prev.count + 1 });
    }

    const mapped: Post[] = postsRows.map(r => {
      const pr = profileMap.get(r.user_id);
      const first = pr?.first_name ?? '';
      const last = pr?.last_name ?? '';
      const username = pr?.username ?? 'unknown';
      const displayName = `${first} ${last}`.trim() || username;
      const avatar = displayName.trim().split(/\s+/).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join('') || 'U';
      const agg = ratingAgg.get(r.id);
      return {
        id: r.id, user_id: r.user_id, created_at: r.created_at,
        author: { first_name: first, last_name: last, username, avatar, avatar_url: pr?.avatar_url ?? null },
        rating: agg ? agg.sum / agg.count : 0,
        ratings_count: agg?.count ?? 0,
        title: r.title, description: r.description,
        skill_to_teach: r.skill_to_teach, skill_to_learn: r.skill_to_learn,
        timestamp: timeAgo(r.created_at),
        likes: likeCountMap.get(r.id) ?? 0,
        comments: commentCountMap.get(r.id) ?? 0,
        images: r.images ?? [],
      };
    });

    setAllPosts(mapped);
  }, [supabase]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      await loadFeed();
      if (alive) setLoading(false);
    })();

    const channel = supabase.channel('feed-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'skill_swap_posts' }, () => loadFeed())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, () => loadFeed())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_comments' }, () => loadFeed())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_ratings' }, () => loadFeed())
      .subscribe();

    return () => { alive = false; supabase.removeChannel(channel); };
  }, [supabase, loadFeed]);

  return (
    <div className="min-h-screen pb-24" style={{ background: '#f0f4f8' }}>
      <div className="max-w-lg mx-auto">

        {/* Header */}
        <header
          className="sticky top-0 z-10 px-5 py-4 flex items-center justify-between"
          style={{ background: '#f0f4f8', boxShadow: '0 4px 12px #c8d0dc, 0 -2px 4px #ffffff' }}
        >
          <div className="flex items-center gap-2.5">
            <Image src="/Skillswap.png" alt="SkillSwap" width={32} height={32} className="rounded-xl object-contain" />
            <span className="font-bold text-[#1a1a2e] text-lg">SkillSwap</span>
          </div>
          <button
            className="w-9 h-9 rounded-2xl flex items-center justify-center"
            style={neuRaised}
          >
            <svg className="w-5 h-5 text-[#64748b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </button>
        </header>

        {/* Filter bar */}
        <div className="px-4 pt-4 pb-2 space-y-3">

          {/* Match my skill toggle */}
          <button
            onClick={() => setMatchMySkill(v => !v)}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl transition-all"
            style={matchMySkill ? neuPressed : neuRaised}
          >
            {/* Custom checkbox */}
            <div
              className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all"
              style={matchMySkill
                ? { background: '#84cc16', boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.15)' }
                : { background: '#f0f4f8', boxShadow: 'inset 2px 2px 4px #c8d0dc, inset -2px -2px 4px #ffffff' }
              }
            >
              {matchMySkill && (
                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-[#1a1a2e]">Match my skills</p>
              <p className="text-[11px] text-[#94a3b8]">Only show posts looking for what I can teach</p>
            </div>
          </button>

          {/* Skill filter chips */}
          {allSkills.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              <button
                onClick={() => setSelectedSkill(null)}
                className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={selectedSkill === null
                  ? { background: '#84cc16', color: '#3a5a00', boxShadow: '2px 2px 6px rgba(132,204,22,0.4)' }
                  : { ...neuRaised, color: '#64748b' }
                }
              >
                All
              </button>
              {allSkills.map(skill => (
                <button
                  key={skill}
                  onClick={() => setSelectedSkill(s => s === skill ? null : skill)}
                  className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                  style={selectedSkill === skill
                    ? { background: '#84cc16', color: '#3a5a00', boxShadow: '2px 2px 6px rgba(132,204,22,0.4)' }
                    : { ...neuRaised, color: '#64748b' }
                  }
                >
                  {skill}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Feed */}
        <div className="px-4 pt-2">
          {err && (
            <div className="px-4 py-3 rounded-2xl text-sm text-red-500 font-medium mb-4" style={neuPressed}>
              {err}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-4 pt-2">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="rounded-3xl p-4 animate-pulse" style={{ background: '#f0f4f8', boxShadow: '6px 6px 12px #c8d0dc, -6px -6px 12px #ffffff' }}>
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-16 h-16 rounded-2xl bg-[#d1dae6]" />
                    <div className="h-3 bg-[#d1dae6] rounded-full w-3/4" />
                    <div className="h-2.5 bg-[#d1dae6] rounded-full w-1/2" />
                    <div className="h-6 bg-[#d1dae6] rounded-full w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-3xl p-8 flex flex-col items-center gap-3 text-center" style={{ background: '#f0f4f8', boxShadow: '6px 6px 12px #c8d0dc, -6px -6px 12px #ffffff' }}>
              <div className="w-16 h-16 rounded-full flex items-center justify-center" style={neuRaised}>
                <svg className="w-8 h-8 text-[#94a3b8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <p className="font-semibold text-[#1a1a2e]">No matches found</p>
              <p className="text-sm text-[#64748b]">
                {matchMySkill ? 'Try unchecking "Match my skills" to see all posts' : 'No posts yet — be the first!'}
              </p>
              {matchMySkill && (
                <button
                  onClick={() => setMatchMySkill(false)}
                  className="mt-1 px-4 py-2 rounded-full text-sm font-semibold text-white"
                  style={{ background: '#2563eb', boxShadow: '2px 2px 8px rgba(37,99,235,0.35)' }}
                >
                  Show all posts
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {posts.map(p => (
                <PostCard
                  key={p.id}
                  post={p}
                  onDeletePost={deletePost}
                  flipped={flippedId === p.id}
                  onFlip={setFlippedId}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
