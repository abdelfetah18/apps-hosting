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

echo "[*] Removing Helm releases..."
run bash -c 'helm list -q | xargs -r -n1 helm uninstall' || echo "    No Helm releases found."

echo "[*] Removing Go registry..."
run kubectl delete secret go-registry-secret || echo "    Secret 'go-registry-secret' not found."
run kubectl delete -f ./infrastructure/go-registry/deployment/deployment.yaml || echo "    Go registry deployment not found."

echo "[*] Removing TLS secrets..."
run kubectl delete secret tls-apps-hosting.com tls-wildcard.apps-hosting.com || echo "    TLS secrets not found."

echo "[*] Removing Grafana..."
run kubectl delete -f ./infrastructure/grafana/ingress.yaml || echo "    Grafana resources not found."

echo "[*] Stopping Minikube..."
run minikube stop || echo "    Minikube is already stopped."

echo "[*] Cleanup complete."