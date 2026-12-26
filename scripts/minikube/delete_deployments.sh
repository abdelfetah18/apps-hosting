#!/bin/bash

VERBOSE=false

# Parse arguments
while [[ $# -gt 0 ]]; do
    case "$1" in
        -v|--verbose)
            VERBOSE=true
            shift
            ;;
        *)
            echo "Unknown option: $1"
            echo "Usage: $0 [--verbose|-v]"
            exit 1
            ;;
    esac
done

run() {
    if $VERBOSE; then
        "$@" 2>&1 | sed 's/^/    /'
        return ${PIPESTATUS[0]}
    else
        "$@" >/dev/null 2>&1
    fi
}

delete_env_secret() {
    local service="$1"
    local secret="${service//_/-}-secret"

    run kubectl delete secret "$secret" \
        || echo "    Secret '$secret' already deleted."
}

services=(
    "gateway_service"
    "user_service"
    "app_service"
    "build_service"
    "deploy_service"
    "log_service"
    "project_service"
    "frontend_service"
    "media_service"
)

echo "[*] Removing Apps Hosting Helm release..."
run helm uninstall apps-hosting \
    || echo "    Helm release 'apps-hosting' already removed."

echo "[*] Removing NATS Helm release..."
run helm uninstall nats \
    || echo "    Helm release 'nats' already removed."

echo "[*] Removing global secret..."
run kubectl delete secret global-secret \
    || echo "    Secret 'global-secret' already deleted."

echo "[*] Removing service secrets..."
for service in "${services[@]}"; do
    delete_env_secret "$service"
done

echo "[*] Cleanup complete."