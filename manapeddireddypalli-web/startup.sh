#!/bin/bash
set -e
cd /home/site/wwwroot

mkdir -p /home/site/data

if [ -z "${DATABASE_URL:-}" ]; then
  export DATABASE_URL="file:/home/site/data/app.db"
fi

npx prisma db push

if [ -n "${RUN_DB_SEED_ON_START:-}" ]; then
  npm run db:seed || true
fi

exec node node_modules/next/dist/bin/next start -p "${PORT:-8080}"