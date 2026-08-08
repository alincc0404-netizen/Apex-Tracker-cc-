#!/usr/bin/env bash
# ApexTracker 数据库备份（Linux）— 配合 crontab 使用
# 示例 crontab：30 3 * * * /opt/apex-tracker/deploy/backup.sh
set -euo pipefail
cd "$(dirname "$0")/.."
BACKUP_DIR="${BACKUP_DIR:-data/backups}"
node scripts/backup-db.mjs "$BACKUP_DIR"
# 清理 14 天前的备份
find "$BACKUP_DIR" -name 'apex-tracker-*.db' -mtime +14 -delete 2>/dev/null || true
echo "[backup] 完成：$(ls -1 "$BACKUP_DIR" | tail -1)"
