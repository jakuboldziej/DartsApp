#!/bin/sh
set -eu
cd "$(dirname "$0")"
exec 9< deploy.sh
flock -n 9 || exit 0

git pull -q --ff-only
docker compose pull -q app
docker compose --progress quiet up -d
docker image prune -f --filter label=app=dartsapp > /dev/null
