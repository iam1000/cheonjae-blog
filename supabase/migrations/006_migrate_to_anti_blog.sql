-- ==============================================================================
-- 파일명: 006_migrate_to_anti_blog.sql
-- 목적: anti_blog 스키마 RLS 보안 정책 설정 및 기존 public 스키마 블로그 데이터 안전 이관
-- ==============================================================================

-- 1. anti_blog 모든 테이블 RLS 활성화
ALTER TABLE anti_blog.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE anti_blog.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE anti_blog.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE anti_blog.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE anti_blog.post_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE anti_blog.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE anti_blog.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE anti_blog.bookmarks ENABLE ROW LEVEL SECURITY;

-- 2. anti_blog 전용 관리자 판별 함수
CREATE OR REPLACE FUNCTION anti_blog.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM anti_blog.profiles
        WHERE id = auth.uid() AND is_admin = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. anti_blog 테이블별 RLS 정책 정의
CREATE POLICY "anti_blog 프로필 누구나 조회 가능"
    ON anti_blog.profiles FOR SELECT
    USING (true);

CREATE POLICY "anti_blog 본인 프로필만 수정 가능"
    ON anti_blog.profiles FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "anti_blog 카테고리 누구나 조회 가능"
    ON anti_blog.categories FOR SELECT
    USING (true);

CREATE POLICY "anti_blog 관리자만 카테고리 관리 가능"
    ON anti_blog.categories FOR ALL
    USING (anti_blog.is_admin());

CREATE POLICY "anti_blog 태그 누구나 조회 가능"
    ON anti_blog.tags FOR SELECT
    USING (true);

CREATE POLICY "anti_blog 관리자만 태그 관리 가능"
    ON anti_blog.tags FOR ALL
    USING (anti_blog.is_admin());

CREATE POLICY "anti_blog 글-태그 누구나 조회 가능"
    ON anti_blog.post_tags FOR SELECT
    USING (true);

CREATE POLICY "anti_blog 관리자만 글-태그 관리 가능"
    ON anti_blog.post_tags FOR ALL
    USING (anti_blog.is_admin());

CREATE POLICY "anti_blog 발행된 글은 누구나 열람 가능"
    ON anti_blog.posts FOR SELECT
    USING (is_published = true OR anti_blog.is_admin());

CREATE POLICY "anti_blog 관리자만 글 작성 가능"
    ON anti_blog.posts FOR INSERT
    WITH CHECK (anti_blog.is_admin());

CREATE POLICY "anti_blog 관리자만 글 수정 가능"
    ON anti_blog.posts FOR UPDATE
    USING (anti_blog.is_admin());

CREATE POLICY "anti_blog 관리자만 글 삭제 가능"
    ON anti_blog.posts FOR DELETE
    USING (anti_blog.is_admin());

CREATE POLICY "anti_blog 댓글 누구나 열람 가능"
    ON anti_blog.comments FOR SELECT
    USING (true);

CREATE POLICY "anti_blog 로그인 사용자 댓글 작성 가능"
    ON anti_blog.comments FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "anti_blog 본인 또는 관리자 댓글 수정 가능"
    ON anti_blog.comments FOR UPDATE
    USING (auth.uid() = user_id OR anti_blog.is_admin());

CREATE POLICY "anti_blog 본인 또는 관리자 댓글 삭제 가능"
    ON anti_blog.comments FOR DELETE
    USING (auth.uid() = user_id OR anti_blog.is_admin());

CREATE POLICY "anti_blog 좋아요 누구나 조회 가능"
    ON anti_blog.likes FOR SELECT
    USING (true);

CREATE POLICY "anti_blog 로그인 사용자 좋아요 추가 가능"
    ON anti_blog.likes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "anti_blog 본인 좋아요만 취소 가능"
    ON anti_blog.likes FOR DELETE
    USING (auth.uid() = user_id);

CREATE POLICY "anti_blog 본인 북마크만 조회 가능"
    ON anti_blog.bookmarks FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "anti_blog 본인 북마크만 추가 가능"
    ON anti_blog.bookmarks FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "anti_blog 본인 북마크만 삭제 가능"
    ON anti_blog.bookmarks FOR DELETE
    USING (auth.uid() = user_id);

-- 4. Storage(blog-images) 정책에 anti_blog.profiles 관리자 허용 추가
CREATE POLICY "anti_blog 관리자 이미지 업로드 허용"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'blog-images'
        AND (EXISTS (SELECT 1 FROM anti_blog.profiles WHERE id = auth.uid() AND is_admin = true))
    );

CREATE POLICY "anti_blog 관리자 이미지 수정 허용"
    ON storage.objects FOR UPDATE
    USING (
        bucket_id = 'blog-images'
        AND (EXISTS (SELECT 1 FROM anti_blog.profiles WHERE id = auth.uid() AND is_admin = true))
    );

CREATE POLICY "anti_blog 관리자 이미지 삭제 허용"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'blog-images'
        AND (EXISTS (SELECT 1 FROM anti_blog.profiles WHERE id = auth.uid() AND is_admin = true))
    );

-- 5. 기존 public 스키마의 블로그 데이터를 anti_blog 스키마로 안전 복사 이관
INSERT INTO anti_blog.profiles (id, email, full_name, avatar_url, is_admin, created_at, updated_at)
SELECT id, email, full_name, avatar_url, COALESCE(is_admin, false), created_at, updated_at
FROM public.profiles
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(anti_blog.profiles.full_name, EXCLUDED.full_name),
    is_admin = anti_blog.profiles.is_admin OR EXCLUDED.is_admin;

INSERT INTO anti_blog.categories (id, name, slug, description, created_at)
SELECT id, name, slug, description, created_at
FROM public.categories
ON CONFLICT (id) DO NOTHING;

INSERT INTO anti_blog.posts (id, title, slug, summary, content, cover_image, is_published, views, author_id, category_id, created_at, updated_at)
SELECT id, title, slug, summary, content, cover_image, is_published, views, author_id, category_id, created_at, updated_at
FROM public.posts
ON CONFLICT (id) DO NOTHING;

INSERT INTO anti_blog.tags (id, name, slug, created_at)
SELECT id, name, slug, created_at
FROM public.tags
ON CONFLICT (id) DO NOTHING;

INSERT INTO anti_blog.post_tags (post_id, tag_id)
SELECT post_id, tag_id
FROM public.post_tags
ON CONFLICT (post_id, tag_id) DO NOTHING;

INSERT INTO anti_blog.comments (id, post_id, user_id, content, created_at, updated_at)
SELECT id, post_id, user_id, content, created_at, updated_at
FROM public.comments
ON CONFLICT (id) DO NOTHING;

INSERT INTO anti_blog.likes (post_id, user_id, created_at)
SELECT post_id, user_id, created_at
FROM public.likes
ON CONFLICT (post_id, user_id) DO NOTHING;

INSERT INTO anti_blog.bookmarks (post_id, user_id, created_at)
SELECT post_id, user_id, created_at
FROM public.bookmarks
ON CONFLICT (post_id, user_id) DO NOTHING;
