#!/usr/bin/env bash
# Package only the built site that passed the browser suite.
set -euo pipefail

version=$(node -p "require('./package.json').version")
tag="v$version"
if [[ ${GITHUB_REF_TYPE:-} == tag && ${GITHUB_REF_NAME:-} != "$tag" ]]; then
  echo "The Git tag must match package.json ($tag)." >&2
  exit 1
fi

out=${1:?Pass an output directory}
mkdir -p "$out"
out=$(cd "$out" && pwd)
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
archive="quietrow-$version.zip"

for file in index.html LICENSE demo/quietrow.mp4 licenses/dm-sans.txt licenses/ibm-plex-mono.txt licenses/source-serif-4.txt; do
  test -s "dist/$file"
done
test -s "docs/releases/$tag.md"

(cd dist && zip -q -r "$scratch/$archive" .)
unzip -tq "$scratch/$archive"
cp dist/demo/quietrow.mp4 "$scratch/quietrow-demo.mp4"
(cd "$scratch" && shasum -a 256 "$archive" quietrow-demo.mp4 > SHA256SUMS && shasum -a 256 -c SHA256SUMS)
cp "$scratch/$archive" "$scratch/quietrow-demo.mp4" "$scratch/SHA256SUMS" "$out/"
