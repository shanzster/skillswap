'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  {
    href: '/home',
    label: 'Home',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
      </svg>
    ),
  },
  {
    href: '/profile',
    label: 'Profile',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
      </svg>
    ),
  },
  { href: '/create', label: '', icon: null }, // center FAB placeholder
  {
    href: '/message',
    label: 'Messages',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
      </svg>
    ),
  },
  {
    href: '/menu',
    label: 'Menu',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
      </svg>
    ),
  },
];

export default function BottomNav() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname.startsWith(href);

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 h-[68px] z-40"
      style={{
        background: '#f0f4f8',
        boxShadow: '-2px -4px 12px #c8d0dc, 2px 0px 8px #ffffff',
      }}
    >
      <div className="flex items-center justify-around h-full max-w-lg mx-auto px-2 relative">
        {navItems.map((item, i) => {
          // Center FAB
          if (item.href === '/create') {
            return (
              <div key="create" className="flex-1 flex items-center justify-center">
                <Link
                  href="/create"
                  className="absolute -top-5 w-14 h-14 rounded-full flex items-center justify-center transition-all active:scale-95"
                  style={{
                    background: '#2563eb',
                    boxShadow: '4px 4px 12px rgba(37,99,235,0.4), -3px -3px 8px #ffffff',
                  }}
                >
                  <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                  </svg>
                </Link>
              </div>
            );
          }

          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex-1 flex flex-col items-center justify-center gap-1 h-full transition-all"
            >
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-200"
                style={
                  active
                    ? {
                        background: '#f0f4f8',
                        boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff',
                        color: '#84cc16',
                      }
                    : { color: '#94a3b8' }
                }
              >
                {item.icon}
              </div>
              {item.label && (
                <span
                  className="text-[10px] font-semibold"
                  style={{ color: active ? '#84cc16' : '#94a3b8' }}
                >
                  {item.label}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
