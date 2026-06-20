#!/usr/bin/env bash
# deploy.sh — Deploy TalentBridge to VPS via Docker Compose
# Usage: ./infra/scripts/deploy.sh [VPS_HOST] [VPS_USER]
#   or set VPS_HOST and VPS_USER env vars

set -euo pipefail

VPS_HOST="${VPS_HOST:-${1:-}}"
VPS_USER="${VPS_USER:-${2:-root}}"
DEPLOY_DIR="${DEPLOY_DIR:-/opt/talentbridge}"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

if [[ -z "$VPS_HOST" ]]; then
  echo "ERROR: VPS_HOST is required. Set it via env or pass as first argument."
  echo "  Usage: VPS_HOST=1.2.3.4 ./infra/scripts/deploy.sh"
  exit 1
fi

echo "==> Deploying to ${VPS_USER}@${VPS_HOST}:${DEPLOY_DIR}"

# ── Step 1: Sync code to VPS ──────────────────────────────────────────────────
echo "==> Syncing code to VPS..."
rsync -avz --exclude='.git' --exclude='node_modules' --exclude='*/node_modules' \
  --exclude='apps/web/.next' --exclude='apps/api/dist' \
  --exclude='apps/api/prisma/dev.db' \
  "${REPO_ROOT}/" "${VPS_USER}@${VPS_HOST}:${DEPLOY_DIR}/"

# ── Step 2: Copy .env.prod as .env on VPS ────────────────────────────────────
echo "==> Uploading production environment..."
scp "${REPO_ROOT}/.env.prod" "${VPS_USER}@${VPS_HOST}:${DEPLOY_DIR}/.env"

# ── Step 3: Run deployment commands on VPS ───────────────────────────────────
echo "==> Running deployment on VPS..."
ssh "${VPS_USER}@${VPS_HOST}" bash <<'REMOTE'
set -euo pipefail
cd /opt/talentbridge

echo "--> Pulling latest Docker images..."
docker compose -f docker-compose.prod.yml pull 2>/dev/null || true

echo "--> Building and starting services..."
docker compose -f docker-compose.prod.yml build --no-cache

echo "--> Running database migrations..."
docker compose -f docker-compose.prod.yml run --rm \
  -e DATABASE_URL="$(grep DATABASE_URL .env | cut -d= -f2-)" \
  api npx prisma migrate deploy || true

echo "--> Starting all services..."
docker compose -f docker-compose.prod.yml up -d --force-recreate

echo "--> Cleaning up unused images..."
docker image prune -f 2>/dev/null || true

echo "--> Service status:"
docker compose -f docker-compose.prod.yml ps
REMOTE

echo ""
echo "==> Deployment complete!"
echo "    URL: https://internship.interviewaxis.com"
