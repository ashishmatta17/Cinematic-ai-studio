#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export TMPDIR="${TMPDIR:-/dev/shm}"
work=$(mktemp -d)
trap 'rm -f "$work/runtime.tar"; rmdir "$work"' EXIT
docker build "$@" --output "type=tar,dest=$work/runtime.tar" .
scripts/import-compact.sh "$work/runtime.tar"
