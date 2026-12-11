// ==============================================================================
// 파일명: src/components/admin-post-actions.tsx
// 목적: 게시글 상세 페이지 상단에 표시되는 관리자 전용 수정/삭제 액션 컴포넌트
// 설명: 현재 로그인한 사용자가 관리자(profiles.is_admin === true)인 경우에만
//       [수정하기] 링크와 [삭제하기] 버튼을 렌더링합니다.
// ==============================================================================

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Edit, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface AdminPostActionsProps {
  /** 수정 및 삭제 대상 게시글의 고유 ID (UUID) */
  postId: string;
  /** 게시글의 URL 슬러그 */
  postSlug: string;
}

export function AdminPostActions({ postId, postSlug }: AdminPostActionsProps) {
  const router = useRouter();
  const supabase = createClient();

  // 현재 사용자의 관리자 여부 및 삭제 진행 상태
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // 1. 마운트 시 현재 로그인한 사용자가 관리자인지 확인
  useEffect(() => {
    const checkAdminStatus = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setIsAdmin(false);
          return;
        }

        // profiles 테이블에서 is_admin 플래그 조회
        const { data: profile } = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', user.id)
          .single();

        setIsAdmin(Boolean(profile?.is_admin));
      } catch (err) {
        console.warn('관리자 권한 확인 중 오류:', err);
        setIsAdmin(false);
      }
    };

    checkAdminStatus();
  }, [supabase]);

  // 2. 게시글 삭제 핸들러
  const handleDelete = async () => {
    if (isDeleting) return;

    const confirmed = confirm(
      `정말 이 게시글(${postSlug})을 삭제하시겠습니까?\n삭제된 게시글과 관련 데이터는 복구할 수 없습니다.`
    );
    if (!confirmed) return;

    setIsDeleting(true);

    try {
      // posts 테이블에서 해당 게시글 삭제 (외래키 CASCADE 설정에 따라 연관 데이터도 함께 정리됨)
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId);

      if (error) throw error;

      // 삭제 완료 후 메인 목록 페이지로 이동 및 서버 데이터 갱신
      router.push('/');
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '알 수 없는 오류';
      alert(`게시글 삭제 중 오류가 발생했습니다: ${msg}`);
      setIsDeleting(false);
    }
  };

  // 관리자가 아니면 화면에 아무것도 렌더링하지 않음
  if (!isAdmin) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      {/* 게시글 수정 페이지로 이동하는 링크 버튼 */}
      <Link
        href={`/admin/edit/${postId}`}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs"
      >
        <Edit className="w-3.5 h-3.5" />
        <span>수정하기</span>
      </Link>

      {/* 게시글 삭제 버튼 */}
      <button
        type="button"
        onClick={handleDelete}
        disabled={isDeleting}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/60 disabled:opacity-50 transition-colors shadow-xs"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>{isDeleting ? '삭제 중...' : '삭제하기'}</span>
      </button>
    </div>
  );
}
