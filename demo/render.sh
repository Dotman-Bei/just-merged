#!/usr/bin/env bash
# Renders the video and levels its sound to -14 LUFS (two passes).
#   ./render.sh <output.mp4>
set -euo pipefail
cd "$(dirname "$0")"
out="$1"
mkdir -p out
node node_modules/@remotion/cli/remotion-cli.js render src/index.ts Demo out/render.mp4 \
  --browser-executable=node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64/chrome-headless-shell.exe \
  --codec=h264 --crf=18 --log=error
measured=$(ffmpeg -hide_banner -i out/render.mp4 -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$measured" | sed -n "s/.*\"$1\" *: *\"\([^\"]*\)\".*/\1/p"; }
ffmpeg -v error -y -i out/render.mp4 -c:v copy \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true" \
  -ar 48000 -c:a aac -b:a 192k -movflags +faststart "$out"
