#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/compact.py "${1:?Pass a trusted Docker build tar export}" |
  docker import \
    --change 'USER node' \
    --change 'WORKDIR /home/node' \
    --change 'ENV HOME=/home/node' \
    --change 'ENTRYPOINT ["sh","-ec","tar -xzf /opt/studio-modules.tar.gz --strip-components=2 -C /home/node && exec \"$@\"","worker"]' \
    --change 'CMD ["npm","run","demo"]' - cinematic-worker:compact
