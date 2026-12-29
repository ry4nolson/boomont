# cuts the recordings down for web/sounds. python3 tools/sounds/make.py folder-with-the-originals [name ...]
# LIST below says which file each one's cut from. where to get the originals and who made them is in CREDITS.md. needs numpy, scipy and ffmpeg.
# one shots get the quiet trimmed off and evened out. loops get their end blended into their start, plus a bit extra on both sides,
# because mp3 adds a hair of silence and that'd click. list.json has where each loop starts and ends, and how fast the engine was turning.
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, stft

SR, PAD = 44100, 0.12
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../web/sounds")
dogs = lambda k: "c-dogs/" + k

# name: files, then what to do. at = [start, end] in seconds, loop = blend this many seconds, rpm = how fast the engine's turning in that bit, low/high = cut below/above.
# line = follow this note and flatten it, per = what to multiply that note by to get rpm
LIST = {
    "skid": (["supertuxkart/skid.ogg"], dict(loop=0.35, low=250)),
    "four-a": (["supertuxkart/car_revup.ogg"], dict(line=[[1.5, 98], [2.0, 83], [2.45, 70]], per=30, loop=0.25)),
    "four-b": (["supertuxkart/car_revup.ogg"], dict(line=[[0.95, 232], [1.3, 215], [1.7, 178]], per=15, loop=0.2)),
    "four-c": (["supertuxkart/car_accel.ogg"], dict(line=[[0.4, 229], [1.5, 254], [2.7, 279]], per=30, loop=0.4)),
    "gravel": (["trigger-rally/gravel.wav"], dict(loop=0.6)),
    "wind": (["trigger-rally/wind.wav"], dict(loop=0.6)),
    "rain": (["supertuxkart/rain.ogg"], dict(loop=0.6)),
    "fire": ([dogs("flamer.ogg")], dict(loop=0.25)),
    "talk": (["supertuxkart/lenautile_restaurant.ogg"], dict(at=[4, 14], loop=1.0, low=120)),
    "siren": (["american-police-siren.ogg"], dict(at=[17.75, 22.95], loop=0.12, low=550, high=6000)),      # one car wailing
    "yelp": (["american-police-siren.ogg"], dict(at=[12.9, 17.75], loop=0.12, low=550, high=6000)),      # same, with another one yelping over it
    "horn": (["supertuxkart/horn.ogg"], dict(at=[0.09, 0.21], loop=0.03)),
    "crash": (["trigger-rally/bang.wav", dogs("hits/hard/0.ogg"), dogs("hits/hard/3.ogg")], {}),
    "clang": (["supertuxkart/metal_clang.ogg"], dict(at=[0, 1.4])),
    "glass": ([dogs("glass_break.ogg")], {}),
    "boom": ([dogs("explosion/0.ogg"), dogs("explosion/1.ogg")], {}),
    "thunder": (["supertuxkart/thunder.ogg"], {}),
    "shotgun": ([dogs("shotgun.ogg")], {}),
    "pump": ([dogs("shotgun_r.ogg")], {}),
    "pistol": ([dogs("pistol.wav")], {}),
    "ping": ([dogs(f"ricochet/{i}.ogg") for i in (0, 3, 6)], {}),
    "hard": ([dogs(f"hits/hard/{i}.ogg") for i in (1, 4, 6)], {}),
    "punch": ([dogs(f"hits/fist_flesh/{i}.ogg") for i in (0, 4, 8, 13)], {}),
    "body": ([dogs(f"hits/flesh/{i}.ogg") for i in (0, 3, 6)], {}),
    "step": ([dogs(f"footsteps/boots/{i}.ogg") for i in (1, 3, 5, 7)], {}),
    "wade": ([dogs(f"footsteps/water/{i}.ogg") for i in (0, 1, 2, 3)], {}),
    "bounce": ([dogs("bounce.wav")], {}),
    "open": ([dogs("door.ogg")], {}),
    "shut": ([dogs("door_close.ogg")], {}),
    "bark": ([dogs(f"chars/alert/dog/{i}.ogg") for i in (1, 2, 3)], {}),
    "yell": ([dogs(f"chars/die/man/{i}.ogg") for i in (3, 4, 5, 6, 7)], {}),
    "shriek": ([dogs(f"chars/die/woman/{i}.ogg") for i in (1, 2, 3, 4)], {}),
    "hey": ([dogs(f"chars/alert/man/{i}.ogg") for i in (0, 1, 2)], {}),
    "cheer": (["supertuxkart/goal_scored.ogg"], dict(at=[0.2, 3.4])),
    "clap": (["supertuxkart/gp_end.ogg"], dict(at=[1, 3.5])),
    # the ones ryan picked, trimmed where he trimmed them
    "fart": (["ryan/840755__bassimat__fart-005.wav"], dict(at=[0.077, 1.837])),
    "meow": (["ryan/110011__tuberatanka__cat-meow.wav"], {}),
    "moo": (["ryan/84697__cmusounddesign__moo.wav"], dict(at=[0.004, 0.993])),
    "hiss": ([dogs("gas_leak.ogg")], dict(at=[0, 1.2])),
}

