// ==============================================================================
// 파일명: src/lib/supabase/server.ts
// 목적: 서버 환경(서버 컴포넌트, 서버 액션, Route Handler)에서 동작하는 Supabase 클라이언트
// 설명: 사용자의 인증 쿠키를 안전하게 읽고 쓸 수 있도록 쿠키 핸들러를 바인딩합니다.
// ==============================================================================

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * 서버 환경 전용 Supabase 클라이언트를 비동기적으로 생성합니다.
 * Next.js 최신 버전의 비동기 cookies() API를 완벽하게 지원합니다.
 */
export async function createClient() {
  const cookieStore = await cookies();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn(
      '⚠️ Supabase 환경 변수가 설정되지 않았습니다. .env.local 파일을 확인해 주세요.'
    );
  }

  return createServerClient(
    supabaseUrl || '',
    supabaseAnonKey || '',
    {
      db: {
        schema: 'anti_blog',
      },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // 서버 컴포넌트(Server Component) 내부에서는 쿠키 수정 시도가 무시될 수 있습니다.
            // 미들웨어(Middleware)에서 세션 갱신이 안전하게 처리됩니다.
          }
        },
      },
    }
  );
}
