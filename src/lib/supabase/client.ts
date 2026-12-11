// ==============================================================================
// 파일명: src/lib/supabase/client.ts
// 목적: 브라우저(클라이언트 컴포넌트) 환경에서 동작하는 Supabase 클라이언트 생성 함수
// 설명: 'use client'가 선언된 리액트 컴포넌트에서 로그인, 댓글 작성, 좋아요 클릭 등의 실시간 상호작용 시 사용합니다.
// ==============================================================================

import { createBrowserClient } from '@supabase/ssr';

/**
 * 브라우저 환경 전용 Supabase 클라이언트 인스턴스를 반환합니다.
 * 환경 변수(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)를 읽어와 초기화합니다.
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn(
      '⚠️ Supabase 환경 변수가 설정되지 않았습니다. .env.local 파일을 확인해 주세요.'
    );
  }

  return createBrowserClient(
    supabaseUrl || '',
    supabaseAnonKey || '',
    {
      db: {
        schema: 'anti_blog',
      },
    }
  );
}
