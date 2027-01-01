#!/bin/bash
# starts the game on a handheld running rocknix. goes in the ports folder next to the boomont folder. README, "on a handheld"
[ -f /etc/profile ] && . /etc/profile
DIR="$(cd "$(dirname "$0")" && pwd)/boomont"; SAVE="${BOOMONT_SAVE:-${HOME:-/storage}/.config/boomont}"; LOG="$DIR/log.txt"
export BOOMONT_DIR="$DIR" BOOMONT_SAVE="$SAVE" BOOMONT_OK="$SAVE/works" XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/var/run/0-runtime-dir}"
mkdir -p "$SAVE"; cd "$DIR" || exit 1; type set_kill >/dev/null 2>&1 && set_kill set "-9 boomont"
{ echo "boomont $(cat version 2>/dev/null)"; grep -hE '^(OS_VERSION|VERSION|HW_DEVICE|QUIRK_DEVICE)=' /etc/os-release 2>/dev/null; cat /proc/device-tree/model 2>/dev/null | tr -d '\0'; echo; grep -E 'MemTotal|MemAvailable' /proc/meminfo; echo "wayland ${WAYLAND_DISPLAY:-none}, x ${DISPLAY:-none}"; } > "$LOG" 2>&1

way() {
  case "$1" in
    wayland) set -- --ozone-platform=wayland --use-gl=angle --use-angle=gles-egl ;;
    wayland2) set -- --ozone-platform=wayland --use-gl=angle --use-angle=gles ;;
    wayland3) set -- --ozone-platform=wayland --use-gl=egl ;;
    x) set -- --ozone-platform=x11 --use-gl=angle --use-angle=gles-egl ;;
    x2) set -- --ozone-platform=x11 --use-gl=angle --use-angle=gl ;;
    stuck) set -- --ozone-platform="$([ -n "$WAYLAND_DISPLAY" ] && echo wayland || echo x11)" --stuck ;;
  esac
  # chrome shoots the graphics part if it goes quiet for a few seconds. on a chip this slow that's just it loading
  echo "--- $*" >> "$LOG"; ./boomont --no-sandbox --disable-gpu-sandbox --disable-gpu-watchdog --disable-hang-monitor --disable-dev-shm-usage --password-store=basic "$@" $BOOMONT_MORE >> "$SAVE/noise.txt" 2>&1
}
# whatever worked last time goes first. the numbers it ends with are in main.js
: > "$SAVE/noise.txt"; last="$(cat "$BOOMONT_OK" 2>/dev/null)"; rm -f "$BOOMONT_OK"; code=1
for w in $last wayland wayland2 wayland3 x x2; do
  [ "$w" = "$last" ] && [ -n "$tried" ] && continue; tried=1
  BOOMONT_WAY="$w" way "$w"; code=$?; echo "ended with $code" >> "$LOG"; [ -f "$BOOMONT_OK" ] && break; [ $code = 0 ] && break; [ $code -ge 44 ] && [ $code -le 45 ] && break
done
[ -f "$BOOMONT_OK" ] || [ $code = 0 ] || [ $code = 44 ] || [ $code = 45 ] || way stuck
grep -vE 'dbus|GetVSyncParameters' "$SAVE/noise.txt" | tail -n 60 >> "$LOG"
type set_kill >/dev/null 2>&1 && set_kill stop
exit 0
