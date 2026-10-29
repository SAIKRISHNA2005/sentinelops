#!/usr/bin/env bash
# SentinelOps Docker Foundation Smoke Test for POSIX/Linux
set -euo pipefail

echo "=========================================================="
echo " SentinelOps Docker Foundation Smoke Test"
echo "=========================================================="

if ! command -v docker >/dev/null 2>&1; then
  echo "ERROR: Docker CLI not found in PATH"
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "WARNING: Docker daemon is not running on host."
  echo "Running static container infrastructure verification..."
  node --test tests/container-infrastructure-verification.test.mjs tests/frontend-containers-verification.test.mjs
  echo "Static verification passed. Start Docker daemon to run live smoke tests."
  exit 0
fi

echo -e "\n[1/4] Validating Compose Configuration..."
docker compose config --quiet

echo -e "\n[2/4] Building and Starting Profile L Stack..."
docker compose up -d --build

echo "Waiting for services to report healthy..."
sleep 15
docker compose ps

echo -e "\n[3/4] Probing API Health Endpoint..."
curl -f http://127.0.0.1:3001/api/v1/health

echo -e "\n[4/4] Verifying Non-Root Container Execution..."
USER_ID=$(docker compose exec -T api id -u)
if [ "$USER_ID" -eq 0 ]; then
  echo "ERROR: Container is running as root (UID 0)"
  docker compose down
  exit 1
fi
echo "Container runs as non-root UID: $USER_ID"

echo -e "\nTearing down Compose services..."
docker compose down

echo "=========================================================="
echo " SUCCESS: Docker Smoke Test Completed Cleanly!"
echo "=========================================================="

