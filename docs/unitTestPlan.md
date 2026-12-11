# 🧪 천재소년 개인 블로그 오프라인 자동 테스트 가이드 (`unitTestPlan`)

> **작성일자:** 2026년 12월 11일 (KST)  
> **프로젝트:** `cheonjae-blog` (Next.js 16 + React 19 + TypeScript + Supabase)  
> **목표:** 코드 수정 또는 기능 추가 시 기존 기능이 망가지지 않았는지, 외부 네트워크나 실제 DB 연결 없이 **100% 오프라인**에서 명령 하나로 검증할 수 있는 자동 테스트 체계 정리

---

## 1. 테스트 기술 스택 및 실행 방법

| 구분 | 사용 도구 | 설명 |
| :--- | :--- | :--- |
| **테스트 러너** | **Vitest** (`v5.1.2`) | Next.js 16 / TypeScript / ESM 환경에 최적화된 고속 테스트 실행기 |
| **프론트엔드 UI 테스트** | **React Testing Library** + `jsdom` | 가상 브라우저 DOM에서 실제 사용자처럼 클릭·입력하며 UI 동작 검증 |
| **백엔드(서버) 테스트** | **Vitest (Node 환경)** | `@vitest-environment node` 지시자를 사용해 Next.js 서버 컴포넌트와 미들웨어 검증 |
| **설정 파일** | [vitest.config.mts](../vitest.config.mts) | React 플러그인, `tsconfigPaths` 해석, `tests/setup.ts` 전역 초기화 연결 |

### 🚀 전체 테스트 실행 명령어 (단일 명령)
프로젝트 루트에서 아래 명령어 하나만 실행하면 **백엔드 + 프론트엔드 전체 테스트(8개 파일, 22개 케이스)**가 한 번에 실행됩니다.

```bash
npm test
```
*(내부적으로 `package.json`의 `"test": "vitest run"` 스크립트를 실행합니다.)*

---

## 2. 오프라인 모킹(Mock) 구조

실제 Supabase 서버나 인터넷 연결에 의존하지 않고 항상 동일한 테스트 결과를 보장하기 위해 아래 가짜(Mock) 환경을 구축했습니다.

- **[tests/setup.ts](../tests/setup.ts)**
  - 각 테스트 종료 시 가상 DOM(`cleanup()`)과 Mock 호출 기록(`vi.clearAllMocks()`) 자동 초기화
  - 브라우저 전용 API 모킹: `window.matchMedia` (다크 모드 감지용), `navigator.clipboard.writeText` (공유 링크 복사용)
- **[tests/mocks/supabase.ts](../tests/mocks/supabase.ts)**
  - `createMockSupabaseClient(options)`: 테스트 시나리오에 따라 `user`(비로그인 / 일반 사용자 / 관리자)와 테이블별 반환 데이터를 마음대로 주입 가능
  - `createMockQueryBuilder(result)`: `.from().select().eq().order().single()` 등의 체이닝 쿼리를 오프라인 메모리에서 동일하게 흉내 냄
  - `auth` (`getUser`, `signInWithPassword`, `signUp`, `signOut`, `onAuthStateChange`) 및 `storage` (`upload`, `getPublicUrl`) 모킹 포함

---

## 3. 테스트 파일 및 검증 항목 목록 (총 8개 파일 · 22개 테스트)

### 3.1 백엔드(서버 로직) 테스트 — `tests/backend/` (6개)

| 파일명 | 테스트 대상 | 검증하는 동작 | 케이스 수 |
| :--- | :--- | :--- | :---: |
| [middleware.test.ts](../tests/backend/middleware.test.ts) | `src/lib/supabase/middleware.ts` | - 환경 변수 존재 시 `auth.getUser()` 세션 갱신 확인<br>- 환경 변수 누락 시에도 오류 없이 `200` 응답 반환 확인 | 2 |
| [home-page.test.tsx](../tests/backend/home-page.test.tsx) | `src/app/page.tsx` | - DB의 발행 글/카테고리 조회 및 좋아요·댓글 수 합산 전달<br>- DB가 비어 있을 때 안내용 샘플 글(`welcome-to-my-blog`) 폴백 확인 | 2 |
| [post-detail.test.tsx](../tests/backend/post-detail.test.tsx) | `src/app/posts/[slug]/page.tsx` | - 존재하는 `slug` 조회 시 조회수(`views`) +1 업데이트 호출 확인<br>- 존재하지 않는 `slug` 요청 시 `notFound()` 호출 확인 | 2 |

### 3.2 프론트엔드(UI 컴포넌트) 테스트 — `tests/frontend/` (16개)

| 파일명 | 테스트 대상 | 검증하는 동작 | 케이스 수 |
| :--- | :--- | :--- | :---: |
| [navbar-theme.test.tsx](../tests/frontend/navbar-theme.test.tsx) | `Navbar`, `ThemeProvider`, `ThemeToggle` | - 비로그인: `[로그인]` 버튼만 표시<br>- 일반 로그인: 북마크/로그아웃만 표시 (`새 글 쓰기`/`관리` 숨김)<br>- 관리자 로그인: `[새 글 쓰기]` 및 `[관리]` 버튼 표시<br>- 테마 토글 클릭 시 `dark` 클래스 및 `localStorage` 전환 | 4 |
| [blog-feed.test.tsx](../tests/frontend/blog-feed.test.tsx) | `BlogFeed` | - 초기 전체 게시글 및 카테고리 칩 렌더링<br>- 카테고리 칩 클릭 시 해당 카테고리 글만 필터링<br>- 검색어 입력 시 실시간 필터링 및 결과 없음 안내 문구 표시 | 3 |
| [post-interactions.test.tsx](../tests/frontend/post-interactions.test.tsx) | `PostInteractions` | - 로그인 시 좋아요 수(+1) 및 북마크(`저장됨`) 즉시 토글<br>- 비로그인 시 좋아요 클릭하면 로그인 확인창 및 `/auth/login` 이동<br>- 공유 버튼 클릭 시 클립보드 복사 및 `복사 완료!` 표시 | 3 |
| [post-comments.test.tsx](../tests/frontend/post-comments.test.tsx) | `PostComments` | - 비로그인 시 댓글 입력창 숨김 및 로그인 유도 안내<br>- 일반 로그인 시 본인 댓글(1개)에만 삭제 버튼 표시 및 작성 가능<br>- 관리자 로그인 시 타인 댓글 포함 전체 댓글(2개) 삭제 버튼 표시 | 3 |
| [admin-pages.test.tsx](../tests/frontend/admin-pages.test.tsx) | `AdminDashboardPage`, `AdminPostActions` | - 비관리자 `/admin` 접근 시 `접근 권한이 없습니다` 차단 화면<br>- 관리자 `/admin` 접속 시 통계(`42회`, `9개`) 및 3개 탭 전환 동작<br>- `AdminPostActions` 관리자 전용 `[수정하기]`/`[삭제하기]` 버튼 노출 | 3 |

---

## 4. 개발 및 배포 워크플로우 연동 (`AGENTS.md`)

[AGENTS.md](../AGENTS.md)에 정의된 프로젝트 규칙에 따라, 모든 소스 변경 시 아래 순서를 준수합니다:

```text
1. 소스 코드 개발 / 수정 (src/)
   ▼
2. 자체 테스트 실행 (npm test) ──▶ 22개 테스트 100% 통과 확인
   ▼
3. GitHub 반영 (git push origin main) ──▶ Vercel 자동 배포
```
