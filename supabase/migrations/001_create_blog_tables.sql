-- ==============================================================================
-- 파일명: 001_create_blog_tables.sql
-- 목적: 천재소년 님의 개인 블로그를 위한 기본 데이터베이스 테이블 생성
-- 설명: 사용자 프로필, 카테고리, 게시글, 태그, 댓글, 좋아요, 북마크 테이블을 정의합니다.
-- ==============================================================================

-- 1. UUID 확장 기능 활성화 (고유 ID 생성을 위함)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 2. 사용자 프로필 테이블 (profiles)
-- Supabase Auth의 회원정보(auth.users)와 1:1로 연결되는 확장 프로필 테이블입니다.
-- 관리자 여부(is_admin)를 두어 천재소년 님만 글을 작성/수정할 수 있도록 제어합니다.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    avatar_url TEXT,
    is_admin BOOLEAN DEFAULT false, -- 관리자 여부 (천재소년 님 계정을 true로 지정)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 3. 카테고리 테이블 (categories)
-- 블로그 글의 주제를 분류합니다 (예: Tech, Daily, Study 등).
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,       -- 카테고리 표시 이름
    slug TEXT NOT NULL UNIQUE,       -- URL에 들어갈 고유 주소 (예: tech-notes)
    description TEXT,                -- 카테고리 한 줄 설명
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 4. 게시글 테이블 (posts)
-- 블로그의 본문 및 메타데이터를 저장합니다.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,                             -- 글 제목
    slug TEXT NOT NULL UNIQUE,                       -- URL 주소용 고유 식별자 (영문/숫자/하이픈)
    summary TEXT,                                    -- 글 목록에 표시될 1~2줄 요약
    content TEXT NOT NULL,                           -- 마크다운 형식의 본문 내용
    cover_image TEXT,                                -- 대표 썸네일 이미지 URL
    is_published BOOLEAN DEFAULT false,              -- 발행 여부 (false면 임시저장/초안)
    views INTEGER DEFAULT 0,                         -- 조회수 카운팅
    author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL, -- 작성자 외래키
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL, -- 카테고리 외래키
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 5. 태그 테이블 (tags) 및 게시글-태그 연결 테이블 (post_tags)
-- 하나의 글에 여러 태그를 붙이고, 하나의 태그로 여러 글을 묶을 수 있는 N:M 구조입니다.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.post_tags (
    post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
    tag_id UUID REFERENCES public.tags(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);

-- ------------------------------------------------------------------------------
-- 6. 댓글 테이블 (comments)
-- 로그인한 방문자가 게시글에 남기는 피드백/댓글입니다.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,                           -- 댓글 내용
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 7. 좋아요 테이블 (likes)
-- 사용자가 게시글에 하트를 누르면 기록되는 테이블입니다 (1인 1글 1좋아요 보장).
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.likes (
    post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    PRIMARY KEY (post_id, user_id)
);

-- ------------------------------------------------------------------------------
-- 8. 북마크(스크랩) 테이블 (bookmarks)
-- 로그인한 사용자가 나중에 다시 보고 싶은 글을 저장하는 테이블입니다.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookmarks (
    post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    PRIMARY KEY (post_id, user_id)
);

-- ------------------------------------------------------------------------------
-- 9. 자동 프로필 생성 트리거 (auth.users 가입 시 profiles 에 자동 삽입)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url, is_admin)
    VALUES (
        new.id,
        new.email,
        coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
        coalesce(new.raw_user_meta_data->>'avatar_url', ''),
        false -- 기본 가입자는 일반 유저 (추후 첫 관리자는 수동으로 true 변경)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 트리거 바인딩 (회원가입 시 즉시 실행)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
