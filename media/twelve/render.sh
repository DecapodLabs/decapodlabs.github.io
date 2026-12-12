#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
: "${O:?Use an absolute output path outside Git}"
: "${SOURCE:?Path to the isolated Twelve-Frames history}"
test "$(uname -m)" = arm64
test "$(git -C "$SOURCE" rev-parse HEAD)" = b9e1bd0beefcb8c6a4eb310b8b9b375e95193136
test "$(git -C "$SOURCE" rev-parse HEAD^)" = f5adaa9a2abd527ca399fedaeb2ff49d56305be1
mkdir -p "$O"
render_take() {
  local first="$1" count="$2" samples="$3" name="$4"
  "$O/twelve" 3840 "$first" "$count" 1 "$samples" |
    ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgba -s 3840x2160 -framerate 60 -i - \
      -c:v prores_ks -profile:v 2 -pix_fmt yuv422p10le "$O/$name.mov"
}
build_revision() (
  local label="$1" revision="$2" take="$3"
  local dir
  dir="$(mktemp -d "$O/$label-XXXXXX")"
  git -C "$SOURCE" archive "$revision" | tar -x -C "$dir"
  cd "$dir"
  node studio/build.mjs "$O"
  "$O/twelve" clock > "$O/$label.csv"
  "$O/twelve" music > "$O/$label.raw"
  render_take 120 120 8 "$take"
  if [[ "$label" == final ]]; then render_take 0 2880 6 picture; fi
)
build_revision base HEAD^ original
build_revision final HEAD pinned
python check.py >"$O/controls.json"
python capture.py
python edit.py master
bash finish.sh
cp ../../assets/darkmatter-v5.0.0.vtt "$O/"
python evidence.py
