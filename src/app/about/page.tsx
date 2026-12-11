// ==============================================================================
// 파일명: src/app/about/page.tsx
// 목적: 천재소년 님의 블로그 소개 페이지
// 설명: 블로그 운영자의 소개 및 가치관, 연락처 정보를 담고 있는 소개 페이지입니다.
// ==============================================================================

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Sparkles, BookOpen, Heart, Code2 } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto py-8">
      {/* 홈으로 돌아가기 */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>블로그 홈으로 돌아가기</span>
      </Link>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 sm:p-12 shadow-sm space-y-8">
        <div className="flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shrink-0">
            <Sparkles className="w-12 h-12" />
          </div>
          <div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
              블로그 운영자
            </span>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
              천재소년
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              배움과 생각을 기록하고, 기술로 세상에 선한 영향력을 전합니다.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-8 space-y-6">
          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>블로그를 시작하며</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
              이 공간은 단순한 정보 전달을 넘어, 매일 마주하는 다양한 배움과 고민의 과정들을 차곡차곡 쌓아가는 개인 기록 공간입니다.
              새로운 기술을 탐구하고 교육적인 통찰을 나누며 함께 성장하는 것을 지향합니다.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <Code2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>기술과 가치</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
              Next.js와 Supabase와 같은 현대적인 웹 기술 스택을 바탕으로 안전하고 직관적인 블로그 시스템을 직접 구축했습니다.
              누구나 쉽게 이해할 수 있는 친절한 글과 코드를 공유하고자 합니다.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
