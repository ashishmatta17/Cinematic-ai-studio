#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p data
docker compose run --build --rm worker npm --prefix /home/node run documentary
echo "Finished. Open data/growth/film.mp4."
if [ "$(uname)" = Darwin ]; then open data/growth/film.mp4; fi
