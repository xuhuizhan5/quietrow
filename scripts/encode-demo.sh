#!/usr/bin/env bash
# Export a broadly playable film and an animated README preview from the same recording.
set -euo pipefail
recording=${1:?Pass a Quietrow WebM recording}
mkdir -p public/demo docs
ffmpeg -hide_banner -loglevel error -y -i "$recording" -an -c:v libx264 -preset slow -crf 18 \
  -pix_fmt yuv420p -movflags +faststart public/demo/quietrow.mp4
# The short README loop shows the app at double speed. The full film retains its captions and timing.
frames=$(mktemp -d)
trap 'rm -rf "$frames"' EXIT
ffmpeg -hide_banner -loglevel error -y -i "$recording" \
  -vf 'crop=iw:ih-96:0:0,setpts=PTS/2,fps=7,scale=900:-2:flags=lanczos' "$frames/%04d.png"
img2webp -loop 0 -d 143 -lossy -q 82 "$frames"/*.png -o docs/demo.webp
ffmpeg -hide_banner -loglevel error -y -ss 3 -i "$recording" -frames:v 1 \
  -vf 'scale=1200:630:force_original_aspect_ratio=decrease,pad=1200:630:(ow-iw)/2:(oh-ih)/2:color=0x203e40' \
  public/demo/preview.png
