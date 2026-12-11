// ==============================================================================
// 파일명: tests/frontend/post-comments.test.tsx
// 목적: 게시글 댓글(PostComments) 작성 및 본인·관리자 삭제 권한 테스트
// ==============================================================================

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { PostComments } from '@/components/post-comments';
import { createMockSupabaseClient } from '../mocks/supabase';

const mockCreateBrowserClient = vi.fn();

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => mockCreateBrowserClient(),
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const sampleComments = [
  {
    id: 'c1',
    post_id: 'post-1',
    user_id: 'user-other',
    content: '다른 사람이 쓴 댓글입니다.',
    created_at: '2026-12-10T00:00:00Z',
    updated_at: '2026-12-10T00:00:00Z',
    author: { full_name: '방문자A' },
  },
  {
    id: 'c2',
    post_id: 'post-1',
    user_id: 'user-me',
    content: '내가 쓴 댓글입니다.',
    created_at: '2026-12-10T01:00:00Z',
    updated_at: '2026-12-10T01:00:00Z',
    author: { full_name: '나' },
  },
];

describe('프론트엔드 - PostComments (댓글 목록, 작성, 권한별 삭제)', () => {
  it('비로그인 상태에서는 댓글 작성 폼 대신 로그인 안내 문구를 표시한다', async () => {
    mockCreateBrowserClient.mockReturnValue(
      createMockSupabaseClient({
        user: null,
        tables: { comments: { data: sampleComments } },
      })
    );

    render(<PostComments postId="post-1" />);

    await waitFor(() => {
      expect(screen.getByText('댓글 (2)')).toBeInTheDocument();
    });
    expect(screen.getByText('로그인')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('따뜻한 피드백이나 질문을 남겨주세요...')).not.toBeInTheDocument();
    expect(screen.queryByTitle('댓글 삭제')).not.toBeInTheDocument();
  });

  it('일반 로그인 사용자는 본인 댓글(1개)에만 삭제 버튼이 보이고, 댓글을 새로 등록할 수 있다', async () => {
    const mockClient = createMockSupabaseClient({
      user: { id: 'user-me', email: 'me@test.com' },
      tables: {
        profiles: { data: { is_admin: false } },
        comments: { data: sampleComments },
      },
    });
    mockCreateBrowserClient.mockReturnValue(mockClient);

    render(<PostComments postId="post-1" />);

    await waitFor(() => {
      expect(screen.getByText('내가 쓴 댓글입니다.')).toBeInTheDocument();
    });

    // 일반 사용자는 본인 댓글 1개에만 삭제 버튼 노출
    const deleteButtons = screen.getAllByTitle('댓글 삭제');
    expect(deleteButtons).toHaveLength(1);

    // 댓글 작성 폼 확인
    const textarea = screen.getByPlaceholderText('따뜻한 피드백이나 질문을 남겨주세요...');
    fireEvent.change(textarea, { target: { value: '새로운 댓글 테스트' } });
    expect(screen.getByRole('button', { name: '댓글 등록' })).not.toBeDisabled();
  });

  it('관리자(is_admin=true)로 로그인하면 타인의 댓글을 포함한 모든 댓글(2개)에 삭제 버튼이 표시된다', async () => {
    mockCreateBrowserClient.mockReturnValue(
      createMockSupabaseClient({
        user: { id: 'admin-1', email: 'iam1000@gmail.com' },
        tables: {
          profiles: { data: { is_admin: true } },
          comments: { data: sampleComments },
        },
      })
    );

    render(<PostComments postId="post-1" />);

    await waitFor(() => {
      const deleteButtons = screen.getAllByTitle(/댓글 삭제/);
      expect(deleteButtons).toHaveLength(2);
    });
  });
});
