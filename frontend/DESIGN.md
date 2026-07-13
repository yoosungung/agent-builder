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

- AS-IS(`docs/asis/images`) 문구·레이아웃·색(`#4A6CF7`, sidebar `#2B2D35`)·Pretendard를 우선 맞춤
- 갤러리(`/agents`)와 채팅(`/chat`) 분리 + 홈에 히어로 채팅 입력 유지(AS-IS)
- 생성 모달: 이름/목표/지시사항 + `입력정보 적용 >>` / 우측 테스트 패널
- 설정은 기본 / 도구 선택 / 공유 및 권한 / 스케줄 설정 탭
- 오류는 사용자 문구 + 재시도
- UI primitives: `lucide-react` + shadcn 스타일 Button/Input/Textarea (`components/ui`)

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

# Telepresence (클러스터 Ingress → 로컬 Vite) — agents-runtime과 동일 패턴
./scripts/telepresence-spa-dev.sh intercept   # agent-builder → :5174, .env.telepresence-agent-builder
./scripts/telepresence-spa-dev.sh leave

# 컨테이너 (클러스터 amd64)
docker build --platform linux/amd64 --provenance=false -t agent-builder:local .
docker run --rm -p 8080:8080 agent-builder:local
```

VS Code / Cursor Run and Debug:

| Launch | 동작 |
|--------|------|
| **Debug: frontend** | `telepresence connect` → intercept `agent-builder` → Vite → Chrome `http://agents.k8s-test` → 종료 시 leave |
| **Frontend: Chrome (localhost)** | Vite만 + Chrome `:5174` (wire-dev / 로컬 BFF용) |
| **Frontend: Vitest current file** | 열린 테스트 파일 실행 |

전제: kubectl context가 dev 클러스터, NS `runtime`에 `agent-builder` Deployment, `/etc/hosts`에 `agents.k8s-test`.  
로컬-only 시 BFF/Envoy는 `agents-runtime` uvicorn + `wire-dev` — `CORS_ORIGINS`에 `http://localhost:5174` 포함.  
클러스터 배포는 [deploy/DESIGN.md](../deploy/DESIGN.md).
