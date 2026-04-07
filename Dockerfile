# ── Stage 1: Install dependencies ────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev --ignore-scripts

# ── Stage 2: Production runtime ──────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Core server files
COPY --from=deps /app/node_modules      ./node_modules
COPY league-server.js                   ./league-server.js
COPY league-mcq.js                      ./league-mcq.js
COPY evaluator.js                       ./evaluator.js
COPY package.json                       ./package.json
COPY server.js                          ./server.js

# All HTML interfaces
COPY league-admin.html                  ./league-admin.html
COPY league-lobby.html                  ./league-lobby.html
COPY league-bracket.html                ./league-bracket.html
COPY coding-combat-host.html            ./coding-combat-host.html
COPY coding-combat-player.html          ./coding-combat-player.html
COPY coding-combat-player2.html         ./coding-combat-player2.html

RUN chown -R appuser:appgroup /app
USER appuser

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:4000/health > /dev/null || exit 1

ENV NODE_ENV=production
ENV PORT=4000

CMD ["node", "league-server.js"]
