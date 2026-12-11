// ==============================================================================
// 파일명: tests/frontend/admin-pages.test.tsx
// 목적: 어드민 대시보드(/admin) 및 상세 글 관리자 버튼(AdminPostActions) 테스트
// ==============================================================================

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import AdminDashboardPage from '@/app/admin/page';
import { AdminPostActions } from '@/components/admin-post-actions';
import { createMockSupabaseClient } from '../mocks/supabase';

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockCreateBrowserClient = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => mockCreateBrowserClient(),
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe('프론트엔드 - 어드민 대시보드(/admin) 및 게시글 관리자 액션', () => {
  it('비관리자 사용자가 /admin 에 접속하면 접근 권한 차단 화면을 표시한다', async () => {
    mockCreateBrowserClient.mockReturnValue(
      createMockSupabaseClient({
        user: { id: 'guest-1', email: 'guest@test.com' },
        tables: {
          profiles: { data: { is_admin: false } },
        },
      })
    );

    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('접근 권한이 없습니다')).toBeInTheDocument();
    });
  });

  it('관리자(is_admin=true)로 /admin 접속 시 통계, 게시글/카테고리/댓글 관리 탭이 정상 동작한다', async () => {
    mockCreateBrowserClient.mockReturnValue(
      createMockSupabaseClient({
        user: { id: 'admin-1', email: 'iam1000@gmail.com' },
        tables: {
          profiles: { data: { is_admin: true } },
          posts: {
            data: [
              {
                id: 'p1',
                title: '관리자 테스트 글',
                slug: 'admin-test-post',
                summary: '요약',
                content: '본문',
                cover_image: null,
                is_published: false,
                views: 42,
                author_id: 'admin-1',
                category_id: 'c1',
                category: { id: 'c1', name: '기술 & 개발', slug: 'tech', description: null, created_at: '' },
                created_at: '2026-12-10T00:00:00Z',
                updated_at: '2026-12-10T00:00:00Z',
              },
            ],
          },
          categories: {
            data: [{ id: 'c1', name: '기술 & 개발', slug: 'tech', description: '기술 글', created_at: '2026-12-01T00:00:00Z' }],
          },
          comments: {
            data: [
              {
                id: 'cm1',
                post_id: 'p1',
                user_id: 'u1',
                content: '어드민 댓글 테스트',
                created_at: '2026-12-10T00:00:00Z',
                updated_at: '2026-12-10T00:00:00Z',
                author: { full_name: '테스터' },
                post: { title: '관리자 테스트 글', slug: 'admin-test-post' },
              },
            ],
          },
          likes: { count: 9 },
        },
      })
    );

    render(<AdminDashboardPage />);

    // 대시보드 제목 및 임시저장 게시글 렌더링 확인
    await waitFor(() => {
      expect(screen.getByText('ADMIN DASHBOARD')).toBeInTheDocument();
      expect(screen.getByText('관리자 테스트 글')).toBeInTheDocument();
    });

    // 통계 수치 확인 (총 조회수 42회, 좋아요 9개)
    expect(screen.getByText('42회')).toBeInTheDocument();
    expect(screen.getByText('9개')).toBeInTheDocument();

    // '카테고리 관리' 탭 전환 확인
    fireEvent.click(screen.getByRole('button', { name: /카테고리 관리/ }));
    expect(screen.getByText('새 카테고리 추가')).toBeInTheDocument();

    // '댓글 관리' 탭 전환 확인
    fireEvent.click(screen.getByRole('button', { name: /댓글 관리/ }));
    expect(screen.getByText('어드민 댓글 테스트')).toBeInTheDocument();
  });

  it('AdminPostActions는 관리자일 때만 수정하기/삭제하기 버튼을 렌더링한다', async () => {
    mockCreateBrowserClient.mockReturnValue(
      createMockSupabaseClient({
        user: { id: 'admin-1', email: 'iam1000@gmail.com' },
        tables: {
          profiles: { data: { is_admin: true } },
        },
      })
    );

    render(<AdminPostActions postId="p1" postSlug="admin-test-post" />);

    await waitFor(() => {
      expect(screen.getByText('수정하기')).toBeInTheDocument();
      expect(screen.getByText('삭제하기')).toBeInTheDocument();
    });
  });
});
