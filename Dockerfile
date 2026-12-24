FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg util-linux fonts-liberation ca-certificates libnss3 libatk-bridge2.0-0 libcups2 libxcomposite1 libxdamage1 libxrandr2 libgbm1 libasound2 libgtk-3-0 && rm -rf /var/lib/apt/lists/*
WORKDIR /studio
RUN chown node:node /studio
USER node
COPY --chown=node:node package*.json ./
RUN npm ci && npx remotion browser ensure
COPY --chown=node:node . .
RUN npm test
CMD ["npm","run","demo"]
