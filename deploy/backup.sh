#!/usr/bin/env bash
# Consistent copy of the database; keeps the 14 newest. Cron example:
#   0 3 * * * /home/ubuntu/habitSync/deploy/backup.sh
set -euo pipefail
DEST=${BACKUP_DIR:-$HOME/habitsync-backups}
mkdir -p "$DEST"
cd "$(dirname "$0")"
sudo docker compose exec -T habitsync node -e '
const {DatabaseSync}=require("node:sqlite");
new DatabaseSync(process.env.CDS_REQUIRES_DB_CREDENTIALS_DATABASE).exec("VACUUM INTO \"/data/backup.sqlite\"")' 2>/dev/null \
  || sudo docker compose exec -T habitsync sh -c 'cp "$CDS_REQUIRES_DB_CREDENTIALS_DATABASE" /data/backup.sqlite'
sudo docker compose cp habitsync:/data/backup.sqlite "$DEST/db-$(date +%F).sqlite"
sudo docker compose exec -T habitsync rm -f /data/backup.sqlite
ls -1t "$DEST"/db-*.sqlite | tail -n +15 | xargs -r rm --
