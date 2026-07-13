# Agent Builder

일반 사용자를 위한 Agent 갤러리·설정·채팅 SPA입니다. 런타임 API는 sibling [`agents-runtime`](../agents-runtime) BFF/Envoy를 사용합니다.

## Quickstart

```bash
# 1) agents-runtime BFF + Envoy (별도 터미널)
cd ../agents-runtime
uv run uvicorn backend.app:app --reload --port 8000
# wire-dev Envoy PF → :8084 (채팅 invoke용)
# CORS_ORIGINS 에 http://localhost:5174 포함

# 2) 이 SPA
cd frontend
npm ci
npm run dev   # http://localhost:5174
```

문서:

- [ARCHITECTURE.md](ARCHITECTURE.md) — 계약(쿠키·CSRF·SSE) + Ingress 경계
- [frontend/DESIGN.md](frontend/DESIGN.md) — SPA 내부 설계·명령
- [deploy/DESIGN.md](deploy/DESIGN.md) — k8s 배포 (NS `runtime`)
- [ROADMAP.md](ROADMAP.md) — 마일스톤
- [docs/asis/](docs/asis/) — AS-IS 화면 캡처
