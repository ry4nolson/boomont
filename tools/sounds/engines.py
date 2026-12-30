# the motors for web/sounds/motors. python3 tools/sounds/engines.py folder-with-firing-order [name ...]
# engines.cpp runs the engines and records them, this evens them out and packs each one into a single mp3. needs g++, numpy, scipy and ffmpeg.
# motors.json: idle and top in rpm. l is every loop as [where it starts, how long, rpm, 1 if it's on the gas]. up is the pull and down is the coast, [where it starts, how long, rpm at the start, rpm at the end].
# lift is the noise it makes when you let off, start is turning the key: [where it starts, how long, when it catches]
import json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.ndimage import median_filter
from scipy.signal import butter, fftconvolve, lfilter, sosfiltfilt

SR, PAD, BLEND = 48000, 0.12, 12000
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, "../../web/sounds")
LOUD = -18      # every loop comes out this loud to the ear, in db. audio.js decides from there

# the usual ear curve (itu bs.1770), at 48k
def ear(x): return lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x))
db = lambda x: 10 * np.log10((x ** 2).mean() + 1e-12)
def even(x, want):      # two passes, because rounding off the tall spikes changes how loud it is
    for _ in range(2): x = np.tanh(x * 10 ** ((want - db(ear(np.tile(x, 2))[len(x):])) / 20))
    return x
# a phone can't play the bottom of a v8 at all, so what's above it gets brought up some, more on the ones that are nothing but bottom. one setting for the whole engine
def middle(x): X = np.abs(np.fft.rfft(x)) ** 2; return (X * np.fft.rfftfreq(len(x), 1 / SR)).sum() / X.sum()
def lean(x, up):
    n = len(x); f = np.fft.rfftfreq(n, 1 / SR); return np.fft.irfft(np.fft.rfft(x) * (f / 35) ** 2 / (1 + (f / 35) ** 2) * (1 + (up - 1) * f ** 2 / (f ** 2 + 220 ** 2)), n)
# same as even, but for one that's changing the whole way
def level(x, want):
    n = SR // 4; w = np.hanning(n); w /= w.sum()
    for _ in range(2): x = np.tanh(x * 10 ** ((want - 10 * np.log10(fftconvolve(np.pad(ear(x) ** 2, n, mode="reflect"), w, "same")[n:-n].clip(1e-12))) / 20))
    return x

def pack(exe, name, tmp):
    out = subprocess.run([exe, name, tmp], capture_output=True, text=True, check=True).stdout; info, tape, at = {"l": []}, [], 0
    get = lambda f: np.fromfile(os.path.join(tmp, f + ".f32"), np.float32).astype(np.float64); rows = [l.split() for l in out.splitlines()]
    up = float(np.clip(330 / np.exp(np.mean([np.log(middle(get(r[0])[:int(r[2])])) for r in rows if r[3] in "01" and r[0] != "spec"])), 1, 3))
    for f, a, n, on in rows:
        if on == "start":      # no more than a bit of cranking, nobody wants to wait on it. the quiet parts come up some but the roar's still the loud part
            x = lean(get(f), up); at0 = max(0, int(a) - int(0.7 * SR)); x = x[at0:]; w = np.hanning(SR // 5); w /= w.sum(); d = 10 * np.log10(fftconvolve(np.pad(ear(x) ** 2, len(w), mode="reflect"), w, "same")[len(w):-len(w)].clip(1e-9)); d = np.maximum(d, d.max() - 45)
            x = np.tanh(x * 10 ** ((LOUD - d + (d - d.max()) * 0.3) / 20)); x[:240] *= np.linspace(0, 1, 240); x[-7200:] *= np.linspace(1, 0, 7200); info["start"] = [at / SR + 0.05, len(x) / SR, (int(a) - at0) / SR]; y = np.concatenate([np.zeros(2400), x, np.zeros(2400)]); tape.append(y); at += len(y); continue
        if on in ("up", "down"):
            x = level(lean(get(f), up), LOUD - (0 if on == "up" else 3)); info[on] = [at / SR + PAD, len(x) / SR, float(a), float(n)]; x[-480:] *= np.linspace(1, 0, 480); p = np.zeros(int(PAD * SR)); y = np.concatenate([p, x, p]); tape.append(y); at += len(y); continue
        n = int(n)
        if f == "spec": info["idle"], info["top"] = int(a), n; continue
        x = get(f)
        if on == "2":      # the motor's the part that's the same every time around. take that out, and what's left is the pops and the hiss
            k = len(x) // n; q = x[:k * n].reshape(k, n); x = (q - median_filter(q, (9, 1))).ravel(); x = sosfiltfilt(butter(2, 120, "high", fs=SR, output="sos"), x); x[:48] *= np.linspace(0, 1, 48); x[-9600:] *= np.linspace(1, 0, 9600) ** 2
            top = np.abs(x).max(); y = np.tanh(x / top * 1.6) * 0.8; info["lift"] = [round(at / SR + 0.05, 6), round(len(y) / SR, 6)]; y = np.concatenate([np.zeros(2400), y, np.zeros(2400)])
        else:              # every lap starts at the same spot in the cycle, so the end goes into the start with a plain fade
            t = np.linspace(0, 1, BLEND); body = x[:n].copy(); body[:BLEND] = x[:BLEND] * t + x[n:n + BLEND] * (1 - t); body = even(lean(body, up), LOUD - (0 if on == "1" else 3))
            p = int(PAD * SR); y = np.take(body, np.arange(-p, n + p), mode="wrap"); info["l"].append([(at + p) / SR, n / SR, float(a), int(on)])
        tape.append(y); at += len(y)
    y = np.concatenate(tape).astype(np.float32); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", "5", os.path.join(WEB, "motors", name + ".mp3")], input=y.tobytes(), check=True)
    return name, info

def main():
    src, only = sys.argv[1], sys.argv[2:]; at = os.path.join(WEB, "motors.json"); os.makedirs(os.path.join(WEB, "motors"), exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        exe = os.path.join(tmp, "engines"); subprocess.run(["g++", "-O3", "-std=c++17", "-I" + os.path.abspath(src), os.path.join(HERE, "engines.cpp"), "-o", exe, "-pthread", "-ldl"], check=True)
        names = only or subprocess.run([exe], capture_output=True, text=True, check=True).stdout.split(); info = json.load(open(at)) if only and os.path.exists(at) else {}
        with ThreadPoolExecutor(os.cpu_count()) as pool: info.update(pool.map(lambda n: pack(exe, n, tmp), names))
    json.dump(info, open(at, "w"), separators=(",", ":"), sort_keys=True)
    for n in names: print(n, os.path.getsize(os.path.join(WEB, "motors", n + ".mp3")) // 1024, "kb")

main()
