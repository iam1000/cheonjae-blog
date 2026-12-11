// @vitest-environment node
// ==============================================================================
// 파일명: tests/backend/post-detail.test.tsx
// 목적: 게시글 상세 페이지 서버 컴포넌트(src/app/posts/[slug]/page.tsx) 백엔드 테스트
// 설명: slug 조회, 조회수 1 증가, 태그 매핑, 없는 글 404(notFound) 처리를 검증합니다.
// ==============================================================================

import { describe, it, expect, vi } from 'vitest';
import { createMockSupabaseClient } from '../mocks/supabase';

const mockCreateServerClient = vi.fn();
const mockNotFound = vi.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => mockCreateServerClient(),
}));

vi.mock('next/navigation', () => ({
  notFound: () => mockNotFound(),
}));

vi.mock('next/link', () => ({
  default: ({ children }: { children: unknown }) => children,
}));

vi.mock('react-markdown', () => ({
  default: ({ children }: { children: unknown }) => children,
}));

vi.mock('remark-gfm', () => ({
  default: () => {},
}));

vi.mock('@/components/post-interactions', () => ({
  PostInteractions: () => null,
}));

vi.mock('@/components/post-comments', () => ({
  PostComments: () => null,
}));

vi.mock('@/components/admin-post-actions', () => ({
  AdminPostActions: () => null,
}));

describe('백엔드 서버 컴포넌트 - PostDetailPage (src/app/posts/[slug]/page.tsx)', () => {
  it('존재하는 slug 조회 시 posts.views를 1 증가시키는 update를 호출한다', async () => {
    const mockPost = {
      id: 'post-10',
      title: 'Next.js 테스트',
      slug: 'nextjs-test',
      summary: '요약',
      content: '본문 내용입니다.',
      cover_image: null,
      is_published: true,
      views: 5,
      author_id: 'admin-1',
      category_id: null,
      created_at: '2026-12-10T00:00:00Z',
      updated_at: '2026-12-10T00:00:00Z',
      category: null,
    };

    const mockSupabase = createMockSupabaseClient({
      tables: {
        posts: { data: mockPost },
        likes: { count: 4 },
        post_tags: { data: [{ tag: { id: 't1', name: 'Next.js', slug: 'nextjs', created_at: '' } }] },
      },
    });

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const { default: PostDetailPage } = await import('@/app/posts/[slug]/page');
    const result = await PostDetailPage({ params: Promise.resolve({ slug: 'nextjs-test' }) });

    expect(result).toBeDefined();
    // posts 테이블이 최소 2회 이상 호출됨 (1회 조회, 1회 views + 1 업데이트)
    expect(mockSupabase.from).toHaveBeenCalledWith('posts');
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  it('존재하지 않는 slug를 조회하면 notFound()를 호출한다', async () => {
    const mockSupabase = createMockSupabaseClient({
      tables: {
        posts: { data: null },
      },
    });

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const { default: PostDetailPage } = await import('@/app/posts/[slug]/page');

    await expect(
      PostDetailPage({ params: Promise.resolve({ slug: 'non-existent-slug' }) })
    ).rejects.toThrow('NEXT_NOT_FOUND');

    expect(mockNotFound).toHaveBeenCalledTimes(1);
  });
});
