# The team server: the built site, a small server, and nothing else. No packages are installed in the final image.
FROM docker.io/library/node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM docker.io/library/node:24-alpine
LABEL org.opencontainers.image.title="Daymark" org.opencontainers.image.description="A home for small teams and their projects" org.opencontainers.image.licenses="AGPL-3.0-or-later"
WORKDIR /app
COPY package.json LICENSE ./
COPY server server
COPY src/scripts/core.js src/scripts/core.js
COPY src/scripts/data src/scripts/data
COPY src/scripts/studio/model.js src/scripts/studio/geometry.js src/scripts/studio/
COPY --from=build /app/dist dist
RUN mkdir /data && chown node:node /data
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4330 DAYMARK_DATA=/data
VOLUME /data
EXPOSE 4330
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO- http://127.0.0.1:4330/api/health || exit 1
CMD ["node", "server/main.js"]
