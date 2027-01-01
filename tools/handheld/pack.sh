#!/bin/bash
# tools/handheld/pack.sh <out folder> [electron zip]. makes boomont-handheld.zip, the thing you copy to the sd card. needs curl, unzip and zip
set -e; V=45.8.3; HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="$(mkdir -p "$1" && cd "$1" && pwd)"; Z="${2:-$OUT/electron.zip}"; B="https://github.com/electron/electron/releases/download/v$V"; N="electron-v$V-linux-${ARCH:-arm64}.zip"
[ -f "$Z" ] || curl -fL -o "$Z" "$B/$N"
want="$(curl -fsL "$B/SHASUMS256.txt" | grep " \*$N\$" | cut -d' ' -f1)"; [ -n "$want" ] && [ "$(sha256sum "$Z" | cut -d' ' -f1)" = "$want" ] || { echo "that electron zip isn't the real one"; exit 1; }
D="$OUT/boomont"; rm -rf "$D" "$OUT/boomont.sh" "$OUT/boomont-handheld.zip"; mkdir -p "$D"; unzip -q "$Z" -d "$D"; mv "$D/electron" "$D/boomont"
find "$D/locales" -name '*.pak' ! -name 'en-US.pak' -delete; rm -f "$D/resources/default_app.asar" "$D/version"
mkdir -p "$D/resources/app"; cp "$HERE/main.js" "$HERE/package.json" "$D/resources/app/"; cp -r "$HERE/../../web" "$D/web"; cp "$HERE/boomont.sh" "$OUT/"; chmod +x "$OUT/boomont.sh" "$D/boomont"
git -C "$HERE" log -1 --format='%cs %h' > "$D/version"
if find "$D" -type l | grep -q .; then echo "there's a link in there, sd cards can't hold those"; exit 1; fi
(cd "$OUT" && zip -qr boomont-handheld.zip boomont boomont.sh); ls -lh "$OUT/boomont-handheld.zip"
