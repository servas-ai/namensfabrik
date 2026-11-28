#!/usr/bin/env bash
# Deploy auf vmcli-VM (Standard: vm-namefab). Läuft nie lokal.
set -euo pipefail
HOST=${1:-vm-namefab}
node build.mjs
scp -q server/*.mjs server/index.html "$HOST":site/
ssh "$HOST" 'cd ~/site; p=$(ss -ltnp | grep 8090 | grep -o "pid=[0-9]*" | cut -d= -f2 || true); [ -n "$p" ] && kill $p; sleep 2; RAMDIR=/dev/shm/namefab WORKERS=${WORKERS:-6} nohup node server.mjs > server.log 2>&1 & sleep 5; curl -s 127.0.0.1:8090/api/stats'
