FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg util-linux fonts-liberation ca-certificates libnss3 libatk-bridge2.0-0 libcups2 libxcomposite1 libxdamage1 libxrandr2 libgbm1 libasound2 libgtk-3-0 && rm -rf /var/lib/apt/lists/*
# Keep source and installation in one layer on disk-constrained VFS hosts.
ARG VERIFY_RENDER=0
RUN --mount=type=bind,target=/source --mount=type=secret,id=proxy_ca,mode=0444 \
    cp -R /source/. /home/node/ && chown -R node:node /home/node && \
    if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca NODE_USE_ENV_PROXY=1; fi && \
    cd /home/node && runuser -u node -- sh -ec '\
      npm ci && npx remotion browser ensure && npm test && npm cache clean --force || exit 1; \
      if [ "$VERIFY_RENDER" = 1 ]; then npm run demo && ffprobe -v error -show_entries stream=nb_frames data/latest.mp4 && rm -rf data public node_modules/.cache; fi'
USER node
CMD ["npm","--prefix","/home/node","run","demo"]
