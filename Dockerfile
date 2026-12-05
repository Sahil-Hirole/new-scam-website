# Stage 1: Install dependencies and build static multi-page bundle
FROM node:20-slim AS builder
WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .
RUN npm run build

# Stage 2: Production runtime serving dist/ and /api/gemini-proxy
FROM node:20-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY package.json ./
RUN npm install --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/api ./api
COPY --from=builder /app/js ./js

EXPOSE 8080
CMD ["npm", "start"]
