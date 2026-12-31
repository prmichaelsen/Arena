#!/bin/sh
# Keeps the game up: if the server stops for any reason it returns at once, with everyone's place kept.
cd "$(dirname "$0")" || exit 1
trap 'kill "$pid" 2>/dev/null; wait "$pid"; exit 0' TERM INT
while :; do SUPERVISED=1 node server.js & pid=$!; wait "$pid"; sleep 0.3; done
