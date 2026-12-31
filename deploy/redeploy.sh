#!/bin/sh
# Puts what is on GitHub's main branch onto the public server.
set -eu
server=${ARENA_SSH:-arena-public} # an entry in ~/.ssh/config, or root@address
cd "$(dirname "$0")/.."
git fetch -q origin main
name=$(date -u +%Y%m%dT%H%M%SZ)-$(git rev-parse --short=12 origin/main)
git archive origin/main | ssh "$server" "set -e; d=/opt/arena/releases/$name; mkdir -p \$d; tar -x -C \$d; sh \$d/deploy/release.sh \$d"
echo "live: $name"
