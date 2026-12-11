// ==============================================================================
// 파일명: src/components/blog-feed.tsx
// 목적: 블로그 메인 피드 컴포넌트 (실시간 검색, 카테고리 필터링, 카드 그리드)
// 설명: 검색어와 선택된 카테고리에 맞춰 글 목록을 동적으로 필터링하여 카드 형태로 표시합니다.
// ==============================================================================

'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, Calendar, Heart, MessageSquare, Tag as TagIcon, Sparkles } from 'lucide-react';
import type { Post, Category } from '@/types/database';

interface BlogFeedProps {
  initialPosts: Post[];
  categories: Category[];
}

export function BlogFeed({ initialPosts, categories }: BlogFeedProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // 검색어 및 선택된 카테고리에 따른 필터링 연산
  const filteredPosts = useMemo(() => {
    return initialPosts.filter((post) => {
      // 1. 카테고리 필터링
      const matchesCategory =
        selectedCategory === 'all' || post.category_id === selectedCategory;

      // 2. 검색어 필터링 (제목, 요약문, 태그 포함)
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        post.title.toLowerCase().includes(query) ||
        (post.summary && post.summary.toLowerCase().includes(query)) ||
        (post.content && post.content.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [initialPosts, searchQuery, selectedCategory]);

  return (
    <div className="space-y-8">
      {/* 블로그 히어로 소개 배너 */}
      <div className="py-8 border-b border-slate-200 dark:border-slate-800">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>천재소년의 생각 저장소</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          배움과 기록이 모이는 곳
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mt-2 text-base max-w-2xl">
          새로운 기술을 탐구하고, 배운 지식을 기록하며 함께 성장하는 개인 블로그입니다.
        </p>
      </div>

      {/* 검색창 및 카테고리 필터 탭 */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
        {/* 카테고리 칩 목록 */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            전체 글 ({initialPosts.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* 검색 인풋 박스 */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="제목, 본문 검색..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
        </div>
      </div>

      {/* 글 카드 그리드 목록 */}
      {filteredPosts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:border-blue-500/50 dark:hover:border-blue-500/50 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 flex flex-col"
            >
              {/* 대표 썸네일 이미지 */}
              {post.cover_image && (
                <Link href={`/posts/${post.slug}`} className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={post.cover_image}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </Link>
              )}

              {/* 카드 본문 내용 */}
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  {/* 카테고리 뱃지 */}
                  {post.category && (
                    <span className="inline-block text-xs font-semibold text-blue-600 dark:text-blue-400 mb-2">
                      {post.category.name}
                    </span>
                  )}

                  {/* 글 제목 */}
                  <Link href={`/posts/${post.slug}`}>
                    <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                      {post.title}
                    </h2>
                  </Link>

                  {/* 글 요약문 */}
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                    {post.summary || post.content.substring(0, 120) + '...'}
                  </p>
                </div>

                {/* 카드 하단 메타 정보 (날짜, 통계) */}
                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{new Date(post.created_at).toLocaleDateString('ko-KR')}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5" />
                      <span>{post.likes_count ?? 0}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{post.comments_count ?? 0}</span>
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white dark:bg-slate-900/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            {searchQuery
              ? `'${searchQuery}'에 해당하는 게시글을 찾을 수 없습니다.`
              : '아직 등록된 게시글이 없습니다. 첫 번째 글을 작성해 보세요!'}
          </p>
        </div>
      )}
    </div>
  );
}
