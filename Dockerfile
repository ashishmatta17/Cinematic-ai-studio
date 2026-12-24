FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg util-linux fonts-liberation ca-certificates libnss3 libatk-bridge2.0-0 libcups2 libxcomposite1 libxdamage1 libxrandr2 libgbm1 libasound2 libgtk-3-0 && rm -rf /var/lib/apt/lists/*
USER node
# A single writable layer keeps disk use down on VFS builders.
COPY --chown=node:node . /home/node/
RUN --mount=type=secret,id=proxy_ca,mode=0444 \
    if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca NODE_USE_ENV_PROXY=1; fi && \
    cd /home/node && npm ci && npx remotion browser ensure && npm test && npm cache clean --force
CMD ["npm","--prefix","/home/node","run","demo"]
