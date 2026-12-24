# Deployment (free, persistent, always on)

Target: an Oracle Cloud **Always Free** VM. It has a real disk (SQLite survives
restarts and redeploys), runs 24/7 and has no cold starts. The stack is Docker
Compose: the app plus Caddy, which gets a free HTTPS certificate automatically.

## One-time setup (you)
1. Create an account at https://cloud.oracle.com (a card is needed for identity checks; Always Free resources are not charged).
2. Compute → Instances → Create. Image: Ubuntu 22.04/24.04. Shape: `VM.Standard.A1.Flex` (ARM, up to 4 OCPU / 24 GB) if capacity is available, otherwise `VM.Standard.E2.1.Micro`. Add your SSH public key and keep a public IP.
3. Networking → your VCN → Security List → add ingress rules for TCP **80** and **443** from `0.0.0.0/0`.
4. SSH in and run:
   ```bash
   git clone https://github.com/ajith2189/habitSync.git && cd habitSync
   bash deploy/setup-vm.sh            # or: bash deploy/setup-vm.sh app.example.com
   ```
   Without a domain it uses `<ip-with-dashes>.sslip.io`, which needs no DNS setup.

## Updating
```bash
cd habitSync && git pull && cd deploy && sudo docker compose up -d --build
```
The database is created on first start only and is never recreated, so updates keep all data. If a release changes `db/schema.cds`, run `deploy/backup.sh` first and add the new columns by hand (`ALTER TABLE`) before updating; ask Claude to prepare the SQL.

## Backups
`deploy/backup.sh` copies the database to `~/habitsync-backups` (keeps 14). Cron: `0 3 * * * ~/habitSync/deploy/backup.sh`.

## Configuration (`deploy/.env`, created by the setup script)
`DOMAIN`, `SESSION_SECRET` (changing it signs everyone out), `APP_TIMEZONE`.
If you change `APP_TIMEZONE`, build the frontend with the same `VITE_APP_TIMEZONE`.
