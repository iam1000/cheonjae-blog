// ==============================================================================
// 파일명: src/app/page.tsx
// 목적: 천재소년 님의 블로그 메인 홈페이지 (서버 컴포넌트)
// 설명: Supabase에서 최신 발행 글과 카테고리를 안전하게 조회하여 블로그 피드로 전달합니다.
// ==============================================================================

import { createClient } from '@/lib/supabase/server';
import { BlogFeed } from '@/components/blog-feed';
import type { Post, Category } from '@/types/database';

export default async function HomePage() {
  let posts: Post[] = [];
  let categories: Category[] = [];

  try {
    const supabase = await createClient();

    // 1. 카테고리 목록 조회
    const { data: catData } = await supabase
      .from('categories')
      .select('*')
      .order('name');
    if (catData) categories = catData;

    // 2. 발행된 게시글 목록 및 카테고리 정보 조인 조회
    const { data: postData } = await supabase
      .from('posts')
      .select(`
        *,
        category:categories(*)
      `)
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (postData) {
      // 3. 좋아요 수 및 댓글 수 계산
      posts = await Promise.all(
        postData.map(async (p) => {
          const [{ count: likesCount }, { count: commentsCount }] = await Promise.all([
            supabase.from('likes').select('*', { count: 'exact', head: true }).eq('post_id', p.id),
            supabase.from('comments').select('*', { count: 'exact', head: true }).eq('post_id', p.id),
          ]);
          return {
            ...p,
            likes_count: likesCount || 0,
            comments_count: commentsCount || 0,
          };
        })
      );
    }
  } catch (error) {
    console.warn('Supabase 데이터 조회 중 경고 (키 설정 전일 수 있습니다):', error);
  }

  // 데이터가 없을 때 사용자에게 표시할 기본 안내 샘플 글 (환경설정 전 미리보기용)
  if (posts.length === 0) {
    posts = [
      {
        id: 'sample-1',
        title: '천재소년의 개인 블로그에 오신 것을 환영합니다! 🎉',
        slug: 'welcome-to-my-blog',
        summary: 'Next.js와 Supabase를 기반으로 구축된 강력하고 모던한 개인 블로그입니다. 마크다운 글쓰기, 다크모드, 반응형 디자인을 제공합니다.',
        content: `## 환영합니다!\n\n이곳은 **천재소년** 님의 생각과 배움을 기록하는 블로그입니다.\n\n### 제공 기능\n- 📝 마크다운 에디터 및 실시간 렌더링\n- 🌓 시스템 및 수동 다크 모드 지원\n- 💬 댓글 및 ❤️ 좋아요, 🔖 북마크 기능\n- 🔒 RLS(Row Level Security)를 통한 안전한 데이터 보호\n\n관리자 계정으로 로그인하여 첫 글을 작성해 보세요!`,
        cover_image: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1200&auto=format&fit=crop&q=80',
        is_published: true,
        views: 1,
        author_id: null,
        category_id: null,
        created_at: '2026-11-20T00:00:00.000Z',
        updated_at: '2026-11-20T00:00:00.000Z',
        likes_count: 5,
        comments_count: 2,
      },
    ];
  }

  return <BlogFeed initialPosts={posts} categories={categories} />;
}
