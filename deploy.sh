#!/usr/bin/env bash
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")" && pwd)"

echo ""
echo "════════════════════════════════════════════"
echo "  CODE COMBAT LEAGUE — VPS Deploy Script"
echo "════════════════════════════════════════════"
echo ""

# Install Docker if missing
if ! command -v docker &>/dev/null; then
  echo "➜ Installing Docker…"
  curl -fsSL https://get.docker.com | sh
  systemctl enable --now docker
else
  echo "✓ Docker: $(docker --version)"
fi

cd "$APP_DIR"

# Create .env if missing
if [ ! -f .env ]; then
  cp .env.example .env
  echo "⚠  Created .env from .env.example — edit CORS_ORIGIN and settings before production."
fi

mkdir -p logs

echo "➜ Building image…"
docker compose build --no-cache

echo "➜ Starting containers…"
docker compose up -d --remove-orphans

sleep 5

PORT=$(grep -E '^PORT=' .env 2>/dev/null | cut -d= -f2 || echo "4000")
HOST_IP=$(hostname -I 2>/dev/null | awk '{print $1}' || echo "localhost")

if curl -sf "http://localhost:${PORT}/health" > /dev/null; then
  echo ""
  echo "✅ CODE COMBAT LEAGUE is running!"
  echo ""
  echo "  Admin Dashboard  →  http://${HOST_IP}:${PORT}/league-admin.html"
  echo "  Player Lobby     →  http://${HOST_IP}:${PORT}/league-lobby.html"
  echo "  Bracket View     →  http://${HOST_IP}:${PORT}/league-bracket.html"
  echo "  Battle Host      →  http://${HOST_IP}:${PORT}/coding-combat-host.html"
  echo "  Player 1         →  http://${HOST_IP}:${PORT}/coding-combat-player.html?slot=1"
  echo "  Player 2         →  http://${HOST_IP}:${PORT}/coding-combat-player2.html"
  echo "  Health Check     →  http://${HOST_IP}:${PORT}/health"
  echo ""
else
  echo "❌ Health check failed."
  docker compose logs --tail=30
  exit 1
fi
