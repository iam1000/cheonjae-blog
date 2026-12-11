// ==============================================================================
// 파일명: src/components/post-interactions.tsx
// 목적: 게시글 상세 페이지 내 좋아요, 북마크, 공유 상호작용 컴포넌트
// 설명: 좋아요 클릭 및 북마크 저장 시 Supabase DB와 동기화하며, 비로그인 시 로그인 유도 알림을 띄웁니다.
// ==============================================================================

'use client';

import React, { useState, useEffect } from 'react';
import { Heart, Bookmark, Share2, Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

interface PostInteractionsProps {
  postId: string;
  initialLikesCount: number;
}

export function PostInteractions({ postId, initialLikesCount }: PostInteractionsProps) {
  const router = useRouter();
  const supabase = createClient();

  const [hasLiked, setHasLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(initialLikesCount);
  const [hasBookmarked, setHasBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserInteractions = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setCurrentUserId(user.id);

      // 좋아요 여부 확인
      const { data: likeData } = await supabase
        .from('likes')
        .select('*')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (likeData) setHasLiked(true);

      // 북마크 여부 확인
      const { data: bookmarkData } = await supabase
        .from('bookmarks')
        .select('*')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (bookmarkData) setHasBookmarked(true);
    };

    fetchUserInteractions();
  }, [postId, supabase]);

  // 좋아요 토글 핸들러
  const handleToggleLike = async () => {
    if (!currentUserId) {
      if (confirm('좋아요를 누르려면 로그인이 필요합니다. 로그인 페이지로 이동할까요?')) {
        router.push('/auth/login');
      }
      return;
    }

    if (hasLiked) {
      setHasLiked(false);
      setLikesCount((prev) => Math.max(0, prev - 1));
      await supabase
        .from('likes')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', currentUserId);
    } else {
      setHasLiked(true);
      setLikesCount((prev) => prev + 1);
      await supabase
        .from('likes')
        .insert({ post_id: postId, user_id: currentUserId });
    }
  };

  // 북마크 토글 핸들러
  const handleToggleBookmark = async () => {
    if (!currentUserId) {
      if (confirm('북마크를 저장하려면 로그인이 필요합니다. 로그인 페이지로 이동할까요?')) {
        router.push('/auth/login');
      }
      return;
    }

    if (hasBookmarked) {
      setHasBookmarked(false);
      await supabase
        .from('bookmarks')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', currentUserId);
    } else {
      setHasBookmarked(true);
      await supabase
        .from('bookmarks')
        .insert({ post_id: postId, user_id: currentUserId });
    }
  };

  // 링크 공유 클립보드 복사 핸들러
  const handleShare = async () => {
    if (typeof window !== 'undefined') {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex items-center gap-3 py-4 border-y border-slate-200 dark:border-slate-800 my-8">
      {/* 좋아요 버튼 */}
      <button
        onClick={handleToggleLike}
        className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium transition-all ${
          hasLiked
            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400'
            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
        }`}
      >
        <Heart className={`w-4 h-4 ${hasLiked ? 'fill-current' : ''}`} />
        <span>좋아요 {likesCount}</span>
      </button>

      {/* 북마크 버튼 */}
      <button
        onClick={handleToggleBookmark}
        className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium transition-all ${
          hasBookmarked
            ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900 text-blue-600 dark:text-blue-400'
            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
        }`}
      >
        <Bookmark className={`w-4 h-4 ${hasBookmarked ? 'fill-current' : ''}`} />
        <span>{hasBookmarked ? '저장됨' : '북마크'}</span>
      </button>

      {/* 공유하기 버튼 */}
      <button
        onClick={handleShare}
        className="flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium transition-all ml-auto"
        title="링크 복사"
      >
        {copied ? (
          <>
            <Check className="w-4 h-4 text-emerald-500" />
            <span className="text-emerald-500">복사 완료!</span>
          </>
        ) : (
          <>
            <Share2 className="w-4 h-4" />
            <span>공유</span>
          </>
        )}
      </button>
    </div>
  );
}
