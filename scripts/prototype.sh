#!/usr/bin/env bash
set -euo pipefail
node --import tsx src/prototype.ts
node --import tsx src/render.ts data/growth/film.json
cp data/latest.mp4 data/growth/film.tmp
mv data/growth/film.tmp data/growth/film.mp4
echo "Ready: data/growth/film.mp4"
