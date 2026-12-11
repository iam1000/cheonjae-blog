-- ==============================================================================
-- 파일명: 007_cleanup_public_blog_tables.sql
-- 목적: anti_blog 스키마로 이관이 완료된 기존 public 스키마의 구 블로그 테이블 정리
-- 주의: public.profiles 및 타 프로젝트 테이블은 절대 건드리지 않습니다.
-- ==============================================================================

DROP TABLE IF EXISTS public.bookmarks CASCADE;
DROP TABLE IF EXISTS public.likes CASCADE;
DROP TABLE IF EXISTS public.comments CASCADE;
DROP TABLE IF EXISTS public.post_tags CASCADE;
DROP TABLE IF EXISTS public.tags CASCADE;
DROP TABLE IF EXISTS public.posts CASCADE;
DROP TABLE IF EXISTS public.categories CASCADE;

DROP FUNCTION IF EXISTS public.is_admin();
