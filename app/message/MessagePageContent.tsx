'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import BottomNav from '@/components/BottomNav';

type InquiryStatus = 'open' | 'accepted' | 'swapped';

interface Inquiry {
  id: string;
  post_id: string;
  post_owner_id: string;
  inquirer_id: string;
  status: InquiryStatus;
  updated_at: string;
  post?: { title: string; skill_to_teach: string; skill_to_learn: string };
  other_profile?: { first_name: string | null; last_name: string | null; username: string | null; avatar_url: string | null };
  unread?: number;
  last_message?: string;
}

interface PostGroup {
  post_id: string;
  post_title: string;
  skill_to_teach: string;
  skill_to_learn: string;
  inquiries: Inquiry[];
  total_unread: number;
  latest_updated: string;
  is_mine: boolean;
}

interface InquiryMessage {
  id: string;
  inquiry_id: string;
  sender_id: string;
  content: string;
  image_url?: string | null;
  created_at: string;
  read_at: string | null;
}

function dname(p?: { first_name: string | null; last_name: string | null; username: string | null } | null) {
  if (!p) return 'Unknown';
  return `${p.first_name ?? ''} ${p.last_name ?? ''}`.trim() || p.username || 'Unknown';
}
function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || '?';
}
function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

const neuRaised = { background: '#f0f4f8', boxShadow: '4px 4px 10px #c8d0dc, -4px -4px 10px #ffffff' };
const neuPressed = { background: '#f0f4f8', boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff' };

function Avatar({ url, name, size = 44 }: { url?: string | null; name: string; size?: number }) {
  return (
    <div className="rounded-2xl overflow-hidden flex items-center justify-center font-bold text-white shrink-0"
      style={{ width: size, height: size, background: url ? undefined : '#2563eb', fontSize: size * 0.32, boxShadow: '3px 3px 8px #c8d0dc, -3px -3px 8px #ffffff' }}>
      {url ? <img src={url} alt={name} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : initials(name)}
    </div>
  );
}

function StatusBadge({ status }: { status: InquiryStatus }) {
  if (status === 'accepted') return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white" style={{ background: '#84cc16' }}>Sealed</span>;
  if (status === 'swapped') return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-[#94a3b8]" style={{ background: '#e2e8f0' }}>Swapped</span>;
  return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white" style={{ background: '#2563eb' }}>Open</span>;
}

function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button onClick={onBack} className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0" style={neuRaised}>
      <svg className="w-5 h-5 text-[#64748b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
      </svg>
    </button>
  );
}

