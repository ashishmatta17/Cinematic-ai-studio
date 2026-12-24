#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p data
docker compose run --build --rm worker npm --prefix /home/node run demo -- minute.json
echo "Finished. Open data/latest.mp4."
if [ "$(uname)" = Darwin ]; then open data/latest.mp4; fi
