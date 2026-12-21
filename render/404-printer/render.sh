#!/bin/sh
# Rebuilds every image in public/404 (or the folder given as $1). Needs macOS with Metal; takes about 80 seconds.
# The shadows have random grain, so their boxes can shift by a pixel or two: copy the place() values
# it prints into app/components/printer-404.tsx.
set -e
cd "$(dirname "$0")"
out=$(mkdir -p "${1:-../../public/404}" && cd "${1:-../../public/404}" && pwd)
here=$(pwd); tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
swiftc -O main.swift -o "$tmp/render"; cp scene.metal "$tmp"; cd "$tmp"

# render <file> <width> <height> <samples> <flags> <azimuth> <elevation> <fov> <target x y z>
# Flags: 2 no floor, 4 floor light only, 8 printer, 16 paper, 128 front half, 256 graphite at night, 512 key lit, 1024 key down
view="-28 25 1.633 0 5 0"
./render day-printer.png 1750 1200 500 10 $view
./render day-printer-front.png 1750 1200 500 138 $view
./render night-printer.png 1750 1200 400 266 $view
./render night-printer-front.png 1750 1200 400 394 $view
./render printer 875 600 900 12 $view   # writes printer-shadow.png and printer-pool.png
./render sheet 875 600 900 20 $view

# The key up close: a 440x340 window of the same view, at (887, 331)
key="-28 25 0.462712 6.398564 7.557431 2.051531"
./render key-day-up.png 440 340 1500 10 $key
./render key-day-lit.png 440 340 700 522 $key
./render key-day-pressed.png 440 340 700 1034 $key
./render key-day-lit-pressed.png 440 340 700 1546 $key
./render key-night-up.png 440 340 1500 266 $key
./render key-night-lit.png 440 340 700 778 $key
./render key-night-pressed.png 440 340 700 1290 $key
./render key-night-lit-pressed.png 440 340 700 1802 $key

node "$here/export.mjs" "$tmp" "$out"
