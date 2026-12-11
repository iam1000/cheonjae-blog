// ==============================================================================
// 파일명: tests/frontend/navbar-theme.test.tsx
// 목적: 상단 네비게이션(Navbar) 권한별 UI 분기 및 다크모드 토글(ThemeToggle) 테스트
// ==============================================================================

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { Navbar } from '@/components/navbar';
import { ThemeProvider } from '@/components/theme-provider';
import { ThemeToggle } from '@/components/theme-toggle';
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

describe('프론트엔드 - Navbar & 다크모드 토글', () => {
  beforeEach(() => {
    document.documentElement.classList.remove('dark');
    localStorage.clear();
  });

  it('비로그인 상태에서는 로그인 버튼만 표시되고 새 글 쓰기/관리 버튼은 숨긴다', async () => {
    mockCreateBrowserClient.mockReturnValue(
      createMockSupabaseClient({ user: null })
    );

    render(
      <ThemeProvider>
        <Navbar />
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('로그인')).toBeInTheDocument();
    });
    expect(screen.queryByText('새 글 쓰기')).not.toBeInTheDocument();
    expect(screen.queryByText('관리')).not.toBeInTheDocument();
  });

  it('일반 사용자 로그인 시에는 새 글 쓰기/관리 버튼이 보이지 않고 북마크/로그아웃 아이콘이 표시된다', async () => {
    mockCreateBrowserClient.mockReturnValue(
      createMockSupabaseClient({
        user: { id: 'user-1', email: 'guest@test.com' },
        tables: {
          profiles: { data: { is_admin: false } },
        },
      })
    );

    render(
      <ThemeProvider>
        <Navbar />
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByTitle('내 북마크')).toBeInTheDocument();
    });
    expect(screen.getByTitle('로그아웃')).toBeInTheDocument();
    expect(screen.queryByText('새 글 쓰기')).not.toBeInTheDocument();
    expect(screen.queryByText('관리')).not.toBeInTheDocument();
  });

  it('관리자(is_admin=true) 로그인 시 새 글 쓰기 버튼과 관리 대시보드 버튼이 함께 표시된다', async () => {
    mockCreateBrowserClient.mockReturnValue(
      createMockSupabaseClient({
        user: { id: 'admin-1', email: 'iam1000@gmail.com' },
        tables: {
          profiles: { data: { is_admin: true } },
        },
      })
    );

    render(
      <ThemeProvider>
        <Navbar />
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('새 글 쓰기')).toBeInTheDocument();
      expect(screen.getByText('관리')).toBeInTheDocument();
    });
  });

  it('ThemeToggle 버튼을 클릭하면 라이트/다크 모드가 전환되고 localStorage에 저장된다', () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    const toggleButton = screen.getByLabelText('테마 전환');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(toggleButton);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');

    fireEvent.click(toggleButton);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('theme')).toBe('light');
  });
});
