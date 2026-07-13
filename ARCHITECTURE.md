# ARCHITECTURE

agent-builder는 **일반 사용자용 Chat/Agent SPA**이며, 런타임 API는 sibling 저장소 `agents-runtime`의 BFF·Envoy를 소비한다.

## 1. 계약 (불변 규칙)

1. **인증은 BFF cookie 세션**이다. access/refresh는 httpOnly, CSRF는 non-httpOnly double-submit (`csrf_token` cookie + `X-CSRF-Token` header).
2. **관리 API는 `/api/*`만** 사용한다. SPA는 JWT를 localStorage에 두지 않는다.
3. **채팅 invoke는 Envoy 직접**이다: `GET /api/auth/access-token` → `POST /v1/agents/invoke` (SSE). BFF `/api/chat/invoke`는 쓰지 않는다.
4. **에이전트 피커 목록은** `GET /api/me/access-resources?kind=agent&surface=chat`이다. admin `source-meta` 전체 목록을 피커에 쓰지 않는다.
5. **일반 에이전트 생성/수정은** `POST|PATCH /api/source-meta/general`이다. `name`은 `^[a-z0-9][a-z0-9-]{0,127}$`.
6. **스케줄 UI 값은 `config.schedule`에 저장**할 수 있으나, general-agent 경로의 cron 실행은 보장하지 않는다(후속).
7. **알림 API는 없다.** `/notifications`는 empty UI만 제공한다.
8. **관리자 콘솔은 이 SPA 범위 밖**이다.

## 2. 컴포넌트 간 형태

### 2.1 런타임 경계

| 컴포넌트 | 위치 | 역할 |
|----------|------|------|
| `frontend/` | 이 저장소 | 사용자 SPA (dev `:5174`, prod nginx `:8080`) |
| `deploy/k8s/` | 이 저장소 | Deployment `agent-builder` (NS `runtime`) |
| `agents-runtime/backend` | sibling | Admin BFF (`:8000`) + admin SPA (`/admin`) |
| Envoy | wire-dev / cluster | `/v1/agents/invoke` SSE (`:8084` local) |

**프로덕션 Ingress (동일 호스트):** `/` → agent-builder, `/api` → backend, `/admin` → backend, `/v1/agents/` → Envoy.

### 2.2 SPA 라우트

| Path | 설명 |
|------|------|
| `/login` | 로그인 |
| `/agents` | 에이전트 갤러리 |
| `/agents/:id` | 에이전트 설정 |
| `/chat` | 새 채팅 / 에이전트 선택 |
| `/chat/:threadId` | 스레드 대화 |
| `/notifications` | 알림 empty |
| `/me` | 프로필·비밀번호 변경 |

### 2.3 Auth / CSRF

- Login: `POST /api/auth/login` `{username,password}` → Set-Cookie + `{username,role,must_change_password,user_id,tenant}`
- Mutating fetch: `credentials:"include"`, `X-CSRF-Token` = `csrf_token` cookie
- 401 → `/login`

### 2.4 Chat SSE

요청 헤더: `Authorization: Bearer <jwt>`, `x-runtime-name`, optional `x-runtime-version`, `x-runtime-session-id`.

이벤트: `data: {"text":"..."}` / `data: {"error":"..."}` / `data: [DONE]`.

### 2.5 Thread vs session

- Platform thread `id` ≠ invoke `session_id` (`provider_session_id`).
- Thread create pins `agent_version`.
