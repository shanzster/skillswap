'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';

const slides = [
  {
    id: 0,
    illustration: (
      <DotLottieReact
        src="/animations/onboarding.lottie"
        loop
        autoplay
        className="w-full h-full"
      />
    ),
    tag: 'Welcome',
    title: 'Exchange Skills,\nGrow Together',
    description: 'SkillSwap connects people who want to teach what they know and learn what they don\'t. No money — just knowledge.',
  },
  {
    id: 1,
    illustration: (
      <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        <circle cx="100" cy="100" r="90" fill="#f7fee7" />
        {/* Book */}
        <rect x="55" y="60" width="90" height="70" rx="8" fill="#2563eb" />
        <rect x="55" y="60" width="44" height="70" rx="8" fill="#1d4ed8" />
        <line x1="99" y1="60" x2="99" y2="130" stroke="#bfdbfe" strokeWidth="2" />
        {/* Lines on book */}
        <rect x="63" y="76" width="28" height="4" rx="2" fill="#93c5fd" />
        <rect x="63" y="86" width="22" height="4" rx="2" fill="#93c5fd" />
        <rect x="63" y="96" width="26" height="4" rx="2" fill="#93c5fd" />
        <rect x="107" y="76" width="28" height="4" rx="2" fill="#bbf7d0" />
        <rect x="107" y="86" width="22" height="4" rx="2" fill="#bbf7d0" />
        <rect x="107" y="96" width="26" height="4" rx="2" fill="#bbf7d0" />
        {/* Lightbulb */}
        <circle cx="148" cy="55" r="16" fill="#84cc16" />
        <path d="M144 55 Q148 48 152 55" stroke="white" strokeWidth="2" strokeLinecap="round" fill="none" />
        <rect x="145" y="58" width="6" height="5" rx="1" fill="white" />
        {/* Sparkles */}
        <circle cx="52" cy="148" r="4" fill="#84cc16" />
        <circle cx="155" cy="140" r="3" fill="#2563eb" />
        <circle cx="100" cy="155" r="3" fill="#fbbf24" />
      </svg>
    ),
    tag: 'Learn',
    title: 'Learn Any Skill\nFrom Real People',
    description: 'Find someone who knows what you want to learn. From coding to cooking, music to math — it\'s all here.',
  },
  {
    id: 2,
    illustration: (
      <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        <circle cx="100" cy="100" r="90" fill="#eff6ff" />
        {/* Chat bubbles */}
        <rect x="40" y="60" width="90" height="44" rx="14" fill="#2563eb" />
        <path d="M55 104 L48 118 L72 104" fill="#2563eb" />
        <rect x="70" y="100" width="90" height="44" rx="14" fill="#84cc16" />
        <path d="M145 144 L152 158 L128 144" fill="#84cc16" />
        {/* Dots in bubbles */}
        <circle cx="68" cy="82" r="5" fill="white" />
        <circle cx="85" cy="82" r="5" fill="white" />
        <circle cx="102" cy="82" r="5" fill="white" />
        <circle cx="98" cy="122" r="5" fill="white" />
        <circle cx="115" cy="122" r="5" fill="white" />
        <circle cx="132" cy="122" r="5" fill="white" />
        {/* Sparkles */}
        <circle cx="42" cy="148" r="3" fill="#fbbf24" />
        <circle cx="160" cy="62" r="4" fill="#84cc16" />
      </svg>
    ),
    tag: 'Connect',
    title: 'Chat, Share &\nBuild Connections',
    description: 'Message anyone directly, share files and images, and build a network of people who help each other grow.',
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [current, setCurrent] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [direction, setDirection] = useState<'left' | 'right'>('left');

  const goTo = (index: number) => {
    if (animating || index === current) return;
    setDirection(index > current ? 'left' : 'right');
    setAnimating(true);
    setTimeout(() => {
      setCurrent(index);
      setAnimating(false);
    }, 220);
  };

  const next = () => {
    if (current < slides.length - 1) {
      goTo(current + 1);
    } else {
      router.push('/auth/login');
    }
  };

  const skip = () => router.push('/auth/login');

  // Swipe support
  useEffect(() => {
    let startX = 0;
    const onTouchStart = (e: TouchEvent) => { startX = e.touches[0].clientX; };
    const onTouchEnd = (e: TouchEvent) => {
      const diff = startX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) diff > 0 ? next() : goTo(Math.max(0, current - 1));
    };
    window.addEventListener('touchstart', onTouchStart);
    window.addEventListener('touchend', onTouchEnd);
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [current, animating]);

  const slide = slides[current];
  const isLast = current === slides.length - 1;

  return (
    <div className="min-h-screen w-full bg-white flex flex-col overflow-hidden select-none">

      {/* Top bar */}
      <div className="flex items-center justify-between px-6 pt-12 pb-2">
        {/* Logo mark */}
        <div className="flex items-center gap-2">
          <Image src="/Skillswap.png" alt="SkillSwap" width={32} height={32} className="rounded-xl object-contain" />
        </div>

        {/* Skip */}
        {!isLast && (
          <button
            onClick={skip}
            className="text-sm text-[#64748b] font-medium px-3 py-1 rounded-full active:bg-gray-100 transition-colors"
          >
            Skip
          </button>
        )}
      </div>

      {/* Illustration area */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 pt-4 pb-2">
        <div
          className="w-full max-w-[280px] aspect-square transition-all duration-220"
          style={{
            opacity: animating ? 0 : 1,
            transform: animating
              ? `translateX(${direction === 'left' ? '-24px' : '24px'})`
              : 'translateX(0)',
            transition: 'opacity 0.22s ease, transform 0.22s ease',
          }}
        >
          {slide.illustration}
        </div>
      </div>

      {/* Text content */}
      <div
        className="px-8 pb-2"
        style={{
          opacity: animating ? 0 : 1,
          transform: animating ? 'translateY(10px)' : 'translateY(0)',
          transition: 'opacity 0.22s ease, transform 0.22s ease',
        }}
      >
        {/* Tag */}
        <div className="mb-3">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#f7fee7] text-[#65a30d] border border-[#d9f99d]">
            {slide.tag}
          </span>
        </div>

        {/* Title */}
        <h1 className="text-[2rem] font-extrabold text-[#1a1a2e] leading-tight mb-3 whitespace-pre-line">
          {slide.title}
        </h1>

        {/* Description */}
        <p className="text-[#64748b] text-base leading-relaxed">
          {slide.description}
        </p>
      </div>

      {/* Bottom controls */}
      <div className="px-8 pb-12 pt-6 flex flex-col gap-5">

        {/* Dots */}
        <div className="flex items-center gap-2">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className="transition-all duration-300"
              style={{
                width: i === current ? '28px' : '8px',
                height: '8px',
                borderRadius: '9999px',
                background: i === current ? '#2563eb' : '#e2e8f0',
              }}
            />
          ))}
        </div>

        {/* CTA button */}
        <button
          onClick={next}
          className="w-full py-4 rounded-2xl font-bold text-base text-white flex items-center justify-center gap-2 active:scale-[0.97] transition-transform"
          style={{
            background: '#2563eb',
            boxShadow: '6px 6px 14px rgba(37,99,235,0.35), -3px -3px 8px rgba(255,255,255,0.7)',
          }}
        >
          {isLast ? 'Get Started' : 'Continue'}
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M4 9h10M10 5l4 4-4 4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Login link */}
        <p className="text-center text-sm text-[#64748b]">
          Already have an account?{' '}
          <button
            onClick={() => router.push('/auth/login')}
            className="text-[#2563eb] font-semibold"
          >
            Log in
          </button>
        </p>
      </div>
    </div>
  );
}
