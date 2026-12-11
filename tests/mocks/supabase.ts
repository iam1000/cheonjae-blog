// ==============================================================================
// 파일명: tests/mocks/supabase.ts
// 목적: 오프라인 테스트를 위한 가짜(Mock) Supabase 클라이언트 생성기
// 설명: 실제 네트워크/DB에 접속하지 않고도 체이닝 쿼리(select, eq, order, insert 등)와 Auth 응답을 흉내냅니다.
// ==============================================================================

import { vi } from 'vitest';

export interface MockTableResult {
  data?: unknown;
  count?: number | null;
  error?: { message: string } | null;
}

export interface MockSupabaseOptions {
  user?: { id: string; email?: string } | null;
  // 테이블별 조회/조작 시 반환할 기본 결과 맵
  tables?: Record<string, MockTableResult>;
  // 스토리지 공개 URL 반환값
  publicUrl?: string;
}

/**
 * 체이닝 가능한 가짜 Supabase 쿼리 빌더를 생성합니다.
 * 예: supabase.from('posts').select('*').eq('is_published', true).order(...)
 */
export function createMockQueryBuilder(result: MockTableResult = { data: [], count: 0, error: null }) {
  const resolved = {
    data: result.data ?? null,
    count: result.count ?? (Array.isArray(result.data) ? result.data.length : 0),
    error: result.error ?? null,
  };

  const builder: Record<string, unknown> = {};
  const chainMethods = [
    'select',
    'insert',
    'update',
    'delete',
    'eq',
    'neq',
    'order',
    'limit',
  ];

  for (const method of chainMethods) {
    builder[method] = vi.fn(() => builder);
  }

  builder.single = vi.fn().mockResolvedValue(resolved);
  builder.maybeSingle = vi.fn().mockResolvedValue(resolved);
  // await supabase.from(...) 형태로 직접 await 될 때 동작하도록 Promise.then 구현
  builder.then = (onFulfilled: (val: typeof resolved) => unknown) =>
    Promise.resolve(resolved).then(onFulfilled);

  return builder;
}

/**
 * 테스트마다 원하는 사용자 상태(비로그인/일반유저/관리자)와 DB 응답을 주입할 수 있는 가짜 Supabase 클라이언트입니다.
 */
export function createMockSupabaseClient(options: MockSupabaseOptions = {}) {
  const {
    user = null,
    tables = {},
    publicUrl = 'https://mock.supabase.co/storage/v1/object/public/blog-images/test.png',
  } = options;

  const fromMock = vi.fn((tableName: string) => {
    const tableResult = tables[tableName] ?? { data: [], count: 0, error: null };
    return createMockQueryBuilder(tableResult);
  });

  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }),
      signInWithPassword: vi.fn().mockResolvedValue({ data: { user }, error: null }),
      signUp: vi.fn().mockResolvedValue({ data: { user }, error: null }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      onAuthStateChange: vi.fn(() => ({
        data: {
          subscription: {
            unsubscribe: vi.fn(),
          },
        },
      })),
    },
    from: fromMock,
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn().mockResolvedValue({ data: { path: 'posts/test.png' }, error: null }),
        getPublicUrl: vi.fn(() => ({ data: { publicUrl } })),
      })),
    },
  };
}
