#!/bin/sh
# Keeps the hosting bill capped. The droplet includes 500 GB of outgoing traffic a month and
# charges 0.01 US dollars for each GB after that. Past LIMIT_GB in a month the game stops until
# the next month, and the page says the server is offline.
set -eu
LIMIT_GB=${LIMIT_GB:-900}
dir=/var/lib/arena-guard
mkdir -p "$dir"
now=$(cat /sys/class/net/eth0/statistics/tx_bytes)
month=$(date -u +%Y-%m)
was_month= total=0 last=0
[ -f "$dir/state" ] && read -r was_month total last < "$dir/state"
[ "$month" = "$was_month" ] || total=0
if [ "$now" -ge "$last" ]; then total=$((total + now - last)); else total=$((total + now)); fi # the counter restarts at boot
echo "$month $total $now" > "$dir/state"
if [ "$total" -ge $((LIMIT_GB * 1000000000)) ]; then
  systemctl stop arena
  touch "$dir/capped"
  echo "stopped: $((total / 1000000000)) GB sent in $month"
elif [ -f "$dir/capped" ]; then
  rm "$dir/capped"
  systemctl start arena
fi
