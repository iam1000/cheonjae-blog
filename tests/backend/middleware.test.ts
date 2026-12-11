// @vitest-environment node
// ==============================================================================
// 파일명: tests/backend/middleware.test.ts
// 목적: Next.js 세션 갱신 미들웨어(src/lib/supabase/middleware.ts) 백엔드 테스트
// 설명: 실제 Supabase 서버 없이도 쿠키/세션 갱신 로직이 안전하게 동작하는지 검증합니다.
// ==============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetUser = vi.fn().mockResolvedValue({ data: { user: null }, error: null });
const mockCreateServerClient = vi.fn(() => ({
  auth: {
    getUser: mockGetUser,
  },
}));

vi.mock('@supabase/ssr', () => ({
  createServerClient: mockCreateServerClient,
}));

describe('백엔드 미들웨어 (updateSession)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('환경 변수가 설정되어 있으면 Supabase 클라이언트를 생성하고 auth.getUser()로 세션을 갱신한다', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://mock.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'mock-anon-key';

    const { updateSession } = await import('@/lib/supabase/middleware');
    const request = new NextRequest('http://localhost:3000/');

    const response = await updateSession(request);

    expect(mockCreateServerClient).toHaveBeenCalledWith(
      'https://mock.supabase.co',
      'mock-anon-key',
      expect.any(Object)
    );
    expect(mockGetUser).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(200);
  });

  it('환경 변수가 비어 있어도 에러 없이 정상 응답(200)을 반환한다', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const { updateSession } = await import('@/lib/supabase/middleware');
    const request = new NextRequest('http://localhost:3000/about');

    const response = await updateSession(request);

    expect(mockCreateServerClient).not.toHaveBeenCalled();
    expect(response.status).toBe(200);
  });
});
