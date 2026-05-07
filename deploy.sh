#!/usr/bin/env bash
# deploy.sh — run from laptop when plugged into clinic LAN.
# Builds images locally (needs internet), pipes to clinic server via SSH.
#
# Usage:
#   DEPLOY_SERVER=user@192.168.x.x bash deploy.sh
#
# Or set defaults below and just run: bash deploy.sh

set -euo pipefail

SERVER="${DEPLOY_SERVER:-user@192.168.x.server}"
DEPLOY_PATH="${DEPLOY_PATH:-/opt/xray-system}"
APP_DIR="apps/xray-system"

echo "==> Pulling latest code..."
git pull

echo "==> Building backend image..."
docker build -t xray-backend "$APP_DIR/backend"

echo "==> Building frontend image..."
docker build -t xray-frontend "$APP_DIR/frontend"

echo "==> Transferring images to $SERVER (this may take a minute)..."
docker save xray-backend xray-frontend | gzip | ssh "$SERVER" "docker load"

echo "==> Copying compose file..."
ssh "$SERVER" "mkdir -p $DEPLOY_PATH"
scp "$APP_DIR/docker-compose.prod.yml" "$SERVER:$DEPLOY_PATH/docker-compose.yml"

echo "==> Restarting services..."
ssh "$SERVER" "cd $DEPLOY_PATH && docker compose up -d --no-build"

echo ""
echo "Done — app is at http://$SERVER"
