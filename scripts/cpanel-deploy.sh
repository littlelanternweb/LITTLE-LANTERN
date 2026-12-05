#!/bin/bash
set -e

DEPLOYPATH="/home/technext/mylantern-app"
source /home/technext/nodevenv/mylantern-app/22/bin/activate
cd "$DEPLOYPATH"

LOCK_HASH=$(sha256sum package-lock.json | awk '{print $1}')
SCHEMA_HASH=$(sha256sum prisma/schema.prisma | awk '{print $1}')
NPM_BIN=$(which npm)

if [ ! -f node_modules/.lock-sha ] || [ "$(cat node_modules/.lock-sha)" != "$LOCK_HASH" ]; then
  echo "Installing dependencies..."
  "$NPM_BIN" install --include=dev --no-save --ignore-scripts
  git checkout -- package-lock.json
  echo "$LOCK_HASH" > node_modules/.lock-sha
else
  echo "Dependencies up-to-date (skipping npm install)."
fi

if [ ! -f node_modules/.schema-sha ] || [ "$(cat node_modules/.schema-sha)" != "$SCHEMA_HASH" ]; then
  echo "Syncing Prisma client & database schema..."
  if npx prisma generate && npx prisma db push --skip-generate; then
    echo "$SCHEMA_HASH" > node_modules/.schema-sha
  elif [ -f node_modules/.prisma/client/index.js ]; then
    echo "Warning: Prisma CLI hit cPanel runner memory limit; using existing generated Prisma client. Run 'npx prisma generate && npx prisma db push' in Terminal if schema.prisma changed."
  else
    exit 1
  fi
else
  echo "Prisma schema unchanged (skipping prisma generate/db push)."
fi

echo "Building Next.js production app..."
node scripts/cpanel-build.js

echo "cPanel deploy script completed successfully."
