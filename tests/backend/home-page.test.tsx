// @vitest-environment node
// ==============================================================================
// 파일명: tests/backend/home-page.test.tsx
// 목적: 메인 페이지 서버 컴포넌트(src/app/page.tsx) 백엔드 데이터 조회 로직 테스트
// 설명: 가짜 Supabase DB 응답을 주입해 게시글·카테고리 조회 및 샘플 글 폴백 동작을 검증합니다.
// ==============================================================================

import { describe, it, expect, vi } from 'vitest';
import { createMockSupabaseClient } from '../mocks/supabase';

// 서버 클라이언트 모킹 함수 준비
const mockCreateServerClient = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => mockCreateServerClient(),
}));

// HomePage가 반환하는 BlogFeed 컴포넌트 props만 검증하기 위해 가볍게 모킹
vi.mock('@/components/blog-feed', () => ({
  BlogFeed: (props: unknown) => ({ type: 'BlogFeed', props }),
}));

describe('백엔드 서버 컴포넌트 - HomePage (src/app/page.tsx)', () => {
  it('DB에 발행된 글과 카테고리가 있으면 좋아요/댓글 수를 합산해 BlogFeed에 전달한다', async () => {
    const mockSupabase = createMockSupabaseClient({
      tables: {
        categories: {
          data: [{ id: 'cat-1', name: '기술 & 개발', slug: 'tech', description: null, created_at: '2026-12-01T00:00:00Z' }],
        },
        posts: {
          data: [
            {
              id: 'post-1',
              title: '오프라인 테스트 게시글',
              slug: 'offline-test-post',
              summary: '요약입니다',
              content: '본문입니다',
              cover_image: null,
              is_published: true,
              views: 10,
              author_id: 'user-1',
              category_id: 'cat-1',
              created_at: '2026-12-10T00:00:00Z',
              updated_at: '2026-12-10T00:00:00Z',
            },
          ],
        },
        likes: { count: 7 },
        comments: { count: 3 },
      },
    });

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const { default: HomePage } = await import('@/app/page');
    const element = await HomePage();

    expect(element.props.categories).toHaveLength(1);
    expect(element.props.initialPosts).toHaveLength(1);
    expect(element.props.initialPosts[0].title).toBe('오프라인 테스트 게시글');
    expect(element.props.initialPosts[0].likes_count).toBe(7);
    expect(element.props.initialPosts[0].comments_count).toBe(3);
  });

  it('DB에 게시글이 없으면 안내용 샘플 게시글(welcome-to-my-blog)을 기본 반환한다', async () => {
    const mockSupabase = createMockSupabaseClient({
      tables: {
        categories: { data: [] },
        posts: { data: [] },
      },
    });

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const { default: HomePage } = await import('@/app/page');
    const element = await HomePage();

    expect(element.props.initialPosts).toHaveLength(1);
    expect(element.props.initialPosts[0].slug).toBe('welcome-to-my-blog');
  });
});
