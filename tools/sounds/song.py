# gets a local band's song ready for the radio. python3 tools/sounds/song.py song.wav short-name "the title" "who it's by"
# same size and loudness as the rest of the radio. prints the line for LOCALS in web/audio.js. needs ffmpeg.
# don't run it on anything till everybody who wrote it or played on it said yes in writing. README, "local bands", says what they're saying yes to.
import json, os, re, subprocess, sys

src, name, title, by = sys.argv[1:5]
if not re.fullmatch(r"[a-z0-9-]+", name): sys.exit("short-name is lowercase letters, numbers and dashes")
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../web/sounds/radio/local", name + ".mp3")
os.makedirs(os.path.dirname(out), exist_ok=True)
want = "loudnorm=I=-16:TP=-1.5:LRA=11"
said = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-i", src, "-vn", "-af", want + ":print_format=json", "-f", "null", "-"], capture_output=True, text=True, check=True).stderr
m = json.loads(said[said.rindex("{"):])      # listen once to see how loud it is, then turn the whole thing up or down by the same amount
want += f":linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}"
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", src, "-vn", "-map_metadata", "-1", "-af", want, "-ar", "32000", "-b:a", "80k", out], check=True)
print(f"{os.path.getsize(out) // 1024} kb. add this to LOCALS in web/audio.js, and a line to CREDITS.md:\n    " + json.dumps({"file": "local/" + name, "title": title, "by": by}, ensure_ascii=False) + ",")
