#!/bin/sh
# Container entrypoint: prepares the database and then starts the application.
set -e

echo "Applying database schema and seed data..."
node db/init.mjs

echo "Starting TaskFlow..."
exec "$@"