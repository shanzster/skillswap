'use client';

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import MessagePageContent from './MessagePageContent';

export default function MessagePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#f0f4f8' }}>
        <div className="w-8 h-8 rounded-full border-3 border-[#2563eb] border-t-transparent animate-spin" />
      </div>
    }>
      <MessagePageContent />
    </Suspense>
  );
}
