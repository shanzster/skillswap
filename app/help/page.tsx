'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import BottomNav from '@/components/BottomNav';

const neuRaised = { background: '#f0f4f8', boxShadow: '4px 4px 10px #c8d0dc, -4px -4px 10px #ffffff' };
const neuPressed = { background: '#f0f4f8', boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff' };

const FAQS = [
  {
    q: 'How do I start a skill swap?',
    a: 'Browse the home feed and flip a post card to see details. If it looks like a good match, tap the message icon to open a chat. Once you\'ve agreed on terms, the post owner sends a formal Swap Proposal — you accept it to seal the deal.',
  },
  {
    q: 'What does "sealed" mean?',
    a: 'A sealed swap means both parties have agreed to the proposal. The chat is locked to preserve the agreement, and the post disappears from the public feed so no one else can inquire on it.',
  },
  {
    q: 'Can I edit or delete my post?',
    a: 'Yes, but only within 10 minutes of creating it. After that the edit window expires to keep the feed trustworthy. Tap the ⋮ menu on your post card to edit or delete.',
  },
  {
    q: 'Why can\'t I see my own posts in the feed?',
    a: 'Your own posts are hidden from your feed so you only see potential swap partners. You can always view your posts from your Profile page.',
  },
  {
    q: 'What is the AI compatibility score?',
    a: 'When you flip a post card, an AI model compares your skills with the post\'s requirements using semantic matching — not just exact words. A painter will match "mural artist", "artsy", or "visual design" even if the wording differs.',
  },
  {
    q: 'How do I add portfolio images?',
    a: 'Go to Edit Profile and scroll to the Portfolio section. Tap the + button to upload an image, then add a label describing which skill it belongs to. Your portfolio is visible on your public profile.',
  },
  {
    q: 'Can I message someone without a post?',
    a: 'Not directly — messaging is tied to a specific post and swap inquiry. Find a post that interests you and tap the message icon to start a conversation.',
  },
  {
    q: 'What happens if I decline a proposal?',
    a: 'The proposal card shows as declined (greyed out with strikethrough). The post owner can then send a revised proposal or move on. You can keep chatting normally.',
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl overflow-hidden" style={neuRaised}>
      <button onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between gap-3 px-4 py-4 text-left">
        <p className="font-semibold text-sm text-[#1a1a2e] flex-1">{q}</p>
        <svg className={`w-4 h-4 text-[#94a3b8] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="px-4 pb-4 pt-0">
          <div className="h-px mb-3" style={{ background: '#d1dae6' }} />
          <p className="text-sm text-[#64748b] leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

export default function HelpPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen pb-24" style={{ background: '#f0f4f8' }}>
      <div className="max-w-lg mx-auto">

        <header className="sticky top-0 z-10 px-4 py-3 flex items-center gap-3"
          style={{ background: '#f0f4f8', boxShadow: '0 4px 12px #c8d0dc' }}>
          <button onClick={() => router.back()} className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0" style={neuRaised}>
            <svg className="w-5 h-5 text-[#64748b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <Image src="/Skillswap.png" alt="SkillSwap" width={28} height={28} className="rounded-xl object-contain" />
          <p className="font-bold text-[#1a1a2e] text-base">Help & Support</p>
        </header>

        <div className="px-4 pt-6 space-y-5">

          {/* Hero */}
          <div className="rounded-3xl p-5 flex gap-4 items-center" style={neuRaised}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: '#2563eb', boxShadow: '3px 3px 8px rgba(37,99,235,0.35)' }}>
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
              </svg>
            </div>
            <div>
              <p className="font-bold text-[#1a1a2e]">How can we help?</p>
              <p className="text-xs text-[#64748b] mt-0.5">Browse FAQs or reach out directly.</p>
            </div>
          </div>

          {/* FAQs */}
          <div>
            <p className="text-xs font-bold text-[#94a3b8] uppercase tracking-wide px-1 mb-3">Frequently Asked Questions</p>
            <div className="space-y-2">
              {FAQS.map((faq, i) => <FaqItem key={i} q={faq.q} a={faq.a} />)}
            </div>
          </div>

          {/* Contact */}
          <div>
            <p className="text-xs font-bold text-[#94a3b8] uppercase tracking-wide px-1 mb-3">Contact Us</p>
            <div className="space-y-2">

              <a href="mailto:support@skillswap.app"
                className="flex items-center gap-4 w-full px-4 py-4 rounded-2xl transition-all active:scale-[0.98]"
                style={neuRaised}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: '#f0f4f8', boxShadow: 'inset 2px 2px 5px #c8d0dc, inset -2px -2px 5px #ffffff' }}>
                  <svg className="w-5 h-5 text-[#2563eb]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                  </svg>
                </div>
                <div className="flex-1 text-left">
                  <p className="font-semibold text-sm text-[#1a1a2e]">Email Support</p>
                  <p className="text-xs text-[#94a3b8] mt-0.5">support@skillswap.app</p>
                </div>
                <svg className="w-4 h-4 text-[#94a3b8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </a>

              <div className="flex items-center gap-4 px-4 py-4 rounded-2xl" style={neuPressed}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: '#f0f4f8', boxShadow: '2px 2px 5px #c8d0dc, -2px -2px 5px #ffffff' }}>
                  <svg className="w-5 h-5 text-[#84cc16]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-sm text-[#1a1a2e]">Response Time</p>
                  <p className="text-xs text-[#64748b] mt-0.5">We typically reply within 24 hours</p>
                </div>
              </div>

            </div>
          </div>

          {/* App info */}
          <div className="rounded-3xl p-4 flex items-center justify-between" style={neuPressed}>
            <p className="text-xs text-[#94a3b8]">SkillSwap v1.0.0</p>
            <p className="text-xs text-[#94a3b8]">Built with ❤️ for learners</p>
          </div>

        </div>
      </div>
      <BottomNav />
    </div>
  );
}
