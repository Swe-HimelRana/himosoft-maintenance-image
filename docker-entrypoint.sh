#!/bin/sh
set -e

cd /app
node scripts/generate-config.js
exec node scripts/serve.js
