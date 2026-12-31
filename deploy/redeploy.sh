#!/bin/sh
# Puts what is on GitHub's main branch onto the public server. With an argument, that commit or branch instead:
# for a public release that leaves out what is on main but only meant for the dev copy so far.
set -eu
server=${ARENA_SSH:-arena-public} # an entry in ~/.ssh/config, or root@address
cd "$(dirname "$0")/.."
git fetch -q origin main
ref=${1:-origin/main}
name=$(date -u +%Y%m%dT%H%M%SZ)-$(git rev-parse --short=12 "$ref")
git archive "$ref" | ssh "$server" "set -e; d=/opt/arena/releases/$name; mkdir -p \$d; tar -x -C \$d; sh \$d/deploy/release.sh \$d"
echo "live: $name"
