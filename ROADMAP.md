# ROADMAP

## 현황

일반 사용자 Frontend (AS-IS C 범위) **완료** — `frontend/` SPA.  
k8s: **agent-builder Deployment 적용됨** (`runtime`), Ingress `/`→SPA·`/api`→backend.  
admin `/admin` SPA 이전은 **agents-runtime backend 이미지 재배포** 필요 (코드 반영됨, 이미지 미반영).

## 마일스톤 (SPA 기능)

| ID | 내용 | 상태 |
|----|------|------|
| M1 | 문서 + Vite/Tailwind 스캐폴드 + api CSRF | done |
| M2 | 로그인·레이아웃 셸 | done |
| M3 | 에이전트 갤러리 + 채팅(스레드/SSE) | done |
| M4 | 에이전트 생성/설정(도구·공개·MCP·스케줄 config) | done |
| M5 | 알림 empty + README/AGENTS 갱신 + 테스트 통과 | done |

## k8s 배포 계획 (agents-runtime 통합)

### 목표 토폴로지

동일 공개 호스트(dev: `agents.k8s-test`, prod: `agents.didim365.app`)에서 same-origin:

| 경로 | 대상 | 비고 |
|------|------|------|
| `/v1/agents/` | Envoy | 기존 유지 (SSE) |
| `/api` | `backend` Service | catch-all에서 **명시 분리** |
| `/admin` | `backend` (admin SPA) | `SPA_BASE_PATH=/admin` |
| `/` | `agent-builder` nginx SPA | 정적 + `try_files` → `index.html` |

- SPA는 **별도 Deployment** (backend 이미지에 `dist/` 구워 넣지 않음).
- 정적 서버는 **nginx:alpine** (Ingress가 이미 nginx — TLS/라우팅은 Ingress 담당).
- 빌드 env: `VITE_AGENTS_INVOKE_URL=/v1/agents/invoke` (기본값과 동일, 상대경로 유지).
- 네임스페이스: `runtime` (agents-runtime과 동일).

### 결정된 사항

| 항목 | 선택 | 이유 |
|------|------|------|
| 정적 서버 | nginx | Ingress와 스택 일치, SPA 관행 |
| 배포 단위 | SPA 전용 Deployment+Service | BFF와 릴리스 주기 분리 |
| 매니페스트 위치 | 이 저장소 `deploy/k8s/` | 이미지·배포의 소유권 여기 |
| Ingress 패치 | **agents-runtime** `ingress.yaml` / overlay | 경로 소유는 runtime 스택 |
| 이미지 태그 | `ghcr.io/yoosungung/agent-builder:<git-sha>` (`:latest` 없음) | runtime과 동일 관행 |
| NS | `runtime` | 확정 |
| admin SPA | `/admin` + Vite `VITE_BASE_PATH=/admin/` | same-origin·쿠키 유지 |
| 이미지 플랫폼 | `linux/amd64` (+ provenance off) | 클러스터 노드 amd64 |

### 마일스톤

| ID | 내용 | Verify | 상태 |
|----|------|--------|------|
| D1 | `frontend/Dockerfile` + `nginx.conf` + `.dockerignore` | `curl /healthz`·`/chat`→200 | **done** |
| D2 | GHA: 이미지 빌드·GHCR push (`linux/amd64`) | GHCR `<sha>` pull | **done** |
| D3 | `deploy/k8s/` + `deploy/DESIGN.md` + `apply-dev.sh` | Deployment Ready | **done** |
| D4 | Ingress `/api`·`/admin`·`/` 분리 + admin SPA `/admin` 코드 | `/` SPA, `/api/me` 401 | **partial** — Ingress·agent-builder OK; backend 이미지 재배포 남음 |
| D5 | E2E 스모크: login → gallery → thread → Envoy SSE | 한 턴 채팅 | pending |

### agents-runtime 잔여 (D4 완료 조건)

```bash
# agents-runtime에서 backend 이미지 빌드·적용 후 admin /admin 정상화
make build-images   # 또는 backend만
make k8s-apply-dev
```

Ingress를 **base yaml만** 직접 apply 하지 말 것 — host가 prod로 덮임. `make k8s-apply-dev` 또는 host=`agents.k8s-test` 패치 유지.

## 후속 (배포 계획 밖)

- 알림 백엔드·실시간 push
- general-agent 스케줄 cron 실행
- 관리자 콘솔 SPA (경로 `/admin` — backend 재배포로 활성화)
- OpenAPI → TS 타입 생성
