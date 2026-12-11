-- ==============================================================================
-- 파일명: 004_select_blog_tables_overview.sql
-- 목적: 천재소년 개인 블로그에서 사용하는 전체 테이블 내역, 용도 및 데이터 조회용 SELECT SQL
-- 설명: Supabase SQL Editor에서 실행하여 테이블별 용도와 실시간 데이터 현황을 확인할 수 있습니다.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- [1] 블로그 전체 테이블 내역, 용도 및 현재 데이터 건수 한눈에 조회하기
-- ------------------------------------------------------------------------------
SELECT
    t.sort_order AS "순번",
    t.table_name AS "테이블명",
    t.purpose    AS "테이블_용도",
    COALESCE(s.n_live_tup, 0) AS "현재_행_수"
FROM (
    VALUES
        (1, 'profiles',   '사용자 프로필 및 관리자(is_admin) 권한 관리 테이블'),
        (2, 'categories', '블로그 게시글의 주제별 카테고리 목록 (예: 기술 & 개발, 배움 & 교육)'),
        (3, 'posts',      '블로그 게시글 제목, 슬러그, 마크다운 본문, 썸네일, 발행여부, 조회수 저장'),
        (4, 'tags',       '게시글에 부여할 수 있는 태그(키워드) 목록'),
        (5, 'post_tags',  '게시글(posts)과 태그(tags)를 연결하는 다대다(N:M) 매핑 테이블'),
        (6, 'comments',   '게시글에 달린 로그인 사용자 및 관리자의 댓글 목록'),
        (7, 'likes',      '사용자가 게시글에 누른 좋아요 기록 (중복 방지를 위해 post_id + user_id 복합키)'),
        (8, 'bookmarks',  '로그인 사용자가 나중에 다시 보기 위해 스크랩한 게시글 북마크 목록')
) AS t(sort_order, table_name, purpose)
LEFT JOIN pg_stat_user_tables AS s
    ON s.schemaname = 'public'
   AND s.relname = t.table_name
ORDER BY t.sort_order;

-- ------------------------------------------------------------------------------
-- [2] 테이블별 상세 데이터 조회 SELECT 예시 (필요한 블록만 선택해 실행하세요)
-- ------------------------------------------------------------------------------

-- 1) profiles: 가입된 사용자 및 관리자(is_admin) 여부 확인
SELECT id, email, full_name, is_admin, created_at
FROM public.profiles
ORDER BY created_at DESC;

-- 2) categories: 등록된 블로그 카테고리 목록 확인
SELECT id, name, slug, description, created_at
FROM public.categories
ORDER BY name ASC;

-- 3) posts: 작성된 게시글 목록 (카테고리명 조인 포함)
SELECT
    p.id,
    p.title,
    p.slug,
    c.name AS category_name,
    p.is_published,
    p.views,
    p.created_at
FROM public.posts AS p
LEFT JOIN public.categories AS c ON p.category_id = c.id
ORDER BY p.created_at DESC;

-- 4) tags: 등록된 전체 태그 목록 확인
SELECT id, name, slug, created_at
FROM public.tags
ORDER BY name ASC;

-- 5) post_tags: 어떤 게시글에 어떤 태그가 연결되어 있는지 확인
SELECT
    p.title AS post_title,
    t.name  AS tag_name
FROM public.post_tags AS pt
JOIN public.posts AS p ON pt.post_id = p.id
JOIN public.tags  AS t ON pt.tag_id = t.id
ORDER BY p.created_at DESC;

-- 6) comments: 게시글별 댓글 및 작성자 확인
SELECT
    cm.id,
    p.title     AS post_title,
    pr.full_name AS author_name,
    cm.content,
    cm.created_at
FROM public.comments AS cm
JOIN public.posts    AS p  ON cm.post_id = p.id
JOIN public.profiles AS pr ON cm.user_id = pr.id
ORDER BY cm.created_at DESC;

-- 7) likes: 게시글별 좋아요 누른 수 집계
SELECT
    p.title AS post_title,
    COUNT(l.user_id) AS likes_count
FROM public.posts AS p
LEFT JOIN public.likes AS l ON p.id = l.post_id
GROUP BY p.id, p.title
ORDER BY likes_count DESC;

-- 8) bookmarks: 사용자별 북마크한 게시글 목록 확인
SELECT
    pr.full_name AS user_name,
    p.title      AS bookmarked_post,
    b.created_at
FROM public.bookmarks AS b
JOIN public.profiles AS pr ON b.user_id = pr.id
JOIN public.posts    AS p  ON b.post_id = p.id
ORDER BY b.created_at DESC;
