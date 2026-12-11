// ==============================================================================
// 파일명: vitest.config.mts
// 목적: Next.js(App Router) + React 19 프로젝트용 Vitest 테스트 설정
// 설명: 백엔드(node)와 프론트엔드(jsdom) 테스트를 'npm test' 단일 명령으로 실행합니다.
// ==============================================================================

import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Vite 8 내장 tsconfig paths 해석 기능 활성화
    tsconfigPaths: true,
  },
  test: {
    // 프론트엔드 컴포넌트 테스트를 위한 기본 가상 브라우저(DOM) 환경
    // (백엔드 테스트 파일 상단에는 '@vitest-environment node'를 지정해 Node 환경에서 실행)
    environment: 'jsdom',
    // 모든 테스트 파일 실행 전 공통 초기화 스크립트
    setupFiles: ['./tests/setup.ts'],
    // describe, it, expect 등을 별도 import 없이 사용 가능하게 설정
    globals: true,
    // 테스트 대상 파일 패턴
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
