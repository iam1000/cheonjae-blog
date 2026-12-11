// ==============================================================================
// 파일명: src/types/database.ts
// 목적: Supabase 데이터베이스 테이블 구조와 1:1로 매칭되는 TypeScript 타입 정의
// 설명: 컴파일 타임에 타입 안정성을 보장하고, 자동완성을 통해 실수를 방지합니다.
// ==============================================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// 1. 사용자 프로필 타입
export interface Profile {
  id: string; // auth.users의 id와 동일한 UUID
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  is_admin: boolean; // 관리자(천재소년 님) 여부
  created_at: string;
  updated_at: string;
}

// 2. 카테고리 타입
export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
}

// 3. 태그 타입
export interface Tag {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

// 4. 게시글(포스트) 타입
export interface Post {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  content: string; // 마크다운 본문
  cover_image: string | null;
  is_published: boolean;
  views: number;
  author_id: string | null;
  category_id: string | null;
  created_at: string;
  updated_at: string;
  // 관계형 데이터 조인 시 포함될 수 있는 필드들
  author?: Profile;
  category?: Category;
  tags?: Tag[];
  likes_count?: number;
  comments_count?: number;
}

// 5. 댓글 타입
export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author?: Profile; // 댓글 작성자 정보
}

// 6. 좋아요 타입
export interface Like {
  post_id: string;
  user_id: string;
  created_at: string;
}

// 7. 북마크(스크랩) 타입
export interface Bookmark {
  post_id: string;
  user_id: string;
  created_at: string;
  post?: Post;
}
