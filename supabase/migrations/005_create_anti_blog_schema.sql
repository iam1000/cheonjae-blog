-- ==============================================================================
-- 파일명: 005_create_anti_blog_schema.sql
-- 목적: 블로그 전용 커스텀 스키마(anti_blog) 생성, API 권한 부여 및 8개 테이블 구축
-- 설명: 기존 public 스키마의 타 앱 테이블과 완전히 분리된 블로그 전용 공간을 만듭니다.
-- ==============================================================================

-- 1. anti_blog 스키마 생성
CREATE SCHEMA IF NOT EXISTS anti_blog;

-- 2. Supabase API 역할(anon, authenticated, service_role)에 스키마 접근 권한 부여
GRANT USAGE ON SCHEMA anti_blog TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA anti_blog TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA anti_blog TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA anti_blog TO anon, authenticated, service_role;

-- 앞으로 생성될 테이블/시퀀스/함수에도 동일 권한 자동 적용
ALTER DEFAULT PRIVILEGES IN SCHEMA anti_blog
    GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA anti_blog
    GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA anti_blog
    GRANT ALL ON ROUTINES TO anon, authenticated, service_role;

-- 3. 사용자 프로필 테이블 (anti_blog.profiles)
CREATE TABLE IF NOT EXISTS anti_blog.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    avatar_url TEXT,
    is_admin BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. 카테고리 테이블 (anti_blog.categories)
CREATE TABLE IF NOT EXISTS anti_blog.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. 게시글 테이블 (anti_blog.posts)
CREATE TABLE IF NOT EXISTS anti_blog.posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    summary TEXT,
    content TEXT NOT NULL,
    cover_image TEXT,
    is_published BOOLEAN DEFAULT false,
    views INTEGER DEFAULT 0,
    author_id UUID REFERENCES anti_blog.profiles(id) ON DELETE SET NULL,
    category_id UUID REFERENCES anti_blog.categories(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. 태그 테이블 (anti_blog.tags) 및 게시글-태그 연결 테이블 (anti_blog.post_tags)
CREATE TABLE IF NOT EXISTS anti_blog.tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS anti_blog.post_tags (
    post_id UUID REFERENCES anti_blog.posts(id) ON DELETE CASCADE,
    tag_id UUID REFERENCES anti_blog.tags(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);

-- 7. 댓글 테이블 (anti_blog.comments)
CREATE TABLE IF NOT EXISTS anti_blog.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES anti_blog.posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES anti_blog.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. 좋아요 테이블 (anti_blog.likes)
CREATE TABLE IF NOT EXISTS anti_blog.likes (
    post_id UUID REFERENCES anti_blog.posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES anti_blog.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    PRIMARY KEY (post_id, user_id)
);

-- 9. 북마크 테이블 (anti_blog.bookmarks)
CREATE TABLE IF NOT EXISTS anti_blog.bookmarks (
    post_id UUID REFERENCES anti_blog.posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES anti_blog.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    PRIMARY KEY (post_id, user_id)
);

-- 10. 신규 회원가입 시 anti_blog.profiles에 자동 등록되도록 트리거 함수 업데이트
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO anti_blog.profiles (id, email, full_name, avatar_url, is_admin)
    VALUES (
        new.id,
        new.email,
        coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
        coalesce(new.raw_user_meta_data->>'avatar_url', ''),
        false
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = COALESCE(anti_blog.profiles.full_name, EXCLUDED.full_name);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
