#!/usr/bin/env bash
# One-time setup of a fresh Ubuntu VM (Oracle Cloud Always Free works well).
# Run as a user with sudo:  bash deploy/setup-vm.sh [domain]
# Without a domain it uses <public-ip>.sslip.io, which gets a real HTTPS
# certificate and needs no DNS account.
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

# 2 GB swap so the frontend build fits on a 1 GB VM
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
  sudo mkswap /swapfile && sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

# Oracle's Ubuntu images block everything but SSH in iptables
if sudo iptables -L INPUT -n 2>/dev/null | grep -q REJECT; then
  sudo iptables -I INPUT 5 -p tcp --dport 80 -j ACCEPT
  sudo iptables -I INPUT 5 -p tcp --dport 443 -j ACCEPT
  sudo sh -c 'command -v netfilter-persistent >/dev/null && netfilter-persistent save || true'
fi

if [ ! -f .env ]; then
  IP=$(curl -fsS https://api.ipify.org)
  DOMAIN=${1:-${IP//./-}.sslip.io}
  {
    echo "DOMAIN=$DOMAIN"
    echo "SESSION_SECRET=$(openssl rand -hex 32)"
    echo "APP_TIMEZONE=Europe/Berlin"
  } > .env
  chmod 600 .env
fi

sudo docker compose up -d --build
echo "HabitSync is starting at https://$(grep ^DOMAIN= .env | cut -d= -f2)"
