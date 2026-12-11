-- ==============================================================================
-- 파일명: 003_create_storage_setup.sql
-- 목적: 블로그 이미지 업로드를 위한 Supabase Storage 버킷 및 권한 설정
-- 설명: 'blog-images' 버킷을 생성하고, 관리자만 업로드/삭제, 방문자는 열람 가능하도록 설정합니다.
-- ==============================================================================

-- 1. blog-images 버킷 생성 (이미 존재하는 경우 무시)
INSERT INTO storage.buckets (id, name, public)
VALUES ('blog-images', 'blog-images', true)
ON CONFLICT (id) DO NOTHING;

-- 2. 스토리지 객체에 대한 RLS 정책 설정
-- 누구나 블로그 이미지를 조회(다운로드)할 수 있습니다.
CREATE POLICY "누구나 블로그 이미지를 볼 수 있습니다"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'blog-images');

-- 관리자(is_admin = true)만 이미지를 업로드할 수 있습니다.
CREATE POLICY "관리자만 블로그 이미지를 업로드할 수 있습니다"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'blog-images' 
        AND (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true))
    );

-- 관리자만 블로그 이미지를 수정할 수 있습니다.
CREATE POLICY "관리자만 블로그 이미지를 수정할 수 있습니다"
    ON storage.objects FOR UPDATE
    USING (
        bucket_id = 'blog-images' 
        AND (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true))
    );

-- 관리자만 블로그 이미지를 삭제할 수 있습니다.
CREATE POLICY "관리자만 블로그 이미지를 삭제할 수 있습니다"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'blog-images' 
        AND (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true))
    );
