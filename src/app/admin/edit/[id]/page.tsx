// ==============================================================================
// 파일명: src/app/admin/edit/[id]/page.tsx
// 목적: 관리자(천재소년 님) 전용 기존 게시글 수정 페이지
// 설명: 기존 게시글 데이터와 연결된 태그, 카테고리 목록을 불러와 폼에 채우고,
//       마크다운 툴바, 미리보기 탭, Supabase Storage 이미지 업로드 및 태그 재매핑을 지원합니다.
// ==============================================================================

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  List,
  Code,
  Quote,
  Link as LinkIcon,
  Image as ImageIcon,
  Eye,
  Edit3,
  Save,
  ArrowLeft,
  UploadCloud,
  AlertCircle,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { createClient } from '@/lib/supabase/client';
import type { Category } from '@/types/database';

// post_tags 조인 응답 형태를 안전하게 다루기 위한 내부 타입
interface PostTagJoinRow {
  tag: {
    id: string;
    name: string;
    slug: string;
  } | null;
}

export default function AdminEditPage() {
  const router = useRouter();
  const params = useParams();
  const postId = Array.isArray(params.id) ? params.id[0] : params.id;

  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 권한 및 데이터 로딩 상태
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [isLoadingPost, setIsLoadingPost] = useState(true);
  const [postNotFound, setPostNotFound] = useState(false);

  // 게시글 폼 상태 관리
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const [categories, setCategories] = useState<Category[]>([]);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 1. 관리자 권한 확인, 카테고리 목록 및 기존 게시글 데이터 불러오기
  useEffect(() => {
    const checkAuthAndLoadPost = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setIsAdmin(false);
          setIsLoadingPost(false);
          return;
        }

        // 관리자 여부 확인
        const { data: profile } = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', user.id)
          .single();

        if (!profile?.is_admin) {
          setIsAdmin(false);
          setIsLoadingPost(false);
          return;
        }

        setIsAdmin(true);

        if (!postId) {
          setPostNotFound(true);
          setIsLoadingPost(false);
          return;
        }

        // 카테고리 목록과 기존 게시글(태그 조인 포함)을 병렬로 조회
        const [catResult, postResult] = await Promise.all([
          supabase.from('categories').select('*').order('name'),
          supabase
            .from('posts')
            .select(
              `
              *,
              post_tags(
                tag:tags(id, name, slug)
              )
            `
            )
            .eq('id', postId)
            .single(),
        ]);

        if (catResult.data) {
          setCategories(catResult.data);
        }

        if (postResult.error || !postResult.data) {
          setPostNotFound(true);
          setIsLoadingPost(false);
          return;
        }

        const existingPost = postResult.data;

        // 불러온 게시글 데이터로 폼 상태 초기화
        setTitle(existingPost.title || '');
        setSlug(existingPost.slug || '');
        setSummary(existingPost.summary || '');
        setContent(existingPost.content || '');
        setCoverImage(existingPost.cover_image || '');
        setCategoryId(existingPost.category_id || '');
        setIsPublished(Boolean(existingPost.is_published));

        // 연결된 태그 목록을 쉼표로 구분된 문자열로 변환하여 채움
        const postTags = (existingPost.post_tags || []) as PostTagJoinRow[];
        const tagNames = postTags
          .map((pt) => pt.tag?.name)
          .filter((name): name is string => Boolean(name))
          .join(', ');
        setTagsInput(tagNames);
      } catch (err) {
        console.error('게시글 수정 데이터 로드 실패:', err);
        setErrorMessage('게시글 정보를 불러오는 중 오류가 발생했습니다.');
      } finally {
        setIsLoadingPost(false);
      }
    };

    checkAuthAndLoadPost();
  }, [postId, supabase]);

  // 마크다운 텍스트 영역에 문법 서식 삽입 도우미
  const insertText = (before: string, after: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const previousContent = textarea.value;
    const selectedText = previousContent.substring(start, end);

    const newContent =
      previousContent.substring(0, start) +
      before +
      (selectedText || '텍스트') +
      after +
      previousContent.substring(end);

    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + before.length,
        start + before.length + (selectedText ? selectedText.length : 3)
      );
    }, 0);
  };

  // Supabase Storage(blog-images) 이미지 업로드 처리
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `posts/${fileName}`;

    setIsUploading(true);
    setErrorMessage(null);

    try {
      const { error: uploadError } = await supabase.storage
        .from('blog-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('blog-images')
        .getPublicUrl(filePath);

      const imageUrl = publicUrlData.publicUrl;

      // 대표 썸네일이 비어있으면 자동으로 지정
      if (!coverImage) {
        setCoverImage(imageUrl);
      }

      // 에디터 본문에 마크다운 이미지 문법 자동 삽입
      insertText(`\n![${file.name}](${imageUrl})\n`, '');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '이미지 업로드 실패';
      setErrorMessage(`이미지 업로드 중 오류가 발생했습니다: ${msg}`);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // 게시글 수정 저장 핸들러
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postId) return;

    if (!title.trim() || !content.trim()) {
      setErrorMessage('제목과 본문 내용은 필수 항목입니다.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('로그인이 필요합니다.');

      const finalSlug = slug.trim() || `post-${Date.now()}`;

      // 1. posts 테이블 업데이트 (updated_at을 현재 시각으로 갱신)
      const { data: updatedPost, error: updateError } = await supabase
        .from('posts')
        .update({
          title: title.trim(),
          slug: finalSlug,
          summary: summary.trim() || null,
          content: content.trim(),
          cover_image: coverImage.trim() || null,
          category_id: categoryId || null,
          is_published: isPublished,
          updated_at: new Date().toISOString(),
        })
        .eq('id', postId)
        .select()
        .single();

      if (updateError) throw updateError;

      // 2. 기존 post_tags 매핑을 모두 삭제한 뒤 새 태그 목록으로 다시 매핑
      const { error: deleteTagsError } = await supabase
        .from('post_tags')
        .delete()
        .eq('post_id', postId);

      if (deleteTagsError) throw deleteTagsError;

      if (tagsInput.trim()) {
        // 쉼표로 분리 후 공백 제거 및 중복 태그명 방지
        const tagNames = Array.from(
          new Set(
            tagsInput
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          )
        );

        for (const tagName of tagNames) {
          const tagSlug =
            tagName
              .toLowerCase()
              .replace(/[^a-z0-9가-힣]+/g, '-')
              .replace(/^-+|-+$/g, '') || `tag-${Date.now()}`;

          // 기존 태그가 있는지 슬러그로 조회
          let { data: tag } = await supabase
            .from('tags')
            .select('id')
            .eq('slug', tagSlug)
            .maybeSingle();

          // 없으면 tags 테이블에 새로 생성
          if (!tag) {
            const { data: newTag, error: newTagError } = await supabase
              .from('tags')
              .insert({ name: tagName, slug: tagSlug })
              .select('id')
              .single();
            if (!newTagError && newTag) tag = newTag;
          }

          // post_tags 조인 테이블에 연결
          if (tag) {
            await supabase.from('post_tags').insert({
              post_id: postId,
              tag_id: tag.id,
            });
          }
        }
      }

      // 수정 완료 후 해당 게시글 상세 페이지로 이동
      const targetSlug = updatedPost?.slug || finalSlug;
      router.push(`/posts/${targetSlug}`);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '게시글 수정 실패';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 로딩 상태 처리
  if (isAdmin === null || isLoadingPost) {
    return (
      <div className="py-20 text-center text-slate-500 dark:text-slate-400">
        게시글 정보를 불러오는 중입니다...
      </div>
    );
  }

  // 관리자 권한이 없을 경우 차단 화면
  if (isAdmin === false) {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
          접근 권한이 없습니다
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          글 수정 및 관리는 천재소년 님의 관리자 계정으로만 접근 가능합니다.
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

  // 게시글을 찾을 수 없는 경우 안내 화면
  if (postNotFound) {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
          게시글을 찾을 수 없습니다
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          삭제되었거나 존재하지 않는 게시글입니다.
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
    <div className="max-w-4xl mx-auto py-6">
      {/* 상단 액션바 */}
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>뒤로 가기</span>
        </button>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
            />
            <span>공개 발행</span>
          </label>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm disabled:opacity-50 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSubmitting ? '저장 중...' : isPublished ? '수정 완료' : '비공개로 저장'}
            </span>
          </button>
        </div>
      </div>

      {/* 에러 메시지 알림 */}
      {errorMessage && (
        <div className="mb-6 p-4 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-start gap-2.5 text-sm text-rose-600 dark:text-rose-400">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 포스트 메타데이터 입력 폼 */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 mb-6">
        {/* 제목 입력 */}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="게시글 제목을 입력하세요..."
          className="w-full text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white placeholder-slate-400 bg-transparent border-b border-slate-200 dark:border-slate-800 pb-3 focus:outline-none focus:border-blue-500 transition-colors"
        />

        {/* 슬러그 & 카테고리 선택 행 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              URL 슬러그 (고유 주소)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="my-first-post"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              카테고리 선택
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">(카테고리 없음)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 요약문 및 태그 입력 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              한 줄 요약 (목록에 노출)
            </label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="글의 핵심 내용을 요약해 주세요"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              태그 (쉼표로 구분: 예: React, AI, 회고)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Next.js, Supabase, 꿀팁"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* 대표 썸네일 URL */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
            대표 썸네일 이미지 URL
          </label>
          <input
            type="text"
            value={coverImage}
            onChange={(e) => setCoverImage(e.target.value)}
            placeholder="https://... 또는 아래 이미지 업로드 버튼 사용"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* 에디터 툴바 & 탭 토글 */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between border-b border-slate-200 dark:border-slate-800 p-2 gap-2 bg-slate-50/50 dark:bg-slate-900/50">
          {/* 마크다운 서식 툴바 버튼들 */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => insertText('**', '**')}
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="굵게"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertText('*', '*')}
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="기울임"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertText('# ', '')}
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="제목 1"
            >
              <Heading1 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertText('## ', '')}
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="제목 2"
            >
              <Heading2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertText('- ', '')}
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="글머리 기호"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertText('> ', '')}
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="인용구"
            >
              <Quote className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertText('```\n', '\n```')}
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="코드 블록"
            >
              <Code className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertText('[', '](https://)')}
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="링크 추가"
            >
              <LinkIcon className="w-4 h-4" />
            </button>

            {/* Supabase Storage 이미지 업로드 버튼 */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center gap-1"
              title="이미지 업로드"
            >
              {isUploading ? (
                <UploadCloud className="w-4 h-4 animate-bounce text-blue-500" />
              ) : (
                <ImageIcon className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* 작성 탭 / 미리보기 탭 전환 */}
          <div className="flex items-center gap-1 bg-slate-200/60 dark:bg-slate-800 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('edit')}
              className={`flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'edit'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>편집</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'preview'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>미리보기</span>
            </button>
          </div>
        </div>

        {/* 편집기 본문 또는 마크다운 실시간 미리보기 */}
        {activeTab === 'edit' ? (
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="마크다운 문법으로 자유롭게 글을 작성하세요..."
            rows={18}
            className="w-full p-6 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none resize-y text-base font-mono leading-relaxed"
          />
        ) : (
          <div className="p-8 min-h-[450px] prose dark:prose-invert max-w-none">
            {content ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {content}
              </ReactMarkdown>
            ) : (
              <p className="text-slate-400 italic">작성된 내용이 없습니다.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
