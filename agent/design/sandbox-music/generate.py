#!/usr/bin/env python3
"""Makes the Sandbox's ambient tracks: the same ten moods from each of four music models on Replicate.

Run it with the token in T and the raw folder as its argument; a track that is already there is not made again:
    reflect secret exec T=replicate.api_token -- python3 agent/design/sandbox-music/generate.py <raw folder> [model ...]
Each call passes the spend guard first. What comes out is cut to a loop by loops.py.
"""
import json, os, re, subprocess, sys, threading, time, urllib.request
from pathlib import Path

MOODS = [
    ("deep-drone", "Deep drone", "a deep evolving synthesizer drone in D, slow filter sweeps, sub bass, the empty dark between stars"),
    ("warm-pads", "Warm pads", "wide warm analog synth pads, slow suspended chords, soft tape hiss, floating weightless above a planet"),
    ("slow-arpeggio", "Slow arpeggio", "a slow soft synth arpeggio with long echoes over a quiet pad, 70 bpm, gliding through space"),
    ("dark-station", "Dark station", "a dark abandoned space station, low metallic hum, distant creaks, uneasy minor pads, cavernous reverb"),
    ("stardust-bells", "Stardust bells", "sparse glassy bells and shimmering high textures over a soft low pad, huge reverb, drifting stardust"),
    ("low-pulse", "Low pulse", "a low muted synth bass pulse at 80 bpm under wide cold pads, patient and tense, waiting before a battle"),
    ("nebula-strings", "Nebula strings", "slow synthetic strings swelling and fading, wide and majestic, a glowing nebula seen from far away"),
    ("alien-signals", "Alien signals", "soft strange modular synth blips and warbles, like alien radio signals, over a quiet murky drone"),
    ("engine-room", "Engine room", "the steady warm hum of a starship engine room turned into music, a gentle throb, soft harmonic overtones"),
    ("cold-horizon", "Cold horizon", "a few lonely felt piano notes with very long reverb over an icy synth pad, a frozen moon at dawn"),
]
STYLE = "Ambient sci-fi space music, instrumental, no vocals, no drums: "
# most: the most one track can cost, in US dollars. rate: dollars a second of computing, for the two that are billed by time.
MODELS = {
    "lyria": dict(slug="google/lyria-3-pro", most=0.08, price=0.08,
                  input=lambda p, s: {"prompt": p + ". Instrumental only, about 90 seconds, steady from start to end, with no build-up and no ending.", "seed": s}),
    "stable": dict(slug="stability-ai/stable-audio-2.5", most=0.20, price=0.20, input=lambda p, s: {"prompt": p, "duration": 80, "steps": 8, "seed": s}),
    "musicgen": dict(slug="meta/musicgen", most=0.35, rate=0.0014,
                     input=lambda p, s: {"prompt": p, "duration": 70, "model_version": "stereo-large", "output_format": "wav", "normalization_strategy": "loudness", "seed": s}),
    "ace": dict(slug="lucataco/ace-step", most=0.12, rate=0.000975, input=lambda p, s: {"tags": p, "lyrics": "[instrumental]", "duration": 80, "seed": s}),
}
API, HEAD = "https://api.replicate.com/v1/", {"Authorization": f"Bearer {os.environ['T']}", "User-Agent": "curl/8.5.0", "Content-Type": "application/json"}


def call(url, body=None):
    for wait in (5, 15, 30, 60, None):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, json.dumps(body).encode() if body else None, HEAD), timeout=90) as r:
                return json.loads(re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", r.read().decode()), strict=False)
        except urllib.error.HTTPError as e:
            if e.code != 429 or wait is None:
                raise RuntimeError(f"{e.code}: {e.read()[:300]}")
            time.sleep(wait)


def make(raw, key, i):
    m, (mood, name, words) = MODELS[key], MOODS[i]
    note = raw / f"{key}-{mood}.json"
    if note.exists():
        return
    ok = subprocess.run(["reflect", "spend", "check", "-p", "replicate", "-e", str(m["most"]), "-w", f"Sandbox music {key} {mood}"], capture_output=True, text=True)
    if ok.returncode:
        raise SystemExit(f"spend guard refused {key} {mood}: {ok.stderr}")
    spend, actual = ok.stdout.strip().splitlines()[-1], 0
    try:
        version = call(API + "models/" + m["slug"])["latest_version"]["id"]
        sent = m["input"](STYLE + words, 4100 + i)
        # the models Replicate hosts itself are called by name, the others by version
        p = call(API + (f"models/{m['slug']}/predictions" if "price" in m else "predictions"), {"input": sent} if "price" in m else {"version": version, "input": sent})
        while p["status"] not in ("succeeded", "failed", "canceled"):
            time.sleep(3)
            p = call(p["urls"]["get"])
        secs = (p.get("metrics") or {}).get("predict_time", 0)
        actual = round(m["rate"] * secs, 4) if "rate" in m else m["price"] if p["status"] == "succeeded" else 0
        if p["status"] != "succeeded":
            raise RuntimeError(f"{key} {mood}: {p.get('error')}")
        out = p["output"] if isinstance(p["output"], str) else p["output"][0]
        file = raw / f"{key}-{mood}{Path(out.split('?')[0]).suffix or '.mp3'}"
        subprocess.run(["curl", "-sfL", "-A", "curl/8.5.0", "-o", str(file), out], check=True)
        note.write_text(json.dumps({"id": f"{key}-{mood}", "name": name, "model": m["slug"], "version": version, "input": sent, "prediction": p["id"], "usd": actual, "seconds_computing": round(secs, 1), "raw": file.name}, indent=1))
        print("made", file.name, f"${actual}", f"{secs:.0f}s", flush=True)
    finally:
        subprocess.run(["reflect", "spend", "settle", spend, "--actual", str(actual)], capture_output=True)


def row(raw, key, which):
    for i in which:
        try:
            make(raw, key, i)
        except Exception as e:
            print("FAILED", key, MOODS[i][0], e, flush=True)


if __name__ == "__main__":
    raw = Path(sys.argv[1]); raw.mkdir(exist_ok=True)
    which = range(int(os.environ.get("ONLY", len(MOODS))))
    all_ = [threading.Thread(target=row, args=(raw, k, which)) for k in (sys.argv[2:] or MODELS)]
    [t.start() for t in all_]; [t.join() for t in all_]