function PostGroupCard({ group, onOpen, sealed = false }: { group: PostGroup; onOpen: () => void; sealed?: boolean }) {
  return (
    <button onClick={onOpen}
      className="w-full text-left rounded-3xl p-4 flex gap-3 items-center transition-all active:scale-[0.98]"
      style={sealed ? neuPressed : neuRaised}>
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
        style={sealed
          ? { background: '#84cc16', boxShadow: '3px 3px 8px rgba(132,204,22,0.3)' }
          : { background: '#2563eb', boxShadow: '3px 3px 8px rgba(37,99,235,0.3)' }}>
        {sealed
          ? <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          : <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className={`font-bold text-sm truncate ${sealed ? 'text-[#64748b]' : 'text-[#1a1a2e]'}`}>{group.post_title}</p>
        <div className="flex gap-1.5 mt-1 flex-wrap">
          {group.skill_to_teach && (
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold text-white" style={{ background: sealed ? '#84cc16' : '#2563eb' }}>
              {group.skill_to_teach}
            </span>
          )}
          {group.skill_to_learn && (
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold text-[#3a5a00]" style={{ background: '#d9f99d' }}>
              {group.skill_to_learn}
            </span>
          )}
        </div>
        <p className="text-[11px] mt-1" style={{ color: sealed ? '#84cc16' : '#94a3b8' }}>
          {sealed ? '✓ Swap sealed' : `${group.inquiries.length} ${group.inquiries.length === 1 ? 'chat' : 'chats'}`}
          {group.is_mine && !sealed && <span className="ml-1.5 text-[#84cc16] font-semibold">· my post</span>}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1.5 shrink-0">
        {group.total_unread > 0 && (
          <span className="w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center" style={{ background: '#84cc16' }}>
            {group.total_unread}
          </span>
        )}
        <p className="text-[10px] text-[#94a3b8]">{timeAgo(group.latest_updated)}</p>
        <svg className="w-4 h-4 text-[#94a3b8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </div>
    </button>
  );
}

export default function MessagePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [me, setMe] = useState<string | null>(null);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  // Navigation levels
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const activeInquiryRef = useRef<Inquiry | null>(null);
  const [activeInquiry, setActiveInquiry] = useState<Inquiry | null>(null);

  const setActiveInquiryWithRef = (inq: Inquiry | null | ((prev: Inquiry | null) => Inquiry | null)) => {
    setActiveInquiry(prev => {
      const next = typeof inq === 'function' ? inq(prev) : inq;
      activeInquiryRef.current = next;
      return next;
    });
  };

  // Chat state
  const [messages, setMessages] = useState<InquiryMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [proposalOpen, setProposalOpen] = useState(false);
  const [proposalTerms, setProposalTerms] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);

  const isOwner = !!activeInquiry && !!me && activeInquiry.post_owner_id === me;
  const isLocked = activeInquiry?.status === 'swapped' || activeInquiry?.status === 'accepted';

  // ── Auth ──
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) { router.push('/auth/login'); return; }
      setMe(data.user.id);
    });
  }, [router]);

  // ── Load all inquiries ──
  const loadInquiries = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('inquiries')
      .select(`id, post_id, post_owner_id, inquirer_id, status, updated_at,
        post:skill_swap_posts(title, skill_to_teach, skill_to_learn)`)
      .or(`post_owner_id.eq.${userId},inquirer_id.eq.${userId}`)
      .order('updated_at', { ascending: false });

    if (error || !data) return;

    const enriched: Inquiry[] = await Promise.all(data.map(async (inq: any) => {
      const otherId = inq.post_owner_id === userId ? inq.inquirer_id : inq.post_owner_id;
      const [profRes, lastMsgRes, unreadRes] = await Promise.all([
        supabase.from('profiles').select('first_name,last_name,username,avatar_url').eq('id', otherId).maybeSingle(),
        supabase.from('inquiry_messages').select('content').eq('inquiry_id', inq.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('inquiry_messages').select('*', { count: 'exact', head: true }).eq('inquiry_id', inq.id).neq('sender_id', userId).is('read_at', null),
      ]);
      return {
        ...inq,
        post: Array.isArray(inq.post) ? inq.post[0] : inq.post,
        other_profile: profRes.data,
        last_message: lastMsgRes.data?.content ?? '',
        unread: unreadRes.count ?? 0,
      };
    }));

    setInquiries(enriched.map(i =>
      activeInquiryRef.current?.id === i.id ? { ...i, unread: 0 } : i
    ));
  }, []);

  // ── Initial load + realtime for inquiry list ──
  useEffect(() => {
    if (!me) return;
    setLoading(true);
    loadInquiries(me).finally(() => setLoading(false));

    const ch = supabase.channel('inq-list-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inquiries' }, () => loadInquiries(me))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'inquiry_messages' }, () => loadInquiries(me))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [me, loadInquiries]);

  // ── Handle ?user=&post= from PostCard ──
  useEffect(() => {
    if (!me) return;
    const targetUserId = searchParams.get('user');
    const postId = searchParams.get('post');
    if (!targetUserId || !postId) return;
    setInitError(null);

    (async () => {
      const { data: existing, error: existErr } = await supabase
        .from('inquiries').select('id').eq('post_id', postId).eq('inquirer_id', me).maybeSingle();

      if (existErr) { setInitError(`Error: ${existErr.message}`); return; }

      if (existing) {
        await loadInquiries(me);
        setInquiries(prev => {
          const inq = prev.find(i => i.id === existing.id);
          if (inq) { setActivePostId(postId); setActiveInquiryWithRef(inq); }
          return prev;
        });
        return;
      }

      if (me === targetUserId) { setInitError("You can't inquire on your own post."); return; }

      const { data: post } = await supabase.from('skill_swap_posts').select('user_id').eq('id', postId).maybeSingle();
      if (!post) { setInitError('Post not found.'); return; }

      const { data: newInq, error: inqErr } = await supabase
        .from('inquiries').insert({ post_id: postId, post_owner_id: post.user_id, inquirer_id: me }).select('id').single();

      if (inqErr) { setInitError(`Failed: ${inqErr.message}`); return; }
      if (newInq) {
        await loadInquiries(me);
        setInquiries(prev => {
          const inq = prev.find(i => i.id === newInq.id);
          if (inq) { setActivePostId(postId); setActiveInquiryWithRef(inq); }
          return prev;
        });
      }
    })();
  }, [me, searchParams, loadInquiries]);

  // ── Load messages + realtime for active thread ──
  useEffect(() => {
    if (!activeInquiry || !me) return;
    setMessages([]);

    (async () => {
      const { data } = await supabase
        .from('inquiry_messages').select('*').eq('inquiry_id', activeInquiry.id).order('created_at', { ascending: true });
      setMessages((data ?? []) as InquiryMessage[]);
      // Mark all incoming messages as read
      await supabase.from('inquiry_messages')
        .update({ read_at: new Date().toISOString() })
        .eq('inquiry_id', activeInquiry.id).neq('sender_id', me).is('read_at', null);
      setInquiries(prev => prev.map(i => i.id === activeInquiry.id ? { ...i, unread: 0 } : i));
    })();

    const ch = supabase.channel(`thread-${activeInquiry.id}`)
      // New messages arrive in real-time for BOTH parties
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'inquiry_messages', filter: `inquiry_id=eq.${activeInquiry.id}` },
        (payload) => {
          const msg = payload.new as InquiryMessage;
          setMessages(prev => {
            // Remove matching optimistic message
            const withoutOptimistic = prev.filter(m =>
              !(m.id.startsWith('opt-') && m.sender_id === msg.sender_id && m.content === msg.content)
            );
            if (withoutOptimistic.find(m => m.id === msg.id)) return withoutOptimistic;
            return [...withoutOptimistic, msg];
          });
          // Auto-mark as read if it's from the other party
          if (msg.sender_id !== me) {
            supabase.from('inquiry_messages').update({ read_at: new Date().toISOString() }).eq('id', msg.id);
            setInquiries(prev => prev.map(i => i.id === activeInquiry.id ? { ...i, unread: 0 } : i));
          }
        })
      // Inquiry status changes (seal/accept) — real-time for BOTH parties
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'inquiries', filter: `id=eq.${activeInquiry.id}` },
        (payload) => {
          const newStatus = payload.new.status as InquiryStatus;
          setActiveInquiryWithRef(prev => prev ? { ...prev, status: newStatus } : prev);
          setInquiries(prev => prev.map(i => i.id === activeInquiry.id ? { ...i, status: newStatus } : i));
        })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [activeInquiry?.id, me]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert('Max 5MB'); return; }
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };
  const clearImage = () => { setImageFile(null); setImagePreview(null); };

  const send = async () => {
    const clean = text.trim();
    if ((!clean && !imageFile) || !activeInquiry || !me || isLocked) return;
    setSending(true); setUploading(!!imageFile);

    let imageUrl: string | null = null;
    if (imageFile) {
      const ext = imageFile.name.split('.').pop();
      const path = `${me}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('message-images').upload(path, imageFile, { upsert: false });
      if (upErr) { setSending(false); setUploading(false); alert(`Upload failed: ${upErr.message}`); return; }
      const { data: urlData } = supabase.storage.from('message-images').getPublicUrl(path);
      imageUrl = urlData.publicUrl;
    }

    const optimistic: InquiryMessage = {
      id: `opt-${Date.now()}`, inquiry_id: activeInquiry.id, sender_id: me,
      content: clean, image_url: imageUrl, created_at: new Date().toISOString(), read_at: null,
    };
    setMessages(prev => [...prev, optimistic]);
    setText(''); clearImage();

    await supabase.from('inquiry_messages').insert({
      inquiry_id: activeInquiry.id, sender_id: me, content: clean || ' ', image_url: imageUrl,
    });
    setSending(false); setUploading(false);
  };

  const sendProposal = async () => {
    if (!activeInquiry || !me || !isOwner || !proposalTerms.trim()) return;
    setAccepting(true);
    const content = `__PROPOSAL__:${JSON.stringify({ terms: proposalTerms.trim(), proposedBy: me })}`;
    const optimistic: InquiryMessage = {
      id: `opt-proposal-${Date.now()}`, inquiry_id: activeInquiry.id, sender_id: me,
      content, image_url: null, created_at: new Date().toISOString(), read_at: null,
    };
    setMessages(prev => [...prev, optimistic]);
    setProposalOpen(false);
    setProposalTerms('');
    await supabase.from('inquiry_messages').insert({ inquiry_id: activeInquiry.id, sender_id: me, content });
    setAccepting(false);
  };

  const declineProposal = async (proposalMsgId: string) => {
    if (!activeInquiry || !me) return;
    setAccepting(true);
    const declineContent = `__DECLINED__:${proposalMsgId}`;
    const optimistic: InquiryMessage = {
      id: `opt-decline-${Date.now()}`, inquiry_id: activeInquiry.id, sender_id: me,
      content: declineContent, image_url: null, created_at: new Date().toISOString(), read_at: null,
    };
    setMessages(prev => [...prev, optimistic]);
    await supabase.from('inquiry_messages').insert({ inquiry_id: activeInquiry.id, sender_id: me, content: declineContent });
    setAccepting(false);
  };

  const sealSwap = async () => {
    if (!activeInquiry || !me) return;
    setAccepting(true);
    // Optimistic update for self
    setActiveInquiryWithRef(prev => prev ? { ...prev, status: 'accepted' } : prev);
    setInquiries(prev => prev.map(i =>
      i.id === activeInquiry.id ? { ...i, status: 'accepted' } :
      i.post_id === activeInquiry.post_id ? { ...i, status: 'swapped' } : i
    ));
    const optimistic: InquiryMessage = {
      id: `opt-sealed-${Date.now()}`, inquiry_id: activeInquiry.id, sender_id: me,
      content: '__SEALED__', image_url: null, created_at: new Date().toISOString(), read_at: null,
    };
    setMessages(prev => [...prev, optimistic]);
    // Persist the sealed inquiry
    await supabase.from('inquiries').update({ status: 'accepted' }).eq('id', activeInquiry.id);
    // Close all OTHER open inquiries on the same post
    await supabase.from('inquiries')
      .update({ status: 'swapped' })
      .eq('post_id', activeInquiry.post_id)
      .neq('id', activeInquiry.id)
      .eq('status', 'open');
    await supabase.from('inquiry_messages').insert({ inquiry_id: activeInquiry.id, sender_id: me, content: '__SEALED__' });
    setAccepting(false);
  };

  // ── Group inquiries by post ──
  const postGroups = useMemo((): PostGroup[] => {
    if (!me) return [];
    const map = new Map<string, PostGroup>();
    for (const inq of inquiries) {
      const pid = inq.post_id;
      if (!map.has(pid)) {
        map.set(pid, {
          post_id: pid,
          post_title: inq.post?.title ?? 'Untitled post',
          skill_to_teach: inq.post?.skill_to_teach ?? '',
          skill_to_learn: inq.post?.skill_to_learn ?? '',
          inquiries: [],
          total_unread: 0,
          latest_updated: inq.updated_at,
          is_mine: inq.post_owner_id === me,
        });
      }
      const g = map.get(pid)!;
      g.inquiries.push(inq);
      g.total_unread += inq.unread ?? 0;
      if (inq.updated_at > g.latest_updated) g.latest_updated = inq.updated_at;
    }
    return Array.from(map.values()).sort((a, b) => b.latest_updated.localeCompare(a.latest_updated));
  }, [inquiries, me]);

  const activeGroup = postGroups.find(g => g.post_id === activePostId) ?? null;

  // ══════════════════════════════════════════════════
  // LEVEL 3 — Thread
  // ══════════════════════════════════════════════════
  if (activeInquiry) {
    const otherName = dname(activeInquiry.other_profile);
    return (
      <div className="fixed inset-0 flex flex-col" style={{ background: '#f0f4f8' }}>
        <header className="px-4 py-3 flex items-center gap-3 shrink-0" style={{ background: '#f0f4f8', boxShadow: '0 4px 12px #c8d0dc' }}>
          <BackButton onBack={() => setActiveInquiryWithRef(null)} />
          <Avatar url={activeInquiry.other_profile?.avatar_url} name={otherName} size={40} />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-[#1a1a2e] text-sm truncate">{otherName}</p>
            <p className="text-[11px] text-[#94a3b8] truncate">{activeInquiry.post?.title}</p>
          </div>
          <StatusBadge status={activeInquiry.status} />
        </header>

        <div className="mx-4 mt-3 px-4 py-2.5 rounded-2xl shrink-0 flex gap-2 flex-wrap items-center" style={neuPressed}>
          <span className="text-[11px] font-semibold text-[#64748b]">Post:</span>
          <span className="text-[11px] font-bold text-[#1a1a2e] flex-1 truncate">{activeInquiry.post?.title}</span>
          {activeInquiry.post?.skill_to_teach && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold text-white" style={{ background: '#2563eb' }}>{activeInquiry.post.skill_to_teach}</span>
          )}
          {activeInquiry.post?.skill_to_learn && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold text-[#3a5a00]" style={{ background: '#d9f99d' }}>wants: {activeInquiry.post.skill_to_learn}</span>
          )}
        </div>

        {isLocked && (
          <div className="mx-4 mt-2 px-4 py-3 rounded-2xl text-center shrink-0"
            style={{ background: activeInquiry.status === 'accepted' ? 'rgba(132,204,22,0.15)' : '#e2e8f0', boxShadow: 'inset 2px 2px 5px #c8d0dc, inset -2px -2px 5px #ffffff' }}>
            {activeInquiry.status === 'accepted'
              ? <p className="text-sm font-bold text-[#16a34a]">🎉 This swap has been sealed — chat is now closed</p>
              : <p className="text-sm font-bold text-[#64748b]">🔒 Another swap was sealed for this post</p>
            }
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
              <div className="w-14 h-14 rounded-full flex items-center justify-center" style={neuRaised}>
                <svg className="w-7 h-7 text-[#94a3b8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-[#1a1a2e]">Start the conversation</p>
              <p className="text-xs text-[#94a3b8]">Introduce yourself and propose the swap</p>
            </div>
          )}

          {messages.map(msg => {
            const own = msg.sender_id === me;

            if (msg.content === '__SEALED__') {
              return (
                <div key={msg.id} className="flex justify-center my-2">
                  <span className="px-4 py-1.5 rounded-full text-xs font-bold text-[#16a34a]" style={{ background: '#dcfce7' }}>
                    🎉 Swap sealed by both parties
                  </span>
                </div>
              );
            }

            if (msg.content?.startsWith('__PROPOSAL__:')) {
              let terms = '';
              try { terms = JSON.parse(msg.content.slice(13)).terms; } catch {}
              const isInquirer = me === activeInquiry.inquirer_id;
              const alreadySealed = activeInquiry.status === 'accepted' || activeInquiry.status === 'swapped';
              const wasDeclined = messages.some(m => m.content === `__DECLINED__:${msg.id}`);
              return (
                <div key={msg.id} className="flex justify-center my-3">
                  <div className="w-full max-w-[85%] rounded-3xl overflow-hidden" style={{ boxShadow: '4px 4px 12px #c8d0dc, -4px -4px 12px #ffffff' }}>
                    <div className="px-4 py-3" style={{ background: wasDeclined ? '#94a3b8' : '#2563eb' }}>
                      <p className="text-xs font-bold text-white/80 uppercase tracking-wide">Swap Proposal</p>
                      <p className="text-sm font-bold text-white mt-0.5">{wasDeclined ? 'Proposal Declined' : 'Agreement Terms'}</p>
                    </div>
                    <div className="px-4 py-3" style={{ background: '#f0f4f8' }}>
                      <p className={`text-sm leading-relaxed ${wasDeclined ? 'text-[#94a3b8] line-through' : 'text-[#1a1a2e]'}`}>{terms}</p>
                      <p className="text-[10px] text-[#94a3b8] mt-2">{timeAgo(msg.created_at)}</p>
                    </div>
                    {isInquirer && !alreadySealed && !wasDeclined && (
                      <div className="px-4 pb-4 pt-1 flex gap-2" style={{ background: '#f0f4f8' }}>
                        <button onClick={() => declineProposal(msg.id)} disabled={accepting}
                          className="flex-1 py-2.5 rounded-2xl font-bold text-sm transition-all active:scale-95 disabled:opacity-50"
                          style={{ background: '#f0f4f8', boxShadow: '3px 3px 6px #c8d0dc, -3px -3px 6px #ffffff', color: '#ef4444' }}>
                          ✕ Decline
                        </button>
                        <button onClick={sealSwap} disabled={accepting}
                          className="flex-1 py-2.5 rounded-2xl font-bold text-sm text-white transition-all active:scale-95 disabled:opacity-50"
                          style={{ background: '#84cc16', boxShadow: '3px 3px 10px rgba(132,204,22,0.4)' }}>
                          {accepting ? 'Sealing...' : '✅ Agree'}
                        </button>
                      </div>
                    )}
                    {wasDeclined && isInquirer && (
                      <div className="px-4 pb-3 pt-1" style={{ background: '#f0f4f8' }}>
                        <p className="text-xs text-[#94a3b8] text-center">You declined this proposal</p>
                      </div>
                    )}
                    {wasDeclined && !isInquirer && (
                      <div className="px-4 pb-3 pt-1" style={{ background: '#f0f4f8' }}>
                        <p className="text-xs text-red-400 text-center font-semibold">Proposal was declined — send a new one or move on</p>
                      </div>
                    )}
                    {!isInquirer && !alreadySealed && !wasDeclined && (
                      <div className="px-4 pb-3 pt-1" style={{ background: '#f0f4f8' }}>
                        <p className="text-xs text-[#94a3b8] text-center">Waiting for the other party to agree...</p>
                      </div>
                    )}
                    {alreadySealed && !wasDeclined && (
                      <div className="px-4 pb-3 pt-1" style={{ background: '#f0f4f8' }}>
                        <p className="text-xs font-bold text-[#16a34a] text-center">✓ Both parties agreed</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            // Declined system message — hidden, info shown on proposal card
            if (msg.content?.startsWith('__DECLINED__:')) return null;

            return (
              <div key={msg.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                <div className="max-w-[75%] space-y-1">
                  {msg.image_url && (
                    <div className={`rounded-2xl overflow-hidden ${own ? 'rounded-br-sm' : 'rounded-bl-sm'}`} style={{ boxShadow: '2px 2px 8px #c8d0dc' }}>
                      <img src={msg.image_url} alt="attachment" className="w-full max-w-[200px] object-cover" style={{ maxHeight: '200px' }} />
                    </div>
                  )}
                  {(msg.content && msg.content.trim() && msg.content !== ' ') && (
                    <div className="px-4 py-2.5 rounded-2xl text-sm"
                      style={own
                        ? { background: '#2563eb', color: '#fff', borderBottomRightRadius: '4px', boxShadow: '2px 2px 8px rgba(37,99,235,0.3)' }
                        : { ...neuRaised, color: '#1a1a2e', borderBottomLeftRadius: '4px' }}>
                      <p className="leading-relaxed">{msg.content}</p>
                      <p className={`text-[10px] mt-1 text-right ${own ? 'text-blue-200' : 'text-[#94a3b8]'}`}>{timeAgo(msg.created_at)}</p>
                    </div>
                  )}
                  {msg.image_url && (!msg.content || msg.content === ' ') && (
                    <p className="text-[10px] text-[#94a3b8] text-right">{timeAgo(msg.created_at)}</p>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Proposal button — only for post owner, only when no pending proposal */}
        {isOwner && activeInquiry.status === 'open' && (() => {
          const lastProposal = [...messages].reverse().find(m => m.content?.startsWith('__PROPOSAL__:'));
          const lastDeclined = [...messages].reverse().find(m => m.content?.startsWith('__DECLINED__:'));
          const pendingProposal = lastProposal && (!lastDeclined || lastDeclined.content !== `__DECLINED__:${lastProposal.id}`);
          if (pendingProposal) return null;
          return (
            <div className="px-4 pb-2 shrink-0 space-y-2">
              {proposalOpen ? (
                <div className="rounded-3xl p-4 space-y-3" style={{ boxShadow: '4px 4px 12px #c8d0dc, -4px -4px 12px #ffffff', background: '#f0f4f8' }}>
                  <p className="text-sm font-bold text-[#1a1a2e]">Write swap agreement terms</p>
                  <p className="text-xs text-[#94a3b8]">Describe what each person commits to — the other party must agree before it's sealed.</p>
                  <textarea
                    rows={3}
                    placeholder={`e.g. I'll teach ${activeInquiry.post?.skill_to_teach} for 2 sessions, you teach me ${activeInquiry.post?.skill_to_learn} for 2 sessions.`}
                    value={proposalTerms}
                    onChange={e => setProposalTerms(e.target.value)}
                    className="w-full rounded-2xl px-4 py-3 text-sm text-[#1a1a2e] placeholder-[#94a3b8] resize-none outline-none"
                    style={{ background: '#f0f4f8', boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff' }}
                  />
                  <div className="flex gap-2">
                    <button onClick={() => { setProposalOpen(false); setProposalTerms(''); }}
                      className="flex-1 py-2.5 rounded-2xl text-sm font-semibold text-[#64748b]"
                      style={{ background: '#f0f4f8', boxShadow: '3px 3px 6px #c8d0dc, -3px -3px 6px #ffffff' }}>
                      Cancel
                    </button>
                    <button onClick={sendProposal} disabled={accepting || !proposalTerms.trim()}
                      className="flex-1 py-2.5 rounded-2xl text-sm font-bold text-white disabled:opacity-40"
                      style={{ background: '#2563eb', boxShadow: '3px 3px 8px rgba(37,99,235,0.4)' }}>
                      {accepting ? 'Sending...' : 'Send Proposal'}
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setProposalOpen(true)}
                  className="w-full py-3 rounded-2xl font-bold text-sm text-white transition-all active:scale-95"
                  style={{ background: '#84cc16', boxShadow: '3px 3px 10px rgba(132,204,22,0.4), -2px -2px 6px #ffffff' }}>
                  🤝 Propose a Swap Agreement
                </button>
              )}
            </div>
          );
        })()}

        {!isLocked && (
          <div className="px-4 pb-4 pt-2 shrink-0 space-y-2">
            {imagePreview && (
              <div className="relative w-16 h-16 rounded-2xl overflow-hidden" style={neuRaised}>
                <img src={imagePreview} alt="" className="w-full h-full object-cover" />
                <button onClick={clearImage} className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/60 flex items-center justify-center">
                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}
            <div className="flex gap-2 items-end">
              <button onClick={() => imgInputRef.current?.click()} className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={neuRaised}>
                <svg className="w-5 h-5 text-[#64748b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                </svg>
              </button>
              <input ref={imgInputRef} type="file" accept="image/*" className="hidden" onChange={handleImagePick} />
              <div className="flex-1 rounded-2xl px-4 py-3" style={neuPressed}>
                <textarea rows={1}
                  placeholder={activeInquiry.status === 'accepted' ? 'Coordinate the swap details...' : 'Send an offer or message...'}
                  value={text} onChange={e => setText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                  className="w-full bg-transparent text-sm text-[#1a1a2e] placeholder-[#94a3b8] resize-none outline-none"
                  style={{ maxHeight: '100px' }} />
              </div>
              <button onClick={send} disabled={sending || uploading || (!text.trim() && !imageFile)}
                className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-all active:scale-95 disabled:opacity-40"
                style={{ background: '#2563eb', boxShadow: '3px 3px 8px rgba(37,99,235,0.4), -2px -2px 6px #ffffff' }}>
                {uploading
                  ? <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  : <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                }
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ══════════════════════════════════════════════════
  // LEVEL 2 — Chats about a specific post
  // ══════════════════════════════════════════════════
  if (activePostId && activeGroup) {
    return (
      <div className="min-h-screen pb-24" style={{ background: '#f0f4f8' }}>
        <div className="max-w-lg mx-auto">
          <header className="sticky top-0 z-10 px-4 py-3 flex items-center gap-3" style={{ background: '#f0f4f8', boxShadow: '0 4px 12px #c8d0dc' }}>
            <BackButton onBack={() => setActivePostId(null)} />
            <div className="flex-1 min-w-0">
              <p className="font-bold text-[#1a1a2e] text-sm truncate">{activeGroup.post_title}</p>
              <p className="text-[11px] text-[#94a3b8]">
                {activeGroup.inquiries.length} {activeGroup.inquiries.length === 1 ? 'chat' : 'chats'}
              </p>
            </div>
          </header>

          <div className="px-4 pt-3 pb-2 flex gap-2 flex-wrap">
            {activeGroup.skill_to_teach && (
              <span className="px-3 py-1 rounded-full text-xs font-semibold text-white" style={{ background: '#2563eb' }}>
                {activeGroup.skill_to_teach}
              </span>
            )}
            {activeGroup.skill_to_learn && (
              <span className="px-3 py-1 rounded-full text-xs font-semibold text-[#3a5a00]" style={{ background: '#d9f99d' }}>
                wants: {activeGroup.skill_to_learn}
              </span>
            )}
          </div>

          <div className="px-4 space-y-3">
            {activeGroup.inquiries.map(inq => {
              const name = dname(inq.other_profile);
              const locked = inq.status === 'swapped';
              const sealed = inq.status === 'accepted';
              return (
                <button key={inq.id} onClick={() => setActiveInquiryWithRef(inq)}
                  className="w-full text-left rounded-3xl overflow-hidden transition-all active:scale-[0.98] relative"
                  style={locked ? neuPressed : neuRaised}>
                  <div className="p-4 flex gap-3 items-center">
                    <div className="relative shrink-0">
                      <Avatar url={inq.other_profile?.avatar_url} name={name} size={48} />
                      {(inq.unread ?? 0) > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center" style={{ background: '#84cc16' }}>
                          {inq.unread}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-bold text-sm truncate ${locked ? 'text-[#94a3b8]' : 'text-[#1a1a2e]'}`}>{name}</p>
                      <p className={`text-xs mt-0.5 truncate ${locked ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
                        {locked ? '🔒 Swapped already' : (inq.last_message || 'No messages yet')}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <StatusBadge status={inq.status} />
                      <p className="text-[10px] text-[#94a3b8]">{timeAgo(inq.updated_at)}</p>
                    </div>
                  </div>
                  {sealed && (
                    <div className="absolute inset-0 rounded-3xl flex items-center justify-center gap-2"
                      style={{ background: 'rgba(132, 204, 22, 0.85)' }}>
                      <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="font-bold text-white text-sm">This swap has been sealed</p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  // ══════════════════════════════════════════════════
  // LEVEL 1 — All posts with activity
  // ══════════════════════════════════════════════════
  const activeGroups = postGroups.filter(g => g.inquiries.some(i => i.status === 'open'));
  const sealedGroups = postGroups.filter(g => g.inquiries.every(i => i.status !== 'open') && g.inquiries.some(i => i.status === 'accepted'));

  return (
    <div className="min-h-screen pb-24" style={{ background: '#f0f4f8' }}>
      <div className="max-w-lg mx-auto">
        <header className="sticky top-0 z-10 px-5 py-4" style={{ background: '#f0f4f8', boxShadow: '0 4px 12px #c8d0dc' }}>
          <div className="flex items-center gap-2.5">
            <img src="/Skillswap.png" alt="SkillSwap" width={28} height={28} className="rounded-xl object-contain" />
            <h1 className="font-bold text-[#1a1a2e] text-xl">Messages</h1>
          </div>
          <p className="text-xs text-[#94a3b8] mt-0.5">Your swap conversations</p>
        </header>

        <div className="px-4 pt-4 space-y-3">
          {initError && (
            <div className="px-4 py-3 rounded-2xl text-sm text-red-500 font-medium" style={neuPressed}>{initError}</div>
          )}

          {loading ? (
            [1, 2, 3].map(i => (
              <div key={i} className="rounded-3xl p-4 animate-pulse flex gap-3" style={neuRaised}>
                <div className="w-12 h-12 rounded-2xl bg-[#d1dae6] shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 bg-[#d1dae6] rounded-full w-3/4" />
                  <div className="h-2.5 bg-[#d1dae6] rounded-full w-1/2" />
                </div>
              </div>
            ))
          ) : postGroups.length === 0 ? (
            <div className="rounded-3xl p-8 flex flex-col items-center gap-3 text-center" style={neuRaised}>
              <div className="w-16 h-16 rounded-full flex items-center justify-center" style={neuPressed}>
                <svg className="w-8 h-8 text-[#94a3b8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <p className="font-semibold text-[#1a1a2e]">No messages yet</p>
              <p className="text-sm text-[#64748b]">Tap the message icon on a post to start a swap</p>
            </div>
          ) : (
            <>
              {activeGroups.length > 0 && (
                <>
                  <p className="text-xs font-bold text-[#94a3b8] uppercase tracking-wide px-1">Active</p>
                  {activeGroups.map(group => <PostGroupCard key={group.post_id} group={group} onOpen={() => setActivePostId(group.post_id)} />)}
                </>
              )}
              {sealedGroups.length > 0 && (
                <>
                  <p className="text-xs font-bold text-[#94a3b8] uppercase tracking-wide px-1 pt-2">Sealed Swaps</p>
                  {sealedGroups.map(group => <PostGroupCard key={group.post_id} group={group} onOpen={() => setActivePostId(group.post_id)} sealed />)}
                </>
              )}
              {postGroups.filter(g => !activeGroups.includes(g) && !sealedGroups.includes(g)).map(group => (
                <PostGroupCard key={group.post_id} group={group} onOpen={() => setActivePostId(group.post_id)} />
              ))}
            </>
          )}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
