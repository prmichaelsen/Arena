#!/usr/bin/env python3
"""Cuts what generate.py made into loops for the game, and writes the manifest.

    python3 agent/design/sandbox-music/loops.py <raw folder>

A loop is a whole number of seconds from the steady part of a track, at most 60. The FADE seconds that follow it are faded into
its start, so its end runs on into its beginning. The first EXTRA seconds are put again after the end, so that
the player (public/music.js) can loop from a moment in, whatever silence a browser leaves in front of an MP3.
Every track is brought to the same loudness, or as near as its peaks allow, so that the models can be compared fairly.
"""
import array, json, math, re, subprocess, sys
from pathlib import Path

RATE, FADE, LONGEST, EXTRA, LUFS, PEAK = 44100, 5, 60, 0.6, -20, -1.5
OUT = Path(__file__).resolve().parents[3] / "assets/music"
raw = Path(sys.argv[1])


def ff(*args, **kw):
    return subprocess.run(["ffmpeg", "-hide_banner", "-y", *map(str, args)], capture_output=True, check=True, **kw)


def steady(file):
    """The seconds from which, and until which, the track is about as loud as its middle."""
    x = array.array("h", ff("-i", file, "-ac", 1, "-ar", 8000, "-f", "s16le", "-").stdout)
    db = [20 * math.log10(max(1, math.sqrt(sum(v * v for v in x[i:i + 8000]) / 8000))) for i in range(0, len(x) - 7999, 8000)]
    mid = sorted(db)[len(db) // 2]
    ok = [i for i, d in enumerate(db) if d > mid - 9]
    return ok[0] + 1, ok[-1]


def loop(note):
    file = raw / note["raw"]
    a, b = steady(file)
    length = min(LONGEST, b - a - FADE)
    a += max(0, (b - a - FADE - length) // 2)  # from the middle of what is steady
    wav, out = raw / "loop.wav", OUT / f"{note['id']}.mp3"
    ff("-i", file, "-filter_complex",
       f"[0:a]aresample={RATE},aformat=channel_layouts=stereo,atrim={a}:{a + length + FADE},asetpts=PTS-STARTPTS,asplit=3[x][y][z];"
       f"[x]atrim={length}:{length + FADE},asetpts=PTS-STARTPTS[tail];[y]atrim=0:{FADE},asetpts=PTS-STARTPTS[head];[z]atrim={FADE}:{length},asetpts=PTS-STARTPTS[rest];"
       f"[tail][head]acrossfade=d={FADE}:c1=qsin:c2=qsin[join];[join][rest]concat=n=2:v=0:a=1,asplit=2[one][two];"
       f"[two]atrim=0:{EXTRA},asetpts=PTS-STARTPTS[again];[one][again]concat=n=2:v=0:a=1[out]", "-map", "[out]", "-c:a", "pcm_f32le", wav)
    said = ff("-i", wav, "-af", "ebur128=peak=true", "-f", "null", "-").stderr.decode()
    loud, peak = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", said)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", said)[-1])
    gain = min(LUFS - loud, PEAK - peak)
    ff("-i", wav, "-af", f"volume={gain:.2f}dB", "-c:a", "libmp3lame", "-b:a", "96k", "-map_metadata", -1, out)
    wav.unlink()
    return {**{k: note[k] for k in ("id", "name", "model", "version", "input", "prediction", "usd")}, "seconds": length, "cut_from": a, "gain_db": round(gain, 1), "lufs": round(loud + gain, 1), "bytes": out.stat().st_size}


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    src = (Path(__file__).parent / "generate.py").read_text()
    order = [f"{m}-{mood}" for m in re.findall(r'^    "(\w+)": dict', src, re.M) for mood in re.findall(r'^    \("([\w-]+)", "', src, re.M)]
    made = []
    for id in order:
        if (raw / f"{id}.json").exists():
            made.append(loop(json.loads((raw / f"{id}.json").read_text())))
            print(id, made[-1]["seconds"], "s from", made[-1]["cut_from"], "gain", made[-1]["gain_db"], "lufs", made[-1]["lufs"], flush=True)
    (OUT / "manifest.json").write_text(json.dumps({"usd": round(sum(t["usd"] for t in made), 2), "tracks": made}, indent=1) + "\n")
