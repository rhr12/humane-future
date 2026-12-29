# Cloudflare's own tool. It sees the finished files and nothing else of this project.
ARG NODE_IMAGE=node:24-trixie-slim
FROM ${NODE_IMAGE}
WORKDIR /tool
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY requests.mjs ./
# The base image has no certificate list, and the local viewer refuses to start without one. Node carries its own.
RUN mkdir -p /etc/ssl/certs && node -p "require('node:tls').rootCertificates.join('\\n')" > /etc/ssl/certs/ca-certificates.crt
ENV WRANGLER_SEND_METRICS=false HOME=/tmp PATH=/tool/node_modules/.bin:$PATH
WORKDIR /tmp
USER node
ENTRYPOINT ["wrangler"]
