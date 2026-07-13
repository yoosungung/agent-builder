# deploy

사용자 SPA(`frontend/`)의 Kubernetes 배포. 네임스페이스 **`runtime`** (agents-runtime과 동일).  
공개 Ingress 경로는 sibling [`agents-runtime/deploy`](../../agents-runtime/deploy/DESIGN.md)가 소유한다.

## 레이아웃

```
deploy/k8s/
  base/                 # ServiceAccount, Deployment, Service, PDB
  overlays/dev/         # replicas=1
```

## 이미지

| 항목 | 값 |
|------|-----|
| 레지스트리 | `ghcr.io/<owner>/agent-builder:<git-sha>` |
| 빌드 | `.github/workflows/build-image.yml` (`workflow_dispatch` / `main` push) |
| base placeholder | `agent-builder:latest` → kustomize `images` + apply 시 tag 치환 |

`:latest`는 매니페스트 placeholder일 뿐 — 배포 시 **git SHA**로 바꾼다.

## 클러스터 토폴로지 (통합 후)

| 경로 | Service | 소유 저장소 |
|------|---------|-------------|
| `/` | `agent-builder:8080` | 이 저장소 |
| `/api` | `backend:8000` | agents-runtime |
| `/admin` | `backend:8000` (admin SPA) | agents-runtime |
| `/v1/agents/` | `envoy:8080` | agents-runtime |

## Commands

```bash
# 로컬 이미지 검증 (클러스터가 amd64면 --platform 필수)
docker build --platform linux/amd64 -t agent-builder:local frontend
docker run --rm -p 8080:8080 agent-builder:local
curl -sf http://127.0.0.1:8080/healthz

# GHCR push 후 dev 적용
SHA=$(git rev-parse HEAD)
docker build --platform linux/amd64 -t "ghcr.io/yoosungung/agent-builder:${SHA}" frontend
docker push "ghcr.io/yoosungung/agent-builder:${SHA}"
IMAGE_TAG=$SHA ./deploy/k8s/apply-dev.sh

# 클러스터 SPA를 로컬 Vite로 치환 (Telepresence)
./scripts/telepresence-spa-dev.sh intercept   # 5174:8080
# VS Code: Debug: frontend  (또는 수동으로 npm run dev + http://agents.k8s-test)
./scripts/telepresence-spa-dev.sh leave
```

Ingress `/` → `agent-builder` 패치는 **agents-runtime** `deploy/k8s/base/ingress.yaml`에서 적용한다.  
디버그 상세는 [frontend/DESIGN.md](../frontend/DESIGN.md) Commands.
