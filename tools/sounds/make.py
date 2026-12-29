# cuts the recordings down for web/sounds. python3 tools/sounds/make.py folder-with-the-originals [name ...]
# LIST below says which file each one's cut from. where to get the originals and who made them is in CREDITS.md. needs numpy, scipy and ffmpeg.
# one shots get the quiet trimmed off and evened out by how loud they sound, not by their tallest spike. loops get their end blended into their start, plus a bit extra on both sides,
# because mp3 adds a hair of silence and that'd click. list.json has where each loop starts and ends, and how fast the engine was turning.
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, istft, lfilter, sosfiltfilt, stft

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
    "wind": (["made up"], dict(loop=1.5)),      # these two come out of wind() and fire() down there, no recording
    "rain": (["supertuxkart/rain.ogg"], dict(loop=0.6)),
    "fire": (["made up"], dict(loop=0.5)),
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
    "toot": (["ryan/94989__deleted_user_1391979__bad-chili-fart.wav"], dict(at=[0.27, 1.394])),
    "alarm": (["ryan/733086__itinerantmonk108__car-alarm-shift.wav"], dict(at=[0.5, 5.845])),
    "beep": (["ryan/878172__mihacappy__backup_beeper.wav"], dict(at=[0, 0.502])),
    "bees": (["ryan/170761__esperar__bees.mp3"], dict(at=[0.2, 15.5], loop=1.5)),
    "bugs": (["ryan/516927__mariethompson__swamp-at-night-with-crickets-and-cicadas.mp3"], dict(at=[5, 20], loop=2.5)),      # it gets a lot louder after 20
    "dribble": (["ryan/319785__zmobie__basketball-3.wav"], dict(at=[0.0045, 0.147])),
    "crunch": (["ryan/807438__logicogonist__car-crash-short-1.wav"], {}),
    "door": (["ryan/778421__blondpanda__car_door_closing_dull_04.wav"], dict(at=[0, 0.318])),
    "flap": (["ryan/558730__gerent__birds-nature-outdoors-190512_0058s12-091-098-072-091.wav"], {}),
    "needle": (["ryan/221589__johndevilman__tattoomachine.wav"], {}),
    "cue": (["ryan/204187__reg7783__pool_break.wav"], dict(at=[0.526, 0.77])),      # just the stick
    "rack": (["ryan/204187__reg7783__pool_break.wav"], dict(at=[0.526, 3.957])),      # the whole break
    "clack": (["ryan/539854__za-games__billiard-ball-clack.wav"], dict(at=[0, 0.143])),
    "chomp": (["ryan/457475__princessemilu__open-mouth-chomp.wav"], dict(at=[0.74, 1.081])),
    "swish": (["ryan/518048__hann90__basketball-net-swish-sound.wav"], dict(at=[0.102, 0.462])),
    "wilhelm": (["ryan/219453__jarredgibb__wilhelm-1.wav"], {}),
    "hiss": ([dogs("gas_leak.ogg")], dict(at=[0, 1.2])),
}

# static, painted. shape says how loud each pitch is at each moment, f by t
def paint(dur, shape, seed):
    f, t, Z = stft(np.random.default_rng(seed).normal(size=int(dur * SR)), SR, nperseg=2048); return istft(Z * shape(f[:, None], t[None, :]), SR, nperseg=2048)[1]
def wander(t, slow, seed):      # drifts around between 0 and 1
    g = np.random.default_rng(seed); w = sum(np.sin(2 * np.pi * t * slow * k + g.uniform(0, 7)) / k ** 0.5 for k in (1, 1.7, 2.9, 4.3)); return np.clip(0.5 + w / 4, 0, 1)
# wind. a low push that comes in gusts, a hollow note that climbs when it's blowing hard, and a little air on top
def wind():
    def shape(f, t): g = wander(t, 0.11, 3); h = 330 + 260 * g; return (0.25 + g) * np.minimum(1, f / 60) / (1 + (f / (170 + 260 * g)) ** 2) + 0.5 * g ** 2 * np.exp(-((f - h) / (h * 0.09)) ** 2) + 0.05 * g * np.exp(-((f - 1700) / 900) ** 2)
    return paint(14, shape, 1)
# a car burning. a flutter down low, and pops
def fire():
    x = paint(9, lambda f, t: (0.4 + wander(t, 2.1, 5)) * np.minimum(1, f / 50) / (1 + (f / 260) ** 1.6) + 0.018 * (f > 1500), 2); x /= np.sqrt((x ** 2).mean()); g = np.random.default_rng(4)
    for _ in range(190):
        big = g.random() < 0.12; n = int(SR * (0.02 if big else 0.007)); at = g.integers(0, len(x) - n); hz = g.uniform(500, 1400) if big else g.uniform(1400, 5200); k = np.arange(n) / SR
        x[at:at + n] += (g.normal(size=n) * 0.6 + np.sin(2 * np.pi * hz * k)) * np.exp(-k * (230 if big else 900)) * min(9, 1.4 * (g.pareto(2) + 0.6)) * (1.3 if big else 1)
    return x
# how loud it sounds to a person, in db: the usual ear curve (itu bs.1770), then the loudest tenth of a second
def loud(x):
    x = lfilter([1.53090959, -2.65090359, 1.16916686], [1, -1.66363794, 0.71238065], np.pad(x, (0, SR // 10))); c = np.cumsum(np.append(0, lfilter([1, -2, 1], [1, -1.98916967, 0.98919160], x) ** 2)); n = SR // 10
    return 10 * np.log10((c[n:] - c[:-n]).max() / n)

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
    return x, None
# every one shot comes out this loud, and all the takes of one match. short sharp ones can't get there without squashing, so those stop where the squashing starts
EVEN, SQUASH = -14, 1.5
def even(l):
    db = min([EVEN] + [loud(x / np.abs(x).max() * SQUASH) for x in l]); return [np.tanh(x * 10 ** ((db - loud(x)) / 20)) * 0.97 for x in l]

def main():
    src, only = sys.argv[1], sys.argv[2:]; os.makedirs(OUT, exist_ok=True); at = os.path.join(OUT, "list.json"); info = json.load(open(at)) if only and os.path.exists(at) else {}
    for name, (files, o) in LIST.items():
        if only and name not in only: continue
        done = [cut(globals()[name]() if f == "made up" else read(src, f), o) for f in files]; loop = done[0][1]; l = [np.tanh(done[0][0] * 1.05)] if loop else even([y for y, _ in done]); e = info[name] = {"n": len(files)}
        if loop: e["loop"] = [round(v, 5) for v in loop]
        if "rpm" in o: e["rpm"] = o["rpm"]
        for i, y in enumerate(l):
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", "5", os.path.join(OUT, f"{name}-{i}.mp3")], input=y.astype(np.float32).tobytes(), check=True)
    json.dump(info, open(at, "w"), separators=(",", ":"), sort_keys=True); print(len(info), "sounds,", sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT) if f.endswith(".mp3")) // 1024, "kb")

main()
