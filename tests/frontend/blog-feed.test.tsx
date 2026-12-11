// ==============================================================================
// 파일명: tests/frontend/blog-feed.test.tsx
// 목적: 메인 블로그 피드(BlogFeed) 검색 및 카테고리 필터링 UI 테스트
// ==============================================================================

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BlogFeed } from '@/components/blog-feed';
import type { Post, Category } from '@/types/database';

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const mockCategories: Category[] = [
  { id: 'cat-tech', name: '기술 & 개발', slug: 'tech', description: null, created_at: '2026-12-01T00:00:00Z' },
  { id: 'cat-daily', name: '일상 & 회고', slug: 'daily', description: null, created_at: '2026-12-01T00:00:00Z' },
];

const mockPosts: Post[] = [
  {
    id: 'p1',
    title: 'Next.js 완벽 가이드',
    slug: 'nextjs-guide',
    summary: 'React 풀스택 프레임워크 소개',
    content: 'Next.js는 App Router를 지원합니다.',
    cover_image: null,
    is_published: true,
    views: 10,
    author_id: 'admin-1',
    category_id: 'cat-tech',
    category: mockCategories[0],
    created_at: '2026-12-10T00:00:00Z',
    updated_at: '2026-12-10T00:00:00Z',
    likes_count: 3,
    comments_count: 1,
  },
  {
    id: 'p2',
    title: '주말 산책 일기',
    slug: 'weekend-walk',
    summary: '날씨가 참 좋았습니다.',
    content: '공원에서 커피를 마셨습니다.',
    cover_image: null,
    is_published: true,
    views: 5,
    author_id: 'admin-1',
    category_id: 'cat-daily',
    category: mockCategories[1],
    created_at: '2026-12-09T00:00:00Z',
    updated_at: '2026-12-09T00:00:00Z',
    likes_count: 1,
    comments_count: 0,
  },
];

describe('프론트엔드 - BlogFeed 검색 및 필터링', () => {
  it('초기 로드 시 전체 게시글 카드와 카테고리 필터 버튼이 렌더링된다', () => {
    render(<BlogFeed initialPosts={mockPosts} categories={mockCategories} />);

    expect(screen.getByText('전체 글 (2)')).toBeInTheDocument();
    expect(screen.getByText('Next.js 완벽 가이드')).toBeInTheDocument();
    expect(screen.getByText('주말 산책 일기')).toBeInTheDocument();
  });

  it('카테고리 칩을 클릭하면 해당 카테고리의 글만 필터링되어 표시된다', () => {
    render(<BlogFeed initialPosts={mockPosts} categories={mockCategories} />);

    // 필터 버튼 영역의 '일상 & 회고' 버튼 클릭
    const categoryButtons = screen.getAllByRole('button', { name: '일상 & 회고' });
    fireEvent.click(categoryButtons[0]);

    expect(screen.queryByText('Next.js 완벽 가이드')).not.toBeInTheDocument();
    expect(screen.getByText('주말 산책 일기')).toBeInTheDocument();
  });

  it('검색어를 입력하면 제목/요약/본문에 매칭되는 글만 남고 없으면 안내 문구를 표시한다', () => {
    render(<BlogFeed initialPosts={mockPosts} categories={mockCategories} />);

    const searchInput = screen.getByPlaceholderText('제목, 본문 검색...');
    fireEvent.change(searchInput, { target: { value: 'Next.js' } });

    expect(screen.getByText('Next.js 완벽 가이드')).toBeInTheDocument();
    expect(screen.queryByText('주말 산책 일기')).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: '없는검색어1234' } });
    expect(screen.getByText("'없는검색어1234'에 해당하는 게시글을 찾을 수 없습니다.")).toBeInTheDocument();
  });
});
