#!/bin/sh
# tts.sh <text> <out.mp3> <voice id>: record one announcer line. Needs reflect on this machine (the
# ElevenLabs key and the spend guard); anywhere else it fails and the game uses its general line.
here=$(cd "$(dirname "$0")" && pwd)
case $2 in /*) out=$2 ;; *) out=$PWD/$2 ;; esac
cd "${ARENA_REFLECT_ROOT:-/box}" || exit 1
reflect=${ARENA_REFLECT:-/root/.local/bin/reflect}
exec "$reflect" secret exec ELEVENLABS_API_KEY=elevenlabs.api_key -- "$(head -1 "$reflect" | cut -c3-)" "$here/tts.py" "$1" "$out" "$3"
