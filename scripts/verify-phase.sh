#!/usr/bin/env bash
# SentinelOps Monorepo Phase Verification Script for POSIX/Linux
set -euo pipefail

echo "=========================================================="
echo " SentinelOps Universal Phase Verification Suite"
echo "=========================================================="

echo -e "\n[1/5] Checking Toolchain Versions..."
node -v
pnpm -v

echo -e "\n[2/5] Running Gitignore Rule Verification..."
node scripts/check-gitignore.mjs

echo -e "\n[3/5] Checking Documentation Links & Placeholders..."
node scripts/check-docs.mjs

echo -e "\n[4/5] Running All Automated Test Suites..."
node --test tests/*.test.mjs

echo -e "\n[5/5] Performing Zero-Secrets Working Tree Scan..."
if grep -rnE "AKIA[0-9A-Z]{16}|ghp_[0-9a-zA-Z]{36}|-----BEGIN PRIVATE KEY-----" \
  --exclude-dir={node_modules,.git,.next,dist} \
  --exclude=".env" --exclude=".env.*" . ; then
  echo "CRITICAL: Live credentials detected in working directory!"
  exit 1
fi
echo "  Zero secrets detected across tracked files."

echo -e "\n=========================================================="
echo " SUCCESS: All Phase Verification Checks Passed Cleanly!"
echo "=========================================================="
