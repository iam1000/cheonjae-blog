// ==============================================================================
// 파일명: src/app/admin/page.tsx
// 목적: 관리자(천재소년 님) 전용 블로그 통합 관리 대시보드 페이지
// 설명: 블로그 전체 통계(게시글/조회수/좋아요/댓글)를 한눈에 확인하고,
//       게시글 발행 상태 전환/수정/삭제, 카테고리 추가/삭제, 댓글 관리를 수행합니다.
// ==============================================================================

'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Eye,
  Heart,
  MessageSquare,
  FolderOpen,
  Plus,
  Search,
  ExternalLink,
  Edit3,
  Trash2,
  Globe,
  Lock,
  AlertCircle,
  PenSquare,
  RefreshCw,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Category } from '@/types/database';

// 대시보드 게시글 목록에서 사용할 확장 타입 (카테고리 이름 포함)
interface AdminPost {
  id: string;
  title: string;
  slug: string;
  is_published: boolean;
  views: number;
  created_at: string;
  category: { name: string } | null;
}

// 대시보드 댓글 목록에서 사용할 확장 타입 (작성자 정보, 게시글 제목/슬러그 포함)
interface AdminComment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  author: {
    full_name: string | null;
    email: string | null;
  } | null;
  post: {
    title: string;
    slug: string;
  } | null;
}

// 대시보드 탭 타입 정의
type DashboardTab = 'posts' | 'categories' | 'comments';

/**
 * UTC ISO 문자열을 한국 표준시(KST) 기준의 읽기 쉬운 날짜 문자열로 변환합니다.
 */
function formatKSTDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

/**
 * UTC ISO 문자열을 한국 표준시(KST) 기준의 날짜+시간 문자열로 변환합니다.
 */
function formatKSTDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * 카테고리 이름으로부터 URL에 사용할 슬러그를 자동 생성합니다.
 */
