// ==============================================================================
// 파일명: src/components/post-comments.tsx
// 목적: 게시글 댓글 목록 표시 및 신규 댓글 작성 컴포넌트
// 설명: 로그인된 사용자만 댓글을 달 수 있으며, 작성자 본인 또는 관리자는 삭제할 수 있습니다.
// ==============================================================================

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { MessageSquare, Send, Trash2, User, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Comment } from '@/types/database';

interface PostCommentsProps {
  postId: string;
}

export function PostComments({ postId }: PostCommentsProps) {
  const supabase = createClient();

  const [comments, setComments] = useState<Comment[]>([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 1. 현재 사용자(및 관리자 여부)와 댓글 목록 불러오기
  useEffect(() => {
    const fetchComments = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setCurrentUserId(user.id);

          // 현재 로그인한 사용자의 관리자 권한 여부 조회
          const { data: profile } = await supabase
            .from('profiles')
            .select('is_admin')
            .eq('id', user.id)
            .single();

          setIsAdmin(Boolean(profile?.is_admin));
        }

        const { data, error } = await supabase
          .from('comments')
          .select(`
            *,
            author:profiles(*)
          `)
          .eq('post_id', postId)
          .order('created_at', { ascending: true });

        if (error) throw error;
        if (data) setComments(data);
      } catch (err) {
        console.warn('댓글 조회 중 경고:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchComments();
  }, [postId, supabase]);

  // 2. 댓글 등록 핸들러
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !currentUserId) return;

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          post_id: postId,
          user_id: currentUserId,
          content: content.trim(),
        })
        .select(`
          *,
          author:profiles(*)
        `)
        .single();

      if (error) throw error;
      if (data) {
        setComments((prev) => [...prev, data]);
        setContent('');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '댓글 등록 실패';
      setErrorMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // 3. 댓글 삭제 핸들러
  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('정말 이 댓글을 삭제하시겠습니까?')) return;

    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err: unknown) {
      alert('댓글 삭제 실패: ' + (err instanceof Error ? err.message : ''));
    }
  };

  return (
    <div className="space-y-6 pt-6">
      <div className="flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          댓글 ({comments.length})
        </h3>
      </div>

      {errorMessage && (
        <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 댓글 작성 폼 */}
      {currentUserId ? (
        <form onSubmit={handleAddComment} className="space-y-3">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="따뜻한 피드백이나 질문을 남겨주세요..."
            rows={3}
            className="w-full p-3.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? '등록 중...' : '댓글 등록'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-600 dark:text-slate-400">
          댓글을 작성하려면{' '}
          <Link href="/auth/login" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
            로그인
          </Link>
          이 필요합니다.
        </div>
      )}

      {/* 댓글 목록 */}
      <div className="space-y-4 divide-y divide-slate-100 dark:divide-slate-800/60">
        {comments.map((comment) => (
          <div key={comment.id} className="pt-4 first:pt-0 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 mt-0.5">
                <User className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {comment.author?.full_name || '방문자'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(comment.created_at).toLocaleDateString('ko-KR')}
                  </span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 whitespace-pre-wrap leading-relaxed">
                  {comment.content}
                </p>
              </div>
            </div>

            {/* 본인 댓글이거나 관리자인 경우 삭제 버튼 표시 */}
            {(currentUserId === comment.user_id || isAdmin) && (
              <button
                onClick={() => handleDeleteComment(comment.id)}
                className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                title={
                  isAdmin && currentUserId !== comment.user_id
                    ? '관리자 권한으로 댓글 삭제'
                    : '댓글 삭제'
                }
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}

        {!loading && comments.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-4">
            아직 작성된 댓글이 없습니다. 첫 댓글을 남겨보세요!
          </p>
        )}
      </div>
    </div>
  );
}
