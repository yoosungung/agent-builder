#!/usr/bin/env bash
# Telepresence-based agent-builder SPA debug (cluster Ingress → local Vite).
#
# Usage:
#   ./scripts/telepresence-spa-dev.sh intercept
#   ./scripts/telepresence-spa-dev.sh leave
#
# Writes ${REPO}/.env.telepresence-agent-builder for VS Code envFile (optional).

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NAMESPACE="${NAMESPACE:-runtime}"
SERVICE="agent-builder"
LOCAL_PORT="${LOCAL_PORT:-5174}"
POD_PORT="${POD_PORT:-8080}"
ENV_FILE="$ROOT/.env.telepresence-agent-builder"

usage() {
  sed -n '2,9p' "$0" | sed 's/^# \?//'
}

require_telepresence() {
  if ! command -v telepresence >/dev/null 2>&1; then
    echo "error: telepresence not found (https://telepresence.io/docs/install/)" >&2
    exit 1
  fi
}

cmd_connect() {
  if telepresence status 2>/dev/null | grep -q "Connected"; then
    echo "telepresence-spa-dev: already connected"
    return 0
  fi
  echo "telepresence-spa-dev: connecting to namespace $NAMESPACE"
  telepresence connect -n "$NAMESPACE"
}

cmd_intercept() {
  require_telepresence
  cmd_connect

  telepresence leave "$SERVICE" -n "$NAMESPACE" 2>/dev/null || true

  echo "telepresence-spa-dev: intercept $SERVICE → localhost:$LOCAL_PORT"
  telepresence intercept "$SERVICE" \
    -n "$NAMESPACE" \
    -p "${LOCAL_PORT}:${POD_PORT}" \
    --mount false \
    --env-file "$ENV_FILE"

  chmod 600 "$ENV_FILE"
  cat <<EOF
telepresence-spa-dev: ready
  • Cluster Ingress (/) → http://127.0.0.1:${LOCAL_PORT} (Vite)
  • Browser URL        → http://agents.k8s-test
  • Remote env         → ${ENV_FILE}
  • Stop debugger      → telepresence leave runs automatically
EOF
}

cmd_leave() {
  require_telepresence
  if telepresence leave "$SERVICE" -n "$NAMESPACE"; then
    echo "telepresence-spa-dev: left $SERVICE"
  else
    echo "telepresence-spa-dev: no active intercept for $SERVICE"
  fi
}

main() {
  local cmd="${1:-}"
  case "$cmd" in
    intercept) cmd_intercept ;;
    leave) cmd_leave ;;
    -h | --help | help) usage ;;
    *)
      echo "error: unknown command '${cmd:-}'" >&2
      usage
      exit 1
      ;;
  esac
}

main "$@"
