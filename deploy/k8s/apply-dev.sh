#!/usr/bin/env bash
# Apply agent-builder to NS runtime. Usage: IMAGE_TAG=<sha> ./deploy/k8s/apply-dev.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
IMAGE_TAG="${IMAGE_TAG:-$(git -C "$ROOT" rev-parse HEAD)}"
echo "Applying agent-builder IMAGE_TAG=${IMAGE_TAG}"
kubectl kustomize "$ROOT/deploy/k8s/overlays/dev" \
  | sed "s|__IMAGE_TAG__|${IMAGE_TAG}|g" \
  | kubectl apply -f -
kubectl -n runtime rollout status deployment/agent-builder --timeout=120s
