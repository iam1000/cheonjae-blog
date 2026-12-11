<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## 개발 및 배포 워크플로우 규칙

- 코드를 수정하거나 새 기능을 개발한 뒤에는 반드시 `npm test`를 실행하여 백엔드 및 프론트엔드 자동 테스트(오프라인 Mock 환경)가 100% 통과하는지 확인합니다.
- 모든 테스트 통과 확인 후에만 `git push`를 통해 GitHub(`main`)에 반영합니다.
- `src/` 소스 코드 변경 시 기존 기능이 깨지지 않도록 필요하면 `tests/` 테스트 코드도 함께 보완합니다.
