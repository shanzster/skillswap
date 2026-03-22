'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import BottomNav from '@/components/BottomNav';

const neuRaised = { background: '#f0f4f8', boxShadow: '4px 4px 10px #c8d0dc, -4px -4px 10px #ffffff' };
const neuPressed = { background: '#f0f4f8', boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff' };

function Step({ n, title, desc }: { n: number; title: string; desc: string }) {
  return (
    <div className="flex gap-4 items-start">
      <div className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 font-bold text-white text-sm"
        style={{ background: '#2563eb', boxShadow: '3px 3px 8px rgba(37,99,235,0.35)' }}>{n}</div>
      <div className="pt-1">
        <p className="font-bold text-sm text-[#1a1a2e]">{title}</p>
        <p className="text-xs text-[#64748b] mt-0.5 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex gap-3 items-start p-4 rounded-2xl" style={neuPressed}>
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: '#f0f4f8', boxShadow: '3px 3px 6px #c8d0dc, -3px -3px 6px #ffffff' }}>
        <span className="text-[#2563eb]">{icon}</span>
      </div>
      <div>
        <p className="font-bold text-sm text-[#1a1a2e]">{title}</p>
        <p className="text-xs text-[#64748b] mt-0.5 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

export default function AboutPage() {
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
          <p className="font-bold text-[#1a1a2e] text-base">About SkillSwap</p>
        </header>

        <div className="px-4 pt-6 space-y-5">

          {/* Hero */}
          <div className="rounded-3xl p-6 flex flex-col items-center text-center gap-3" style={neuRaised}>
            <Image src="/Skillswap.png" alt="SkillSwap" width={72} height={72} className="rounded-2xl object-contain" />
            <div>
              <p className="font-bold text-xl text-[#1a1a2e]">SkillSwap</p>
              <p className="text-sm text-[#64748b] mt-1">Learn, teach, and exchange skills — no money needed.</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold text-white" style={{ background: '#84cc16' }}>v1.0.0</span>
          </div>

          {/* What is it */}
          <div className="rounded-3xl p-5 space-y-2" style={neuRaised}>
            <p className="font-bold text-[#1a1a2e]">What is SkillSwap?</p>
            <p className="text-sm text-[#64748b] leading-relaxed">
              SkillSwap connects people who want to learn new skills with those who can teach them.
              Instead of paying for courses, you trade what you know for what you want to learn.
              A photographer teaches a developer, a developer teaches a designer — everyone wins.
            </p>
          </div>

          {/* How it works */}
          <div className="rounded-3xl p-5 space-y-4" style={neuRaised}>
            <p className="font-bold text-[#1a1a2e]">How it works</p>
            <Step n={1} title="Set up your profile" desc="List the skills you can teach and what you want to learn." />
            <Step n={2} title="Post a swap offer" desc="Create a post describing your skill exchange — what you offer and what you need." />
            <Step n={3} title="Get matched by AI" desc="Our AI compatibility score surfaces the best matches for your skills automatically." />
            <Step n={4} title="Chat and propose" desc="Message interested people, negotiate terms, and send a formal swap proposal." />
            <Step n={5} title="Seal the deal" desc="Both parties agree to the proposal — the swap is sealed and the exchange begins." />
          </div>

          {/* Features */}
          <div className="rounded-3xl p-5 space-y-3" style={neuRaised}>
            <p className="font-bold text-[#1a1a2e]">Features</p>
            <Feature
              title="AI Compatibility Score"
              desc="Semantic matching finds relevant swaps even when skills aren't worded identically."
              icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>}
            />
            <Feature
              title="Swap Proposals"
              desc="Formal agreement cards that both parties must accept before a swap is sealed."
              icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" /></svg>}
            />
            <Feature
              title="Real-time Messaging"
              desc="Live chat with image attachments, read receipts, and instant notifications."
              icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>}
            />
            <Feature
              title="Portfolio Gallery"
              desc="Showcase your work with labeled images so others can see your skill level."
              icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>}
            />
          </div>

          {/* Mission */}
          <div className="rounded-3xl p-5" style={neuPressed}>
            <p className="font-bold text-[#1a1a2e] mb-2">Our mission</p>
            <p className="text-sm text-[#64748b] leading-relaxed">
              Everyone has something valuable to teach and something new to learn.
              SkillSwap removes the money barrier from education — knowledge flows freely,
              and communities grow stronger through shared expertise.
            </p>
          </div>

          {/* CTA */}
          <button onClick={() => router.push('/home')}
            className="w-full py-4 rounded-3xl font-bold text-white text-sm transition-all active:scale-[0.98]"
            style={{ background: '#2563eb', boxShadow: '4px 4px 12px rgba(37,99,235,0.4), -2px -2px 8px #ffffff' }}>
            Explore the feed
          </button>

        </div>
      </div>
      <BottomNav />
    </div>
  );
}
