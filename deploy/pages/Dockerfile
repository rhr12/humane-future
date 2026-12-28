# Cloudflare's own tool. It sees the finished files and nothing else of this project.
ARG NODE_IMAGE=node:24-trixie-slim
FROM ${NODE_IMAGE}
WORKDIR /tool
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
ENV WRANGLER_SEND_METRICS=false HOME=/tmp PATH=/tool/node_modules/.bin:$PATH
WORKDIR /tmp
USER node
ENTRYPOINT ["wrangler"]
