// ==============================================================================
// 파일명: src/app/posts/[slug]/page.tsx
// 목적: 블로그 게시글 상세 보기 페이지 (서버 컴포넌트)
// 설명: 마크다운 렌더링, 상호작용(좋아요, 북마크, 댓글) 및 관련 메타데이터를 보여줍니다.
// ==============================================================================

import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Calendar, Clock, ArrowLeft, Tag as TagIcon } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { createClient } from '@/lib/supabase/server';
import { PostInteractions } from '@/components/post-interactions';
import { PostComments } from '@/components/post-comments';
import { AdminPostActions } from '@/components/admin-post-actions';
import type { Post, Tag } from '@/types/database';

interface PostDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function PostDetailPage({ params }: PostDetailPageProps) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  let post: Post | null = null;
  let likesCount = 0;

  try {
    const supabase = await createClient();

    // 1. 슬러그를 기반으로 게시글, 카테고리, 연결된 태그 정보 조회
    const { data: postData } = await supabase
      .from('posts')
      .select(`
        *,
        category:categories(*),
        post_tags(
          tag:tags(*)
        )
      `)
      .eq('slug', decodedSlug)
      .maybeSingle();

    if (postData) {
      // post_tags 조인 결과를 Post.tags 배열로 정규화
      const extractedTags: Tag[] = Array.isArray(postData.post_tags)
        ? postData.post_tags
            .map((pt: { tag: Tag | null }) => pt.tag)
            .filter((t: Tag | null): t is Tag => Boolean(t))
        : [];

      post = {
        ...postData,
        tags: extractedTags,
      };

      // 2. 좋아요 개수 조회 (postData.id 사용으로 타입 안정성 확보)
      const { count } = await supabase
        .from('likes')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', postData.id);

      likesCount = count || 0;

      // 3. 조회수 증가 (비동기 처리)
      await supabase
        .from('posts')
        .update({ views: (postData.views || 0) + 1 })
        .eq('id', postData.id);
    }
  } catch (err) {
    console.warn('게시글 상세 조회 중 에러:', err);
  }

  // 샘플 게시글 대체 로직 (환경설정 전 미리보기용)
  if (!post && decodedSlug === 'welcome-to-my-blog') {
    post = {
      id: 'sample-1',
      title: '천재소년의 개인 블로그에 오신 것을 환영합니다! 🎉',
      slug: 'welcome-to-my-blog',
      summary: 'Next.js와 Supabase를 기반으로 구축된 강력하고 모던한 개인 블로그입니다.',
      content: `## 환영합니다!\n\n이곳은 **천재소년** 님의 생각과 배움을 기록하는 블로그입니다.\n\n### 제공 기능\n- 📝 마크다운 에디터 및 실시간 렌더링\n- 🌓 시스템 및 수동 다크 모드 지원\n- 💬 댓글 및 ❤️ 좋아요, 🔖 북마크 기능\n- 🔒 RLS(Row Level Security)를 통한 안전한 데이터 보호\n\n\`\`\`javascript\n// 환영 코드 예제\nconst welcomeMessage = "천재소년 님의 블로그에 오신 것을 환영합니다!";\nconsole.log(welcomeMessage);\n\`\`\`\n\n관리자 계정으로 로그인하여 첫 글을 작성해 보세요!`,
      cover_image: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1200&auto=format&fit=crop&q=80',
      is_published: true,
      views: 1,
      author_id: null,
      category_id: null,
      created_at: '2026-11-20T00:00:00.000Z',
      updated_at: '2026-11-20T00:00:00.000Z',
    };
    likesCount = 5;
  }

  if (!post) {
    notFound();
  }

  // 글 읽는 시간(Read Time) 대략 계산 (분당 약 400자 기준)
  const readTimeMinutes = Math.max(1, Math.ceil(post.content.length / 400));

  return (
    <article className="max-w-3xl mx-auto py-6">
      {/* 목록으로 돌아가기 버튼 */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>글 목록으로 돌아가기</span>
      </Link>

      {/* 카테고리 및 제목 헤더 */}
      <div className="space-y-4 mb-8">
        {post.category && (
          <span className="inline-block text-sm font-semibold text-blue-600 dark:text-blue-400">
            {post.category.name}
          </span>
        )}
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
          {post.title}
        </h1>

        {/* 메타 정보 (날짜, 읽는 시간) 및 관리자 전용 수정/삭제 액션 */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-4 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>{new Date(post.created_at).toLocaleDateString('ko-KR')}</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>약 {readTimeMinutes}분 소요</span>
            </div>
          </div>

          {/* 샘플 글이 아닐 때만 관리자 수정/삭제 버튼 영역 렌더링 */}
          {post.id !== 'sample-1' && (
            <AdminPostActions postId={post.id} postSlug={post.slug} />
          )}
        </div>
      </div>

      {/* 대표 썸네일 이미지 */}
      {post.cover_image && (
        <div className="relative aspect-video w-full rounded-2xl overflow-hidden mb-10 shadow-sm bg-slate-100 dark:bg-slate-800">
          <img
            src={post.cover_image}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* 마크다운 렌더링 본문 */}
      <div className="prose dark:prose-invert max-w-none text-base sm:text-lg leading-relaxed space-y-4">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {post.content}
        </ReactMarkdown>
      </div>

      {/* 게시글에 연결된 태그 뱃지 목록 */}
      {post.tags && post.tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mt-10 pt-6 border-t border-slate-100 dark:border-slate-800/80">
          <TagIcon className="w-4 h-4 text-slate-400 mr-1" />
          {post.tags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
            >
              # {tag.name}
            </span>
          ))}
        </div>
      )}

      {/* 상호작용 (좋아요, 북마크, 링크 공유) */}
      <PostInteractions postId={post.id} initialLikesCount={likesCount} />

      {/* 댓글 영역 */}
      <PostComments postId={post.id} />
    </article>
  );
}
