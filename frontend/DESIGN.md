# frontend (user Chat/Agent SPA)

일반 사용자를 위한 Agent 갤러리·설정·채팅 UI. AS-IS DidimAgentBuilder 사용자 영역을 친화적으로 재구성한다. 관리자 콘솔은 범위 밖.

계약(쿠키·CSRF·SSE·라우트)은 [ARCHITECTURE.md](../ARCHITECTURE.md). AS-IS 캡처는 [docs/asis/](../docs/asis/).

## 책임 범위

| 포함 | 제외 |
|------|------|
| 로그인·로그아웃·필수 비밀번호 변경 | JWT localStorage 보관 |
| 에이전트 갤러리 (`access-resources`) | 관리자 대시보드·멤버 CRUD |
| general agent 생성/수정 | bundle zip 업로드 IDE |
| 채팅 스레드 + Envoy SSE invoke | BFF `/api/chat/invoke` |
| 설정: 프롬프트·visibility·MCP·RAG·스케줄(config 저장) | 스케줄 cron 실제 실행 |
| 알림 empty 셸 | 알림 API |

## 스택

- Vite 8 + React 18 + TypeScript (strict)
- Tailwind CSS v4 (`@tailwindcss/vite`)
- TanStack Query, react-router-dom, react-hook-form + zod
- Vitest + Testing Library

## 내부 구조

```
src/
  lib/api.ts, agentsInvoke.ts, chatStream.ts, chatThreads.ts, env.ts
  features/auth|agents|chat|notifications
  components/   # AppShell, RequireAuth
  pages/
  App.tsx
```

## UX 원칙

- 갤러리(`/agents`)와 채팅(`/chat`) 분리
- 생성 시 “입력정보 적용” 수동 단계 없음 — 저장 시 반영
- 설정은 기본/고급 탭으로 progressive disclosure
- 오류는 사용자 문구 + 재시도

## 스케줄

UI에서 요일·시간·프롬프트를 편집하고 `config.schedule`에 저장한다. 런타임 자동 실행은 후속.

## Commands

```bash
cd frontend
npm ci
npm run dev          # http://localhost:5174  (proxies /api→:8000, /v1/agents→:8084)
npm test
npm run typecheck
npm run build
```

로컬 BFF/Envoy는 `agents-runtime`의 uvicorn + `wire-dev`를 사용한다. `CORS_ORIGINS`에 `http://localhost:5174`를 포함한다.
