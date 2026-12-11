// ==============================================================================
// 파일명: tests/setup.ts
// 목적: 모든 테스트 실행 전 공통 환경 초기화 및 브라우저 API Mock 설정
// 설명: 오프라인 환경에서 안정적으로 테스트가 동작하도록 DOM 정리 및 브라우저 전역 객체를 모킹합니다.
// ==============================================================================

import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// 각 테스트가 끝날 때마다 가상 DOM을 깨끗이 비워 테스트 간 간섭을 방지합니다.
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// jsdom 환경(프론트엔드 테스트)에서만 브라우저 전용 API를 가짜로 등록합니다.
if (typeof window !== 'undefined') {
  // 다크 모드 감지(window.matchMedia) 가짜 구현
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  // 클립보드 복사(navigator.clipboard) 가짜 구현
  Object.defineProperty(navigator, 'clipboard', {
    writable: true,
    value: {
      writeText: vi.fn().mockResolvedValue(undefined),
    },
  });
}
