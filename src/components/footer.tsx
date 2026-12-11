// ==============================================================================
// 파일명: src/components/footer.tsx
// 목적: 블로그 하단 공통 푸터 컴포넌트
// 설명: 저작권 표시, 블로그 소개 및 링크 정보를 담고 있습니다.
// ==============================================================================

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export function Footer() {
  const [currentYear, setCurrentYear] = useState<number>(2026);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="w-full border-t border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-[#090d16]/50 mt-auto transition-colors">
      <div className="max-w-5xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
        <div>
          <p>© {currentYear} 천재소년. All rights reserved.</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
            Next.js & Supabase로 구축된 안전하고 빠른 개인 블로그
          </p>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            홈
          </Link>
          <Link href="/about" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            소개
          </Link>
          <Link href="/bookmarks" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            북마크
          </Link>
        </div>
      </div>
    </footer>
  );
}
