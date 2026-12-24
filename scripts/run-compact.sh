#!/usr/bin/env bash
# Run on the Linux worker. Repeat this command after a shutdown.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p data
exec 9>data/compact.lock
flock 9
compose=(docker compose -f compose.compact.yaml)
"${compose[@]}" up --exit-code-from worker
temp=$(mktemp data/compact.XXXXXXXX)
trap 'rm -f "$temp"' EXIT
"${compose[@]}" cp worker:/home/node/data/latest.mp4 "$temp"
test -s "$temp"
mv "$temp" data/compact.mp4
echo 'Ready: data/compact.mp4'
"${compose[@]}" rm -f worker
