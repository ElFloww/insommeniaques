#!/bin/sh
set -eu
# applique les migrations de prisma/migrations qui ne l'ont pas encore été
npx prisma migrate deploy
node scripts/seed.mjs
exec npx next start -H 0.0.0.0 -p 3000
