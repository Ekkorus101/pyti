#!/usr/bin/env sh
set -eu

APP_NAME="pyti"
HOST_PORT="${HOST_PORT:-3000}"
CONTAINER_PORT="${PORT:-3000}"
HEALTH_URL="http://127.0.0.1:${HOST_PORT}/api/questions"

cd "$(dirname "$0")"

if docker info >/dev/null 2>&1; then
  DOCKER="docker"
elif command -v sudo >/dev/null 2>&1 && sudo docker info >/dev/null 2>&1; then
  DOCKER="sudo docker"
else
  echo "Docker is not available. Start Docker or grant this user access to the Docker daemon." >&2
  exit 1
fi

if ! $DOCKER compose version >/dev/null 2>&1; then
  echo "Docker Compose plugin is not available. Install Docker Compose v2+." >&2
  exit 1
fi

export HOST=0.0.0.0
export PORT="$CONTAINER_PORT"
export HOST_PORT

echo "Deploying ${APP_NAME} on host port ${HOST_PORT}..."

$DOCKER compose up -d --build --remove-orphans

echo "Waiting for service health..."
i=0
while [ "$i" -lt 30 ]; do
  if command -v curl >/dev/null 2>&1 && curl -fsS "$HEALTH_URL" >/dev/null 2>&1; then
    break
  fi

  i=$((i + 1))
  sleep 1
done

if [ "$i" -ge 30 ]; then
  echo "Service did not pass HTTP health check within 30 seconds." >&2
  $DOCKER compose ps >&2 || true
  $DOCKER compose logs --tail=80 "$APP_NAME" >&2 || true
  exit 1
fi

LAN_IP="$(hostname -I 2>/dev/null | awk '{print $1}' || true)"

echo "Deployment complete."
echo "Local: http://localhost:${HOST_PORT}"
if [ -n "$LAN_IP" ]; then
  echo "LAN:   http://${LAN_IP}:${HOST_PORT}"
fi
echo
$DOCKER compose ps
