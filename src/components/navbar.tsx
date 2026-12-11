// ==============================================================================
// 파일명: src/components/navbar.tsx
// 목적: 블로그 상단 공통 네비게이션 헤더 컴포넌트
// 설명: 로고, 글쓰기/관리 버튼(관리자용), 로그인/로그아웃 버튼, 테마 토글 버튼을 제공합니다.
// ==============================================================================

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PenSquare, LayoutDashboard, LogIn, LogOut, User, Sparkles } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';
import { createClient } from '@/lib/supabase/client';
import type { User as SupabaseUser } from '@supabase/supabase-js';

export function Navbar() {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    // 1. 현재 로그인 사용자 확인
    const checkUser = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);

        if (user) {
          // profiles 테이블에서 관리자(is_admin) 여부 확인
          const { data: profile } = await supabase
            .from('profiles')
            .select('is_admin')
            .eq('id', user.id)
            .single();

          if (profile?.is_admin) {
            setIsAdmin(true);
          }
        }
      } catch (error) {
        console.error('사용자 세션 확인 중 오류:', error);
      } finally {
        setLoading(false);
      }
    };

    checkUser();

    // 2. 인증 상태 실시간 리스너 구독
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        const currentUser = session?.user ?? null;
        setUser(currentUser);

        if (currentUser) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('is_admin')
            .eq('id', currentUser.id)
            .single();
          setIsAdmin(profile?.is_admin ?? false);
        } else {
          setIsAdmin(false);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]);

  // 로그아웃 처리 함수
  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.reload();
  };

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/80 dark:bg-[#090d16]/80 border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* 왼쪽: 블로그 로고 및 이름 */}
        <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-slate-900 dark:text-white hover:opacity-80 transition-opacity">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <span>천재소년<span className="text-blue-600">.blog</span></span>
        </Link>

        {/* 오른쪽: 액션 버튼들 */}
        <div className="flex items-center gap-3">
          {/* 관리자에게만 노출되는 '새 글 쓰기' 및 '관리' 버튼 */}
          {isAdmin && (
            <div className="flex items-center gap-2">
              <Link
                href="/admin/write"
                className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors shadow-sm"
              >
                <PenSquare className="w-4 h-4" />
                <span>새 글 쓰기</span>
              </Link>
              <Link
                href="/admin"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors shadow-xs"
                title="관리자 대시보드"
              >
                <LayoutDashboard className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span className="hidden sm:inline">관리</span>
              </Link>
            </div>
          )}

          {/* 테마 전환 토글 버튼 */}
          <ThemeToggle />

          {/* 인증 상태별 버튼 분기 */}
          {!loading && (
            <>
              {user ? (
                <div className="flex items-center gap-2">
                  <Link
                    href="/bookmarks"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                    title="내 북마크"
                  >
                    <User className="w-5 h-5" />
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                    title="로그아웃"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/auth/login"
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>로그인</span>
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
