'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import BottomNav from '@/components/BottomNav';
import { supabase } from '@/lib/supabase';

const neuRaised = { background: '#f0f4f8', boxShadow: '4px 4px 10px #c8d0dc, -4px -4px 10px #ffffff' };

function MenuItem({ icon, label, sublabel, onClick, href, danger = false }: {
  icon: React.ReactNode; label: string; sublabel?: string;
  onClick?: () => void; href?: string; danger?: boolean;
}) {
  const inner = (
    <div className="flex items-center gap-4 w-full px-5 py-4 rounded-2xl transition-all active:scale-[0.98]" style={neuRaised}>
      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: danger ? '#fee2e2' : '#f0f4f8', boxShadow: danger ? 'none' : 'inset 2px 2px 5px #c8d0dc, inset -2px -2px 5px #ffffff' }}>
        <span style={{ color: danger ? '#ef4444' : '#2563eb' }}>{icon}</span>
      </div>
      <div className="flex-1 min-w-0 text-left">
        <p className={`font-semibold text-sm ${danger ? 'text-red-500' : 'text-[#1a1a2e]'}`}>{label}</p>
        {sublabel && <p className="text-xs text-[#94a3b8] mt-0.5">{sublabel}</p>}
      </div>
      {!danger && (
        <svg className="w-4 h-4 text-[#94a3b8] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      )}
    </div>
  );

  if (href) return <Link href={href}>{inner}</Link>;
  return <button onClick={onClick} className="w-full">{inner}</button>;
}

export default function MenuPage() {
  const router = useRouter();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/auth/login');
  };

  return (
    <div className="min-h-screen pb-24" style={{ background: '#f0f4f8' }}>
      <div className="max-w-lg mx-auto">

        <header className="sticky top-0 z-10 px-5 py-4 flex items-center gap-2.5"
          style={{ background: '#f0f4f8', boxShadow: '0 4px 12px #c8d0dc' }}>
          <Image src="/Skillswap.png" alt="SkillSwap" width={28} height={28} className="rounded-xl object-contain" />
          <span className="font-bold text-[#1a1a2e] text-lg">Menu</span>
        </header>

        <div className="px-4 pt-6 space-y-3">

          <p className="text-xs font-bold text-[#94a3b8] uppercase tracking-wide px-1">Account</p>

          <MenuItem href="/profile"
            icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>}
            label="My Profile"
            sublabel="View and edit your profile"
          />

          <MenuItem href="/edit-profile"
            icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" /></svg>}
            label="Edit Profile"
            sublabel="Update your info and skills"
          />

          <div className="pt-2">
            <p className="text-xs font-bold text-[#94a3b8] uppercase tracking-wide px-1 mb-3">App</p>
          </div>

          <MenuItem href="/about"
            icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" /></svg>}
            label="About SkillSwap"
            sublabel="Learn more about the platform"
          />

          <MenuItem
            icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg>}
            label="Help & Support"
            sublabel="FAQs and contact"
            onClick={() => {}}
          />

          <div className="pt-2">
            <p className="text-xs font-bold text-[#94a3b8] uppercase tracking-wide px-1 mb-3">Session</p>
          </div>

          <MenuItem
            icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" /></svg>}
            label="Log Out"
            onClick={handleLogout}
            danger
          />

        </div>

        {/* Version */}
        <p className="text-center text-[11px] text-[#94a3b8] mt-8">SkillSwap v1.0.0</p>

      </div>
      <BottomNav />
    </div>
  );
}
