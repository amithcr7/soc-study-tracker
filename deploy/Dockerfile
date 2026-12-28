# CyberShield Academy — one container: Bun server + built React client.
# Bun is used because the original app already runs on Bun (WebCrypto PBKDF2,
# Bun.serve, TypeScript without a compile step for the server).
FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile || bun install
COPY . .
# Banner images are stored as base64 text in git (binary-safe push); decode before build.
RUN for f in client/src/assets/*.webp.b64; do base64 -d "$f" > "${f%.b64}"; done
RUN bun run build

FROM oven/bun:1-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json bun.lock* ./
RUN bun install --production --frozen-lockfile || bun install --production
COPY server ./server
# Server grades answers against the shared pure data modules in client/src
# (question banks, missions, hackathons), so they ship in the runtime image.
COPY client/src ./client/src
COPY --from=build /app/client/dist ./client/dist
# Render sets PORT; the server binds 0.0.0.0:$PORT (default 3000).
EXPOSE 3000
CMD ["bun", "server/src/index.ts"]
