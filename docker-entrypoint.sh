#!/bin/sh
set -e

# Ensure the SQLite data directory exists
mkdir -p /app/data

# Run migrations against the mounted SQLite file before starting
npx --yes prisma migrate deploy

exec "$@"