def read(src, f):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(src, f), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    if not r.stdout: raise SystemExit(f"can't read {f}: {r.stderr.decode()}")
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)

# a recording of an engine winding up or down, bent so it holds still. line is roughly where one of its notes goes, [second, hz] a few times over.
# this finds the note for real near there, then speeds up and slows down the tape so it stays put. gives back the sound and the hz it holds
def hold(x, line):
    t0, t1 = line[0][0], line[-1][0]; f, t, Z = stft(x, SR, nperseg=8192, noverlap=8192 - 512, nfft=65536); Z = np.abs(Z); ok = (t >= t0) & (t <= t1); T, got, w = t[ok], [], []
    for i in np.flatnonzero(ok):
        g = np.interp(t[i], *zip(*line)); near = np.flatnonzero((f > g * 0.94) & (f < g * 1.06)); k = near[np.argmax(Z[near, i])]; got.append(f[k]); w.append(Z[k, i])
    note = np.polyval(np.polyfit(T - t0, got, 4, w=np.sqrt(w)), np.arange(int((t1 - t0) * SR)) / SR); mid = float(np.exp(np.log(note).mean())); turns = np.cumsum(note) / SR; turns -= turns[0]
    want = np.arange(0, turns[-1], mid / SR); where = np.interp(want, turns, np.arange(len(turns))) + t0 * SR; y = np.interp(where, np.arange(len(x)), x)
    n = SR // 8; env = np.sqrt(np.convolve(np.pad(y ** 2, n, mode="reflect"), np.hanning(2 * n + 1) / n, "same")[n:-n]); return y / env, mid      # and hold how loud it is still too

def cut(x, o):
    if "low" in o: x = sosfiltfilt(butter(4, o["low"], "high", fs=SR, output="sos"), x)
    if "high" in o: x = sosfiltfilt(butter(4, o["high"], "low", fs=SR, output="sos"), x)
    if "at" in o: x = x[int(o["at"][0] * SR):int(o["at"][1] * SR)]
    if "line" in o: x, hz = hold(x, o["line"]); o["rpm"] = round(hz * o["per"])
    if "loop" in o:
        n = int(o["loop"] * SR); t = np.linspace(0, np.pi / 2, n); body = x[:-n].copy(); body[:n] = x[:n] * np.sin(t) + x[-n:] * np.cos(t)
        p = int(PAD * SR); reps = np.tile(body, int(np.ceil(2 * p / len(body))) + 2); k = (-p) % len(body); y = reps[k:k + len(body) + 2 * p]
        return y / np.sqrt((body ** 2).mean()) * 0.14, [PAD, PAD + len(body) / SR]      # loops by how loud they are, so one doesn't jump out
    loud = np.flatnonzero(np.abs(x) > np.abs(x).max() * 0.02); x = x[max(0, loud[0] - 40):loud[-1] + 1].copy(); f = min(len(x) // 4, int(0.12 * SR)); x[-f:] *= np.linspace(1, 0, f) ** 2
    return x / np.abs(x).max() * 0.9, None

def main():
    src, only = sys.argv[1], sys.argv[2:]; os.makedirs(OUT, exist_ok=True); at = os.path.join(OUT, "list.json"); info = json.load(open(at)) if only and os.path.exists(at) else {}
    for name, (files, o) in LIST.items():
        if only and name not in only: continue
        for i, f in enumerate(files):
            y, loop = cut(read(src, f), o); y = np.tanh(y * 1.05) if loop else y; e = info.setdefault(name, {}); e["n"] = len(files)
            if loop: e["loop"] = [round(v, 5) for v in loop]
            if "rpm" in o: e["rpm"] = o["rpm"]
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", "5", os.path.join(OUT, f"{name}-{i}.mp3")], input=y.astype(np.float32).tobytes(), check=True)
    json.dump(info, open(at, "w"), separators=(",", ":"), sort_keys=True); print(len(info), "sounds,", sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT) if f.endswith(".mp3")) // 1024, "kb")

main()
