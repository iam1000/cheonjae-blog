// ==============================================================================
// 파일명: src/app/layout.tsx
// 목적: Next.js 애플리케이션의 최상위 루트 레이아웃
// 설명: HTML 골격 정의, 다크 모드 ThemeProvider 제공, 상단 네비게이션 및 하단 푸터를 일관되게 렌더링합니다.
// ==============================================================================

import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';

export const metadata: Metadata = {
  title: '천재소년의 개인 블로그',
  description: '생각과 기술, 배움을 기록하는 천재소년의 모던 블로그 공간입니다.',
  keywords: ['블로그', '천재소년', 'Next.js', 'Supabase', '개발', '교육'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body className="flex flex-col min-h-screen antialiased bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 transition-colors">
        {/* 테마 제공자: 라이트/다크 모드 컨텍스트 */}
        <ThemeProvider>
          {/* 상단 공통 네비게이션 헤더 */}
          <Navbar />
          
          {/* 각 페이지의 본문 콘텐츠가 렌더링되는 영역 */}
          <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
            {children}
          </main>

          {/* 하단 공통 푸터 */}
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
