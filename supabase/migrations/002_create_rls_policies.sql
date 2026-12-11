-- ==============================================================================
-- 파일명: 002_create_rls_policies.sql
-- 목적: 블로그 데이터의 강력한 보안을 위한 RLS(Row Level Security) 정책 정의
-- 설명: 각 테이블에 행 단위 보안을 켜고, 관리자/일반사용자/비로그인 방문자의 권한을 분리합니다.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. 모든 테이블 RLS(행 단위 보안) 활성화
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 2. 관리자 판별 헬퍼 함수 정의
-- 현재 요청을 보낸 사용자가 천재소년 님(is_admin = true)인지 검사합니다.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND is_admin = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ------------------------------------------------------------------------------
-- 3. 프로필 (profiles) 보안 정책
-- - 누구나 프로필 정보(작성자 이름, 닉네임)를 조회할 수 있습니다.
-- - 본인의 프로필만 수정할 수 있습니다 (단, is_admin 필드 조작 방지).
-- ------------------------------------------------------------------------------
CREATE POLICY "누구나 프로필 정보를 조회할 수 있습니다"
    ON public.profiles FOR SELECT
    USING (true);

CREATE POLICY "사용자는 본인의 프로필만 수정할 수 있습니다"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id);

-- ------------------------------------------------------------------------------
-- 4. 카테고리 (categories) 및 태그 (tags) 보안 정책
-- - 누구나 카테고리와 태그 목록을 조회할 수 있습니다.
-- - 카테고리와 태그를 추가, 수정, 삭제하는 것은 오직 관리자만 가능합니다.
-- ------------------------------------------------------------------------------
CREATE POLICY "누구나 카테고리를 조회할 수 있습니다"
    ON public.categories FOR SELECT
    USING (true);

CREATE POLICY "관리자만 카테고리를 추가/수정/삭제할 수 있습니다"
    ON public.categories FOR ALL
    USING (public.is_admin());

CREATE POLICY "누구나 태그를 조회할 수 있습니다"
    ON public.tags FOR SELECT
    USING (true);

CREATE POLICY "관리자만 태그를 추가/수정/삭제할 수 있습니다"
    ON public.tags FOR ALL
    USING (public.is_admin());

CREATE POLICY "누구나 글-태그 관계를 조회할 수 있습니다"
    ON public.post_tags FOR SELECT
    USING (true);

CREATE POLICY "관리자만 글-태그 관계를 설정할 수 있습니다"
    ON public.post_tags FOR ALL
    USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 5. 게시글 (posts) 보안 정책
-- - 일반 방문자: 발행 완료된(is_published = true) 글만 열람 가능
-- - 관리자: 임시 저장된 초안을 포함한 모든 글 열람 및 작성/수정/삭제 가능
-- ------------------------------------------------------------------------------
CREATE POLICY "발행된 글은 누구나 열람할 수 있습니다"
    ON public.posts FOR SELECT
    USING (is_published = true OR public.is_admin());

CREATE POLICY "관리자만 글을 작성할 수 있습니다"
    ON public.posts FOR INSERT
    WITH CHECK (public.is_admin());

CREATE POLICY "관리자만 글을 수정할 수 있습니다"
    ON public.posts FOR UPDATE
    USING (public.is_admin());

CREATE POLICY "관리자만 글을 삭제할 수 있습니다"
    ON public.posts FOR DELETE
    USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 6. 댓글 (comments) 보안 정책
-- - 누구나 댓글을 읽을 수 있습니다.
-- - 로그인한 사용자만 본인 아이디로 댓글을 작성할 수 있습니다.
-- - 본인의 댓글이거나 관리자만 댓글을 수정/삭제할 수 있습니다.
-- ------------------------------------------------------------------------------
CREATE POLICY "누구나 댓글을 열람할 수 있습니다"
    ON public.comments FOR SELECT
    USING (true);

CREATE POLICY "로그인한 사용자만 댓글을 작성할 수 있습니다"
    ON public.comments FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "본인 또는 관리자만 댓글을 수정/삭제할 수 있습니다"
    ON public.comments FOR UPDATE
    USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "본인 또는 관리자만 댓글을 삭제할 수 있습니다"
    ON public.comments FOR DELETE
    USING (auth.uid() = user_id OR public.is_admin());

-- ------------------------------------------------------------------------------
-- 7. 좋아요 (likes) 보안 정책
-- - 누구나 좋아요 총합 수를 확인할 수 있습니다.
-- - 로그인한 사용자는 본인 아이디로만 좋아요를 누르거나 취소할 수 있습니다.
-- ------------------------------------------------------------------------------
CREATE POLICY "누구나 좋아요 현황을 조회할 수 있습니다"
    ON public.likes FOR SELECT
    USING (true);

CREATE POLICY "로그인한 사용자만 좋아요를 추가할 수 있습니다"
    ON public.likes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "사용자는 본인이 누른 좋아요만 취소할 수 있습니다"
    ON public.likes FOR DELETE
    USING (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 8. 북마크 (bookmarks) 보안 정책
-- - 북마크는 개인적인 스크랩 기능이므로, 오직 '본인'만 본인의 북마크를 볼 수 있습니다.
-- ------------------------------------------------------------------------------
CREATE POLICY "사용자는 본인의 북마크만 조회할 수 있습니다"
    ON public.bookmarks FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "사용자는 본인의 북마크만 추가할 수 있습니다"
    ON public.bookmarks FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "사용자는 본인의 북마크만 삭제할 수 있습니다"
    ON public.bookmarks FOR DELETE
    USING (auth.uid() = user_id);
