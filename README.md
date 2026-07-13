# Agent Builder

일반 사용자를 위한 Agent 갤러리·설정·채팅 SPA입니다. 런타임 API는 sibling [`agents-runtime`](../agents-runtime) BFF/Envoy를 사용합니다.

## Quickstart

```bash
# 로컬-only
cd frontend && npm ci && npm run dev   # http://localhost:5174
# BFF/Envoy: sibling agents-runtime (uvicorn :8000, wire-dev Envoy :8084)

# 클러스터 연동 디버그 (Telepresence) — VS Code: Debug: frontend
./scripts/telepresence-spa-dev.sh intercept   # Ingress / → 로컬 Vite :5174
# 브라우저: http://agents.k8s-test
```

문서:

- [ARCHITECTURE.md](ARCHITECTURE.md) — 계약(쿠키·CSRF·SSE) + Ingress 경계
- [frontend/DESIGN.md](frontend/DESIGN.md) — SPA 내부 설계·명령·디버그
- [deploy/DESIGN.md](deploy/DESIGN.md) — k8s 배포 (NS `runtime`)
- [ROADMAP.md](ROADMAP.md) — 마일스톤
- [docs/asis/](docs/asis/) — AS-IS 화면 캡처
