-- ==============================================================================
-- 파일명: 004_select_blog_tables_overview.sql
-- 목적: 천재소년 개인 블로그에서 사용하는 테이블 목록 및 용도별 간단 조회 SQL (anti_blog 스키마)
-- ==============================================================================

SELECT * FROM auth.users;            /* Supabase 인증(Auth) 기본 회원 및 로그인 계정 테이블 */
SELECT * FROM anti_blog.profiles;    /* 사용자 프로필 및 관리자(is_admin) 권한 정보 */
SELECT * FROM anti_blog.categories;  /* 블로그 게시글 카테고리 분류 목록 */
SELECT * FROM anti_blog.posts;       /* 블로그 게시글 제목, 마크다운 본문, 썸네일, 발행여부, 조회수 */
SELECT * FROM anti_blog.tags;        /* 게시글에 연결되는 태그(키워드) 목록 */
SELECT * FROM anti_blog.post_tags;   /* 게시글(posts)과 태그(tags)의 다대다(N:M) 연결 매핑 테이블 */
SELECT * FROM anti_blog.comments;    /* 게시글에 작성된 방문자 및 관리자 댓글 목록 */
SELECT * FROM anti_blog.likes;       /* 사용자별 게시글 좋아요 기록 (1인 1글 1좋아요) */
SELECT * FROM anti_blog.bookmarks;   /* 로그인 사용자의 게시글 북마크(스크랩) 목록 */
