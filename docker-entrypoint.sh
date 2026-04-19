#!/bin/sh
set -e

# Ensure the SQLite data directory exists
mkdir -p /app/data

# Run migrations against the mounted SQLite file before starting.
# prisma CLI is shipped at node_modules/prisma/build/index.js (no .bin shims
# in the runner stage).
node node_modules/prisma/build/index.js migrate deploy

exec "$@"
