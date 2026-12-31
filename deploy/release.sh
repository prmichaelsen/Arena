#!/bin/sh
# Runs on the public server, from redeploy.sh: switches to the release in $1, and back if it fails.
set -eu
new=$1
old=$(readlink -f /opt/arena/current 2>/dev/null || true)
cd "$new"
npm ci --omit=dev --no-audit --no-fund --silent
mkdir -p .hot /var/www/offline
chown arena:arena .hot
install -m 644 deploy/offline.html /var/www/offline/index.html
install -m 644 deploy/arena.service deploy/arena-guard.service deploy/arena-guard.timer /etc/systemd/system/
install -m 755 deploy/guard.sh /usr/local/bin/arena-guard
install -m 644 deploy/Caddyfile /etc/caddy/Caddyfile
systemctl daemon-reload
systemctl enable -q arena caddy arena-guard.timer
# stopping saves the match, so players keep their places in the new release
systemctl stop arena
if [ -n "$old" ] && [ -f "$old/.hot/state.json" ]; then install -o arena -g arena -m 600 "$old/.hot/state.json" .hot/state.json; fi
ln -sfn "$new" /opt/arena/current
systemctl start arena
systemctl reload-or-restart caddy
systemctl start arena-guard.timer
for i in $(seq 1 30); do
  if curl -fsS -m 2 http://127.0.0.1:3000/health >/dev/null 2>&1; then
    ls -1dt /opt/arena/releases/* | tail -n +4 | xargs -r rm -rf
    exit 0
  fi
  sleep 1
done
echo "the new release did not answer; going back" >&2
journalctl -u arena -n 20 --no-pager >&2
if [ -n "$old" ]; then ln -sfn "$old" /opt/arena/current; systemctl restart arena; fi
exit 1