function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-가-힣]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AdminDashboardPage() {
  const router = useRouter();
  // 컴포넌트 리렌더링 시 매번 새 클라이언트가 생성되지 않도록 메모이제이션
  const supabase = useMemo(() => createClient(), []);

  // 1. 관리자 권한 및 로딩 상태
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 2. 대시보드 데이터 상태 (게시글, 카테고리, 댓글, 총 좋아요 수)
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [totalLikes, setTotalLikes] = useState<number>(0);

  // 3. UI 인터랙션 상태 (활성 탭, 검색어, 처리 중 상태)
  const [activeTab, setActiveTab] = useState<DashboardTab>('posts');
  const [searchQuery, setSearchQuery] = useState('');
  const [togglingPostId, setTogglingPostId] = useState<string | null>(null);

  // 4. 새 카테고리 추가 폼 상태
  const [newCatName, setNewCatName] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
  const [newCatDesc, setNewCatDesc] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  /**
   * 대시보드에 필요한 모든 데이터(게시글, 카테고리, 댓글, 좋아요 수)를 Supabase에서 불러옵니다.
   */
  const fetchDashboardData = useCallback(async () => {
    setIsLoadingData(true);
    setErrorMessage(null);

    try {
      // 여러 테이블의 데이터를 병렬로 한 번에 조회하여 로딩 속도를 최적화합니다.
      const [postsRes, categoriesRes, commentsRes, likesRes] = await Promise.all([
        supabase
          .from('posts')
          .select('id, title, slug, is_published, views, created_at, category:categories(name)')
          .order('created_at', { ascending: false }),
        supabase
          .from('categories')
          .select('*')
          .order('name', { ascending: true }),
        supabase
          .from('comments')
          .select(
            'id, post_id, user_id, content, created_at, author:profiles(full_name, email), post:posts(title, slug)'
          )
          .order('created_at', { ascending: false }),
        supabase.from('likes').select('*', { count: 'exact', head: true }),
      ]);

      if (postsRes.error) throw postsRes.error;
      if (categoriesRes.error) throw categoriesRes.error;
      if (commentsRes.error) throw commentsRes.error;
      if (likesRes.error) throw likesRes.error;

      // Supabase 조인 응답 형태를 안전하게 정규화하여 상태에 저장
      const normalizedPosts: AdminPost[] = (postsRes.data ?? []).map((item) => {
        const rawCategory = Array.isArray(item.category)
          ? item.category[0] ?? null
          : item.category ?? null;
        return {
          id: item.id,
          title: item.title,
          slug: item.slug,
          is_published: Boolean(item.is_published),
          views: item.views ?? 0,
          created_at: item.created_at,
          category: rawCategory,
        };
      });

      const normalizedComments: AdminComment[] = (commentsRes.data ?? []).map((item) => {
        const rawAuthor = Array.isArray(item.author)
          ? item.author[0] ?? null
          : item.author ?? null;
        const rawPost = Array.isArray(item.post)
          ? item.post[0] ?? null
          : item.post ?? null;
        return {
          id: item.id,
          post_id: item.post_id,
          user_id: item.user_id,
          content: item.content,
          created_at: item.created_at,
          author: rawAuthor,
          post: rawPost,
        };
      });

      setPosts(normalizedPosts);
      setCategories(categoriesRes.data ?? []);
      setComments(normalizedComments);
      setTotalLikes(likesRes.count ?? 0);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '데이터를 불러오는 데 실패했습니다.';
      setErrorMessage(msg);
    } finally {
      setIsLoadingData(false);
    }
  }, [supabase]);

  // 페이지 진입 시 로그인 및 관리자(is_admin) 권한 검사
  useEffect(() => {
    const checkAuthAndLoad = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setIsAdmin(false);
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', user.id)
          .single();

        if (profileError || !profile?.is_admin) {
          setIsAdmin(false);
          return;
        }

        setIsAdmin(true);
        await fetchDashboardData();
      } catch (err) {
        console.error('관리자 권한 확인 중 오류 발생:', err);
        setIsAdmin(false);
      }
    };

    checkAuthAndLoad();
  }, [supabase, fetchDashboardData]);

  // 상단 통계 카드에 표시할 수치 계산
  const stats = useMemo(() => {
    const totalPosts = posts.length;
    const publishedPosts = posts.filter((p) => p.is_published).length;
    const draftPosts = totalPosts - publishedPosts;
    const totalViews = posts.reduce((acc, p) => acc + (p.views || 0), 0);

    return {
      totalPosts,
      publishedPosts,
      draftPosts,
      totalViews,
      totalLikes,
      totalComments: comments.length,
    };
  }, [posts, totalLikes, comments.length]);

  // 제목 검색어에 따른 게시글 목록 필터링
  const filteredPosts = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    if (!keyword) return posts;
    return posts.filter((post) => post.title.toLowerCase().includes(keyword));
  }, [posts, searchQuery]);

  /**
   * 게시글의 발행 상태(공개 <-> 임시저장)를 원클릭으로 전환합니다.
   */
  const handleTogglePublish = async (post: AdminPost) => {
    const nextState = !post.is_published;
    setTogglingPostId(post.id);
    setErrorMessage(null);

    try {
      const { error } = await supabase
        .from('posts')
        .update({ is_published: nextState })
        .eq('id', post.id);

      if (error) throw error;

      // DB 업데이트 성공 시 화면의 게시글 목록도 즉시 반영
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id ? { ...item, is_published: nextState } : item
        )
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '발행 상태 변경에 실패했습니다.';
      setErrorMessage(msg);
    } finally {
      setTogglingPostId(null);
    }
  };

  /**
   * 게시글을 영구 삭제합니다. (실수 방지를 위해 confirm 창으로 확인)
   */
  const handleDeletePost = async (post: AdminPost) => {
    const confirmed = window.confirm(
      `정말로 "${post.title}" 게시글을 삭제하시겠습니까?\n삭제된 게시글과 관련 댓글/좋아요는 복구할 수 없습니다.`
    );
    if (!confirmed) return;

    setErrorMessage(null);
    try {
      const { error } = await supabase.from('posts').delete().eq('id', post.id);
      if (error) throw error;

      // 게시글 목록 및 해당 글에 달린 댓글 목록을 화면에서 제거
      setPosts((prev) => prev.filter((item) => item.id !== post.id));
      setComments((prev) => prev.filter((comment) => comment.post_id !== post.id));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '게시글 삭제에 실패했습니다.';
      setErrorMessage(msg);
    }
  };

  /**
   * 새 카테고리 이름 입력 시 슬러그를 자동으로 생성합니다 (수동 수정 전까지).
   */
  const handleCategoryNameChange = (value: string) => {
    setNewCatName(value);
    if (!isSlugManuallyEdited) {
      setNewCatSlug(generateSlug(value));
    }
  };

  /**
   * 새 카테고리를 Supabase categories 테이블에 추가합니다.
   */
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newCatName.trim();
    const trimmedSlug = newCatSlug.trim() || generateSlug(trimmedName);

    if (!trimmedName || !trimmedSlug) {
      setErrorMessage('카테고리 이름과 슬러그를 모두 입력해 주세요.');
      return;
    }

    setIsCreatingCategory(true);
    setErrorMessage(null);

    try {
      const { data, error } = await supabase
        .from('categories')
        .insert({
          name: trimmedName,
          slug: trimmedSlug,
          description: newCatDesc.trim() || null,
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setCategories((prev) =>
          [...prev, data].sort((a, b) => a.name.localeCompare(b.name))
        );
      }

      // 입력 폼 초기화
      setNewCatName('');
      setNewCatSlug('');
      setNewCatDesc('');
      setIsSlugManuallyEdited(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : '카테고리 추가 중 오류가 발생했습니다. 이름이나 슬러그가 중복되었는지 확인해 주세요.';
      setErrorMessage(msg);
    } finally {
      setIsCreatingCategory(false);
    }
  };

  /**
   * 기존 카테고리를 삭제합니다.
   */
  const handleDeleteCategory = async (category: Category) => {
    const confirmed = window.confirm(
      `"${category.name}" 카테고리를 삭제하시겠습니까?\n이 카테고리에 속한 기존 게시글은 '카테고리 없음' 상태가 됩니다.`
    );
    if (!confirmed) return;

    setErrorMessage(null);
    try {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', category.id);

      if (error) throw error;

      setCategories((prev) => prev.filter((item) => item.id !== category.id));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '카테고리 삭제에 실패했습니다.';
      setErrorMessage(msg);
    }
  };

  /**
   * 관리자 권한으로 댓글을 삭제합니다.
   */
  const handleDeleteComment = async (comment: AdminComment) => {
    const confirmed = window.confirm(
      `이 댓글을 정말 삭제하시겠습니까?\n내용: "${comment.content.slice(0, 50)}${
        comment.content.length > 50 ? '...' : ''
      }"`
    );
    if (!confirmed) return;

    setErrorMessage(null);
    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', comment.id);

      if (error) throw error;

      setComments((prev) => prev.filter((item) => item.id !== comment.id));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '댓글 삭제에 실패했습니다.';
      setErrorMessage(msg);
    }
  };

  // 권한 확인 중 로딩 화면
  if (isAdmin === null) {
    return (
      <div className="py-20 text-center text-slate-500 dark:text-slate-400">
        관리자 권한을 확인하는 중입니다...
      </div>
    );
  }

  // 관리자가 아닐 경우 접근 차단 안내 화면
  if (isAdmin === false) {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
          접근 권한이 없습니다
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          관리자 대시보드는 천재소년 님의 관리자 계정으로만 접근할 수 있습니다.
        </p>
        <button
          onClick={() => router.push('/')}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          메인으로 돌아가기
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-6 space-y-8">
      {/* 1. 상단 대시보드 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 text-sm font-semibold mb-1">
            <LayoutDashboard className="w-4 h-4" />
            <span>ADMIN DASHBOARD</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            블로그 통합 관리
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchDashboardData}
            disabled={isLoadingData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors disabled:opacity-50"
            title="데이터 새로고침"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin' : ''}`} />
            <span>새로고침</span>
          </button>
          <Link
            href="/admin/write"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors shadow-sm"
          >
            <PenSquare className="w-4 h-4" />
            <span>새 글 쓰기</span>
          </Link>
        </div>
      </div>

      {/* 전역 에러 알림 배너 */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-start gap-2.5 text-sm text-rose-600 dark:text-rose-400">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 2. 상단 통계 카드 4개 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 카드 1: 총 게시글 수 (발행/임시저장 구분) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              총 게시글
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalPosts.toLocaleString()}개
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            발행 {stats.publishedPosts} · 임시저장 {stats.draftPosts}
          </p>
        </div>

        {/* 카드 2: 총 조회수 합계 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              총 조회수
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Eye className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalViews.toLocaleString()}회
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            전체 게시글 누적 조회수
          </p>
        </div>

        {/* 카드 3: 총 좋아요 수 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              총 좋아요
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <Heart className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalLikes.toLocaleString()}개
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            독자들이 남긴 공감 수
          </p>
        </div>

        {/* 카드 4: 총 댓글 수 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              총 댓글
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <MessageSquare className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalComments.toLocaleString()}개
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            등록된 전체 피드백
          </p>
        </div>
      </div>

      {/* 3. 관리 탭 네비게이션 */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-4 pt-3 gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('posts')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'posts'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>게시글 관리 ({posts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'categories'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            <span>카테고리 관리 ({categories.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('comments')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'comments'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>댓글 관리 ({comments.length})</span>
          </button>
        </div>

        {/* 탭 콘텐츠 영역 */}
        <div className="p-6">
          {/* ============================================================== */}
          {/* 탭 1: 게시글 관리                                                */}
          {/* ============================================================== */}
          {activeTab === 'posts' && (
            <div className="space-y-4">
              {/* 제목 검색창 */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="게시글 제목으로 검색하세요..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* 게시글 목록 */}
              {isLoadingData ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  게시글 목록을 불러오는 중입니다...
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  {searchQuery.trim()
                    ? '검색어와 일치하는 게시글이 없습니다.'
                    : '작성된 게시글이 없습니다.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {filteredPosts.map((post) => (
                    <div
                      key={post.id}
                      className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* 왼쪽: 상태 뱃지, 제목, 메타 정보 */}
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {post.is_published ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
                              <Globe className="w-3 h-3" />
                              발행됨
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900">
                              <Lock className="w-3 h-3" />
                              임시저장
                            </span>
                          )}

                          {post.category?.name && (
                            <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {post.category.name}
                            </span>
                          )}

                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            {formatKSTDate(post.created_at)}
                          </span>
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            · 조회 {post.views.toLocaleString()}
                          </span>
                        </div>

                        <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                          {post.title}
                        </h3>
                      </div>

                      {/* 오른쪽: 원클릭 상태 전환, 보기, 수정, 삭제 버튼 */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(post)}
                          disabled={togglingPostId === post.id}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 ${
                            post.is_published
                              ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/60'
                              : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/60'
                          }`}
                        >
                          {togglingPostId === post.id
                            ? '변경 중...'
                            : post.is_published
                            ? '비공개 전환'
                            : '공개 발행'}
                        </button>

                        <Link
                          href={`/posts/${post.slug}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="게시글 보기"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>보기</span>
                        </Link>

                        <Link
                          href={`/admin/edit/${post.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                          title="게시글 수정"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>수정</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleDeletePost(post)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                          title="게시글 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>삭제</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* 탭 2: 카테고리 관리                                              */}
          {/* ============================================================== */}
          {activeTab === 'categories' && (
            <div className="space-y-6">
              {/* 새 카테고리 추가 폼 */}
              <form
                onSubmit={handleAddCategory}
                className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>새 카테고리 추가</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      카테고리 이름 *
                    </label>
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => handleCategoryNameChange(e.target.value)}
                      placeholder="예: AI 개발 노트"
                      required
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      URL 슬러그 * (자동 생성 / 수정 가능)
                    </label>
                    <input
                      type="text"
                      value={newCatSlug}
                      onChange={(e) => {
                        setIsSlugManuallyEdited(true);
                        setNewCatSlug(e.target.value);
                      }}
                      placeholder="예: ai-dev-notes"
                      required
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    설명 (선택)
                  </label>
                  <input
                    type="text"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    placeholder="이 카테고리에 대한 간단한 설명을 입력하세요"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isCreatingCategory}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isCreatingCategory ? '추가 중...' : '카테고리 추가'}</span>
                  </button>
                </div>
              </form>

              {/* 기존 카테고리 목록 */}
              {isLoadingData ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  카테고리 목록을 불러오는 중입니다...
                </div>
              ) : categories.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  등록된 카테고리가 없습니다.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {categories.map((category) => (
                    <div
                      key={category.id}
                      className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white text-sm">
                            {category.name}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono text-slate-500 dark:text-slate-400">
                            /{category.slug}
                          </span>
                        </div>
                        {category.description && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {category.description}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(category)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>삭제</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* 탭 3: 댓글 관리                                                  */}
          {/* ============================================================== */}
          {activeTab === 'comments' && (
            <div className="space-y-4">
              {isLoadingData ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  댓글 목록을 불러오는 중입니다...
                </div>
              ) : comments.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  등록된 댓글이 없습니다.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {comments.map((comment) => {
                    const authorName =
                      comment.author?.full_name ||
                      comment.author?.email?.split('@')[0] ||
                      '익명 사용자';

                    return (
                      <div
                        key={comment.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {authorName}
                            </span>
                            <span className="text-slate-400 dark:text-slate-500">
                              · {formatKSTDateTime(comment.created_at)}
                            </span>
                            {comment.post && (
                              <Link
                                href={`/posts/${comment.post.slug}`}
                                className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline truncate max-w-xs"
                              >
                                <span>[{comment.post.title}]</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </Link>
                            )}
                          </div>

                          <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words">
                            {comment.content}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteComment(comment)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors shrink-0 self-start"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>삭제</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
