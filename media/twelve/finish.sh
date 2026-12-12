#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
: "${O:?Output directory required}"
master="$O/Twelve-Frames-4K60.mov"
web="$O/darkmatter-v5.0.0"
ffmpeg -v error -y -i "$master" -map 0:a -c:a pcm_s24le "$O/Twelve-Frames.wav"
ffmpeg -v error -y -i "$master" -vf "scale=1920:1080:flags=lanczos" -c:v libx264 \
  -pix_fmt yuv420p -preset medium -crf 15 -maxrate 14M -bufsize 22M -g 60 -movflags +faststart \
  -c:a aac -b:a 320k -ar 48000 "$web.mp4"
for size in 1920 768; do
  suffix=""
  if [[ "$size" == 768 ]]; then suffix="-mobile"; fi
  ffmpeg -v error -y -ss 14 -i "$O/picture.mov" -frames:v 1 -vf "scale=$size:-2:flags=lanczos" \
    -c:v png "$O/hero-$size.png"
  cwebp -quiet -q 92 "$O/hero-$size.png" -o "$web$suffix.webp"
done
python check.py "$master" >"$O/master.json"
python check.py "$web.mp4" >"$O/delivery.json"
