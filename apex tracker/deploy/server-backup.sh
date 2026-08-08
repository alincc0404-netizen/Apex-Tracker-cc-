#!/bin/sh
set -eu

docker exec apex-tracker node /app/scripts/backup-db.mjs /var/lib/apex-tracker/backups
find /var/lib/apex-tracker/backups -type f -name 'apex-tracker-*.db' -mtime +14 -delete
