// ==============================================================================
// 파일명: src/app/bookmarks/page.tsx
// 목적: 사용자가 북마크(스크랩)한 게시글들을 모아보는 마이페이지
// 설명: Supabase Auth 세션을 확인하고 본인이 저장한 글 목록을 카드로 렌더링합니다.
// ==============================================================================

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ArrowLeft, Calendar } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Post } from '@/types/database';

interface BookmarkResponse {
  post_id: string;
  post: Post | null;
}

export default function BookmarksPage() {
  const supabase = createClient();
  const [bookmarkedPosts, setBookmarkedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const fetchBookmarks = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setIsLoggedIn(false);
          setLoading(false);
          return;
        }

        setIsLoggedIn(true);

        // 북마크 테이블과 게시글 테이블 조인 조회
        const { data, error } = await supabase
          .from('bookmarks')
          .select(`
            post_id,
            post:posts(
              *,
              category:categories(*)
            )
          `)
          .eq('user_id', user.id);

        if (error) throw error;

        if (data) {
          // 중첩된 post 객체를 평탄화하여 배열 구성
          const rawData = data as unknown as BookmarkResponse[];
          const posts = rawData
            .map((item) => item.post)
            .filter((p): p is Post => p !== null);
          setBookmarkedPosts(posts);
        }
      } catch (err) {
        console.warn('북마크 목록 조회 실패:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchBookmarks();
  }, [supabase]);

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-500 dark:text-slate-400">
        북마크 목록을 불러오는 중입니다...
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <Bookmark className="w-12 h-12 text-slate-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
          로그인이 필요합니다
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          북마크한 글을 보려면 먼저 로그인해 주세요.
        </p>
        <Link
          href="/auth/login"
          className="inline-flex px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          로그인하러 가기
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-6">
      {/* 뒤로 가기 */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>블로그 홈으로 돌아가기</span>
      </Link>

      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
          <Bookmark className="w-5 h-5 fill-current" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            내가 저장한 북마크
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            총 {bookmarkedPosts.length}개의 글이 저장되어 있습니다.
          </p>
        </div>
      </div>

      {bookmarkedPosts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {bookmarkedPosts.map((post) => (
            <article
              key={post.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between hover:border-blue-500/50 transition-all shadow-sm"
            >
              <div>
                {post.category && (
                  <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 block mb-2">
                    {post.category.name}
                  </span>
                )}
                <Link href={`/posts/${post.slug}`}>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors line-clamp-2">
                    {post.title}
                  </h2>
                </Link>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                  {post.summary || post.content.substring(0, 100)}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{new Date(post.created_at).toLocaleDateString('ko-KR')}</span>
                </div>
                <Link
                  href={`/posts/${post.slug}`}
                  className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
                >
                  읽으러 가기 →
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            아직 북마크한 글이 없습니다. 관심 있는 글에 북마크를 눌러보세요!
          </p>
        </div>
      )}
    </div>
  );
}
