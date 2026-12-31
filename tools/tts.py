# One announcer line in the voice that says "Acknowledged." on reflect calls, through the spend guard.
# Run it through tools/tts.sh.
import asyncio
import os
import sys
from pathlib import Path

from agent.dashboard import reflect_speech
from agent.dashboard.tts_elevenlabs import tts_render
from agent.lib import spend_guard

text, out, voice = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
root = Path(os.environ.get('ARENA_REFLECT_ROOT', '/box'))
grant = spend_guard.authorize('elevenlabs', len(text) * 2 + 20, what=f'Arena announcer: {text}', root=root)
spent = 0.0
try:
    r = asyncio.run(tts_render(reflect_speech.directed(text), os.environ['ELEVENLABS_API_KEY'], voice, reflect_speech.MODEL_ID))
    if not r.audio:
        raise RuntimeError('ElevenLabs returned no audio')
    spent = float(r.credits if r.credits is not None else len(text))
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix('.tmp')
    tmp.write_bytes(r.audio)
    os.replace(tmp, out)
finally:
    spend_guard.settle(grant.call_id, spent, root=root)
print(f'{spent:g}')
