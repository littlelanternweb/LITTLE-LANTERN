#!/bin/bash
set -e

DEPLOYPATH="/home/technext/mylantern-app"
source /home/technext/nodevenv/mylantern-app/22/bin/activate
cd "$DEPLOYPATH"

LOCK_HASH=$(sha256sum package-lock.json | awk '{print $1}')
NPM_BIN=$(which npm)

if [ ! -f node_modules/.lock-sha ] || [ "$(cat node_modules/.lock-sha)" != "$LOCK_HASH" ]; then
  echo "Installing dependencies (lockfile changed or marker missing)..."
  node --no-wasm-trap-handler "$NPM_BIN" install --include=dev --no-save --ignore-scripts
  git checkout -- package-lock.json
  echo "$LOCK_HASH" > node_modules/.lock-sha
else
  echo "Dependencies up-to-date (skipping npm install)."
fi

echo "Generating Prisma client..."
node --no-wasm-trap-handler node_modules/prisma/build/index.js generate

echo "Syncing Prisma schema..."
node --no-wasm-trap-handler node_modules/prisma/build/index.js db push --skip-generate

echo "Building Next.js production app..."
node --no-wasm-trap-handler scripts/cpanel-build.js

echo "cPanel deploy script completed successfully."
