// ==============================================================================
// 파일명: tests/frontend/post-interactions.test.tsx
// 목적: 게시글 상세 상호작용(좋아요, 북마크, 공유) 컴포넌트 테스트
// ==============================================================================

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PostInteractions } from '@/components/post-interactions';
import { createMockSupabaseClient } from '../mocks/supabase';

const mockPush = vi.fn();
const mockCreateBrowserClient = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => mockCreateBrowserClient(),
}));

describe('프론트엔드 - PostInteractions (좋아요, 북마크, 공유)', () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  it('로그인된 사용자가 좋아요와 북마크를 클릭하면 즉시 상태와 숫자가 토글된다', async () => {
    mockCreateBrowserClient.mockReturnValue(
      createMockSupabaseClient({
        user: { id: 'user-1', email: 'user@test.com' },
        tables: {
          likes: { data: null },
          bookmarks: { data: null },
        },
      })
    );

    render(<PostInteractions postId="post-1" initialLikesCount={5} />);

    await waitFor(() => {
      expect(screen.getByText('좋아요 5')).toBeInTheDocument();
    });

    // 좋아요 클릭 -> 6으로 증가
    fireEvent.click(screen.getByText('좋아요 5'));
    expect(screen.getByText('좋아요 6')).toBeInTheDocument();

    // 북마크 클릭 -> '저장됨'으로 변경
    fireEvent.click(screen.getByText('북마크'));
    expect(screen.getByText('저장됨')).toBeInTheDocument();
  });

  it('비로그인 사용자가 좋아요를 누르면 로그인 이동 확인창을 띄운다', async () => {
    mockCreateBrowserClient.mockReturnValue(
      createMockSupabaseClient({ user: null })
    );
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(<PostInteractions postId="post-1" initialLikesCount={2} />);

    fireEvent.click(screen.getByText('좋아요 2'));

    expect(confirmSpy).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith('/auth/login');
    confirmSpy.mockRestore();
  });

  it('공유 버튼을 클릭하면 현재 URL을 클립보드에 복사하고 복사 완료 메시지를 띄운다', async () => {
    mockCreateBrowserClient.mockReturnValue(
      createMockSupabaseClient({ user: null })
    );

    render(<PostInteractions postId="post-1" initialLikesCount={0} />);

    fireEvent.click(screen.getByText('공유'));

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalled();
      expect(screen.getByText('복사 완료!')).toBeInTheDocument();
    });
  });
});
